/**
 * Contrast of the decorative headline and tagline colours (UX pass 2026-11-30, item 1). axe cannot measure
 * gradient text (background-clip: text), so this reads app/globals.css directly: every stop of every gold gradient
 * on a light hero must reach 3:1 (large text) on the light page colours, and the script taglines 4.5:1 (they are
 * under 24px on a phone, so they count as body text).
 */
import { readFileSync } from 'fs';
import { join } from 'path';

const css = readFileSync(join(process.cwd(), 'app/globals.css'), 'utf8');
const root = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')));
const token = (name: string) => {
  const m = root.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`no token --${name}`);
  return m[1];
};
const resolve = (v: string) => (v.startsWith('var(') ? token(v.slice(6, -1).trim()) : v);

const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const LIGHT_BACKGROUNDS = ['cream', 'section-bg', 'gold-soft'].map(token).concat('#ffffff');

/** Every rule body with `selector {` exactly. */
const rule = (selector: string) => {
  const i = css.indexOf(`\n${selector} {`);
  if (i < 0) throw new Error(`no rule ${selector}`);
  return css.slice(i, css.indexOf('}', i));
};

const LIGHT_HERO_GRADIENT_WORDS = [
  '.hero h1 em',
  '.hub-hero h1 em',
  '.appointments-hero h1 em',
  '.services-hero h1 em',
  '.games-hero h1 em',
  '.intro-hero h1 em',
];

test.each(LIGHT_HERO_GRADIENT_WORDS)('%s: every gradient stop is 3:1 or more on the light backgrounds', (sel) => {
  const body = rule(sel);
  const grad = body.match(/linear-gradient\(([^;]*)\);/)![1];
  const stops = [...grad.matchAll(/(var\(--[a-z-]+\)|#[0-9a-fA-F]{6})\s+\d+%/g)].map((m) => resolve(m[1]));
  expect(stops.length).toBeGreaterThanOrEqual(2);
  for (const s of stops)
    for (const bg of LIGHT_BACKGROUNDS) expect([sel, s, bg, ratio(s, bg) >= 3]).toEqual([sel, s, bg, true]);
});

test.each(['.hero-subtitle', '.hub-hero-subtitle'])('%s: the script tagline is 4.5:1 or more', (sel) => {
  const color = resolve(
    rule(sel)
      .match(/\n\s*color:\s*([^;]+);/)![1]
      .trim(),
  );
  for (const bg of LIGHT_BACKGROUNDS) expect([sel, bg, ratio(color, bg) >= 4.5]).toEqual([sel, bg, true]);
});

test('no light-hero gradient word uses the old light gold stops', () => {
  for (const sel of LIGHT_HERO_GRADIENT_WORDS) expect(rule(sel)).not.toMatch(/#e8c06a|var\(--gold\) 0%/);
});
