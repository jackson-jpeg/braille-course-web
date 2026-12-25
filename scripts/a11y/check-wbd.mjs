// World Braille Day page in a real browser (lead's brief, 2026-12-23): keyboard use, what a screen
// reader is given, nothing typed sent or stored anywhere, and the card printing on one sheet.
//   node scripts/a11y/check-wbd.mjs [base]          (default http://localhost:3000)
//   WBD_ENGINES=chromium,webkit WBD_PLAYWRIGHT=/path/to/node_modules/playwright node scripts/a11y/check-wbd.mjs
// Exit 0 when every check passes, 1 otherwise. Printing is checked in Chromium (page.pdf is Chromium only).
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const pw = require(process.env.WBD_PLAYWRIGHT || 'playwright');
const base = process.argv[2] ?? 'http://localhost:3000';
const url = `${base}/world-braille-day`;
const engines = (process.env.WBD_ENGINES || 'chromium').split(',');
// A name no page, script or analytics call would contain by chance.
const NAME = 'Quinzel Marrowby';
const LONG = 'Happy World Braille Day from room 12, Ms. K'.slice(0, 40);

let failures = 0;
const fail = (engine, what) => {
  failures++;
  console.log(`FAIL [${engine}] ${what}`);
};
const pass = (engine, what) => console.log(`ok   [${engine}] ${what}`);

async function typeName(page, text) {
  const input = page.getByLabel('Your name, or a short message');
  await input.fill('');
  await input.pressSequentially(text, { delay: 15 });
  await page.waitForTimeout(300);
}

