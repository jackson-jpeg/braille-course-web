import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { resend, ADMIN_EMAIL, NOREPLY_EMAIL, SYSTEM_NOREPLY_EMAIL } from '@/lib/resend';
import { checkRateLimit } from '@/lib/rate-limit';
import { appointmentRequestAdminEmail, appointmentRequestConfirmationEmail } from '@/lib/email-templates';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const { allowed, retryAfter } = checkRateLimit(`appointment:${ip}`);
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } },
    );
  }

  try {
    const body = await req.json();
    const { name, email, phone, questions, preferredCallbackTime, website } = body;

    // Honeypot check - reject if bot filled the hidden field
    if (website) {
      return NextResponse.json({ error: 'Invalid submission' }, { status: 400 });
    }

    // Validate required fields
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
    }

    if (!name || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
      return NextResponse.json({ error: 'Please enter a valid name (2-100 characters)' }, { status: 400 });
    }

    // Phone is optional (UX pass item 10, 2026-12-05); when given it must look like a phone number.
    if (phone !== undefined && phone !== null && typeof phone !== 'string') {
      return NextResponse.json({ error: 'Please enter a valid phone number' }, { status: 400 });
    }
    const phoneValue = typeof phone === 'string' ? phone.trim() : '';
    if (phoneValue && phoneValue.replace(/\D/g, '').length < 10) {
      return NextResponse.json({ error: 'Please enter a valid phone number' }, { status: 400 });
    }

    // Validate optional fields
    if (questions && (typeof questions !== 'string' || questions.trim().length > 1000)) {
      return NextResponse.json({ error: 'Questions must be less than 1000 characters' }, { status: 400 });
    }

    if (
      preferredCallbackTime &&
      (typeof preferredCallbackTime !== 'string' || preferredCallbackTime.trim().length > 200)
    ) {
      return NextResponse.json({ error: 'Preferred callback time must be less than 200 characters' }, { status: 400 });
    }

    // Someone Delaney marked as spam: thank them as usual, but save nothing and email no one.
    const known = await prisma.lead.findUnique({
      where: { email: email.toLowerCase().trim() },
      select: { status: true },
    });
    if (known?.status === 'SPAM') return NextResponse.json({ success: true });

    // Save to database first (critical operation)
    const lead = await prisma.lead.upsert({
      where: { email: email.toLowerCase().trim() },
      update: {
        name: name.trim(),
        ...(phoneValue ? { phone: phoneValue } : {}),
        subject: 'Appointment Request',
        notes: questions?.trim() || null,
        preferredCallbackTime: preferredCallbackTime?.trim() || null,
        status: 'NEW',
        deletedAt: null, // a new request brings a soft-deleted lead back
      },
      create: {
        email: email.toLowerCase().trim(),
        name: name.trim(),
        phone: phoneValue || null,
        subject: 'Appointment Request',
        notes: questions?.trim() || null,
        preferredCallbackTime: preferredCallbackTime?.trim() || null,
        status: 'NEW',
        source: 'APPOINTMENT',
      },
    });

    // Send emails with graceful failure handling
    const [adminEmailResult, confirmationEmailResult] = await Promise.allSettled([
      // Admin notification
      resend.emails.send({
        from: SYSTEM_NOREPLY_EMAIL,
        to: ADMIN_EMAIL,
        subject: 'New Session Request',
        html: appointmentRequestAdminEmail({
          name: name.trim(),
          email: email.trim(),
          phone: phoneValue || null,
          questions: questions?.trim(),
          preferredCallbackTime: preferredCallbackTime?.trim(),
        }),
      }),
      // User confirmation
      resend.emails.send({
        from: NOREPLY_EMAIL,
        to: email.trim(),
        subject: 'Session Request Received: TeachBraille.org',
        html: appointmentRequestConfirmationEmail({ name: name.trim() }),
      }),
    ]);

    // Log any email failures but don't fail the request
    if (adminEmailResult.status === 'rejected') {
      console.error('Admin email failed:', {
        leadId: lead.id,
        email: lead.email,
        error: adminEmailResult.reason,
      });
    }
    if (confirmationEmailResult.status === 'rejected') {
      console.error('User confirmation email failed:', {
        leadId: lead.id,
        email: lead.email,
        error: confirmationEmailResult.reason,
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Appointment request failed:', {
      message: (err as Error).message,
      stack: (err as Error).stack,
      name: (err as Error).name,
      // For Prisma errors
      code: (err as Record<string, unknown>).code,
      meta: (err as Record<string, unknown>).meta,
    });
    return NextResponse.json(
      { error: `Unable to process your request. Please try again or email ${ADMIN_EMAIL} directly.` },
      { status: 500 },
    );
  }
}
