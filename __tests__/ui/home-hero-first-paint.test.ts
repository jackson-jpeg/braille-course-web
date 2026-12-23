/**
 * Home hero (lead, 2026-12-23): Delaney's name, the title and the lines under them show at first
 * paint. On a computer they sat at opacity 0 for seconds behind a delayed `fadeDown` with `both`
 * fill. No rule on these words may run an animation whose keyframes touch opacity or visibility.
 * (The gold name keeps its shimmer: it moves the gradient, never hides the text.)
 */
import { readFileSync } from 'fs';
import { join } from 'path';

const css = readFileSync(join(process.cwd(), 'app/globals.css'), 'utf8');

const HERO_WORDS = [
  /\.hub-hero h1\b/,
  /\.hub-hero-subtitle\b/,
  /\.hub-hero-season\b/,
  /\.hub-hero-day\b/,
  /\.hub-hero-day-(?:title|text|link)\b/,
  /\.hub-hero-content\b/,
  /\.hub-hero-actions\b/,
];

/** Top-level and media-nested rules: [selector, body]. */
function rules(src: string): [string, string][] {
  const out: [string, string][] = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) out.push([m[1].trim(), m[2]]);
  return out;
}

function keyframes(name: string): string {
  const start = css.search(new RegExp(`@keyframes ${name}\\s*\\{`));
  if (start < 0) return '';
  let depth = 0;
  for (let i = css.indexOf('{', start); i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) return css.slice(start, i + 1);
  }
  return '';
}

test('the hero words have no entrance animation that hides them', () => {
  const offenders: string[] = [];
  for (const [selector, body] of rules(css)) {
    if (selector.includes('prefers-reduced-motion')) continue;
    if (!HERO_WORDS.some((r) => r.test(selector))) continue;
    for (const decl of body.matchAll(/animation(?:-name)?\s*:\s*([^;]+);/g)) {
      const names = decl[1].split(',').map((part) => part.trim().split(/\s+/)[0]);
      for (const name of names)
        if (/opacity|visibility/.test(keyframes(name))) offenders.push(`${selector}: ${name}`);
    }
  }
  expect(offenders).toEqual([]);
});

test('the check can see a fade (guards the test itself)', () => {
  expect(keyframes('fadeDown')).toMatch(/opacity/);
  expect(rules('.hub-hero h1 { animation: fadeDown 1s ease-out 0.3s both; }')[0][0]).toMatch(HERO_WORDS[0]);
});
