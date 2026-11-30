/**
 * Admin API errors: a request for something that isn't there gets a 404, not a 500.
 *
 * Recognised as "not found":
 * - Prisma P2025 (no record to update or delete) and P2023 (the id is not a valid id for that column);
 * - Stripe "resource_missing", or any Stripe 404 (an unknown customer, coupon or payment link id);
 * - Resend "not_found", or a Resend 404 or 422 for the id (a malformed email id).
 */
import { NextResponse } from 'next/server';

type ErrLike = { code?: unknown; statusCode?: unknown; type?: unknown; name?: unknown; raw?: { code?: unknown } };

export function isNotFound(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as ErrLike;
  if (e.code === 'P2025' || e.code === 'P2023') return true;
  if (e.code === 'resource_missing' || e.raw?.code === 'resource_missing') return true;
  if (typeof e.type === 'string' && e.type.startsWith('Stripe') && e.statusCode === 404) return true;
  if (e.name === 'not_found') return true;
  return false;
}

/** For Resend's `{ error }` results, which come back rather than throw. */
export function isResendNotFound(error: { name?: string; statusCode?: number | null } | null | undefined): boolean {
  return !!error && (error.name === 'not_found' || error.statusCode === 404 || error.statusCode === 422);
}

export function notFound(what = 'Not found') {
  return NextResponse.json({ error: what }, { status: 404 });
}
