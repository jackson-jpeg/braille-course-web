import { NextRequest, NextResponse } from 'next/server';
import { listReceivedEmails } from '@/lib/icloud-mail';
import { isAuthorized } from '@/lib/admin-auth';

export const maxDuration = 60;

/* ── GET /api/admin/emails/received?limit=&offset=  ── one page of the iCloud inbox, newest first ── */
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const num = (name: string, fallback: number, max: number) => {
      const n = Number(req.nextUrl.searchParams.get(name) ?? fallback);
      return Number.isInteger(n) && n >= 0 ? Math.min(n, max) : fallback;
    };
    const limit = Math.max(1, num('limit', 100, 200));
    const offset = num('offset', 0, 100000);
    const page = await listReceivedEmails(limit, offset);

    return NextResponse.json({
      emails: page.emails,
      total: page.total,
      has_more: page.hasMore,
    });
  } catch (err) {
    const e = err as Error & { responseStatus?: string; responseText?: string };
    console.error('IMAP fetch failed:', {
      message: e.message,
      responseStatus: e.responseStatus,
      responseText: e.responseText,
    });
    return NextResponse.json({ error: `Failed to fetch received emails: ${e.message}` }, { status: 500 });
  }
}
