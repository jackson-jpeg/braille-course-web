/**
 * Lesson 1 read (2026-12-05): the braille writer's "Keys F D S and J K L" line is for keyboards, so touch screens
 * (no hover) do not show it. Same rule as the hover hint in UX pass item 7.
 */
import fs from 'fs';
import path from 'path';

const css = fs.readFileSync(path.join(process.cwd(), 'app/globals.css'), 'utf8');

test('the writer keyboard line is hidden on touch screens', () => {
  const blocks = css.split('@media (hover: none) {').slice(1);
  expect(blocks.some((b) => /\.brailler-hint\s*\{\s*display: none;/.test(b.slice(0, 600)))).toBe(true);
});
