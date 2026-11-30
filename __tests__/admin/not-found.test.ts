/**
 * @jest-environment node
 *
 * A bad id in an admin URL is a 404, not a 500 (/api/admin/students/<bad id> returned 500 on 2026-11-30).
 */
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { NextRequest } from 'next/server';
import { isNotFound, isResendNotFound } from '@/lib/admin-errors';

jest.mock('@/lib/admin-auth', () => ({ isAuthorized: () => true }));
const retrieve = jest.fn();
jest.mock('@/lib/stripe', () => ({
  stripe: {
    customers: { retrieve: (...a: unknown[]) => retrieve(...a) },
    charges: { list: async () => ({ data: [] }) },
    invoices: { list: async () => ({ data: [] }) },
  },
}));
jest.mock('@/lib/resend', () => ({ resend: { emails: { list: async () => ({ data: null }) } } }));

test('what counts as not found', () => {
  expect(isNotFound({ code: 'P2025' })).toBe(true);
  expect(isNotFound({ code: 'P2023' })).toBe(true);
  expect(isNotFound({ type: 'StripeInvalidRequestError', code: 'resource_missing', statusCode: 404 })).toBe(true);
  expect(isNotFound({ type: 'StripeInvalidRequestError', statusCode: 404 })).toBe(true);
  expect(isNotFound({ type: 'StripeInvalidRequestError', statusCode: 400 })).toBe(false);
  expect(isNotFound({ code: 'P2002' })).toBe(false);
  expect(isNotFound(new Error('database down'))).toBe(false);
  expect(isResendNotFound({ name: 'not_found' })).toBe(true);
  expect(isResendNotFound({ name: 'internal_server_error', statusCode: 500 })).toBe(false);
});

test('/api/admin/students/<bad id> is a 404', async () => {
  retrieve.mockRejectedValue(
    Object.assign(new Error('No such customer'), {
      type: 'StripeInvalidRequestError',
      code: 'resource_missing',
      statusCode: 404,
    }),
  );
  const { GET } = await import('@/app/api/admin/students/[customerId]/route');
  const res = await GET(new NextRequest('http://x/api/admin/students/cus_nope'), {
    params: Promise.resolve({ customerId: 'cus_nope' }),
  });
  expect(res.status).toBe(404);
});

test('a non-numeric received email id is a 404 before any mail call', async () => {
  const { GET } = await import('@/app/api/admin/emails/received/[id]/route');
  const res = await GET(new NextRequest('http://x/api/admin/emails/received/abc'), {
    params: Promise.resolve({ id: 'abc' }),
  });
  expect(res.status).toBe(404);
});

test('every catch in every admin route with an id in its URL turns "not found" into a 404', () => {
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
      d.isDirectory() ? walk(join(dir, d.name)) : d.name === 'route.ts' ? [join(dir, d.name)] : [],
    );
  const files = walk('app/api/admin').filter((f) => /\[\w+\]/.test(f));
  expect(files.length).toBeGreaterThanOrEqual(17);
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    const catches = [...src.matchAll(/\} catch(?: \((\w+)\))? \{\n\s*(.*)\n/g)];
    for (const c of catches) expect([f, c[2]]).toEqual([f, `if (isNotFound(${c[1]})) return notFound();`]);
  }
});
