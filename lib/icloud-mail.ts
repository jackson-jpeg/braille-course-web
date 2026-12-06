import { ImapFlow } from 'imapflow';
import type { ParsedMail } from 'mailparser';

// Dynamic import avoids overload resolution issues with simpleParser types
async function parseEmail(source: Buffer): Promise<ParsedMail> {
  const { simpleParser } = await import('mailparser');
  return simpleParser(source, {}) as Promise<ParsedMail>;
}

interface AddressObj {
  name?: string;
  address?: string;
}

function createClient() {
  return new ImapFlow({
    host: 'imap.mail.me.com',
    port: 993,
    secure: true,
    auth: {
      user: process.env.ICLOUD_EMAIL!,
      pass: process.env.ICLOUD_APP_PASSWORD!,
    },
    logger: {
      debug: () => {},
      info: (obj: unknown) => console.log('[IMAP]', JSON.stringify(obj)),
      warn: (obj: unknown) => console.warn('[IMAP]', JSON.stringify(obj)),
      error: (obj: unknown) => console.error('[IMAP]', JSON.stringify(obj)),
    },
  });
}

function fmtAddr(a: AddressObj | undefined): string {
  if (!a) return '';
  if (a.name) return `${a.name} <${a.address}>`;
  return a.address || '';
}

export interface ImapEmail {
  id: string;
  from: string;
  to: string | string[];
  subject: string;
  created_at: string;
  /** iCloud's own read state (the \\Seen flag), the same on every device. */
  seen?: boolean;
  attachments?: { filename: string; content_type: string; size?: number }[];
}

/** A search result with the threading headers Sync Inbox uses to skip replies. */
export interface ImapThreadEmail extends ImapEmail {
  inReplyTo: string | null;
  references: string | null;
}

export interface ImapEmailDetail extends ImapEmail {
  html: string;
  text: string;
}

export interface ReceivedPage {
  emails: ImapEmail[];
  /** Messages in the inbox in all. */
  total: number;
  /** True when older messages exist beyond this page (ask again with offset + emails.length). */
  hasMore: boolean;
}

/**
 * One page of the inbox, newest first: `offset` messages are skipped from the newest end, then up to `limit` are
 * returned. Read-only (EXAMINE), so listing never marks mail as read.
 */
export async function listReceivedEmails(limit = 50, offset = 0): Promise<ReceivedPage> {
  if (!process.env.ICLOUD_EMAIL || !process.env.ICLOUD_APP_PASSWORD) {
    throw new Error('Missing ICLOUD_EMAIL or ICLOUD_APP_PASSWORD env vars');
  }
  const client = createClient();
  const emails: ImapEmail[] = [];
  let total = 0;
  let startSeq = 1;

  try {
    await client.connect();
    const lock = await client.getMailboxLock('INBOX', { readOnly: true });

    try {
      const mailbox = client.mailbox;
      total = mailbox ? mailbox.exists : 0;
      const endSeq = total - offset;
      if (endSeq < 1) return { emails: [], total, hasMore: false };
      startSeq = Math.max(1, endSeq - limit + 1);

      for await (const msg of client.fetch(`${startSeq}:${endSeq}`, {
        uid: true,
        envelope: true,
        flags: true,
        bodyStructure: true,
      })) {
        const env = msg.envelope;
        if (!env) continue;

        const fromArr = (env.from || []) as AddressObj[];
        const toArr = (env.to || []) as AddressObj[];

        const from = fmtAddr(fromArr[0]);
        const to = toArr.map((t) => fmtAddr(t)).filter(Boolean);

        const attachments: { filename: string; content_type: string; size?: number }[] = [];
        if (msg.bodyStructure) {
          walkStructure(msg.bodyStructure, attachments);
        }

        emails.push({
          id: String(msg.uid),
          from,
          to: to.length === 1 ? to[0] : to,
          subject: env.subject || '',
          created_at: env.date?.toISOString() || new Date().toISOString(),
          seen: !!msg.flags?.has('\\Seen'),
          ...(attachments.length > 0 ? { attachments } : {}),
        });
      }
    } finally {
      lock.release();
    }
  } finally {
    await client.logout();
  }

  emails.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return { emails, total, hasMore: startSeq > 1 };
}

