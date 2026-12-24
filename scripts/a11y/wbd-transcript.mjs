// World Braille Day page, read out as text the way a screen reader is handed it (the lead, 2026-12-24).
// This is not VoiceOver: it is what the browser exposes, which is what VoiceOver reads from.
//   node scripts/a11y/wbd-transcript.mjs [base] [out.md]
//   WBD_ENGINES=webkit,chromium WBD_PLAYWRIGHT=/path/to/node_modules/playwright ...
// Sections per engine:
//   A. Reading order: every node in order, one line each: role, name, value, state.
//      Chromium: the browser's own accessibility tree (CDP Accessibility.getFullAXTree).
//      WebKit: Playwright's accessibility snapshot computed in WebKit (WebKit's own tree has no remote API).
//   B. Keyboard alone: Tab from the top of the page to the footer, one line per stop; type a name,
//      print, save the card picture, follow lesson 1 by Enter.
//   C. Focus while the result redraws: focus stays in the name box after every keystroke.
//   D. Live region: exactly one on the result, and one announcement per change, with the final text.
// Exit 1 if B, C or D fail, or if a control in A has no name.
import { createRequire } from 'node:module';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
const pw = require(process.env.WBD_PLAYWRIGHT || 'playwright');
const base = process.argv[2] ?? 'http://localhost:3000';
const outFile = process.argv[3] ?? 'wbd-transcript.md';
const url = `${base}/world-braille-day`;
const engines = (process.env.WBD_ENGINES || 'webkit,chromium').split(',');
const NAME = 'Maya';

const out = [];
let failures = 0;
const say = (s = '') => out.push(s);
const fail = (s) => {
  failures++;
  say(`FAIL: ${s}`);
};

// One line from an aria snapshot line: "- role "name" [state]: value" -> "role, name, state, value".
function snapLine(line) {
  // Names with ':' or similar come YAML-quoted: - 'link "Start lesson 1: The Braille Cell"':
  const t = line.trim().replace(/^- '(.*)':?$/, (_, inner) => `- ${inner.replace(/''/g, "'")}`);
  const m = t.match(/^- ([a-z]+)(?: "((?:[^"\\]|\\.)*)")?((?: \[[^\]]+\])*)(?::\s*(.*))?$/);
  if (!m) return null;
  const [, role, name, states, value] = m;
  return [
    role,
    name ? `"${name}"` : '',
    states ? states.trim().replace(/[[\]]/g, '') : '',
    value && !value.startsWith('-')
      ? ['paragraph', 'listitem', 'text', 'cell', 'term', 'definition'].includes(role)
        ? `"${value.replace(/^"(.*)"$/, '$1')}"`
        : `value "${value}"`
      : '',
  ]
    .filter(Boolean)
    .join(', ');
}

const SKIP_ROLES = new Set(['none', 'generic', 'InlineTextBox', 'LineBreak', 'RootWebArea', 'ignored']);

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
    const shown = !n.ignored && !SKIP_ROLES.has(role) && !(role === 'StaticText' && !name);
    if (shown) {
      const props = (n.properties ?? [])
        .filter((p) =>
          ['level', 'focusable', 'live', 'expanded', 'checked', 'disabled', 'invalid', 'required'].includes(p.name),
        )
        .map((p) => `${p.name}${p.value?.value === true ? '' : ` ${p.value?.value}`}`);
      const value = n.value?.value ? `value "${n.value.value}"` : '';
      lines.push(
        `${'  '.repeat(Math.min(depth, 6))}${role === 'StaticText' ? 'text' : role}${name ? `, "${name}"` : ''}${
          props.length ? `, ${props.join(', ')}` : ''
        }${value ? `, ${value}` : ''}`,
      );
    }
    for (const c of n.childIds ?? []) walk(c, shown ? depth + 1 : depth);
  };
  walk(nodes[0].nodeId, 0);
  return lines;
}

async function snapshotTree(page) {
  const snap = await page.locator('body').ariaSnapshot();
  return snap
    .split('\n')
    .map((l) => {
      const indent = l.match(/^\s*/)[0].length / 2;
      const text = snapLine(l) ?? l.trim().replace(/^- /, 'text, ');
      return `${'  '.repeat(Math.min(indent, 6))}${text}`;
    })
    .filter((l) => l.trim() && !/^\s*text, \/url:/.test(l));
}

async function focusedLine(page) {
  const snap = await page
    .locator(':focus')
    .ariaSnapshot()
    .catch(() => '');
  const first = snap.split('\n')[0] ?? '';
  return snapLine(first) ?? first.trim();
}

