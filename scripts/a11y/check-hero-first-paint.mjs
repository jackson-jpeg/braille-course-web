// Home hero first paint (lead, 2026-12-23): node scripts/a11y/check-hero-first-paint.mjs <url> <outdir> <label>
// Playwright from this repo, or HERO_PLAYWRIGHT=/path/to/node_modules/playwright (needs chromium and webkit).
// Per engine and size: an in-page frame log (requestAnimationFrame) records, from navigation start,
// when the hero h1 first exists and when the h1 and subtitle first reach full opacity, plus the
// first-contentful-paint time. One screenshot as soon as the h1 exists ("first paint").
// Slowed connection, both engines: every request waits HERO_DELAY_MS (default 400 ms) before it is
// answered; Chromium also gets a slow 4G profile (150 ms latency, 1.6 Mbit/s down) and a 4x slower CPU.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium, webkit } = createRequire(import.meta.url)(process.env.HERO_PLAYWRIGHT || 'playwright');

const [url, outdir, label] = process.argv.slice(2);
fs.mkdirSync(outdir, { recursive: true });
const sizes = [
  { name: '375', width: 375, height: 667, mobile: true },
  { name: '390', width: 390, height: 844, mobile: true },
  { name: '430', width: 430, height: 932, mobile: true },
  { name: 'desktop', width: 1440, height: 900, mobile: false },
];

const LOG = () => {
  window.__hero = { exists: null, full: null, firstOpacity: null };
  const tick = () => {
    const h = document.querySelector('.hub-hero h1');
    const sub = document.querySelector('.hub-hero-subtitle');
    const t = performance.now();
    if (h && sub) {
      const o = Number(getComputedStyle(h).opacity);
      const so = Number(getComputedStyle(sub).opacity);
      if (window.__hero.exists === null) {
        window.__hero.exists = Math.round(t);
        window.__hero.firstOpacity = o;
      }
      if (window.__hero.full === null && o >= 0.99 && so >= 0.99) window.__hero.full = Math.round(t);
    }
    if (t < 8000) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

const results = [];
for (const engineName of ['webkit', 'chromium']) {
  const engine = engineName === 'chromium' ? chromium : webkit;
  const browser = await engine.launch();
  for (const s of sizes) {
    const ctx = await browser.newContext({
      viewport: { width: s.width, height: s.height },
      hasTouch: s.mobile,
      deviceScaleFactor: 2,
    });
    await ctx.addInitScript(LOG);
    const page = await ctx.newPage();
    const delay = Number(process.env.HERO_DELAY_MS ?? 400);
    await page.route('**/*', async (route) => {
      await new Promise((r) => setTimeout(r, delay));
      await route.continue();
    });
    if (engineName === 'chromium') {
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 150,
        downloadThroughput: (1.6 * 1024 * 1024) / 8,
        uploadThroughput: (750 * 1024) / 8,
      });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    }
    await page.goto(url, { waitUntil: 'commit' });
    await page.waitForSelector('.hub-hero h1', { state: 'attached', timeout: 60000 });
    await page.screenshot({ path: `${outdir}/${label}-${engineName}-${s.name}-firstpaint.png` });
    await page.waitForTimeout(6000);
    const r = await page.evaluate(() => ({
      ...window.__hero,
      fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? -1),
    }));
    results.push({ engine: engineName, size: s.name, ...r });
    await ctx.close();
  }
  await browser.close();
}
fs.writeFileSync(`${outdir}/${label}-results.json`, JSON.stringify(results, null, 2));
console.table(results);
