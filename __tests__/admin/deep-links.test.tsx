/**
 * Admin deep links (2026-11-30): every tab and sub-tab has a URL (/admin/payments/coupons, /admin/emails/received)
 * and the back button steps through them.
 */
import { act, render, screen } from '@testing-library/react';
import { adminHref, adminSegments, useAdminSubTab, useAdminTab } from '@/lib/admin-nav';

// Outside the Next router (as on the server before hydration) usePathname gives null; the hooks follow the browser.
jest.mock('next/navigation', () => ({ usePathname: () => null }));

test('paths', () => {
  expect(adminSegments('/admin/emails/received')).toEqual(['emails', 'received']);
  expect(adminSegments('/admin')).toEqual([]);
  expect(adminHref('overview')).toBe('/admin');
  expect(adminHref('payments')).toBe('/admin/payments');
  expect(adminHref('payments', 'coupons', { sub: 'overview' })).toBe('/admin/payments/coupons');
  expect(adminHref('payments', 'overview', { sub: 'overview' })).toBe('/admin/payments');
  expect(adminHref('overview', 'calendar', { sub: 'dashboard' })).toBe('/admin/overview/calendar');
});

const TABS = ['overview', 'payments', 'emails'] as const;
function Demo() {
  const [tab, setTab] = useAdminTab(TABS, 'overview');
  const [sub, setSub] = useAdminSubTab('emails', ['sent', 'received'] as const, 'sent');
  return (
    <div>
      <p data-testid="state">
        {tab}/{sub}
      </p>
      <button onClick={() => setTab('emails')}>emails</button>
      <button onClick={() => setSub('received')}>received</button>
      <button onClick={() => setTab('payments')}>payments</button>
    </div>
  );
}

test('a deep link opens its tab and sub-tab; clicks push URLs; back steps through them', async () => {
  window.history.replaceState(null, '', '/admin/emails/received');
  render(<Demo />);
  const state = () => screen.getByTestId('state').textContent;
  expect(state()).toBe('emails/received');

  window.history.replaceState(null, '', '/admin');
  act(() => window.dispatchEvent(new PopStateEvent('popstate')));
  expect(state()).toBe('overview/sent');

  act(() => screen.getByText('emails').click());
  expect(window.location.pathname).toBe('/admin/emails');
  act(() => screen.getByText('received').click());
  expect(window.location.pathname).toBe('/admin/emails/received');
  act(() => screen.getByText('payments').click());
  expect([window.location.pathname, state()]).toEqual(['/admin/payments', 'payments/sent']);

  const back = () =>
    new Promise<void>((r) => {
      window.addEventListener('popstate', () => r(), { once: true });
      window.history.back();
    });
  await act(back);
  expect([window.location.pathname, state()]).toEqual(['/admin/emails/received', 'emails/received']);
  await act(back);
  expect(state()).toBe('emails/sent');
});

test('an unknown segment falls back to the default tab', () => {
  window.history.replaceState(null, '', '/admin/nonsense/x');
  render(<Demo />);
  expect(screen.getByTestId('state').textContent).toBe('overview/sent');
});
