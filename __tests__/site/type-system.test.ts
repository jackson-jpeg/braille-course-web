/**
 * UX pass item 6 (2026-12-05): one type system. Headings use the display face Home uses; the course pages had
 * bold body-face headings until then.
 */
import fs from 'fs';
import path from 'path';

const css = fs.readFileSync(path.join(process.cwd(), 'app/globals.css'), 'utf8');
const block = css.slice(css.indexOf('One type system (UX pass item 6'));

test('course headings use the heading face at regular weight', () => {
  const rule = block.slice(0, block.indexOf('}') + 1);
  for (const sel of [
    '.course-hero h1',
    '.lesson-hero h1',
    '.lesson-section-heading',
    '.course-module-title',
    '.lesson-examples-heading',
  ])
    expect(rule).toContain(sel);
  expect(rule).toMatch(/font-family: var\(--font-heading\)/);
  expect(rule).toMatch(/font-weight: 400/);
});

test('the site loads exactly one heading face and one body face (plus the one handwritten accent)', () => {
  const layout = fs.readFileSync(path.join(process.cwd(), 'app/layout.tsx'), 'utf8');
  expect(layout.match(/localFont\(/g)).toHaveLength(3);
  expect(layout).toContain("variable: '--font-heading'");
  expect(layout).toContain("variable: '--font-body'");
});

test('support and policies subheads use the heading face at regular weight', () => {
  const start = css.indexOf('.policy-section h3 {');
  const rule = css.slice(start, css.indexOf('}', start) + 1);
  expect(rule).toMatch(/font-family: var\(--font-heading\)/);
  expect(rule).toMatch(/font-weight: 400/);
});
