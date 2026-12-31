/**
 * UX pass item 4 (2026-12-04): /games is a card index and every game has its own URL; no welcome popup; the Daily
 * Challenges read in full; the on-screen keys are readable on a phone.
 */
import { readFileSync, existsSync } from 'fs';
import { act, render, screen } from '@testing-library/react';
import { GAMES, gameById } from '@/lib/games/catalog';
import sitemap from '@/app/sitemap';
import { generateStaticParams } from '@/app/games/[slug]/page';

const ALL_IDS = [
  'wordgame',
  'explorer',
  'hangman',
  'speedmatch',
  'memorymatch',
  'contraction-sprint',
  'number-sense',
  'reflex-dots',
  'sequence',
  'sentence-decoder',
  'bingo',
  'rain',
  'capital-quest',
  'number-lock',
  'punctuation-detective',
  'brailler-challenge',
];
const src = (f: string) => readFileSync(f, 'utf8');

test('every game is in the catalog once, with a name, a skill and a one-sentence blurb (no em dash)', () => {
  expect(GAMES.map((g) => g.id).sort()).toEqual([...ALL_IDS].sort());
  for (const g of GAMES) {
    expect(g.name.length).toBeGreaterThan(2);
    expect(g.skill.length).toBeGreaterThan(2);
    expect(g.blurb).toMatch(/^[A-Z].{20,90}\.$/);
    expect(g.blurb).not.toContain('—');
  }
  expect(gameById('nope')).toBeUndefined();
});

test('each game has its own page, in the sitemap, and the game page knows every one', () => {
  expect(generateStaticParams().map((p) => p.slug)).toEqual(GAMES.map((g) => g.id));
  const urls = sitemap().map((e) => e.url);
  for (const id of ALL_IDS) expect(urls).toContain(`https://teachbraille.org/games/${id}`);
  const page = src('app/games/[slug]/page.tsx');
  for (const id of ALL_IDS) expect(page).toMatch(new RegExp(`(^|\\s|')${id}'?: \\{`, 'm'));
  expect(page).toContain('dynamicParams = false');
});

test('the index links every game and shows no popup; old #anchors forward to the game page', () => {
  const index = src('app/games/page.tsx');
  expect(index).toContain('href={`/games/${g.id}`}');
  expect(index).not.toMatch(/OnboardingModal|GamesNav|QuickStartFAB|dynamic\(/);
  expect(existsSync('components/OnboardingModal.tsx')).toBe(false);
  expect(index).toContain('<GamesHashForward />');
  expect(src('components/ProgressDashboard.tsx')).not.toMatch(/anchor: '#/);
});

test('Daily Challenges wrap in full instead of a cut-off sideways strip', async () => {
  const { default: DailyChallengeBanner } = await import('@/components/DailyChallenge');
  await act(async () => {
    render(<DailyChallengeBanner />);
  });
  const list = screen.getByRole('list', { name: 'Today’s challenges' });
  expect(list.getAttribute('tabindex')).toBeNull();
  expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0);
  const css = src('app/globals.css');
  const last = css.lastIndexOf('.daily-challenge-desc {');
  expect(css.slice(last, last + 200)).toContain('white-space: normal');
});

test('phone keys: letters at least 0.75rem and dots at least 6px', () => {
  const css = src('app/globals.css');
  const block = css.slice(css.lastIndexOf('/* On-screen keys on phones'));
  expect(block).toMatch(/\.hangman-key-dot \{\s*width: 6px;\s*height: 6px;/);
  expect(block).toMatch(/\.hangman-key-letter \{\s*font-size: 0\.78rem;/);
});

test('the top is the heading people search for and two short lines, so the first game is near (the lead, Dec 31)', () => {
  const page = src('app/games/page.tsx');
  expect(page).toMatch(/<h1>\s*Braille <em>games<\/em>\s*<\/h1>/);
  expect(page).toContain('{GAMES.length} free games for adults and kids. No account.');
  expect(page).toMatch(/New to the letters\? Start with <Link href="\/practice">Meet the Six<\/Link>\.\s*<\/p>/);
  const hero = page.slice(page.indexOf('</h1>'), page.indexOf('<StreakBadge'));
  expect(hero.match(/<p /g)).toHaveLength(2);
});