export type MoveAction = 'trash' | 'archive';

export interface MoveResult {
  moved: string[];
  skipped: { id: string; reason: string }[];
  /** The folder the messages went to, as the server names it. */
  folder: string;
}

/** Made on first Archive when the account has no archive folder (iCloud Mail shows it under its own name). */
export const ARCHIVE_FOLDER = 'Archive';

/** The special-use flag that marks each destination folder (RFC 6154). */
const SPECIAL_USE: Record<MoveAction, string> = { trash: '\\Trash', archive: '\\Archive' };

/** Find the account's Trash or Archive folder by its special-use flag, then by its usual name. */
export function pickFolder(
  folders: { path: string; specialUse?: string; name?: string }[],
  action: MoveAction,
): string | null {
  const flagged = folders.find((f) => f.specialUse === SPECIAL_USE[action]);
  if (flagged) return flagged.path;
  const names = action === 'trash' ? ['Deleted Messages', 'Trash'] : ['Archive', 'Archives'];
  return folders.find((f) => names.includes(f.name ?? f.path))?.path ?? null;
}

/**
 * Move inbox messages (by UID) to Trash or Archive. Only a move: the messages stay in that folder
 * until someone empties it. With `onlyFrom`, each message's sender is checked first and any other sender is
 * skipped. UIDs no longer in the inbox are skipped too.
 */
export async function moveReceivedEmails(ids: string[], action: MoveAction, onlyFrom?: string): Promise<MoveResult> {
  if (!process.env.ICLOUD_EMAIL || !process.env.ICLOUD_APP_PASSWORD) {
    throw new Error('Missing ICLOUD_EMAIL or ICLOUD_APP_PASSWORD env vars');
  }
  const client = createClient();
  const moved: string[] = [];
  const skipped: { id: string; reason: string }[] = [];

  try {
    await client.connect();
    const folders = await client.list();
    let folder = pickFolder(folders, action);
    if (!folder && action === 'archive') {
      // This iCloud account has no Archive folder (none flagged \Archive, none named so): make one, once.
      await client.mailboxCreate(ARCHIVE_FOLDER);
      folder = ARCHIVE_FOLDER;
    }
    if (!folder) {
      const names = folders.map((f) => f.path).join(', ');
      throw new Error(`No Trash folder in this mailbox (folders: ${names})`);
    }

    const lock = await client.getMailboxLock('INBOX');
    try {
      const want = onlyFrom?.trim().toLowerCase();
      const found = new Map<string, string>();
      for await (const msg of client.fetch(ids.join(','), { uid: true, envelope: true }, { uid: true })) {
        found.set(String(msg.uid), ((msg.envelope?.from?.[0] as AddressObj | undefined)?.address || '').toLowerCase());
      }
      const ok: string[] = [];
      for (const id of ids) {
        const from = found.get(id);
        if (from === undefined) skipped.push({ id, reason: 'not in the inbox' });
        else if (want && from !== want) skipped.push({ id, reason: `from ${from}` });
        else ok.push(id);
      }
      if (ok.length > 0) {
        const res = await client.messageMove(ok.join(','), folder, { uid: true });
        if (!res) throw new Error(`Move to ${folder} failed`);
        moved.push(...ok);
      }
    } finally {
      lock.release();
    }
    return { moved, skipped, folder };
  } finally {
    await client.logout();
  }
}

interface BodyStructureNode {
  disposition?: string;
  parameters?: { name?: string };
  dispositionParameters?: { filename?: string };
  type?: string;
  subtype?: string;
  size?: number;
  childNodes?: BodyStructureNode[];
}

