// The World Braille Day class pack, read out as a screen reader is handed it (the lead, 2026-12-25).
// Not VoiceOver: what the browser exposes, which is what VoiceOver reads from.
//   node scripts/a11y/class-pack-transcript.mjs [base] [out.md]
// Per page and engine: A. reading order (Chromium: its own accessibility tree; WebKit: Playwright's
// snapshot), B. keyboard alone from the top to the end of the page, every stop. Exit 1 if a picture or
// control has no name, a pack link cannot be reached by Tab, or Enter on a BRF link does not download that file.
import { createRequire } from 'node:module';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
const pw = require(process.env.WBD_PLAYWRIGHT || 'playwright');
const base = process.argv[2] ?? 'http://localhost:3000';
const outFile = process.argv[3] ?? 'class-pack-transcript.md';
const engines = (process.env.WBD_ENGINES || 'webkit,chromium').split(',');
const PAGES = [
  '/world-braille-day/class-pack',
  '/world-braille-day/class-pack/sheet',
  '/world-braille-day/class-pack/egg-carton',
  '/world-braille-day/class-pack/substitute',
];
const out = [];
let failures = 0;
const say = (s = '') => out.push(s);
const fail = (s) => {
  failures++;
  say(`FAIL: ${s}`);
};
const SKIP = new Set(['none', 'generic', 'InlineTextBox', 'LineBreak', 'RootWebArea', 'ignored']);

async function chromiumTree(page, ctx) {
  const cdp = await ctx.newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const byId = new Map(nodes.map((n) => [n.nodeId, n]));
  const lines = [];
  const walk = (id, depth) => {
    const n = byId.get(id);
    if (!n) return;
    const role = n.role?.value ?? '';
    const name = (n.name?.value ?? '').trim();
    const shown = !n.ignored && !SKIP.has(role) && !(role === 'StaticText' && !name);
    if (shown) {
      const level = (n.properties ?? []).find((p) => p.name === 'level');
      lines.push(
        `${'  '.repeat(Math.min(depth, 6))}${role === 'StaticText' ? 'text' : role}${name ? `, "${name}"` : ''}${
          level ? `, level ${level.value.value}` : ''
        }`,
      );
    }
    for (const c of n.childIds ?? []) walk(c, shown ? depth + 1 : depth);
  };
  walk(nodes[0].nodeId, 0);
  return lines;
}

async function snapshotTree(page) {
  const snap = await page.locator('body').ariaSnapshot();
  return snap.split('\n').filter((l) => l.trim() && !/\/url:/.test(l));
}

async function focused(page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return '';
    const role = el.tagName === 'A' ? 'link' : el.tagName === 'BUTTON' ? 'button' : el.tagName.toLowerCase();
    const name = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();
    return `${role}, "${name}"${el.hasAttribute('download') ? ', download' : ''}${el.closest('nav[aria-label="Class pack"]') ? ' (pack menu)' : ''}`;
  });
}

for (const engine of engines) {
  const browser = await pw[engine].launch();
  for (const route of PAGES) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
    const page = await ctx.newPage();
    await page.goto(base + route, { waitUntil: 'networkidle' });
    say(`# ${route}, ${engine === 'webkit' ? "WebKit (Safari's engine)" : 'Chromium'}`);
    say();
    say(
      `## A. Reading order (${engine === 'chromium' ? "Chromium's own accessibility tree" : 'Playwright snapshot in WebKit'})`,
    );
    say();
    const tree = engine === 'chromium' ? await chromiumTree(page, ctx) : await snapshotTree(page);
    say('```');
    for (const l of tree) say(l);
    say('```');
    const unnamed = tree.filter((l) => /^\s*-?\s*(button|link|img|image)\s*(,\s*level \d)?\s*:?\s*$/.test(l));
    if (unnamed.length) fail(`${unnamed.length} picture(s) or control(s) without a name on ${route}`);
    say();
    say('## B. Keyboard alone, from the top');
    say();
    const tabKey = engine === 'webkit' ? 'Alt+Tab' : 'Tab';
    const stops = [];
    let first = null;
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press(tabKey);
      const line = await focused(page);
      if (!line) continue;
      if (first === line) break;
      first ??= line;
      stops.push(line);
      say(`${stops.length}. ${line}`);
      if (await page.evaluate(() => !!document.activeElement?.closest('footer'))) break;
    }
    const want =
      route === '/world-braille-day/class-pack'
        ? [
            /large print/,
            /grade 1 \(uncontracted\) BRF file/,
            /grade 2 \(contracted\) BRF file/,
            /egg carton sheet/,
            /Write your names/,
          ]
        : route.endsWith('/sheet')
          ? [/grade 1 file/, /grade 2 file/]
          : [];
    for (const w of want) if (!stops.some((s) => w.test(s))) fail(`${route}: no Tab stop matching ${w}`);
    if (route === '/world-braille-day/class-pack') {
      for (const [grade, file] of [
        ['grade 1', 'world-braille-day-sheet-grade-1-uncontracted.brf'],
        ['grade 2', 'world-braille-day-sheet-grade-2-contracted.brf'],
      ]) {
        await page.goto(base + route, { waitUntil: 'networkidle' });
        for (let i = 0; i < 80; i++) {
          await page.keyboard.press(tabKey);
          if (new RegExp(`${grade} \\(\\w+\\) BRF file`).test(await focused(page))) break;
        }
        const [got] = await Promise.all([
          page.waitForEvent('download', { timeout: 8000 }).catch(() => null),
          page.keyboard.press('Enter'),
        ]);
        if (got && got.suggestedFilename() === file) say(`\nEnter on the ${grade} BRF link: download "${file}".`);
        else
          fail(
            `Enter on the ${grade} BRF link did not download ${file}${got ? ` (got ${got.suggestedFilename()})` : ''}`,
          );
      }
    }
    say();
    await ctx.close();
  }
  await browser.close();
}
say(failures ? `${failures} FAILURE(S)` : 'All checks passed.');
fs.writeFileSync(outFile, out.join('\n') + '\n');
console.log(failures ? `${failures} failure(s), see ${outFile}` : `ok, ${outFile}`);
process.exit(failures ? 1 : 0);
