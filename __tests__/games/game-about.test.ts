import fs from 'fs';
import path from 'path';
import { GAMES } from '@/lib/games/catalog';
import { GAME_ABOUT } from '@/lib/games/about';
import { getLessonBySlug } from '@/lib/course-curriculum';

const root = path.join(__dirname, '..', '..');
const pageSrc = fs.readFileSync(path.join(root, 'app/games/[slug]/page.tsx'), 'utf8');

/** The component file behind a game, read from the page's VIEWS map. */
function componentSource(id: string): string {
  const re = new RegExp(`'?${id}'?: \\{\\s*Game: dynamic\\(\\(\\) => import\\('@/components/([A-Za-z]+)'\\)`);
  const m = pageSrc.match(re);
  if (!m) throw new Error(`no component for ${id}`);
  return fs.readFileSync(path.join(root, 'components', `${m[1]}.tsx`), 'utf8');
}

/** A game has levels when it draws the level picker, itself or through ChoiceGame. */
function hasLevelPicker(id: string): boolean {
  const src = componentSource(id);
  return /DifficultySelector|ChoiceGame/.test(src);
}

describe('game pages: how to play text (search, 2026-12-17)', () => {
  it('every game has its text, and no text is left over', () => {
    expect(Object.keys(GAME_ABOUT).sort()).toEqual(GAMES.map((g) => g.id).sort());
  });

  it.each(GAMES.map((g) => g.id))('%s links a lesson that exists', (id) => {
    expect(getLessonBySlug(GAME_ABOUT[id].lesson)).toBeDefined();
  });

  it.each(GAMES.map((g) => g.id))('%s lists levels exactly when the game has the level picker', (id) => {
    expect(Boolean(GAME_ABOUT[id].levels)).toBe(hasLevelPicker(id));
  });

  it('has no em dashes and no dot numbers', () => {
    const text = JSON.stringify(GAME_ABOUT);
    expect(text).not.toContain('\u2014');
    expect(text).not.toMatch(/\bdots? \d/i);
  });

  it('the page shows the text and the structured data', () => {
    expect(pageSrc).toContain('className="game-about"');
    expect(pageSrc).toContain("learningResourceType: 'Game'");
    expect(pageSrc).toContain('isAccessibleForFree: true');
  });
});