function walkStructure(node: BodyStructureNode, out: { filename: string; content_type: string; size?: number }[]) {
  if (node.disposition === 'attachment' || (node.disposition === 'inline' && node.parameters?.name)) {
    out.push({
      filename: node.parameters?.name || node.dispositionParameters?.filename || 'attachment',
      content_type: node.type ? `${node.type}/${node.subtype || 'octet-stream'}` : 'application/octet-stream',
      size: node.size,
    });
  }
  if (node.childNodes) {
    for (const child of node.childNodes) {
      walkStructure(child, out);
    }
  }
}

/**
 * One message in full. Opening it marks it read in iCloud, on purpose and only that: the body is read without
 * touching flags (EXAMINE), then the \\Seen flag alone is added, so the admin and Mail on her phone agree.
 */
export async function getReceivedEmail(uid: string, markSeen = true): Promise<ImapEmailDetail | null> {
  if (!process.env.ICLOUD_EMAIL || !process.env.ICLOUD_APP_PASSWORD) {
    throw new Error('Missing ICLOUD_EMAIL or ICLOUD_APP_PASSWORD env vars');
  }
  const client = createClient();

  try {
    await client.connect();
    let result: Awaited<ReturnType<typeof client.fetchOne>>;
    const peek = await client.getMailboxLock('INBOX', { readOnly: true });
    try {
      result = await client.fetchOne(uid, { source: true }, { uid: true });
    } finally {
      peek.release();
    }
    if (!result || !result.source) return null;

    if (markSeen) {
      const lock = await client.getMailboxLock('INBOX');
      try {
        await client.messageFlagsAdd(uid, ['\\Seen'], { uid: true });
      } finally {
        lock.release();
      }
    }

    {
      const parsed = await parseEmail(result.source);

      const attachments = (parsed.attachments || []).map((a) => ({
        filename: a.filename || 'attachment',
        content_type: a.contentType || 'application/octet-stream',
        size: a.size,
      }));

      // Extract addresses from parsed mail
      const fromList = parsed.from?.value || [];
      const toList = parsed.to ? (Array.isArray(parsed.to) ? parsed.to : [parsed.to]).flatMap((a) => a.value) : [];

      return {
        id: uid,
        from: fmtAddr(fromList[0]),
        to: toList.map((t) => fmtAddr(t)),
        subject: parsed.subject || '',
        created_at: parsed.date?.toISOString() || new Date().toISOString(),
        html: parsed.html || '',
        text: parsed.text || '',
        seen: true,
        ...(attachments.length > 0 ? { attachments } : {}),
      };
    }
  } finally {
    await client.logout();
  }
}

export async function searchEmailsBySubject(query: string): Promise<ImapThreadEmail[]> {
  if (!process.env.ICLOUD_EMAIL || !process.env.ICLOUD_APP_PASSWORD) {
    throw new Error('Missing ICLOUD_EMAIL or ICLOUD_APP_PASSWORD env vars');
  }
  const client = createClient();
  const emails: ImapThreadEmail[] = [];

  try {
    await client.connect();
    // Read-only (EXAMINE): searching for leads must never mark Delaney's mail as read.
    const lock = await client.getMailboxLock('INBOX', { readOnly: true });

    try {
      const uids = await client.search({ subject: query }, { uid: true });
      if (!uids || uids.length === 0) return [];

      for await (const msg of client.fetch(
        uids as number[],
        {
          uid: true,
          envelope: true,
          headers: ['references'],
        },
        { uid: true },
      )) {
        const env = msg.envelope;
        if (!env) continue;

        const fromArr = (env.from || []) as AddressObj[];
        const toArr = (env.to || []) as AddressObj[];

        emails.push({
          id: String(msg.uid),
          from: fmtAddr(fromArr[0]),
          to: toArr.map((t) => t.address || ''),
          subject: env.subject || '',
          created_at: env.date?.toISOString() || new Date().toISOString(),
          inReplyTo: env.inReplyTo || null,
          references: msg.headers
            ? msg.headers
                .toString()
                .replace(/^references:\s*/i, '')
                .trim() || null
            : null,
        });
      }
    } finally {
      lock.release();
    }
  } finally {
    await client.logout();
  }

  return emails;
}
