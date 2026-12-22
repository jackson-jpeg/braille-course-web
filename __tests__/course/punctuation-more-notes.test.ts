/**
 * Lesson 11 (More Punctuation) kept the fewest learners of the early course (24%) and showed six of its seven signs
 * with no note. Each note now ties the sign to one the learner already knows; this checks every claim on the cells.
 */
import { ALL_LESSONS } from '@/lib/course-curriculum';
import { LETTER_CELLS, PUNCTUATION, type Cell } from '@/lib/braille/ueb';

const lesson = ALL_LESSONS.find((l) => l.slug === 'punctuation-more')!;
const note = (name: string) => lesson.chars.find((c) => c.print === name)?.note ?? '';
const moveDown = (cell: Cell) => cell.map((d) => d + 1);

test('every sign in the lesson has a note, with no em dash and no template left unfilled', () => {
  for (const c of lesson.chars) {
    expect(c.note).toBeTruthy();
    expect(c.note).not.toContain('\u2014');
    expect(c.note).not.toMatch(/[{}]/);
  }
});

test('the quotation marks are lowered letters, and the opening one is the question mark cell', () => {
  const open = note(PUNCTUATION.openQuote.name).match(/A lowered ([a-j]),/)![1];
  expect(moveDown(LETTER_CELLS[open])).toEqual([...PUNCTUATION.openQuote.cells[0]]);
  expect(PUNCTUATION.openQuote.cells).toEqual(PUNCTUATION.question.cells);
  const close = note(PUNCTUATION.closeQuote.name).match(/A lowered ([a-j])\./)![1];
  expect(moveDown(LETTER_CELLS[close])).toEqual([...PUNCTUATION.closeQuote.cells[0]]);
});

test('the hyphen sits low in the cell, the dash ends with it, and both parentheses share a first cell', () => {
  expect(PUNCTUATION.hyphen.cells).toHaveLength(1);
  expect(PUNCTUATION.hyphen.cells[0].every((d) => d === 3 || d === 6)).toBe(true);
  expect(note(PUNCTUATION.dash.name)).toContain('The second is the hyphen.');
  expect(PUNCTUATION.dash.cells).toHaveLength(2);
  expect(PUNCTUATION.dash.cells[1]).toEqual(PUNCTUATION.hyphen.cells[0]);
  expect(note(PUNCTUATION.closeParen.name)).toContain('The first is the same as in the opening one.');
  expect(note(PUNCTUATION.openParen.name)).toContain('The closing one starts the same way.');
  expect(PUNCTUATION.openParen.cells).toHaveLength(2);
  expect(PUNCTUATION.closeParen.cells).toHaveLength(2);
  expect(PUNCTUATION.closeParen.cells[0]).toEqual(PUNCTUATION.openParen.cells[0]);
});
