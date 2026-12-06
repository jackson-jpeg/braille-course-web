/**
 * Admin, Emails → Received: Select mode with checkboxes, Archive and Delete behind a confirm step, and "Load older
 * emails" past the first page.
 */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import AdminEmailsTab from '@/components/admin/AdminEmailsTab';

jest.mock('@/components/admin/AdminToast', () => ({ useToast: () => ({ showToast: jest.fn() }) }));

const mail = (n: number) => ({
  id: String(n),
  from: `Sender ${n} <s${n}@example.com>`,
  to: 'me@example.com',
  subject: `Subject ${n}`,
  created_at: new Date(Date.UTC(2026, 10, 1, 0, n)).toISOString(),
});

let posts: { url: string; body: unknown }[] = [];
let gone = new Set<string>(); // what the fake inbox no longer holds
const reply = (data: unknown) => ({ ok: true, json: async () => data });

beforeEach(() => {
  posts = [];
  gone = new Set();
  localStorage.clear();
  global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.startsWith('/api/admin/emails/received/move')) {
      const body = JSON.parse(String(init?.body));
      posts.push({ url, body });
      for (const id of body.ids) gone.add(id);
      return reply({ moved: body.ids, skipped: [], folder: 'Archive' });
    }
    if (url.startsWith('/api/admin/emails/received')) {
      const offset = Number(new URL(url, 'http://x').searchParams.get('offset') ?? 0);
      const left = [3, 2, 1].filter((n) => !gone.has(String(n)));
      const page = offset === 0 ? left.slice(0, 2) : left.slice(2);
      return reply({ emails: page.map(mail), total: left.length, has_more: offset === 0 && left.length > 2 });
    }
    return reply({ data: [], emails: [] });
  }) as unknown as typeof fetch;
});

async function openReceived() {
  render(<AdminEmailsTab enrollments={[]} leads={[]} />);
  await act(async () => fireEvent.click(screen.getByRole('button', { name: /^Received/ })));
  await screen.findByText('Subject 3');
}

test('the tab counts every message, and "Load older emails" fetches the next page', async () => {
  await openReceived();
  expect(screen.getByRole('button', { name: /^Received \(3\)/ })).toBeTruthy();
  await act(async () => fireEvent.click(screen.getByRole('button', { name: /Load older emails \(2 of 3 shown\)/ })));
  await screen.findByText('Subject 1');
  expect(screen.queryByRole('button', { name: /Load older emails/ })).toBeNull();
});

test('Select, tick two, Archive: a confirm step, then one move request with both ids; the list drops them', async () => {
  await openReceived();
  fireEvent.click(screen.getByRole('button', { name: 'Select' }));
  fireEvent.click(screen.getByRole('checkbox', { name: /Select email from Sender 3/ }));
  fireEvent.click(screen.getByRole('checkbox', { name: /Select email from Sender 2/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Archive (2)' }));
  expect(posts).toEqual([]); // nothing moves before the confirm
  const dialog = screen.getByText(/Move 2 emails to the iCloud Archive folder/).closest('div')!.parentElement!;
  await act(async () => fireEvent.click(within(dialog).getByRole('button', { name: 'Archive' })));
  expect(posts).toEqual([{ url: '/api/admin/emails/received/move', body: { ids: ['3', '2'], action: 'archive' } }]);
  await waitFor(() => expect(screen.queryByText('Subject 3')).toBeNull());
});

test('Delete asks first and says it goes to Trash; Cancel moves nothing', async () => {
  await openReceived();
  fireEvent.click(screen.getByRole('button', { name: 'Select' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select all shown' }));
  fireEvent.click(screen.getByRole('button', { name: 'Delete (2)' }));
  expect(screen.getByText(/Move 2 emails to iCloud Trash\? They stay in Trash until it is emptied\./)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(posts).toEqual([]);
  expect(screen.getByText('Subject 3')).toBeTruthy();
});
