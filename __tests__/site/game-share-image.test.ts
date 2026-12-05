/**
 * Next five 4/5 (2026-12-05): each /games/<id> page has its own share card with the game's name, drawn by the same
 * renderer as the home card (lib/og-card.tsx), so a shared game link previews as that game.
 */
import fs from 'fs';
import path from 'path';
import { GAMES } from '@/lib/games/catalog';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

test('the game share card names the game through the shared renderer', () => {
  const src = read('app/games/[slug]/opengraph-image.tsx');
  expect(src).toContain('renderOgCard');
  expect(src).toMatch(/title: game \? game\.name/);
  expect(GAMES.every((g) => g.name.length > 0 && g.name.length <= 28)).toBe(true);
});

test('the home card uses the same renderer and keeps its title', () => {
  const src = read('app/opengraph-image.tsx');
  expect(src).toContain("title: 'TeachBraille.org'");
  expect(read('lib/og-card.tsx')).toContain('ogImageCells()');
});

test('the share card font ships with the site (no Google Fonts fetch, which served an HTML 404)', () => {
  const src = read('lib/og-card.tsx');
  expect(src).not.toContain('fonts.gstatic.com');
  expect(src).toContain('dm-serif-display-regular.ttf');
  const ttf = fs.readFileSync(path.join(process.cwd(), 'app/fonts/dm-serif-display-regular.ttf'));
  expect(ttf.readUInt32BE(0)).toBe(0x00010000); // TrueType signature
});
