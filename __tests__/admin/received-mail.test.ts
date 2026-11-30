/**
 * @jest-environment node
 *
 * Received emails (Delaney's iCloud inbox): the list pages through every message (it used to stop at the newest 50
 * and say there were no more), and Archive and Delete MOVE messages to the Archive or Trash folder. Nothing here
 * ever expunges or flags a message deleted. With onlyFrom, a message from anyone else is skipped.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { NextRequest } from 'next/server';

type Msg = { uid: number; from: string; date: Date; seen?: boolean };

const state = {
  inbox: [] as Msg[],
  folders: [] as { path: string; name: string; specialUse?: string }[],
  calls: [] as string[],
  readOnly: [] as boolean[],
};

jest.mock('imapflow', () => ({
  ImapFlow: class {
    mailbox: { exists: number } | null = null;
    async connect() {}
    async logout() {}
    async list() {
      return state.folders;
    }
    async getMailboxLock(_path: string, opts?: { readOnly?: boolean }) {
      state.readOnly.push(!!opts?.readOnly);
      this.mailbox = { exists: state.inbox.length };
      return { release() {} };
    }
    async *fetch(range: string, _q: unknown, opts?: { uid?: boolean }) {
      let msgs: Msg[];
      if (opts?.uid) {
        const want = new Set(range.split(',').map(Number));
        msgs = state.inbox.filter((m) => want.has(m.uid));
      } else {
        const [a, b] = range.split(':').map(Number);
        msgs = state.inbox.slice(a - 1, b); // sequence numbers are 1-based positions, oldest first
      }
      for (const m of msgs)
        yield {
          uid: m.uid,
          flags: new Set(m.seen ? ['\\Seen'] : []),
          envelope: { from: [{ address: m.from }], to: [], subject: `s${m.uid}`, date: m.date },
        };
    }
    async messageMove(range: string, dest: string, opts: { uid?: boolean }) {
      state.calls.push(`move ${range} -> ${dest} uid=${!!opts?.uid}`);
      const ids = new Set(range.split(',').map(Number));
      state.inbox = state.inbox.filter((m) => !ids.has(m.uid));
      return { path: 'INBOX', destination: dest };
    }
    async mailboxCreate(path: string) {
      state.calls.push(`create ${path}`);
      state.folders.push({ path, name: path });
      return { path, created: true };
    }
    async messageDelete() {
      state.calls.push('DELETE');
      return true;
    }
    async fetchOne(uid: string) {
      state.calls.push(`fetchOne ${uid} readOnly=${state.readOnly[state.readOnly.length - 1]}`);
      return { source: Buffer.from(`From: a@b.com\r\nSubject: hi\r\n\r\nbody`) };
    }
    async messageFlagsAdd(range: string, flags: string[], opts: { uid?: boolean }) {
      state.calls.push(`flags ${range} +${flags.join(',')} uid=${!!opts?.uid}`);
      return true;
    }
  },
}));

const ICLOUD = { trash: { path: 'Deleted Messages', name: 'Deleted Messages', specialUse: '\\Trash' } };
const ARCHIVE = { path: 'Archive', name: 'Archive', specialUse: '\\Archive' };

beforeEach(() => {
  process.env.ICLOUD_EMAIL = 'x@example.com';
  process.env.ICLOUD_APP_PASSWORD = 'x';
  state.inbox = Array.from({ length: 102 }, (_, i) => ({
    uid: i + 1,
    from: i % 10 === 0 ? 'other@example.com' : 'sender@example.com',
    date: new Date(Date.UTC(2026, 10, 1, 0, i)),
  }));
  state.folders = [{ path: 'INBOX', name: 'INBOX' }, ICLOUD.trash, ARCHIVE];
  state.calls = [];
  state.readOnly = [];
});

import { getReceivedEmail, listReceivedEmails, moveReceivedEmails, pickFolder } from '@/lib/icloud-mail';

describe('listing pages through the whole inbox', () => {
  test('102 messages: the first page of 50 is the newest and says there is more; later pages reach the oldest', async () => {
    const p1 = await listReceivedEmails(50, 0);
    expect(p1.total).toBe(102);
    expect(p1.hasMore).toBe(true);
    expect(p1.emails.map((e) => e.id)).toEqual(Array.from({ length: 50 }, (_, i) => String(102 - i)));
    const p2 = await listReceivedEmails(50, 50);
    const p3 = await listReceivedEmails(50, 100);
    expect(p3.hasMore).toBe(false);
    const all = [...p1.emails, ...p2.emails, ...p3.emails].map((e) => Number(e.id));
    expect(new Set(all).size).toBe(102);
    expect(Math.min(...all)).toBe(1);
  });

  test('one page of 200 holds all 102, and listing never opens the inbox read-write', async () => {
    const p = await listReceivedEmails(200, 0);
    expect([p.emails.length, p.hasMore]).toEqual([102, false]);
    expect(state.readOnly.every(Boolean)).toBe(true);
  });
});

describe('Archive and Delete move messages; nothing is expunged', () => {
  test('archive with onlyFrom: moves only that sender, skips others and ids not in the inbox', async () => {
    const r = await moveReceivedEmails(['10', '11', '12', '999'], 'archive', 'Sender@Example.com');
    expect(r.folder).toBe('Archive');
    expect(r.moved).toEqual(['10', '12']);
    expect(r.skipped).toEqual([
      { id: '11', reason: 'from other@example.com' },
      { id: '999', reason: 'not in the inbox' },
    ]);
    expect(state.calls).toEqual(['move 10,12 -> Archive uid=true']);
    expect(state.inbox.map((m) => m.uid)).not.toContain(10);
    expect(state.inbox.map((m) => m.uid)).toContain(11);
  });

  test('delete goes to the folder iCloud marks as Trash ("Deleted Messages")', async () => {
    const r = await moveReceivedEmails(['5'], 'trash');
    expect(r).toEqual({ moved: ['5'], skipped: [], folder: 'Deleted Messages' });
    expect(state.calls).toEqual(['move 5 -> Deleted Messages uid=true']);
  });

  test('no Archive folder (the live iCloud account, 2026-11-30): it creates "Archive" once, then moves there', async () => {
    state.folders = [{ path: 'INBOX', name: 'INBOX' }, ICLOUD.trash];
    const r = await moveReceivedEmails(['12'], 'archive');
    expect(r.folder).toBe('Archive');
    expect(state.calls).toEqual(['create Archive', 'move 12 -> Archive uid=true']);
    state.calls = [];
    await moveReceivedEmails(['13'], 'archive');
    expect(state.calls).toEqual(['move 13 -> Archive uid=true']); // found the second time, not made again
  });

  test('an archive folder under another name or flag is used as it is', async () => {
    state.folders = [
      { path: 'INBOX', name: 'INBOX' },
      { path: 'Saved', name: 'Saved', specialUse: '\\Archive' },
    ];
    expect((await moveReceivedEmails(['12'], 'archive')).folder).toBe('Saved');
    expect(state.calls).not.toContain('create Archive');
  });

  test('no Trash folder: it refuses, names the folders it saw, and creates nothing', async () => {
    state.folders = [{ path: 'INBOX', name: 'INBOX' }];
    await expect(moveReceivedEmails(['5'], 'trash')).rejects.toThrow(/No Trash folder.*INBOX/);
    expect(state.calls).toEqual([]);
  });

  test('pickFolder: the special-use flag first, then the usual name', () => {
    expect(pickFolder([{ path: 'Trash', name: 'Trash' }], 'trash')).toBe('Trash');
    expect(pickFolder([{ path: 'X', name: 'X', specialUse: '\\Archive' }, ARCHIVE], 'archive')).toBe('X');
    expect(pickFolder([{ path: 'INBOX', name: 'INBOX' }], 'trash')).toBeNull();
  });

  test('the library never expunges or sets a delete flag; the only flag it ever adds is Seen', () => {
    const src = readFileSync(join(process.cwd(), 'lib/icloud-mail.ts'), 'utf8');
    expect(src).not.toMatch(/messageDelete|expunge|Deleted'/);
    const adds = [...src.matchAll(/messageFlagsAdd\(([^)]*)\)/g)].map((m) => m[1]);
    expect(adds).toEqual(["uid, ['\\\\Seen'], { uid: true }"]);
  });
});

describe('read state comes from iCloud', () => {
  test('the list reports each message as seen or not, from its flags', async () => {
    state.inbox[101].seen = true;
    const p = await listReceivedEmails(2, 0);
    expect(p.emails.map((e) => [e.id, e.seen])).toEqual([
      ['102', true],
      ['101', false],
    ]);
  });

  test('opening a message reads it without touching flags, then adds Seen and nothing else', async () => {
    const e = await getReceivedEmail('7');
    expect(e?.seen).toBe(true);
    expect(state.calls).toEqual(['fetchOne 7 readOnly=true', 'flags 7 +\\Seen uid=true']);
  });
});

describe('the move route', () => {
  const move = jest.fn();
  beforeAll(() => {
    jest.doMock('@/lib/admin-auth', () => ({ isAuthorized: () => true }));
    jest.doMock('@/lib/icloud-mail', () => ({ moveReceivedEmails: (...a: unknown[]) => move(...a) }));
  });
  beforeEach(() => move.mockReset().mockResolvedValue({ moved: ['1'], skipped: [], folder: 'Archive' }));

  const post = async (body: unknown) => {
    let route: typeof import('@/app/api/admin/emails/received/move/route');
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      route = require('@/app/api/admin/emails/received/move/route');
    });
    const res = await route!.POST(
      new NextRequest('http://x/api/admin/emails/received/move', { method: 'POST', body: JSON.stringify(body) }),
    );
    return [res.status, await res.json()] as const;
  };

  test.each([
    [{ ids: ['1'], action: 'expunge' }],
    [{ ids: [], action: 'archive' }],
    [{ ids: ['1:*'], action: 'archive' }],
    [{ ids: ['0'], action: 'trash' }],
    [{ ids: Array.from({ length: 201 }, (_, i) => String(i + 1)), action: 'archive' }],
    [{ ids: ['1'], action: 'archive', onlyFrom: 'not an address' }],
  ])('rejects %j', async (body) => {
    const [status] = await post(body);
    expect(status).toBe(400);
    expect(move).not.toHaveBeenCalled();
  });

  test('passes good requests through, without duplicate ids', async () => {
    const [status, json] = await post({ ids: ['57', '58', '57'], action: 'archive', onlyFrom: 'a@b.com' });
    expect(status).toBe(200);
    expect(json.folder).toBe('Archive');
    expect(move).toHaveBeenCalledWith(['57', '58'], 'archive', 'a@b.com');
  });
});
