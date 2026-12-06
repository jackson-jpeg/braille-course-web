/** UX pass item 8 (2026-12-05): no grid ends on one card alone under a fuller row. */
import fs from 'fs';
import path from 'path';
import { ALL_LESSONS } from '@/lib/course-curriculum';
import { GAMES } from '@/lib/games/catalog';
import { hasOrphan, lessonCharColumns, orphanFreeColumns } from '@/lib/grid-columns';

test('orphanFreeColumns never leaves one card alone, for any count up to 40 and any max from 2 to 6', () => {
  for (let max = 2; max <= 6; max++)
    for (let n = 1; n <= 40; n++) expect(hasOrphan(n, orphanFreeColumns(n, max))).toBe(false);
});

test('every lesson letter list is orphan-free at all three widths', () => {
  for (const lesson of ALL_LESSONS) {
    const n = lesson.chars?.length ?? 0;
    if (!n) continue;
    const c = lessonCharColumns(n);
    for (const cols of [c.wide, c.mid, c.narrow])
      expect([lesson.slug, hasOrphan(n, cols)]).toEqual([lesson.slug, false]);
    expect(c.wide).toBeLessThanOrEqual(6);
    expect(c.narrow).toBeLessThanOrEqual(4);
  }
});

test('the fixed CSS grids fit their card counts', () => {
  const css = fs.readFileSync(path.join(process.cwd(), 'app/globals.css'), 'utf8');
  const block = css.slice(css.indexOf('No lone last card (UX pass item 8'));
  // 16 games in 1, 2 or 4 columns.
  for (const cols of [1, 2, 4]) expect(hasOrphan(GAMES.length, cols)).toBe(false);
  expect(block).toMatch(/\.games-index-grid \{\s*grid-template-columns: repeat\(4, 1fr\);/);
  // Home and Services: three then two on wide screens.
  expect(block).toMatch(/:nth-child\(3n \+ 1\):nth-last-child\(2\) ~ \*/);
  expect(block).toMatch(/\.daily-challenge-list \{\s*grid-template-columns: repeat\(3, 1fr\);/);
});
