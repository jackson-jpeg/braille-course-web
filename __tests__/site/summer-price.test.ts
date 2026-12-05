/** UX pass item 9 (2026-12-05): the Summer price sits in the top facts row, and Stripe is named once. */
import fs from 'fs';
import path from 'path';

const page = fs.readFileSync(path.join(process.cwd(), 'app/summer/page.tsx'), 'utf8');

test('the quick facts row shows the price from PRICING', () => {
  const start = page.indexOf('aria-label="Course quick facts"');
  const facts = page.slice(start, page.indexOf('</section>', start));
  expect(facts).toContain('{formatPrice(PRICING.full)} per learner');
});

test('Stripe is named once on the page (the enrollment form trust line), not twice', () => {
  const form = fs.readFileSync(path.join(process.cwd(), 'components/EnrollmentForm.tsx'), 'utf8');
  expect(page).not.toMatch(/Stripe/);
  expect(form).toContain('Powered by Stripe');
});
