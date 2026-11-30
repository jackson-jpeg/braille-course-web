/**
 * @jest-environment node
 *
 * Revenue counts refunds and failed charges (lib/revenue.ts). The case that was wrong in the admin on 2026-11-30:
 * two $1 charges, both refunded, showed $2.00 collected and $2.00 take-home while Stripe's balance was -$0.66.
 */
import { chargeNet, monthlyRevenue, refundLabel, summarize } from '@/lib/revenue';
import { formatDollars } from '@/components/admin/admin-utils';

const nov = Date.UTC(2026, 10, 20) / 1000;
const charge = (amount: number, amount_refunded = 0, status = 'succeeded', created = nov) => ({
  amount,
  amount_refunded,
  status,
  created,
});

test('two $1 charges, both refunded: $0.00 collected, -$0.66 take-home (Stripe keeps the fees)', () => {
  const s = summarize(
    [charge(100, 100), charge(100, 100)],
    [
      { type: 'charge', fee: 33 },
      { type: 'charge', fee: 33 },
      { type: 'refund', fee: 0 },
      { type: 'refund', fee: 0 },
    ],
  );
  expect(s).toEqual({ grossCharged: 2, refunded: 2, totalCollected: 0, stripeFees: 0.66, netRevenue: -0.66 });
  expect(formatDollars(s.netRevenue)).toBe('-$0.66');
  expect(formatDollars(s.totalCollected)).toBe('$0.00');
});

test('failed charges bring in nothing; partial refunds come off; payouts are not fees', () => {
  const s = summarize(
    [charge(50000), charge(15000, 5000), charge(50000, 0, 'failed'), charge(15000, 0, 'pending')],
    [
      { type: 'charge', fee: 1480 },
      { type: 'charge', fee: 465 },
      { type: 'payout', fee: 0 },
      { type: 'stripe_fee', fee: 0 },
    ],
  );
  expect(s.grossCharged).toBe(650);
  expect(s.refunded).toBe(50);
  expect(s.totalCollected).toBe(600);
  expect(s.stripeFees).toBe(19.45);
  expect(s.netRevenue).toBe(580.55);
});

test('per charge: net and refund label', () => {
  expect(chargeNet(charge(100, 100))).toBe(0);
  expect(chargeNet(charge(500, 0, 'failed'))).toBe(0);
  expect(chargeNet(charge(15000, 5000))).toBe(10000);
  expect([charge(100).amount_refunded, refundLabel(charge(100))]).toEqual([0, 'No']);
  expect(refundLabel(charge(100, 40))).toBe('Partial');
  expect(refundLabel(charge(100, 100))).toBe('Yes');
});

test('the 6-month chart counts charges by month, net of refunds, and nothing for failed ones', () => {
  const now = new Date(2026, 10, 30);
  const oct = new Date(2026, 9, 5).getTime() / 1000;
  const m = monthlyRevenue(
    [charge(100, 100), charge(50000, 0, 'succeeded', oct), charge(15000, 0, 'failed', oct), charge(15000, 5000)],
    now,
  );
  expect(m.map((x) => x.month)).toEqual(['Jun 26', 'Jul 26', 'Aug 26', 'Sep 26', 'Oct 26', 'Nov 26']);
  expect(m.map((x) => x.amount)).toEqual([0, 0, 0, 0, 500, 100]);
});
