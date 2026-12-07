/**
 * @jest-environment node
 *
 * UX pass item 10 (2026-12-05): /appointments is "Request a session" (Delaney calls or emails back), the phone
 * number is optional, and the session length and price show only once Delaney has given them (never brackets).
 */
import { readFileSync } from 'fs';
import { NextRequest } from 'next/server';
import { FINANCIAL_ASSISTANCE_LINE, PRIVATE_SESSION, sessionTermsLine } from '@/lib/sessions';
import { appointmentRequestAdminEmail } from '@/lib/email-templates';

jest.mock('@/lib/prisma', () => ({
  prisma: {
    lead: { findUnique: jest.fn(async () => null), upsert: jest.fn(async (a) => ({ id: 'L1', ...a.create })) },
  },
}));
jest.mock('@/lib/resend', () => ({
  resend: { emails: { send: jest.fn(async () => ({ data: { id: 'e' } })) } },
  ADMIN_EMAIL: 'admin@example.com',
  NOREPLY_EMAIL: 'noreply@example.com',
  SYSTEM_NOREPLY_EMAIL: 'system@example.com',
}));

describe('session terms', () => {
  test('hidden while either value is a placeholder, so visitors never see brackets', () => {
    expect(sessionTermsLine({ length: '[LENGTH]', price: '[PRICE]' })).toBeNull();
    expect(sessionTermsLine({ length: '60 minutes', price: '[PRICE]' })).toBeNull();
    expect(sessionTermsLine({ length: '60 minutes', price: '$75' })).toBe('Sessions are 60 minutes, $75 each.');
  });
  test('the terms Jackson approved (Inbox de443c75, 2026-12-07): 60 minutes, $75, financial assistance', () => {
    expect(PRIVATE_SESSION).toEqual({ length: '60 minutes', price: '$75' });
    expect(sessionTermsLine()).toBe('Sessions are 60 minutes, $75 each.');
    expect(FINANCIAL_ASSISTANCE_LINE).toMatch(/financial assistance/);
    expect(FINANCIAL_ASSISTANCE_LINE).toContain(PRIVATE_SESSION.price);
    expect(FINANCIAL_ASSISTANCE_LINE).not.toMatch(/\u2014/);
    expect(readFileSync('app/appointments/page.tsx', 'utf8')).toMatch(
      /appointments-hero-assist">\{FINANCIAL_ASSISTANCE_LINE\}/,
    );
  });
});

describe('what a visitor reads', () => {
  const page = readFileSync('app/appointments/page.tsx', 'utf8');
  test('the page asks for a request, not a booking', () => {
    expect(page).toMatch(/Request a <em>Session<\/em>/);
    expect(page).not.toMatch(/Book an|Appointment<\/em>|Schedule a Session/);
  });
  test('the nav, the home page and Services say "Request a session"', () => {
    expect(readFileSync('components/NavBar.tsx', 'utf8')).toContain("label: 'Request a Session'");
    expect(readFileSync('app/page.tsx', 'utf8')).not.toMatch(/Book a session/);
    expect(readFileSync('app/services/page.tsx', 'utf8')).not.toMatch(/Book an Appointment/);
  });
  test('the form marks the phone optional and does not require it', () => {
    const form = readFileSync('components/AppointmentRequestForm.tsx', 'utf8');
    const phoneInput = form.slice(form.indexOf('id="appt-phone"'), form.indexOf('/>', form.indexOf('id="appt-phone"')));
    expect(phoneInput).not.toMatch(/\brequired\b/);
    expect(form).toMatch(/Phone Number <span className="appointment-form-optional">\(optional\)<\/span>/);
  });
  test('the "Who are sessions for?" box has room above it', () => {
    const css = readFileSync('app/globals.css', 'utf8');
    expect(css.slice(css.indexOf('Request a session (UX pass item 10'))).toMatch(
      /\.appointments-who \{\s*margin-top: 40px;/,
    );
  });
});

describe('the request API', () => {
  const post = async (body: object, ip: string) => {
    const { POST } = await import('@/app/api/appointment-request/route');
    return POST(
      new NextRequest('http://x/api/appointment-request', {
        method: 'POST',
        body: JSON.stringify(body),
        headers: { 'x-forwarded-for': ip },
      }),
    );
  };

  test('accepts a request without a phone, and saves no phone', async () => {
    const { prisma } = await import('@/lib/prisma');
    const res = await post({ name: 'Ada Reader', email: 'ada@example.com' }, '198.51.100.1');
    expect(res.status).toBe(200);
    const arg = (prisma.lead.upsert as jest.Mock).mock.calls.at(-1)[0];
    expect(arg.create.phone).toBeNull();
    expect(arg.update).not.toHaveProperty('phone'); // a blank phone never erases one already on file
  });

  test('a phone, when given, still needs ten digits', async () => {
    expect((await post({ name: 'Ada Reader', email: 'ada@example.com', phone: '555-12' }, '198.51.100.2')).status).toBe(
      400,
    );
    const ok = await post({ name: 'Ada Reader', email: 'ada@example.com', phone: '(555) 123-4567' }, '198.51.100.3');
    expect(ok.status).toBe(200);
  });

  test('the admin email says when no phone was given', () => {
    expect(appointmentRequestAdminEmail({ name: 'Ada', email: 'ada@example.com' })).toContain('Not given');
  });
});
