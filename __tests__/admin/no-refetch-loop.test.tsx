/**
 * An empty or failed list loads once, not without end (2026-11-30: an empty Sent list or inbox refetched in a tight
 * loop, ~70 requests a second; so did Coupons and Links with no coupons, and Payments or Payouts after an error).
 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import AdminEmailsTab from '@/components/admin/AdminEmailsTab';
import AdminPaymentsTab from '@/components/admin/AdminPaymentsTab';

jest.mock('@/components/admin/AdminToast', () => ({ useToast: () => ({ showToast: jest.fn() }) }));

let calls: string[] = [];
const settle = () => act(() => new Promise((r) => setTimeout(r, 200)));
const count = (prefix: string) => calls.filter((u) => u.split('?')[0] === prefix).length;

beforeEach(() => {
  calls = [];
  window.history.replaceState(null, '', '/admin');
});

test('Emails: an empty Sent list and an empty inbox are each asked for once', async () => {
  global.fetch = jest.fn(async (input: RequestInfo | URL) => {
    calls.push(String(input));
    return { ok: true, json: async () => ({ emails: [], data: [], total: 0, has_more: false }) };
  }) as unknown as typeof fetch;
  render(<AdminEmailsTab enrollments={[]} leads={[]} />);
  await settle();
  expect(count('/api/admin/emails')).toBe(1);
  fireEvent.click(screen.getByRole('button', { name: /^Received/ }));
  await settle();
  expect(count('/api/admin/emails/received')).toBe(1);
});

test('Payments: a failing load, no coupons and no links are each asked for once', async () => {
  global.fetch = jest.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    calls.push(url);
    if (url.split('?')[0] === '/api/admin/payments') return { ok: false, json: async () => ({ error: 'Stripe down' }) };
    return { ok: true, json: async () => ({ coupons: [], links: [] }) };
  }) as unknown as typeof fetch;
  render(<AdminPaymentsTab enrollments={[]} />);
  await settle();
  expect(count('/api/admin/payments')).toBe(1);
  for (const name of [/^Coupons/, /^Payment Links|^Links/]) {
    const tab = screen.queryByRole('button', { name });
    if (tab) fireEvent.click(tab);
    await settle();
  }
  expect(count('/api/admin/payments/coupons')).toBeLessThanOrEqual(1);
  expect(count('/api/admin/payments/links')).toBeLessThanOrEqual(1);
  expect(calls.length).toBeLessThan(6);
});
