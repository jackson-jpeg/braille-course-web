/** UX pass item 11 (2026-12-05): one icon per FAQ row, never a plus and a chevron together. */
import fs from 'fs';
import path from 'path';
import { render } from '@testing-library/react';
import FAQ from '@/components/FAQ';

const css = fs.readFileSync(path.join(process.cwd(), 'app/globals.css'), 'utf8');

test('the chevron is drawn only for the <details> FAQ', () => {
  expect(css).toMatch(/summary\.faq-question::after \{/);
  expect(css).not.toMatch(/(^|\n|,\s*)\.faq-question::after/);
});

test('the Services FAQ is a button row with exactly one icon', () => {
  const { container } = render(<FAQ />);
  const rows = container.querySelectorAll('button.faq-question');
  expect(rows.length).toBeGreaterThan(2);
  for (const row of rows) {
    expect(row.tagName).toBe('BUTTON');
    expect(row.querySelectorAll('.faq-icon')).toHaveLength(1);
  }
});
