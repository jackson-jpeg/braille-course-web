/**
 * UX pass 2026-11-30, item 2: nothing waits at opacity 0 for a scroll, and motion stops under
 * prefers-reduced-motion. The browser half (every page, no scrolling) is
 * scripts/a11y/check-visible-on-load.mjs.
 */
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

const css = readFileSync(join(process.cwd(), 'app/globals.css'), 'utf8');

const tsx = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return tsx(p);
    return p.endsWith('.tsx') ? [p] : [];
  });

test('no scroll-reveal class or rule is left', () => {
  expect(css).not.toMatch(/\.reveal\b/);
  for (const f of [...tsx('app'), ...tsx('components')])
    expect([f, /className="(?:[^"]*\s)?reveal(?:-stagger)?(?:\s[^"]*)?"/.test(readFileSync(f, 'utf8'))]).toEqual([
      f,
      false,
    ]);
});

test('reduced motion: no animation delay holds text hidden, and the gold words hold still', () => {
  const start = css.indexOf('@media (prefers-reduced-motion: reduce) {');
  const block = css.slice(start, css.indexOf('\n}\n', start));
  expect(block).toMatch(/animation-duration: 0\.01ms !important/);
  expect(block).toMatch(/animation-delay: 0s !important/);
  expect(block).toMatch(/h1 em \{\s*animation: none !important/);
});