for (const engineName of engines) {
  const browser = await pw[engineName].launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => {
    window.print = () => {
      window.__printed = (window.__printed ?? 0) + 1;
    };
    // Count every change of each live region's text, as a screen reader would hear it.
    window.__announced = [];
    const watch = () => {
      for (const el of document.querySelectorAll('[aria-live]')) {
        if (el.__watched) continue;
        el.__watched = true;
        new MutationObserver(() => window.__announced.push(el.textContent.trim())).observe(el, {
          childList: true,
          subtree: true,
          characterData: true,
        });
      }
    };
    document.addEventListener('DOMContentLoaded', () => {
      watch();
      new MutationObserver(watch).observe(document.body, { childList: true, subtree: true });
    });
  });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });

  say(`# ${engineName === 'webkit' ? "WebKit (Safari's engine)" : 'Chromium'}`);
  say();

  // A. Reading order.
  say(
    `## A. Reading order, the whole page (${
      engineName === 'chromium' ? "Chromium's own accessibility tree" : 'Playwright accessibility snapshot in WebKit'
    })`,
  );
  say();
  const tree = engineName === 'chromium' ? await chromiumTree(page, ctx) : await snapshotTree(page);
  say('```');
  for (const l of tree) say(l);
  say('```');
  const unnamed = tree.filter((l) => /^\s*(button|link|textbox|img|image)\s*(,\s*(focusable|level \d))*\s*$/.test(l));
  if (unnamed.length) fail(`${unnamed.length} control(s) without a name: ${unnamed.slice(0, 3).join(' | ')}`);
  say();

  // B. Keyboard alone.
  say('## B. Keyboard alone, from the top of the page');
  say();
  await page.goto(url, { waitUntil: 'networkidle' });
  const tabKey = engineName === 'webkit' ? 'Alt+Tab' : 'Tab';
  let stop = 0;
  let typed = false;
  let firstControl = null;
  const seen = { print: false, share: false, lesson: false };
  for (let i = 0; i < 120; i++) {
    await page.keyboard.press(tabKey);
    const inFooter = await page.evaluate(() => !!document.activeElement?.closest('footer'));
    const line = await focusedLine(page);
    if (!line) continue;
    stop++;
    say(`${stop}. ${line}`);
    const isSiteHeader = await page.evaluate(
      () =>
        !!document.activeElement?.closest('nav, header') ||
        /^#/.test(document.activeElement?.getAttribute('href') ?? ''),
    );
    if (!isSiteHeader && firstControl === null) firstControl = line;
    if (/^textbox, "Your name/.test(line) && !typed) {
      await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A');
      await page.keyboard.type(NAME, { delay: 40 });
      typed = true;
      say(`   (typed "${NAME}"; now: ${await focusedLine(page)})`);
    }
    if (/^button, "Print the name card"/.test(line) && !seen.print) {
      await page.keyboard.press('Enter');
      seen.print = (await page.evaluate(() => window.__printed ?? 0)) > 0;
      say(
        `   (Enter: print dialog ${seen.print ? 'opened' : 'DID NOT open'}; focus still: ${await focusedLine(page)})`,
      );
    }
    if (/^button, "(Share|Save) the card as a picture"/.test(line)) seen.share = true;
    if (/^link, "Start lesson 1/.test(line)) seen.lesson = true;
    if (inFooter) break;
  }
  if (!typed) fail('the name box was never reached by keyboard');
  if (!seen.print) fail('Print could not be used by keyboard');
  if (!seen.share) fail('the card picture button was never reached by keyboard');
  if (!seen.lesson) fail('the lesson 1 link was never reached by keyboard');
  if (!/^textbox, "Your name/.test(firstControl ?? ''))
    fail(`the first stop after the site header is ${firstControl}, not the name box`);
  else say(`\nFirst stop after the site header: the name box.`);
  say();

  // C. Focus while the result redraws.
  say('## C. Focus while the result appears');
  say();
  await page.goto(url, { waitUntil: 'networkidle' });
  const input = page.getByLabel('Your name, or a short message');
  await input.focus();
  await input.fill('');
  let lost = 0;
  for (const ch of 'Ann Lee') {
    await page.keyboard.type(ch);
    await page.waitForTimeout(150);
    const ok = await page.evaluate(
      () =>
        document.activeElement?.getAttribute('aria-describedby') !== null &&
        document.activeElement?.tagName === 'INPUT',
    );
    if (!ok) lost++;
  }
  if (lost) fail(`focus left the name box ${lost} time(s) while typing`);
  else say('Typed "Ann Lee" one key at a time: focus stayed in the name box after every key (7 of 7).');
  say();

  // D. The live region.
  say('## D. What is announced');
  say();
  await page.goto(url, { waitUntil: 'networkidle' });
  const regions = await page.evaluate(() =>
    [...document.querySelectorAll('#write-your-name [aria-live]')].map((el) => ({
      live: el.getAttribute('aria-live'),
      text: el.textContent.trim(),
      hasBraille: !!el.querySelector('[role="img"], .braille-cell'),
    })),
  );
  say(`Live regions in the name box section: ${regions.length}`);
  for (const r of regions) say(`- aria-live="${r.live}", now: "${r.text}"${r.hasBraille ? ' (CONTAINS BRAILLE)' : ''}`);
  if (regions.some((r) => r.hasBraille))
    fail('a live region contains the braille drawing (it would be read on every key)');
  const box = page.getByLabel('Your name, or a short message');
  await box.fill('');
  await page.waitForTimeout(300);
  await page.evaluate(() => (window.__announced = []));
  await box.fill('Ann');
  await page.waitForTimeout(800);
  const announced = await page.evaluate(() => window.__announced.filter((t, i, a) => t && t !== a[i - 1]));
  say(`\nPasting "Ann" into the box, the live region changed ${announced.length} time(s):`);
  for (const a of announced) say(`- "${a}"`);
  if (announced.length !== 1 || announced[0] !== 'Ann: 4 cells of braille.')
    fail(`expected one announcement, "Ann: 4 cells of braille.", got ${JSON.stringify(announced)}`);
  const braille = await page.locator('#write-your-name [role="img"]').first().getAttribute('aria-label');
  say(`\nThe braille itself, read when a reader moves onto it: "${braille}"`);
  say();
  await browser.close();
}

say('## Only the real voice can still show');
say();
say(
  'How VoiceOver itself speaks and paces this tree in Safari (verbosity, the rotor, whether it reads the polite update while you are typing): that waits for the real walk on the mini.',
);
fs.writeFileSync(outFile, out.join('\n') + '\n');
console.log(
  failures ? `${failures} problem(s); transcript in ${outFile}` : `every check passed; transcript in ${outFile}`,
);
process.exit(failures ? 1 : 0);