for (const engineName of engines) {
  const browser = await pw[engineName].launch();

  // 1. Nothing typed leaves the page or stays behind.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      window.print = () => {};
    });
    const seen = [];
    page.on('request', (r) => seen.push(`${r.url()} ${r.postData() ?? ''}`));
    await page.goto(url, { waitUntil: 'networkidle' });
    await typeName(page, NAME);
    await page.getByRole('button', { name: 'Print the name card' }).click();
    const dl = page.waitForEvent('download', { timeout: 5000 }).catch(() => null);
    await page.getByRole('button', { name: /card as a picture/ }).click();
    await dl;
    await page.waitForTimeout(2500); // let any analytics beacon go out
    const needles = [NAME, encodeURIComponent(NAME), NAME.replace(' ', '+'), 'Quinzel', 'Marrowby'].map((n) =>
      n.toLowerCase(),
    );
    const leaked = seen.filter((s) => needles.some((n) => s.toLowerCase().includes(n)));
    const kept = await page.evaluate(
      (n) =>
        [
          ['localStorage', JSON.stringify({ ...localStorage })],
          ['sessionStorage', JSON.stringify({ ...sessionStorage })],
          ['cookie', document.cookie],
          ['address', location.href],
        ].filter(([, v]) => v.toLowerCase().includes(n)),
      'marrowby',
    );
    if (leaked.length) fail(engineName, `the name was in ${leaked.length} request(s): ${leaked[0].slice(0, 120)}`);
    else pass(engineName, `the name was in none of ${seen.length} requests`);
    if (kept.length) fail(engineName, `the name was kept in ${kept.map(([k]) => k).join(', ')}`);
    else pass(engineName, 'the name is not in storage, cookies or the address');
    await ctx.close();
  }

  // 2. Keyboard only: reach and use everything from the top of the page; focus always visible.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      window.print = () => {
        window.__printed = (window.__printed ?? 0) + 1;
      };
    });
    await page.goto(url, { waitUntil: 'networkidle' });
    const want = {
      input: false,
      print: false,
      share: false,
      lesson1: false,
    };
    const invisible = [];
    let typed = false;
    for (let i = 0; i < 80; i++) {
      // WebKit moves focus to links with Tab only with this modifier (Safari's default setting).
      await page.keyboard.press(engineName === 'webkit' ? 'Alt+Tab' : 'Tab');
      const f = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        const cs = getComputedStyle(el);
        const ring =
          (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) ||
          (cs.boxShadow && cs.boxShadow !== 'none') ||
          el.matches('input');
        return {
          tag: el.tagName,
          text: (el.getAttribute('aria-label') || el.textContent || el.getAttribute('name') || '').trim().slice(0, 50),
          label: el.labels?.[0]?.textContent ?? '',
          href: el.getAttribute('href'),
          ring,
          inFooter: !!el.closest('footer'),
        };
      });
      if (!f) continue;
      if (!f.ring) invisible.push(`${f.tag} "${f.text}"`);
      if (f.tag === 'INPUT' && f.label.startsWith('Your name') && !typed) {
        want.input = true;
        await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A');
        await page.keyboard.type(NAME);
        typed = true;
      }
      if (f.tag === 'BUTTON' && f.text === 'Print the name card') {
        want.print = true;
        await page.keyboard.press('Enter');
      }
      if (f.tag === 'BUTTON' && /card as a picture/.test(f.text)) want.share = true;
      if (f.tag === 'A' && f.href === '/learn/the-braille-cell' && f.text.startsWith('Start lesson 1'))
        want.lesson1 = true;
      if (f.inFooter) break;
    }
    const printed = await page.evaluate(() => window.__printed ?? 0);
    const cardText = await page.locator('.wbd-card-print').textContent();
    for (const [k, v] of Object.entries(want))
      v ? pass(engineName, `keyboard reaches ${k}`) : fail(engineName, `keyboard never reached ${k}`);
    cardText === NAME
      ? pass(engineName, 'a name typed from the keyboard is drawn on the card')
      : fail(engineName, `the card shows "${cardText}", not the typed name`);
    printed
      ? pass(engineName, 'Enter on Print opens printing')
      : fail(engineName, 'Enter on Print did not open printing');
    invisible.length
      ? fail(engineName, `focus not visible on ${invisible.length}: ${invisible.slice(0, 4).join(', ')}`)
      : pass(engineName, 'focus is visible on every stop');
    await ctx.close();
  }

  // 3. What a screen reader is given: the braille named in words, the status read out, the cells not
  //    read one by one as junk.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'networkidle' });
    await typeName(page, 'Ann');
    const tree = await page.locator('#write-your-name').ariaSnapshot();
    const named =
      /Ann in braille: capital letter indicator, dot 6; letter a, dot 1; letter n, dots 1, 3, 4, 5; letter n, dots 1, 3, 4, 5/.test(
        tree,
      );
    named
      ? pass(engineName, 'the braille row is named in words, dot by dot')
      : fail(engineName, `the braille row's name is not the dots in words:\n${tree.slice(0, 600)}`);
    const live = await page.locator('#write-your-name [aria-live="polite"]').first().textContent();
    /Ann: \d+ cells of braille\./.test(live ?? '')
      ? pass(engineName, `the status line is a live region: "${live}"`)
      : fail(engineName, `the live status reads "${live}"`);
    await typeName(page, 'Zoë');
    const refused = await page.locator('#write-your-name [aria-live="polite"]').first().textContent();
    /cannot write “ë”/.test(refused ?? '')
      ? pass(engineName, 'a letter it cannot write is said in words, nothing guessed')
      : fail(engineName, `refusal reads "${refused}"`);

    // The whole page as the browser hands it to a screen reader: every control has a name, and the
    // name box is the first control after the site's own header and the page title.
    const page_tree = await page.locator('.wbd-page').ariaSnapshot();
    const unnamed = page_tree.split('\n').filter((l) => /- (button|link|textbox|img)\s*(:|$)/.test(l.trim()));
    unnamed.length
      ? fail(engineName, `controls with no name: ${unnamed.slice(0, 3).join(' | ')}`)
      : pass(engineName, 'every control, link and picture on the page has a name');
    const firstControl = page_tree.split('\n').find((l) => /- (button|link|textbox)\b/.test(l.trim())) ?? '';
    /textbox "Your name, or a short message"/.test(firstControl)
      ? pass(engineName, 'the name box is the first control in reading order')
      : fail(engineName, `the first control in reading order is ${firstControl.trim()}`);
    await ctx.close();
  }

  // 4. The card prints on one sheet, Letter and A4, for a short name and the longest message.
  if (engineName === 'chromium') {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'networkidle' });
    for (const text of ['Maya', NAME, LONG, 'A B C D E F G H I J K L M N O P Q R S T', 'W'.repeat(40)]) {
      await typeName(page, text);
      for (const format of ['Letter', 'A4']) {
        const pdf = await page.pdf({ format, printBackground: true });
        const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
        pages === 1
          ? pass(engineName, `"${text}" prints on one ${format} sheet`)
          : fail(engineName, `"${text}" prints on ${pages} ${format} sheets`);
      }
    }
    await ctx.close();
  }
  await browser.close();
}
console.log(failures ? `${failures} problem(s)` : 'World Braille Day: every check passed');
process.exit(failures ? 1 : 0);
