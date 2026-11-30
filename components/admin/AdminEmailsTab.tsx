'use client';

import { useAdminSubTab } from '@/lib/admin-nav';
import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import AdminEmailModal from './AdminEmailModal';
import AdminConfirmDialog from './AdminConfirmDialog';
import AdminScheduledEmailsPanel from './AdminScheduledEmailsPanel';
import EmailRecipientInput from './EmailRecipientInput';
import EmailDeliveryStats from './EmailDeliveryStats';
import { useToast } from './AdminToast';
import { SkeletonTable } from './AdminSkeleton';
import type { ResendEmail, ReceivedEmail, EmailDetail, Enrollment, Lead, Material } from './admin-types';
import { relativeTime, fullDate, formatFileSize, sortArrow, lastUpdatedText } from './admin-utils';
import { customEmail } from '@/lib/email-templates';

const EMAIL_TEMPLATES = [
  {
    label: 'Class Reminder',
    subject: 'Reminder: Upcoming Braille Class',
    body: `Hi there!\n\nThis is a friendly reminder that your braille class is coming up soon. Please make sure you have your materials ready.\n\nIf you have any questions, feel free to reply to this email.\n\nSee you in class!\nDelaney`,
  },
  {
    label: 'Payment Follow-up',
    subject: 'Reminder: Remaining Balance Due',
    body: `Hi there!\n\nThis is a friendly reminder that your remaining balance is due. Please check your email for the invoice, or reach out if you have any questions about your payment.\n\nThank you!\nDelaney`,
  },
  {
    label: 'Course Update',
    subject: 'Course Update',
    body: `Hi everyone!\n\nI wanted to share a quick update about our braille course.\n\n[Your update here]\n\nLooking forward to our next class!\nDelaney`,
  },
  {
    label: 'Welcome',
    subject: 'Welcome to the Braille Course!',
    body: `Welcome!\n\nThank you for enrolling in the summer braille course. I'm excited to have you in class!\n\nHere are a few things to know before we get started:\n\n- [Detail 1]\n- [Detail 2]\n- [Detail 3]\n\nFeel free to reply if you have any questions.\n\nBest,\nDelaney`,
  },
  {
    label: 'Inquiry Response',
    subject: 'Re: Braille Session Inquiry',
    body: `Hi there!\n\nThank you for reaching out about 1-on-1 braille sessions! I'd love to help.\n\nHere's what I offer:\n- [Session details]\n- [Pricing]\n- [Availability]\n\nWould you like to schedule a time to chat? Feel free to reply with any questions.\n\nBest,\nDelaney`,
  },
];

type SentSortKey = 'date' | 'to' | 'subject' | 'status';
type ReceivedSortKey = 'date' | 'from' | 'subject';
type SortDir = 'asc' | 'desc';

const DRAFT_STORAGE_KEY = 'admin-email-draft';
const READ_EMAILS_KEY = 'admin-read-emails';

interface Props {
  enrollments: Enrollment[];
  leads: Lead[];
  initialComposeTo?: string;
  initialTemplate?: string;
  pendingAttachmentIds?: string[];
  onClearAttachments?: () => void;
  onComposeDirty?: (dirty: boolean) => void;
}

