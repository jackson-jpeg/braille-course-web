/**
 * Admin Settings (2026-11-30): "Using default" shows only when nothing is saved for a field, and the deposit email
 * subject takes its price from the Deposit setting instead of a hard-coded "$150".
 */
import { act, render, screen } from '@testing-library/react';
import AdminSettingsTab from '@/components/admin/AdminSettingsTab';
import { DEFAULT_SETTINGS, fillSubject } from '@/lib/settings';
import { PRICING } from '@/lib/pricing';

jest.mock('@/lib/prisma', () => ({ prisma: {} }));
jest.mock('@/components/admin/AdminToast', () => ({ useToast: () => ({ showToast: jest.fn() }) }));

describe('deposit subject', () => {
  test('{deposit} becomes the Deposit price set under Pricing', () => {
    const subject = DEFAULT_SETTINGS['email.depositSubject'];
    expect(subject).toContain('{deposit}');
    expect(fillSubject(subject, { 'pricing.deposit': '175' })).toBe(
      'Your $175 Deposit Is Confirmed: Summer Braille Course',
    );
    expect(fillSubject(subject, {})).toBe(`Your $${PRICING.deposit} Deposit Is Confirmed: Summer Braille Course`);
  });

  test('the old built-in subject, saved word for word, follows the price too; a custom one is left alone', () => {
    const legacy = `Your $${PRICING.deposit} Deposit Is Confirmed: Summer Braille Course`;
    expect(fillSubject(legacy, { 'pricing.deposit': '175' })).toBe(
      'Your $175 Deposit Is Confirmed: Summer Braille Course',
    );
    expect(fillSubject('Deposit received!', { 'pricing.deposit': '175' })).toBe('Deposit received!');
  });
});

describe('"Using default"', () => {
  test('shows only for fields with nothing saved, even when a saved value equals the default', async () => {
    global.fetch = jest.fn(async () => ({
      ok: true,
      json: async () => ({ settings: { 'course.name': DEFAULT_SETTINGS['course.name'] } }),
    })) as unknown as typeof fetch;
    await act(async () => {
      render(<AdminSettingsTab />);
    });
    const field = (label: string) => screen.getByText(label).closest('.admin-settings-field')!;
    expect(field('Course Name').textContent).not.toContain('Using default');
    expect(field('Start Date').textContent).toContain('Using default');
  });
});
