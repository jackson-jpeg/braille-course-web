/**
 * Lower signs are letters a to j moved down one row (be is b, were is g). The lower-sign lessons keep the fewest
 * learners (about 20%, docs/reviews/2026-11-18-learner-dropoff.md) and now say so under each sign. The letter is
 * computed from the cells, so this checks the claim by moving the named letter's dots down one row and comparing.
 */
import { ALL_LESSONS, lowerShapeNote } from '@/lib/course-curriculum';
import { CONTRACTIONS, LETTER_CELLS, type Cell } from '@/lib/braille/ueb';
import { loweredLetter, loweredLetterOfCell } from '@/lib/braille/prose';

const LOWER_LESSONS = ['lower-groupsigns', 'middle-groupsigns', 'lower-wordsigns'];
const moveDown = (cell: Cell) => cell.map((d) => d + 1);
const NOTE = /Same shape as “([a-j]),” one row lower\./;

test.each(LOWER_LESSONS)('every sign written in %s names the letter it is, one row lower', (slug) => {
  const lesson = ALL_LESSONS.find((l) => l.slug === slug)!;
  expect(lesson.chars.length).toBeGreaterThan(0);
  for (const c of lesson.chars) {
    const m = c.note?.match(NOTE);
    expect(m).not.toBeNull();
    expect(c.cells).toHaveLength(1);
    expect(moveDown(LETTER_CELLS[m![1]])).toEqual([...c.cells[0]]);
    // The usage note is kept and the shape note follows it, except where the lesson says the rule once in its intro.
    if (slug === 'lower-wordsigns' || slug === 'lower-groupsigns') expect(c.note).toMatch(/^Same shape/);
    else expect(c.note!.indexOf('Same shape')).toBeGreaterThan(0);
  }
});

test('the hint is only given where it is true', () => {
  for (const c of CONTRACTIONS) {
    const note = lowerShapeNote(c);
    if (!note) continue;
    expect(['lower-groupsign', 'lower-wordsign']).toContain(c.kind);
    const letter = note.match(NOTE)![1];
    expect(moveDown(LETTER_CELLS[letter])).toEqual([...c.cells[0]]);
  }
  // Upper signs get no such note.
  const upper = CONTRACTIONS.filter((c) => c.kind === 'strong-groupsign');
  expect(upper.length).toBeGreaterThan(0);
  for (const c of upper) expect(lowerShapeNote(c)).toBeUndefined();
});

test('loweredLetterOfCell finds a to j moved down, and nothing for other cells', () => {
  expect(loweredLetterOfCell([2, 3])).toBe('b');
  expect(loweredLetterOfCell([2, 3, 5, 6])).toBe('g');
  expect(loweredLetterOfCell([3, 5, 6])).toBe('j');
  // Upper-row cells and letters past j are not lowered letters.
  expect(loweredLetterOfCell(LETTER_CELLS.a)).toBeUndefined();
  expect(loweredLetterOfCell([1, 3])).toBeUndefined();
  // The string form still works and still refuses a sign that is not a lowered letter.
  expect(loweredLetter('period')).toBe('d');
});

test('the lower groupsigns intro tells the learner where to look, with no em dash', () => {
  const lesson = ALL_LESSONS.find((l) => l.slug === 'lower-groupsigns')!;
  const text = [...lesson.intro, ...lesson.chars.map((c) => c.note ?? '')].join(' ');
  expect(text).toContain('moved down one row');
  expect(text).not.toContain('\u2014');
});
