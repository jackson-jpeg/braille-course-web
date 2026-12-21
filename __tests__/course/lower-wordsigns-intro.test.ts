/**
 * Lower wordsigns had the lowest completion after lesson 4 (20%, docs/reviews/2026-11-18-learner-dropoff.md).
 * Each card repeated a long rule; on a phone that was three narrow walls of the same text. The rule is now said
 * once in the intro with an example pair, and the three words the lesson does not write are tied to the groupsigns
 * that share their cells. This checks every claim against lib/braille.
 */
import {
  ALL_LESSONS,
  LOWER_WORDSIGN_DRILL,
  LOWER_WORDSIGN_EXAMPLES,
  LOWER_WORDSIGN_TWINS,
  LOWER_WORDSIGNS_NOT_NEXT_TO_LOWER,
  brailleInventory,
} from '@/lib/course-curriculum';
import { CONTRACTIONS, LETTER_CELLS, PUNCTUATION, getContraction } from '@/lib/braille/ueb';

const lesson = ALL_LESSONS.find((l) => l.slug === 'lower-wordsigns')!;
const intro = lesson.intro.join(' ');
const same = (a: readonly (readonly number[])[], b: readonly (readonly number[])[]) =>
  JSON.stringify(a) === JSON.stringify(b);

test('the six lower wordsigns are the three written plus three twins of a lower groupsign', () => {
  const all = CONTRACTIONS.filter((c) => c.kind === 'lower-wordsign').map((c) => c.text);
  expect(all).toHaveLength(6);
  expect([...LOWER_WORDSIGN_DRILL, ...LOWER_WORDSIGN_TWINS.map(([w]) => w)].sort()).toEqual([...all].sort());
  expect(lesson.chars.map((c) => c.print)).toEqual([...LOWER_WORDSIGN_DRILL]);
  for (const [w, g] of LOWER_WORDSIGN_TWINS) {
    expect(same(getContraction(w, 'lower-wordsign').cells, getContraction(g, 'lower-groupsign').cells)).toBe(true);
    expect(intro).toMatch(new RegExp(`“${g},?”`));
  }
});

test('the twins are taught in the lesson the intro names', () => {
  expect(intro).toContain('the groupsigns “be,” “en,” and “in” from Lower Groupsigns');
  expect(intro).toContain('from Lower Groupsigns');
  const named = ALL_LESSONS.find((l) => l.title === 'Lower Groupsigns')!;
  const prints = named.chars.map((c) => c.print);
  for (const [, g] of LOWER_WORDSIGN_TWINS) expect(prints).toContain(g);
  expect(ALL_LESSONS.indexOf(named)).toBeLessThan(ALL_LESSONS.indexOf(lesson));
});

test('the punctuation limit names exactly the ICEB 10.5.1 signs', () => {
  expect([...LOWER_WORDSIGNS_NOT_NEXT_TO_LOWER].sort()).toEqual(['be', 'his', 'was', 'were']);
  expect(intro).toMatch(/Be, were, his and was have one more limit/);
  // The period really is low in the cell: no dot 1 or 4.
  expect((PUNCTUATION.period.cells[0] as readonly number[]).some((d) => d === 1 || d === 4)).toBe(false);
});

test('the example pair: the sign alone, letters before a period', () => {
  const { alone, beforePeriod } = LOWER_WORDSIGN_EXAMPLES;
  expect(same(alone.cells.slice(0, 1), getContraction('his', 'lower-wordsign').cells)).toBe(true);
  expect(same(beforePeriod.cells, [LETTER_CELLS.h, LETTER_CELLS.i, LETTER_CELLS.s, ...PUNCTUATION.period.cells])).toBe(
    true,
  );
  expect(intro).toContain(
    '“his book” uses the sign, but “his.” at the end of a sentence is written h, i, s, then the period.',
  );
  // Both go to the liblouis oracle.
  const inv = brailleInventory().filter((i) => i.where === 'lesson:lower-wordsigns' && i.table === 'g2');
  expect(inv.map((i) => i.print)).toEqual(expect.arrayContaining(['his book', 'his.']));
});

test('each card keeps only its shape hint, and no card repeats the rule', () => {
  for (const c of lesson.chars) {
    expect(c.note).toMatch(/^Same shape as “[a-j],” one row lower\.$/);
    expect(c.note).not.toMatch(/punctuation/);
  }
});
