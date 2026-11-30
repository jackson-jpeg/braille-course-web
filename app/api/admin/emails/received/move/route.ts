import { NextRequest, NextResponse } from 'next/server';
import { moveReceivedEmails, type MoveAction } from '@/lib/icloud-mail';
import { isAuthorized } from '@/lib/admin-auth';

export const maxDuration = 60;

const MAX_IDS = 200;

/**
 * POST /api/admin/emails/received/move  { ids: string[], action: 'trash' | 'archive', onlyFrom?: string }
 * Moves inbox messages to iCloud Trash (Delete) or Archive. Never expunges. With onlyFrom, any message from
 * another sender is skipped. Returns { moved, skipped, folder }.
 */
export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { ids?: unknown; action?: unknown; onlyFrom?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const { ids, action, onlyFrom } = body;
  if (action !== 'trash' && action !== 'archive') {
    return NextResponse.json({ error: 'action must be "trash" or "archive"' }, { status: 400 });
  }
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > MAX_IDS) {
    return NextResponse.json({ error: `ids must list 1 to ${MAX_IDS} messages` }, { status: 400 });
  }
  if (!ids.every((id) => typeof id === 'string' && /^[1-9]\d{0,9}$/.test(id))) {
    return NextResponse.json({ error: 'Each id must be a message number' }, { status: 400 });
  }
  if (onlyFrom !== undefined && (typeof onlyFrom !== 'string' || !/^[^\s@]+@[^\s@]+$/.test(onlyFrom))) {
    return NextResponse.json({ error: 'onlyFrom must be an email address' }, { status: 400 });
  }

  try {
    const result = await moveReceivedEmails([...new Set(ids as string[])], action as MoveAction, onlyFrom);
    return NextResponse.json(result);
  } catch (err) {
    console.error('IMAP move failed:', (err as Error).message);
    return NextResponse.json({ error: `Failed to move emails: ${(err as Error).message}` }, { status: 500 });
  }
}
