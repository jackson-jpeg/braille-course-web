/**
 * @jest-environment node
 *
 * Every public form that writes a lead or emails Delaney has a honeypot and a per-IP rate limit (2026-11-30:
 * a handbag advert reached her as a NEW lead through the appointment form).
 */
import { readFileSync } from 'fs';
import { NextRequest } from 'next/server';

const FORM_ROUTES = [
  'app/api/appointment-request/route.ts',
  'app/api/school-contact/route.ts',
  'app/api/waitlist-signup/route.ts',
];

test.each(FORM_ROUTES)('%s: honeypot and per-IP rate limit', (f) => {
  const src = readFileSync(f, 'utf8');
  expect(src).toMatch(/checkRateLimit\(`[a-z-]+:\$\{ip\}`\)/);
  expect(src).toMatch(
    /if \(website\) \{\s*return NextResponse\.json\(\{ error: 'Invalid submission' \}, \{ status: 400 \}\)/,
  );
});

test.each([
  ['components/AppointmentRequestForm.tsx'],
  ['components/SchoolContactForm.tsx'],
  ['components/SummerUpdatesForm.tsx'],
  ['components/EnrollmentForm.tsx'],
])('%s: sends the hidden website field', (f) => {
  const src = readFileSync(f, 'utf8');
  expect(src).toMatch(/name="website"/);
  expect(src).toMatch(/aria-hidden="true"/);
});

jest.mock('@/lib/prisma', () => ({ prisma: { lead: { findUnique: jest.fn(), upsert: jest.fn() } } }));
jest.mock('@/lib/lead-notify', () => ({ notifyNewLead: jest.fn(), LEAD_SOURCES: {} }));

test('the waitlist turns away a filled honeypot before it saves anything', async () => {
  const { prisma } = await import('@/lib/prisma');
  const { POST } = await import('@/app/api/waitlist-signup/route');
  const res = await POST(
    new NextRequest('http://x/api/waitlist-signup', {
      method: 'POST',
      body: JSON.stringify({ email: 'bot@example.com', website: 'http://spam.example' }),
      headers: { 'x-forwarded-for': '203.0.113.9' },
    }),
  );
  expect(res.status).toBe(400);
  expect((prisma.lead.upsert as jest.Mock).mock.calls).toHaveLength(0);
});