function StatusIcon({ status }: { status: string }) {
  const s = (status || 'queued').toLowerCase();
  if (s === 'delivered') {
    return (
      <span className="admin-status-icon">
        <svg width="10" height="10" viewBox="0 0 16 16" fill="none">
          <path
            d="M3 8l3.5 3.5L13 5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    );
  }
  if (s === 'opened' || s === 'clicked') {
    return (
      <span className="admin-status-icon">
        <svg width="10" height="10" viewBox="0 0 16 16" fill="none">
          <ellipse cx="8" cy="8" rx="3" ry="2.5" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="8" cy="8" r="1" fill="currentColor" />
          <path d="M1 8s3-5 7-5 7 5 7 5-3 5-7 5-7-5-7-5z" stroke="currentColor" strokeWidth="1.2" fill="none" />
        </svg>
      </span>
    );
  }
  if (s === 'bounced' || s === 'complained') {
    return (
      <span className="admin-status-icon">
        <svg width="10" height="10" viewBox="0 0 16 16" fill="none">
          <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  return null;
}

/** Received emails load in pages of this size, newest first. */
const RECEIVED_PAGE = 100;

export default function AdminEmailsTab({
  enrollments,
  leads,
  initialComposeTo,
  initialTemplate,
  pendingAttachmentIds,
  onClearAttachments,
  onComposeDirty,
}: Props) {
  const { showToast } = useToast();
  const [emailSubTab, setEmailSubTab] = useAdminSubTab('emails', ['sent', 'received', 'scheduled'] as const, 'sent');
  const [sendMode, setSendMode] = useState<'now' | 'schedule'>('now');
  const [scheduleDateTime, setScheduleDateTime] = useState('');
  const [emails, setEmails] = useState<ResendEmail[]>([]);
  const [emailsLoading, setEmailsLoading] = useState(false);
  const [emailsError, setEmailsError] = useState('');
  const [selectedEmail, setSelectedEmail] = useState<EmailDetail | null>(null);
  const [emailDetailLoading, setEmailDetailLoading] = useState(false);
  const [showCompose, setShowCompose] = useState(!!initialComposeTo);
  const [composeRecipients, setComposeRecipients] = useState<string[]>(
    initialComposeTo
      ? initialComposeTo
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [],
  );
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [composeSending, setComposeSending] = useState(false);
  const [composeResult, setComposeResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [showSendConfirm, setShowSendConfirm] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);

  const [receivedEmails, setReceivedEmails] = useState<ReceivedEmail[]>([]);
  const [receivedLoading, setReceivedLoading] = useState(false);
  const [receivedError, setReceivedError] = useState('');
  const [receivedTotal, setReceivedTotal] = useState(0);
  const [receivedHasMore, setReceivedHasMore] = useState(false);
  const [receivedLoadingMore, setReceivedLoadingMore] = useState(false);
  // Select mode, Archive and Delete (Delete moves to iCloud Trash; nothing is ever erased from here)
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [pendingMove, setPendingMove] = useState<{ ids: string[]; action: 'archive' | 'trash' } | null>(null);
  const [moving, setMoving] = useState(false);

  // Attachment state
  const [attachments, setAttachments] = useState<Material[]>([]);

  // Material picker state
  const [allMaterials, setAllMaterials] = useState<Material[]>([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [showMaterialPicker, setShowMaterialPicker] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  // Last fetched
  const [lastFetched, setLastFetched] = useState<Date | null>(null);
  const [receivedLastFetched, setReceivedLastFetched] = useState<Date | null>(null);

  // Template preview state
  const [showTemplatePreview, setShowTemplatePreview] = useState(false);
  const [previewTemplateName, setPreviewTemplateName] = useState('');

  // AI draft state
  const [showDraftInput, setShowDraftInput] = useState(false);
  const [draftBrief, setDraftBrief] = useState('');
  const [draftLoading, setDraftLoading] = useState(false);

  // Sort/filter state for sent emails
  const [sentSearch, setSentSearch] = useState('');
  const [sentSortKey, setSentSortKey] = useState<SentSortKey>('date');
  const [sentSortDir, setSentSortDir] = useState<SortDir>('desc');
  const [sentStatusFilter, setSentStatusFilter] = useState<string>('all');

  // Sort/filter state for received emails
  const [receivedSearch, setReceivedSearch] = useState('');
  const [receivedSortKey, setReceivedSortKey] = useState<ReceivedSortKey>('date');
  const [receivedSortDir, setReceivedSortDir] = useState<SortDir>('desc');

  // Unread received email tracking
  const [readEmailIds, setReadEmailIds] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem(READ_EMAILS_KEY);
      return stored ? new Set(JSON.parse(stored) as string[]) : new Set();
    } catch {
      return new Set();
    }
  });

  // Draft auto-save tracking
  const draftDirtyRef = useRef(false);
  const [draftRestored, setDraftRestored] = useState(false);

  // Restore draft on mount
  useEffect(() => {
    // Don't restore if initial values were passed from outside
    if (initialComposeTo || initialTemplate) return;
    try {
      const stored = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (stored) {
        const draft = JSON.parse(stored) as {
          recipients?: string[];
          subject?: string;
          body?: string;
        };
        if (draft.recipients?.length || draft.subject?.trim() || draft.body?.trim()) {
          setComposeRecipients(draft.recipients || []);
          setComposeSubject(draft.subject || '');
          setComposeBody(draft.body || '');
          setShowCompose(true);
          setDraftRestored(true);
          showToast('Draft restored');
        }
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-save draft every 5s when dirty
  useEffect(() => {
    const hasContent = composeRecipients.length > 0 || composeSubject.trim() !== '' || composeBody.trim() !== '';
    if (showCompose && hasContent) {
      draftDirtyRef.current = true;
    }

    const interval = setInterval(() => {
      if (draftDirtyRef.current && showCompose) {
        try {
          localStorage.setItem(
            DRAFT_STORAGE_KEY,
            JSON.stringify({
              recipients: composeRecipients,
              subject: composeSubject,
              body: composeBody,
            }),
          );
        } catch {
          // ignore quota errors
        }
        draftDirtyRef.current = false;
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [showCompose, composeRecipients, composeSubject, composeBody]);

  function clearDraft() {
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    setDraftRestored(false);
  }

  function markEmailRead(id: string) {
    // iCloud now holds the read state (opening an email marks it read there); keep the list in step.
    setReceivedEmails((prev) => prev.map((e) => (e.id === id ? { ...e, seen: true } : e)));
    setReadEmailIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      try {
        localStorage.setItem(READ_EMAILS_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });
  }

  /** Unread = iCloud says so; an older server reply without `seen` falls back to this browser's memory. */
  function isUnreadEmail(e: ReceivedEmail) {
    return e.seen === undefined ? !readEmailIds.has(e.id) : !e.seen;
  }

  // Unread count for received emails
  const unreadCount = useMemo(() => {
    return receivedEmails.filter((e) => isUnreadEmail(e)).length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receivedEmails, readEmailIds]);

  // Live preview HTML
  const previewHtml = useMemo(() => {
    if (!composeSubject.trim() && !composeBody.trim()) return '';
    return customEmail({ subject: composeSubject || 'Subject', body: composeBody || '' });
  }, [composeSubject, composeBody]);

  // Template preview HTML
  const templatePreviewHtml = useMemo(() => {
    if (!previewTemplateName) return '';
    const t = EMAIL_TEMPLATES.find((tpl) => tpl.label === previewTemplateName);
    if (!t) return '';
    return customEmail({ subject: t.subject, body: t.body });
  }, [previewTemplateName]);

  // Track compose dirty state
  useEffect(() => {
    const isDirty =
      showCompose && (composeRecipients.length > 0 || composeSubject.trim() !== '' || composeBody.trim() !== '');
    onComposeDirty?.(isDirty);
  }, [showCompose, composeRecipients, composeSubject, composeBody, onComposeDirty]);

  // Update composeRecipients when initialComposeTo changes (from student modal)
  useEffect(() => {
    if (initialComposeTo) {
      const parsed = initialComposeTo
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      setComposeRecipients(parsed);
      setShowCompose(true);
    }
  }, [initialComposeTo]);

  // Fetch material metadata when pendingAttachmentIds arrives
  useEffect(() => {
    if (pendingAttachmentIds && pendingAttachmentIds.length > 0) {
      setShowCompose(true);
      setEmailSubTab('sent');
      const ids = new Set(pendingAttachmentIds);
      fetch('/api/admin/materials')
        .then((r) => r.json())
        .then((json) => {
          setAttachments((json.materials as Material[]).filter((m) => ids.has(m.id)));
        })
        .catch(() => showToast('Failed to load attachment details', 'error'));
    }
  }, [pendingAttachmentIds, showToast]);

  // Auto-select template when initialTemplate is passed (from prospective leads)
  useEffect(() => {
    if (initialTemplate) {
      const template = EMAIL_TEMPLATES.find((t) => t.label === initialTemplate);
      if (template) {
        setSelectedTemplate(template.label);
        setComposeSubject(template.subject);
        setComposeBody(template.body);
        setShowCompose(true);
        setEmailSubTab('sent');
      }
    }
  }, [initialTemplate]);

  // Close material picker on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setShowMaterialPicker(false);
      }
    }
    if (showMaterialPicker) {
      document.addEventListener('mousedown', handleClick);
      return () => document.removeEventListener('mousedown', handleClick);
    }
  }, [showMaterialPicker]);

  async function fetchMaterials() {
    setMaterialsLoading(true);
    try {
      const res = await fetch('/api/admin/materials');
      const json = await res.json();
      if (res.ok) setAllMaterials(json.materials);
    } catch (err) {
      console.error('Failed to fetch materials:', err);
    } finally {
      setMaterialsLoading(false);
    }
  }

  function handleTogglePicker() {
    if (!showMaterialPicker && allMaterials.length === 0) {
      fetchMaterials();
    }
    setShowMaterialPicker(!showMaterialPicker);
  }

  function handleAttachMaterial(material: Material) {
    if (!attachments.find((a) => a.id === material.id)) {
      setAttachments((prev) => [...prev, material]);
    }
  }

  async function handleDraftWithAI() {
    if (!draftBrief.trim()) return;
    setDraftLoading(true);
    try {
      const res = await fetch('/api/admin/draft-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brief: draftBrief }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to draft');
      setComposeSubject(json.subject);
      setComposeBody(json.body);
      setShowDraftInput(false);
      setDraftBrief('');
      showToast('AI draft ready. Edit as needed.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to draft email', 'error');
    } finally {
      setDraftLoading(false);
    }
  }

  const fetchEmails = useCallback(async () => {
    setEmailsLoading(true);
    setEmailsError('');
    try {
      const res = await fetch('/api/admin/emails');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch');
      setEmails(data.emails);
      setLastFetched(new Date());
    } catch (err: unknown) {
      setEmailsError(err instanceof Error ? err.message : 'Failed to load emails');
    } finally {
      setEmailsLoading(false);
    }
  }, []);

  const fetchReceivedEmails = useCallback(async () => {
    setReceivedLoading(true);
    setReceivedError('');
    try {
      const res = await fetch(`/api/admin/emails/received?limit=${RECEIVED_PAGE}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch');
      setReceivedEmails(data.emails);
      setReceivedTotal(data.total ?? data.emails.length);
      setReceivedHasMore(!!data.has_more);
      setSelectedIds(new Set());
      setReceivedLastFetched(new Date());
    } catch (err: unknown) {
      setReceivedError(err instanceof Error ? err.message : 'Failed to load received emails');
    } finally {
      setReceivedLoading(false);
    }
  }, []);

  // Each list loads once, the first time its sub-tab is shown; Refresh loads it again. (It used to reload whenever
  // the list was empty, so an empty Sent or inbox, e.g. after archiving everything, refetched without end.)
  const sentRequested = useRef(false);
  const receivedRequested = useRef(false);
  useEffect(() => {
    if (emailSubTab === 'sent' && !sentRequested.current) {
      sentRequested.current = true;
      fetchEmails();
    }
  }, [emailSubTab, fetchEmails]);

  useEffect(() => {
    if (emailSubTab === 'received' && !receivedRequested.current) {
      receivedRequested.current = true;
      fetchReceivedEmails();
    }
  }, [emailSubTab, fetchReceivedEmails]);

  async function loadMoreReceived() {
    setReceivedLoadingMore(true);
    try {
      const res = await fetch(`/api/admin/emails/received?limit=${RECEIVED_PAGE}&offset=${receivedEmails.length}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch');
      setReceivedEmails((prev) => {
        const seen = new Set(prev.map((e) => e.id));
        return [...prev, ...(data.emails as ReceivedEmail[]).filter((e) => !seen.has(e.id))];
      });
      setReceivedTotal(data.total ?? 0);
      setReceivedHasMore(!!data.has_more);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load older emails', 'error');
    } finally {
      setReceivedLoadingMore(false);
    }
  }

  function toggleSelected(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function doMove(ids: string[], action: 'archive' | 'trash') {
    setMoving(true);
    try {
      const res = await fetch('/api/admin/emails/received/move', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to move');
      const moved = new Set<string>(data.moved);
      setReceivedEmails((prev) => prev.filter((e) => !moved.has(e.id)));
      setReceivedTotal((t) => Math.max(0, t - moved.size));
      setSelectedIds((prev) => new Set([...prev].filter((id) => !moved.has(id))));
      if (selectedEmail && moved.has(selectedEmail.id)) setSelectedEmail(null);
      const n = moved.size;
      const what = `${n} email${n === 1 ? '' : 's'}`;
      const skipped = data.skipped?.length ? ` (${data.skipped.length} skipped)` : '';
      showToast(action === 'archive' ? `Archived ${what}${skipped}` : `Moved ${what} to Trash${skipped}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to move emails', 'error');
    } finally {
      setMoving(false);
      setPendingMove(null);
    }
  }

  async function openEmailDetail(id: string) {
    setEmailDetailLoading(true);
    setSelectedEmail(null);
    try {
      const res = await fetch(`/api/admin/emails/${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch');
      setSelectedEmail(data.email);
    } catch (err) {
      console.error('Failed to fetch email detail:', err);
    } finally {
      setEmailDetailLoading(false);
    }
  }

  async function openReceivedEmailDetail(id: string) {
    setEmailDetailLoading(true);
    setSelectedEmail(null);
    markEmailRead(id);
    try {
      const res = await fetch(`/api/admin/emails/received/${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch');
      setSelectedEmail(data.email);
    } catch (err) {
      console.error('Failed to fetch received email detail:', err);
    } finally {
      setEmailDetailLoading(false);
    }
  }

  function resetComposeForm() {
    setComposeRecipients([]);
    setComposeSubject('');
    setComposeBody('');
    setSelectedTemplate('');
    setAttachments([]);
    setShowMaterialPicker(false);
    setShowDraftInput(false);
    setDraftBrief('');
    clearDraft();
    onClearAttachments?.();
  }

  async function doSendEmail() {
    setComposeSending(true);
    setComposeResult(null);
    try {
      const payload: Record<string, unknown> = {
        to: composeRecipients,
        subject: composeSubject,
        body: composeBody,
      };
      if (attachments.length > 0) {
        payload.attachmentIds = attachments.map((a) => a.id);
      }
      const res = await fetch('/api/admin/emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send');
      setSendSuccess(true);
      setTimeout(() => setSendSuccess(false), 1200);
      showToast('Email sent successfully');
      setComposeResult(null);
      resetComposeForm();
      setShowCompose(false);
      fetchEmails();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to send', 'error');
      setComposeResult(null);
    } finally {
      setComposeSending(false);
    }
  }

  async function doScheduleEmail() {
    setComposeSending(true);
    setComposeResult(null);
    try {
      const payload: Record<string, unknown> = {
        to: composeRecipients,
        subject: composeSubject,
        body: composeBody,
        scheduledFor: new Date(scheduleDateTime).toISOString(),
      };
      if (attachments.length > 0) {
        payload.attachmentIds = attachments.map((a) => a.id);
      }
      const res = await fetch('/api/admin/emails/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to schedule');
      showToast('Email scheduled successfully');
      resetComposeForm();
      setSendMode('now');
      setScheduleDateTime('');
      setShowCompose(false);
      setEmailSubTab('scheduled');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to schedule', 'error');
    } finally {
      setComposeSending(false);
    }
  }

  function handleSendEmail(e: React.FormEvent) {
    e.preventDefault();
    if (composeRecipients.length === 0) {
      showToast('Please add at least one recipient', 'error');
      return;
    }
    if (sendMode === 'schedule') {
      if (!scheduleDateTime) {
        showToast('Please select a date and time for scheduling', 'error');
        return;
      }
      doScheduleEmail();
      return;
    }
    if (composeRecipients.length >= 3) {
      setShowSendConfirm(true);
    } else {
      doSendEmail();
    }
  }

  function handleTemplateChange(value: string) {
    setSelectedTemplate(value);
    if (value) {
      const template = EMAIL_TEMPLATES.find((t) => t.label === value);
      if (template) {
        setComposeSubject(template.subject);
        setComposeBody(template.body);
      }
    }
  }

  function handleReply(email: EmailDetail) {
    const sender = email.from;
    setComposeRecipients([sender]);
    setComposeSubject(email.subject.startsWith('Re: ') ? email.subject : `Re: ${email.subject}`);
    const quotedText = email.text || '';
    setComposeBody(`\n\n---\nOn ${fullDate(email.created_at)}, ${sender} wrote:\n\n${quotedText}`);
    setShowCompose(true);
    setEmailSubTab('sent');
    setSelectedTemplate('');
  }

  function handleForward(email: EmailDetail) {
    setComposeRecipients([]);
    setComposeSubject(email.subject.startsWith('Fwd: ') ? email.subject : `Fwd: ${email.subject}`);
    const quotedText = email.text || '';
    setComposeBody(
      `\n\n---\nForwarded message:\nFrom: ${email.from}\nDate: ${fullDate(email.created_at)}\nSubject: ${email.subject}\n\n${quotedText}`,
    );
    setShowCompose(true);
    setEmailSubTab('sent');
    setSelectedTemplate('');
  }

  // Delivery stats
  const deliveryStats = useMemo(() => {
    const sent = emails.length;
    const delivered = emails.filter(
      (e) => e.last_event === 'delivered' || e.last_event === 'opened' || e.last_event === 'clicked',
    ).length;
    const opened = emails.filter((e) => e.last_event === 'opened' || e.last_event === 'clicked').length;
    const clicked = emails.filter((e) => e.last_event === 'clicked').length;
    return { sent, delivered, opened, clicked };
  }, [emails]);

  function handleDeliveryStatsFilter(status: string) {
    setSentStatusFilter(status);
    setEmailSubTab('sent');
  }

  // Sort helpers
  function handleSentSort(key: SentSortKey) {
    if (sentSortKey === key) {
      setSentSortDir(sentSortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSentSortKey(key);
      setSentSortDir(key === 'date' ? 'desc' : 'asc');
    }
  }

  function handleReceivedSort(key: ReceivedSortKey) {
    if (receivedSortKey === key) {
      setReceivedSortDir(receivedSortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setReceivedSortKey(key);
      setReceivedSortDir(key === 'date' ? 'desc' : 'asc');
    }
  }

  // Unique statuses for filter
  const sentStatuses = useMemo(() => {
    const s = new Set(emails.map((e) => e.last_event || 'queued'));
    return ['all', ...Array.from(s)];
  }, [emails]);

  // Filtered + sorted sent emails
  const filteredSentEmails = useMemo(() => {
    let list = [...emails];

    // Status filter
    if (sentStatusFilter !== 'all') {
      list = list.filter((e) => (e.last_event || 'queued') === sentStatusFilter);
    }

    // Search
    if (sentSearch.trim()) {
      const q = sentSearch.toLowerCase();
      list = list.filter((e) => {
        const to = Array.isArray(e.to) ? e.to.join(', ') : e.to;
        return (
          to.toLowerCase().includes(q) ||
          (e.subject || '').toLowerCase().includes(q) ||
          (e.last_event || 'queued').toLowerCase().includes(q)
        );
      });
    }

    // Sort
    list.sort((a, b) => {
      let cmp = 0;
      switch (sentSortKey) {
        case 'date':
          cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          break;
        case 'to': {
          const aTo = Array.isArray(a.to) ? a.to.join(', ') : a.to;
          const bTo = Array.isArray(b.to) ? b.to.join(', ') : b.to;
          cmp = aTo.localeCompare(bTo);
          break;
        }
        case 'subject':
          cmp = (a.subject || '').localeCompare(b.subject || '');
          break;
        case 'status':
          cmp = (a.last_event || 'queued').localeCompare(b.last_event || 'queued');
          break;
      }
      return sentSortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [emails, sentSearch, sentSortKey, sentSortDir, sentStatusFilter]);

  // Filtered + sorted received emails
  const filteredReceivedEmails = useMemo(() => {
    let list = [...receivedEmails];

    if (receivedSearch.trim()) {
      const q = receivedSearch.toLowerCase();
      list = list.filter((e) => e.from.toLowerCase().includes(q) || (e.subject || '').toLowerCase().includes(q));
    }

    list.sort((a, b) => {
      let cmp = 0;
      switch (receivedSortKey) {
        case 'date':
          cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          break;
        case 'from':
          cmp = a.from.localeCompare(b.from);
          break;
        case 'subject':
          cmp = (a.subject || '').localeCompare(b.subject || '');
          break;
      }
      return receivedSortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [receivedEmails, receivedSearch, receivedSortKey, receivedSortDir]);

  // Unattached materials for picker
  const attachedIds = new Set(attachments.map((a) => a.id));
  const unattachedMaterials = allMaterials.filter((m) => !attachedIds.has(m.id));

  return (
    <>
      {/* Delivery Stats */}
      {emails.length > 0 && (
        <EmailDeliveryStats
          stats={deliveryStats}
          activeFilter={sentStatusFilter}
          onFilterByStatus={handleDeliveryStatsFilter}
        />
      )}

      {/* Sub-toggle: Sent / Received / Scheduled */}
      <div className="admin-email-subtabs">
        <button
          className={`admin-email-subtab ${emailSubTab === 'sent' ? 'admin-email-subtab-active' : ''}`}
          onClick={() => setEmailSubTab('sent')}
        >
          Sent{emails.length > 0 && ` (${emails.length})`}
        </button>
        <button
          className={`admin-email-subtab ${emailSubTab === 'received' ? 'admin-email-subtab-active' : ''}`}
          onClick={() => setEmailSubTab('received')}
        >
          Received{receivedTotal > 0 && ` (${receivedTotal})`}
          {unreadCount > 0 && <span className="email-unread-badge">{unreadCount}</span>}
        </button>
        <button
          className={`admin-email-subtab ${emailSubTab === 'scheduled' ? 'admin-email-subtab-active' : ''}`}
          onClick={() => setEmailSubTab('scheduled')}
        >
          Scheduled
        </button>
      </div>

      {/* SENT sub-tab */}
      {emailSubTab === 'sent' && (
        <div className="admin-email-tab-content" key="sent">
          <div className="admin-email-actions">
            <button
              onClick={() => {
                setShowCompose(!showCompose);
                setComposeResult(null);
              }}
              className="admin-compose-btn"
            >
              {showCompose ? 'Cancel' : 'Compose Email'}
            </button>
            <button
              onClick={() => {
                setShowTemplatePreview(!showTemplatePreview);
                if (!previewTemplateName && EMAIL_TEMPLATES.length > 0) {
                  setPreviewTemplateName(EMAIL_TEMPLATES[0].label);
                }
              }}
              className="admin-refresh-btn"
            >
              {showTemplatePreview ? 'Hide Templates' : 'Preview Templates'}
            </button>
            <button onClick={fetchEmails} className="admin-refresh-btn" disabled={emailsLoading}>
              {emailsLoading ? (
                <>
                  <span className="admin-btn-spinner admin-btn-spinner-dark" />
                  Loading&hellip;
                </>
              ) : (
                'Refresh'
              )}
            </button>
            {lastFetched && <span className="admin-last-updated">{lastUpdatedText(lastFetched)}</span>}
          </div>

          {/* Template preview panel */}
          {showTemplatePreview && (
            <div className="admin-compose admin-compose-animate" style={{ marginBottom: 16 }}>
              <div className="admin-compose-field">
                <label>Select Template to Preview</label>
                <select
                  value={previewTemplateName}
                  onChange={(e) => setPreviewTemplateName(e.target.value)}
                  className="admin-select"
                >
                  {EMAIL_TEMPLATES.map((t) => (
                    <option key={t.label} value={t.label}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              {templatePreviewHtml && (
                <div style={{ marginTop: 12 }}>
                  <iframe
                    srcDoc={templatePreviewHtml}
                    title="Template preview"
                    className="admin-compose-preview-iframe"
                    style={{ width: '100%', height: 400, border: '1px solid rgba(0,0,0,0.1)', borderRadius: 8 }}
                    sandbox="allow-same-origin"
                  />
                  <button
                    type="button"
                    className="admin-send-btn"
                    style={{ marginTop: 8 }}
                    onClick={() => {
                      const t = EMAIL_TEMPLATES.find((tpl) => tpl.label === previewTemplateName);
                      if (t) {
                        setComposeSubject(t.subject);
                        setComposeBody(t.body);
                        setSelectedTemplate(t.label);
                        setShowCompose(true);
                        setShowTemplatePreview(false);
                      }
                    }}
                  >
                    Use This Template
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Compose backdrop */}
          {showCompose && (
            <div
              className="admin-compose-backdrop"
              onClick={() => {
                setShowCompose(false);
                setComposeResult(null);
              }}
            />
          )}

          {showCompose && (
            <div className="admin-compose">
              <h3 className="admin-compose-heading">
                Compose Message
                {draftRestored && (
                  <span className="email-draft-indicator">
                    Draft restored
                    <button
                      type="button"
                      className="email-draft-discard"
                      onClick={() => {
                        resetComposeForm();
                        setShowCompose(false);
                      }}
                    >
                      Discard
                    </button>
                  </span>
                )}
              </h3>
              <div className="admin-compose-split">
                {/* Left pane: form */}
                <div>
                  <form
                    onSubmit={handleSendEmail}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !composeSending) {
                        e.preventDefault();
                        handleSendEmail(e as unknown as React.FormEvent);
                      }
                    }}
                  >
                    {/* Template + AI Draft row */}
                    <div className="admin-compose-field">
                      <label>Template</label>
                      <div className="admin-compose-template-row">
                        <select
                          value={selectedTemplate}
                          onChange={(e) => handleTemplateChange(e.target.value)}
                          className="admin-select"
                          style={{ flex: 1 }}
                        >
                          <option value="">Start from scratch</option>
                          {EMAIL_TEMPLATES.map((t) => (
                            <option key={t.label} value={t.label}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="admin-ai-draft-btn"
                          onClick={() => setShowDraftInput(!showDraftInput)}
                        >
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                            <path
                              d="M8 1L6 6l-5 .7 3.6 3.5-.9 5L8 13l4.3 2.2-.9-5L15 6.7 10 6 8 1z"
                              stroke="currentColor"
                              strokeWidth="1.2"
                              strokeLinejoin="round"
                            />
                          </svg>
                          Draft with AI
                        </button>
                      </div>
                    </div>

                    {/* AI Draft input */}
                    {showDraftInput && (
                      <div className="admin-compose-field admin-ai-draft-field">
                        <label>Describe what this email should say&hellip;</label>
                        <div className="admin-ai-draft-row">
                          <input
                            type="text"
                            value={draftBrief}
                            onChange={(e) => setDraftBrief(e.target.value)}
                            placeholder="e.g. Remind students about next week's class and what to bring"
                            className="admin-compose-input"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleDraftWithAI();
                              }
                            }}
                          />
                          <button
                            type="button"
                            className="admin-send-btn"
                            style={{ whiteSpace: 'nowrap' }}
                            onClick={handleDraftWithAI}
                            disabled={draftLoading || !draftBrief.trim()}
                          >
                            {draftLoading ? (
                              <>
                                <span className="admin-btn-spinner" />
                                Drafting&hellip;
                              </>
                            ) : (
                              'Generate'
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="admin-compose-field">
                      <label>To</label>
                      <EmailRecipientInput
                        recipients={composeRecipients}
                        onChange={setComposeRecipients}
                        enrollments={enrollments}
                        leads={leads}
                      />
                    </div>
                    <div className="admin-compose-field">
                      <label>Subject</label>
                      <input
                        type="text"
                        value={composeSubject}
                        onChange={(e) => setComposeSubject(e.target.value)}
                        placeholder="Subject line"
                        className="admin-compose-input"
                        required
                      />
                    </div>
                    <div className="admin-compose-field">
                      <label>Body (plain text, wrapped in branded template)</label>
                      <textarea
                        value={composeBody}
                        onChange={(e) => setComposeBody(e.target.value)}
                        placeholder="Write your email here&#x2026;"
                        className="admin-compose-textarea"
                        rows={8}
                        required
                      />
                      <div className="admin-merge-tags">
                        <span className="admin-merge-tags-label">Merge tags:</span>
                        {['{{firstName}}', '{{courseName}}', '{{email}}'].map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            className="admin-merge-tag-btn"
                            onClick={() => setComposeBody((prev) => prev + tag)}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Attachments section */}
                    <div className="admin-compose-field">
                      <label>Attachments</label>
                      <div className="admin-material-picker" ref={pickerRef}>
                        {/* Existing attachment tags */}
                        {attachments.length > 0 && (
                          <div className="admin-material-picker-tags">
                            {attachments.map((a) => (
                              <span key={a.id} className="admin-material-picker-tag">
                                {a.filename}
                                <button
                                  type="button"
                                  onClick={() => setAttachments((prev) => prev.filter((m) => m.id !== a.id))}
                                  className="admin-material-picker-tag-remove"
                                >
                                  &times;
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                        <button
                          type="button"
                          className="admin-compose-btn admin-action-btn-sm"
                          onClick={handleTogglePicker}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ marginRight: 4 }}>
                            <path
                              d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          {showMaterialPicker ? 'Hide Materials' : 'Attach Material'}
                        </button>

                        {/* Material tray (horizontal scroll cards) */}
                        {showMaterialPicker && (
                          <div className="admin-material-tray-scroll">
                            {materialsLoading ? (
                              <div className="admin-material-picker-empty">Loading materials&hellip;</div>
                            ) : unattachedMaterials.length === 0 ? (
                              <div className="admin-material-picker-empty">
                                {allMaterials.length === 0 ? 'No materials uploaded yet' : 'All materials attached'}
                              </div>
                            ) : (
                              unattachedMaterials.map((m) => (
                                <button
                                  key={m.id}
                                  type="button"
                                  className="admin-material-card"
                                  onClick={() => handleAttachMaterial(m)}
                                >
                                  <div className="admin-material-card-icon">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                                      <path
                                        d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"
                                        stroke="currentColor"
                                        strokeWidth="1.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      />
                                      <polyline
                                        points="14,2 14,8 20,8"
                                        stroke="currentColor"
                                        strokeWidth="1.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      />
                                    </svg>
                                  </div>
                                  <div className="admin-material-card-name">{m.filename}</div>
                                  <div className="admin-material-card-meta">
                                    {m.category} &middot; {formatFileSize(m.size)}
                                  </div>
                                </button>
                              ))
                            )}
                            <button
                              type="button"
                              className="admin-material-card"
                              onClick={fetchMaterials}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'var(--text-secondary)',
                                fontSize: '0.78rem',
                              }}
                            >
                              Refresh list
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Send mode toggle */}
                    <div className="admin-compose-field">
                      <label>Delivery</label>
                      <div className="admin-schedule-toggle">
                        <button
                          type="button"
                          className={`admin-schedule-toggle-btn ${sendMode === 'now' ? 'admin-schedule-toggle-active' : ''}`}
                          onClick={() => setSendMode('now')}
                        >
                          Send Now
                        </button>
                        <button
                          type="button"
                          className={`admin-schedule-toggle-btn ${sendMode === 'schedule' ? 'admin-schedule-toggle-active' : ''}`}
                          onClick={() => setSendMode('schedule')}
                        >
                          Schedule
                        </button>
                      </div>
                      {sendMode === 'schedule' && (
                        <input
                          type="datetime-local"
                          className="admin-compose-input admin-schedule-picker"
                          value={scheduleDateTime}
                          onChange={(e) => setScheduleDateTime(e.target.value)}
                          min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}
                          style={{ marginTop: 8, maxWidth: 280 }}
                        />
                      )}
                    </div>

                    <div className="admin-compose-actions">
                      <button
                        type="submit"
                        className={`admin-send-btn${composeSending ? ' admin-send-btn-sending' : ''}${sendSuccess ? ' admin-send-btn-success' : ''}`}
                        disabled={composeSending}
                      >
                        {composeSending ? (
                          sendMode === 'schedule' ? (
                            <>
                              <span className="admin-btn-spinner" />
                              Scheduling&hellip;
                            </>
                          ) : (
                            <>
                              <span className="admin-btn-spinner" />
                              Sending&hellip;
                            </>
                          )
                        ) : sendMode === 'schedule' ? (
                          'Schedule Email'
                        ) : attachments.length > 0 ? (
                          `Send Email (${attachments.length} attachment${attachments.length > 1 ? 's' : ''})`
                        ) : (
                          'Send Email'
                        )}
                      </button>
                      {composeResult && (
                        <span
                          className={`admin-compose-result ${composeResult.ok ? 'admin-compose-success' : 'admin-compose-error'}`}
                        >
                          {composeResult.msg}
                        </span>
                      )}
                      {!composeSending && !composeResult && (
                        <span className="admin-compose-shortcut-hint">
                          {navigator.platform?.includes('Mac') ? '\u2318' : 'Ctrl'}+Enter
                        </span>
                      )}
                    </div>
                  </form>
                </div>

                {/* Right pane: live preview */}
                <div className="admin-compose-preview">
                  <span className="admin-compose-preview-label">Live Preview</span>
                  {previewHtml ? (
                    <iframe
                      srcDoc={previewHtml}
                      title="Email preview"
                      className="admin-compose-preview-iframe"
                      sandbox="allow-same-origin"
                    />
                  ) : (
                    <div className="admin-compose-preview-placeholder">Start typing to see a live preview&hellip;</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {emailsError && <div className="admin-email-error">{emailsError}</div>}

          {/* Search and filter bar for sent emails */}
          {emails.length > 0 && (
            <div className="admin-email-filter-bar">
              <input
                type="text"
                className="admin-email-search"
                placeholder="Search by recipient, subject&hellip;"
                value={sentSearch}
                onChange={(e) => setSentSearch(e.target.value)}
              />
              <select
                className="admin-select admin-email-status-filter"
                value={sentStatusFilter}
                onChange={(e) => setSentStatusFilter(e.target.value)}
              >
                {sentStatuses.map((s) => (
                  <option key={s} value={s}>
                    {s === 'all' ? 'All statuses' : s.charAt(0).toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
              <span className="admin-result-count">
                {filteredSentEmails.length} of {emails.length}
              </span>
            </div>
          )}

          {/* Desktop split: thread list + detail pane */}
          <div className="admin-email-desktop-split">
            {/* Thread list (replaces table) */}
            <div className="admin-thread-list">
              {/* Sort bar */}
              <div className="admin-thread-sort-bar">
                <button className="admin-thread-sort-btn" onClick={() => handleSentSort('to')}>
                  To{sortArrow(sentSortKey === 'to', sentSortDir)}
                </button>
                <button className="admin-thread-sort-btn" onClick={() => handleSentSort('subject')}>
                  Subject{sortArrow(sentSortKey === 'subject', sentSortDir)}
                </button>
                <button className="admin-thread-sort-btn" onClick={() => handleSentSort('status')}>
                  Status{sortArrow(sentSortKey === 'status', sentSortDir)}
                </button>
                <button
                  className="admin-thread-sort-btn"
                  style={{ marginLeft: 'auto' }}
                  onClick={() => handleSentSort('date')}
                >
                  Date{sortArrow(sentSortKey === 'date', sentSortDir)}
                </button>
              </div>

              {/* Thread items */}
              {emailsLoading && emails.length === 0 ? (
                <div className="admin-empty">
                  <SkeletonTable rows={4} cols={4} />
                </div>
              ) : filteredSentEmails.length === 0 ? (
                <div className="admin-empty-state-calm">
                  <div className="admin-empty-state-calm-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <polyline
                        points="22,6 12,13 2,6"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <p className="admin-empty-state-calm-title">
                    {sentSearch || sentStatusFilter !== 'all' ? 'No matching emails' : 'Your outbox is clear'}
                  </p>
                  <p className="admin-empty-state-calm-sub">
                    {sentSearch || sentStatusFilter !== 'all'
                      ? 'Try adjusting your search or filters.'
                      : 'Compose your first email to get started.'}
                  </p>
                  {!sentSearch && sentStatusFilter === 'all' && (
                    <button
                      className="admin-empty-state-calm-cta"
                      onClick={() => {
                        setShowCompose(true);
                        setComposeResult(null);
                      }}
                    >
                      Compose Email
                    </button>
                  )}
                </div>
              ) : (
                filteredSentEmails.map((em) => (
                  <div
                    key={em.id}
                    className={`admin-thread-item${selectedEmail?.id === em.id ? ' admin-thread-item-selected' : ''}`}
                    onClick={() => openEmailDetail(em.id)}
                    onKeyDown={(ev) => {
                      if (ev.key === 'Enter' || ev.key === ' ') {
                        ev.preventDefault();
                        openEmailDetail(em.id);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`View email: ${em.subject || '(no subject)'}`}
                  >
                    <div className="admin-thread-line1">
                      <span className="admin-thread-recipient">{Array.isArray(em.to) ? em.to.join(', ') : em.to}</span>
                      <span className="admin-thread-date" title={fullDate(em.created_at)}>
                        {relativeTime(em.created_at)}
                      </span>
                    </div>
                    <div className="admin-thread-line2">
                      <span className="admin-thread-subject">{em.subject || '(no subject)'}</span>
                      <span
                        className={`admin-status-pill admin-status-pill-${(em.last_event || 'queued').toLowerCase()}`}
                      >
                        {em.last_event || 'queued'}
                        <StatusIcon status={em.last_event || 'queued'} />
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop detail pane (>=1200px) */}
            <div className="admin-email-detail-pane">
              {selectedEmail ? (
                <AdminEmailModal
                  email={selectedEmail}
                  loading={emailDetailLoading}
                  onClose={() => {
                    setSelectedEmail(null);
                    setEmailDetailLoading(false);
                  }}
                  onReply={handleReply}
                  onForward={handleForward}
                  inline
                />
              ) : emailDetailLoading ? (
                <div className="admin-email-detail-placeholder">Loading email&hellip;</div>
              ) : (
                <div className="admin-email-detail-placeholder">Select an email to preview</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* RECEIVED sub-tab */}
      {emailSubTab === 'received' && (
        <div className="admin-email-tab-content" key="received">
          <div className="admin-email-actions">
            <button onClick={fetchReceivedEmails} className="admin-refresh-btn" disabled={receivedLoading}>
              {receivedLoading ? (
                <>
                  <span className="admin-btn-spinner admin-btn-spinner-dark" />
                  Loading&hellip;
                </>
              ) : (
                'Refresh'
              )}
            </button>
            {receivedEmails.length > 0 && (
              <button
                className="admin-refresh-btn"
                aria-pressed={selectMode}
                onClick={() => {
                  setSelectMode((m) => !m);
                  setSelectedIds(new Set());
                }}
              >
                {selectMode ? 'Done' : 'Select'}
              </button>
            )}
            {receivedLastFetched && <span className="admin-last-updated">{lastUpdatedText(receivedLastFetched)}</span>}
          </div>

          {selectMode && (
            <div className="admin-email-select-bar" role="toolbar" aria-label="Selected emails">
              <label className="admin-email-select-all">
                <input
                  type="checkbox"
                  checked={
                    filteredReceivedEmails.length > 0 && filteredReceivedEmails.every((e) => selectedIds.has(e.id))
                  }
                  onChange={(ev) =>
                    setSelectedIds(ev.target.checked ? new Set(filteredReceivedEmails.map((e) => e.id)) : new Set())
                  }
                />
                Select all shown
              </label>
              <span className="admin-result-count">{selectedIds.size} selected</span>
              <button
                className="admin-refresh-btn"
                disabled={selectedIds.size === 0 || moving}
                onClick={() => setPendingMove({ ids: [...selectedIds], action: 'archive' })}
              >
                Archive{selectedIds.size > 0 && ` (${selectedIds.size})`}
              </button>
              <button
                className="admin-refresh-btn admin-email-delete-btn"
                disabled={selectedIds.size === 0 || moving}
                onClick={() => setPendingMove({ ids: [...selectedIds], action: 'trash' })}
              >
                Delete{selectedIds.size > 0 && ` (${selectedIds.size})`}
              </button>
            </div>
          )}

          {receivedError && (
            <div className="admin-email-error">
              {receivedError}
              <button
                className="admin-refresh-btn admin-action-btn-sm"
                style={{ marginLeft: 12 }}
                onClick={() => {
                  setReceivedError('');
                  fetchReceivedEmails();
                }}
              >
                Try again
              </button>
            </div>
          )}

          {/* Search bar for received emails */}
          {receivedEmails.length > 0 && (
            <div className="admin-email-filter-bar">
              <input
                type="text"
                className="admin-email-search"
                placeholder="Search by sender, subject&hellip;"
                value={receivedSearch}
                onChange={(e) => setReceivedSearch(e.target.value)}
              />
              <span className="admin-result-count">
                {filteredReceivedEmails.length} of {receivedTotal || receivedEmails.length}
              </span>
            </div>
          )}

          {/* Desktop split: thread list + detail pane */}
          <div className="admin-email-desktop-split">
            <div className="admin-thread-list">
              {/* Sort bar */}
              <div className="admin-thread-sort-bar">
                <button className="admin-thread-sort-btn" onClick={() => handleReceivedSort('from')}>
                  From{sortArrow(receivedSortKey === 'from', receivedSortDir)}
                </button>
                <button className="admin-thread-sort-btn" onClick={() => handleReceivedSort('subject')}>
                  Subject{sortArrow(receivedSortKey === 'subject', receivedSortDir)}
                </button>
                <button
                  className="admin-thread-sort-btn"
                  style={{ marginLeft: 'auto' }}
                  onClick={() => handleReceivedSort('date')}
                >
                  Date{sortArrow(receivedSortKey === 'date', receivedSortDir)}
                </button>
              </div>

              {/* Thread items */}
              {receivedLoading && receivedEmails.length === 0 ? (
                <div className="admin-empty">
                  <SkeletonTable rows={4} cols={4} />
                </div>
              ) : filteredReceivedEmails.length === 0 ? (
                <div className="admin-empty-state-calm">
                  <div className="admin-empty-state-calm-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <polyline
                        points="22,6 12,13 2,6"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <p className="admin-empty-state-calm-title">
                    {receivedSearch ? 'No matching emails' : 'No received emails'}
                  </p>
                  <p className="admin-empty-state-calm-sub">
                    {receivedSearch
                      ? 'Try adjusting your search.'
                      : 'Emails sent to your course address will appear here.'}
                  </p>
                </div>
              ) : (
                filteredReceivedEmails.map((em) => {
                  const isUnread = isUnreadEmail(em);
                  const label = `email from ${em.from}: ${em.subject || '(no subject)'}`;
                  if (selectMode)
                    return (
                      <label
                        key={em.id}
                        className={`admin-thread-item admin-thread-item-selectable${selectedIds.has(em.id) ? ' admin-thread-item-selected' : ''}`}
                      >
                        <input
                          type="checkbox"
                          className="admin-thread-check"
                          checked={selectedIds.has(em.id)}
                          onChange={() => toggleSelected(em.id)}
                          aria-label={`Select ${label}`}
                        />
                        <span className="admin-thread-select-body">
                          <span className="admin-thread-line1">
                            <span className="admin-thread-recipient">{em.from}</span>
                            <span className="admin-thread-date" title={fullDate(em.created_at)}>
                              {relativeTime(em.created_at)}
                            </span>
                          </span>
                          <span className="admin-thread-line2">
                            <span className="admin-thread-subject">{em.subject || '(no subject)'}</span>
                          </span>
                        </span>
                      </label>
                    );
                  return (
                    <div
                      key={em.id}
                      className={`admin-thread-item${selectedEmail?.id === em.id ? ' admin-thread-item-selected' : ''}${isUnread ? ' admin-thread-item-unread' : ''}`}
                      onClick={() => openReceivedEmailDetail(em.id)}
                      onKeyDown={(ev) => {
                        if (ev.key === 'Enter' || ev.key === ' ') {
                          ev.preventDefault();
                          openReceivedEmailDetail(em.id);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-label={`${isUnread ? 'Unread. ' : ''}View ${label}`}
                    >
                      <div className="admin-thread-line1">
                        <span className="admin-thread-recipient">
                          {isUnread && <span className="email-unread-dot" />}
                          {em.from}
                        </span>
                        <span className="admin-thread-date" title={fullDate(em.created_at)}>
                          {relativeTime(em.created_at)}
                        </span>
                      </div>
                      <div className="admin-thread-line2">
                        <span className="admin-thread-subject">{em.subject || '(no subject)'}</span>
                        {em.attachments && em.attachments.length > 0 && (
                          <span className="admin-thread-attachment-count">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                              <path
                                d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            {em.attachments.length}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              {receivedHasMore && (
                <button
                  className="admin-refresh-btn admin-thread-load-more"
                  onClick={loadMoreReceived}
                  disabled={receivedLoadingMore}
                >
                  {receivedLoadingMore
                    ? 'Loading…'
                    : `Load older emails (${receivedEmails.length} of ${receivedTotal} shown)`}
                </button>
              )}
            </div>

            {/* Desktop detail pane for received (>=1200px) */}
            <div className="admin-email-detail-pane">
              {selectedEmail ? (
                <AdminEmailModal
                  email={selectedEmail}
                  loading={emailDetailLoading}
                  onClose={() => {
                    setSelectedEmail(null);
                    setEmailDetailLoading(false);
                  }}
                  onReply={handleReply}
                  onForward={handleForward}
                  onArchive={(em) => setPendingMove({ ids: [em.id], action: 'archive' })}
                  onDelete={(em) => setPendingMove({ ids: [em.id], action: 'trash' })}
                  inline
                />
              ) : emailDetailLoading ? (
                <div className="admin-email-detail-placeholder">Loading email&hellip;</div>
              ) : (
                <div className="admin-email-detail-placeholder">Select an email to preview</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SCHEDULED sub-tab */}
      {emailSubTab === 'scheduled' && (
        <div className="admin-email-tab-content" key="scheduled">
          <AdminScheduledEmailsPanel onRefreshSent={fetchEmails} />
        </div>
      )}

      {/* Email detail modal (mobile / <1200px) */}
      <AdminEmailModal
        email={selectedEmail}
        loading={emailDetailLoading}
        onClose={() => {
          setSelectedEmail(null);
          setEmailDetailLoading(false);
        }}
        onReply={handleReply}
        onForward={handleForward}
        {...(emailSubTab === 'received'
          ? {
              onArchive: (em: EmailDetail) => setPendingMove({ ids: [em.id], action: 'archive' }),
              onDelete: (em: EmailDetail) => setPendingMove({ ids: [em.id], action: 'trash' }),
            }
          : {})}
        desktopHide
      />

      {pendingMove && (
        <AdminConfirmDialog
          title={pendingMove.action === 'archive' ? 'Archive emails' : 'Delete emails'}
          message={
            pendingMove.action === 'archive'
              ? `Move ${pendingMove.ids.length} email${pendingMove.ids.length === 1 ? '' : 's'} to the iCloud Archive folder? You can move them back in Mail.`
              : `Move ${pendingMove.ids.length} email${pendingMove.ids.length === 1 ? '' : 's'} to iCloud Trash? They stay in Trash until it is emptied.`
          }
          confirmLabel={pendingMove.action === 'archive' ? 'Archive' : 'Delete'}
          confirmVariant={pendingMove.action === 'archive' ? 'primary' : 'danger'}
          loading={moving}
          onConfirm={() => doMove(pendingMove.ids, pendingMove.action)}
          onCancel={() => setPendingMove(null)}
        />
      )}

      {/* Mass send confirmation dialog */}
      {showSendConfirm && (
        <AdminConfirmDialog
          title="Send to Multiple Recipients"
          message={`You're about to send this email to ${composeRecipients.length} recipients. Continue?`}
          confirmLabel="Send Email"
          confirmVariant="primary"
          loading={composeSending}
          onConfirm={() => {
            setShowSendConfirm(false);
            doSendEmail();
          }}
          onCancel={() => setShowSendConfirm(false)}
        />
      )}
    </>
  );
}
