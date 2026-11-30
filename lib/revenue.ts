/**
 * Revenue, counted the way Stripe's balance counts it (admin Overview, Payments, CSV export, 6-month chart).
 *
 * - A charge counts only if it succeeded; a failed or pending charge brought in nothing.
 * - A refund takes its amount back out (partial refunds too).
 * - Stripe keeps its processing fee when a charge is refunded, so fees come from the balance transactions, not
 *   from the charges: two $1 charges, both refunded, collected $0.00 and took home -$0.66.
 */
import type Stripe from 'stripe';
import { stripe } from '@/lib/stripe';

export interface ChargeLike {
  amount: number;
  amount_refunded: number;
  status: string;
  created: number; // unix seconds
}

export interface FeeLike {
  fee: number;
  type: string;
}

export interface RevenueSummary {
  /** Dollars charged successfully, before refunds. */
  grossCharged: number;
  /** Dollars refunded. */
  refunded: number;
  /** Charged minus refunded: what customers actually paid. */
  totalCollected: number;
  /** Processing fees Stripe kept (refunded charges included). */
  stripeFees: number;
  /** Collected minus fees. Can be below zero. */
  netRevenue: number;
}

/** Balance transaction types that move money out to the bank, not revenue or fees. */
const NOT_REVENUE = new Set(['payout', 'payout_cancel', 'payout_failure', 'transfer', 'transfer_cancel']);

const cents = (n: number) => Math.round(n) / 100;

/** What a charge brought in, in cents: 0 unless it succeeded, less anything refunded. */
export function chargeNet(c: ChargeLike): number {
  return c.status === 'succeeded' ? c.amount - c.amount_refunded : 0;
}

export function summarize(charges: ChargeLike[], txns: FeeLike[]): RevenueSummary {
  const ok = charges.filter((c) => c.status === 'succeeded');
  const gross = ok.reduce((s, c) => s + c.amount, 0);
  const refunded = ok.reduce((s, c) => s + c.amount_refunded, 0);
  const fees = txns.filter((t) => !NOT_REVENUE.has(t.type)).reduce((s, t) => s + t.fee, 0);
  return {
    grossCharged: cents(gross),
    refunded: cents(refunded),
    totalCollected: cents(gross - refunded),
    stripeFees: cents(fees),
    netRevenue: cents(gross - refunded - fees),
  };
}

/** The last `months` calendar months (oldest first, this month last), each with what its charges brought in. */
export function monthlyRevenue(
  charges: ChargeLike[],
  now = new Date(),
  months = 6,
): { month: string; amount: number }[] {
  const out: { month: string; amount: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const inMonth = charges.filter((c) => c.created * 1000 >= start.getTime() && c.created * 1000 < end.getTime());
    out.push({
      month: start.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
      amount: cents(inMonth.reduce((s, c) => s + chargeNet(c), 0)),
    });
  }
  return out;
}

/** Refund state for a CSV row or a label. */
export function refundLabel(c: ChargeLike): 'No' | 'Partial' | 'Yes' {
  if (c.amount_refunded <= 0) return 'No';
  return c.amount_refunded >= c.amount ? 'Yes' : 'Partial';
}

/** Every charge on the account, newest first (Stripe pages are 100; this account has a handful). */
export async function allCharges(expandCustomer = false): Promise<Stripe.Charge[]> {
  return stripe.charges
    .list({ limit: 100, ...(expandCustomer ? { expand: ['data.customer'] } : {}) })
    .autoPagingToArray({ limit: 10000 });
}

/** Every balance transaction (fees, refunds, adjustments; payouts are skipped by summarize). */
export async function allBalanceTransactions(): Promise<Stripe.BalanceTransaction[]> {
  return stripe.balanceTransactions.list({ limit: 100 }).autoPagingToArray({ limit: 10000 });
}
