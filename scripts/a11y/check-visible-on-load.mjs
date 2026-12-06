// Every page, loaded without scrolling: no element with text may sit at opacity 0 (UX pass 2026-11-30, item 2).
// node scripts/a11y/check-visible-on-load.mjs [base]
import { chromium } from 'playwright';
const base = process.argv[2] ?? 'http://localhost:3000';
const PAGES = [
  '/',
  '/intro',
  '/learn',
  '/learn/the-braille-cell',
  '/appointments',
  '/services',
  '/games',
  '/games/wordgame',
  '/games/brailler-challenge',
  '/summer',
];
const b = await chromium.launch();
let bad = 0;
for (const motion of ['no-preference', 'reduce'])
  for (const w of [390, 1280]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 }, reducedMotion: motion });
    const p = await ctx.newPage();
    for (const path of PAGES) {
      await p.goto(base + path, { waitUntil: 'networkidle' });
      await p.waitForTimeout(motion === 'reduce' ? 100 : 2500);
      const hidden = await p.evaluate(() =>
        [...document.querySelectorAll('main *')]
          .filter((el) => el.childElementCount === 0 && el.textContent.trim().length > 2)
          // Not waiting for a scroll: answers inside a closed <details>, and the hover-only letter labels and
          // "hover over each letter" hint of the braille header (UX item 7 handles the hint).
          .filter((el) => !el.closest('details:not([open]) > :not(summary), .braille-letter-label, .braille-hint'))
          .filter((el) => {
            for (let e = el; e && e !== document.body; e = e.parentElement)
              if (parseFloat(getComputedStyle(e).opacity) < 0.1) return true;
            return false;
          })
          .map((el) => el.textContent.trim().slice(0, 40)),
      );
      if (hidden.length) bad += hidden.length;
      console.log(
        `${motion} ${w}px ${path}: ${hidden.length} hidden${hidden.length ? ' ' + JSON.stringify(hidden.slice(0, 3)) : ''}`,
      );
    }
    await ctx.close();
  }
await b.close();
console.log(`${bad} text element(s) hidden on load`);
process.exit(bad ? 1 : 0);
