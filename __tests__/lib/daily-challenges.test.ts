import { articleFor, generateChallenge } from '@/lib/daily-challenges';
import type { GameId } from '@/lib/progress-types';

/* Every game in the daily pool (lib/daily-challenges.ts GAME_POOL). */
const POOL: GameId[] = [
  'speedmatch',
  'wordgame',
  'hangman',
  'memorymatch',
  'contraction-sprint',
  'number-sense',
  'reflex-dots',
  'sequence',
  'sentence-decoder',
  'bingo',
  'rain',
];

/* The numbers as they are said, so the test does not repeat the code's own rule. */
const SPOKEN: Record<number, string> = {
  1: 'one',
  2: 'two',
  3: 'three',
  4: 'four',
  5: 'five',
  6: 'six',
  7: 'seven',
  8: 'eight',
  9: 'nine',
  10: 'ten',
  11: 'eleven',
  12: 'twelve',
  13: 'thirteen',
  14: 'fourteen',
  15: 'fifteen',
  16: 'sixteen',
  17: 'seventeen',
  18: 'eighteen',
  19: 'nineteen',
  20: 'twenty',
  21: 'twenty-one',
  22: 'twenty-two',
  23: 'twenty-three',
};
/* "one" starts with a vowel letter and a "w" sound, so it takes "a". */
const spokenArticle = (n: number) => (/^[aeiou]/.test(SPOKEN[n]) && SPOKEN[n] !== 'one' ? 'an' : 'a');

/** Every challenge a game can set: the random number walked from 0 to just under 1 in 1,000 steps. */
function everyChallenge(gameId: GameId) {
  const byTarget = new Map<number, string>();
  for (let i = 0; i < 1000; i++) {
    const c = generateChallenge(gameId, () => i / 1000, 0);
    byTarget.set(c.target, c.description);
  }
  return byTarget;
}

test('the Speed Match streak says "a" or "an" correctly for every number it can pick, 8 to 19', () => {
  const all = everyChallenge('speedmatch');
  expect([...all.keys()].sort((a, b) => a - b)).toEqual([8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
  for (const [n, description] of all) {
    expect(description).toBe(`Get ${spokenArticle(n)} ${n}-streak in Speed Match`);
  }
  expect(all.get(11)).toBe('Get an 11-streak in Speed Match');
});

test.each(POOL)('%s: no challenge puts the wrong "a" or "an" before a number', (gameId) => {
  const all = everyChallenge(gameId);
  expect(all.size).toBeGreaterThan(1);
  for (const [n, description] of all) {
    expect(SPOKEN[n]).toBeDefined();
    const said = description.match(/\b(an?) (\d+)/i);
    if (said) expect(said[1]).toBe(spokenArticle(Number(said[2])));
  }
});

test('articleFor follows the spoken number', () => {
  for (const n of Object.keys(SPOKEN).map(Number)) expect(articleFor(n)).toBe(spokenArticle(n));
  expect(articleFor(80)).toBe('an');
  expect(articleFor(110)).toBe('a');
  expect(articleFor(180)).toBe('a');
});
