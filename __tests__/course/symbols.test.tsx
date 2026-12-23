/**
 * Lesson: Money, Percent and Other Symbols (ICEB section 3). Its twelve reading examples are printed in the
 * rulebook under 3.1, 3.7, 3.10, 3.17, 3.19 and 3.21; each must have exactly the rulebook's braille (fixture
 * verified against the PDF by verify-rulebook-examples.py) and liblouis en-ueb-g2's.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { ALL_LESSONS, SYMBOL_EXAMPLES, brailleInventory, getAdjacentLessons } from '@/lib/course-curriculum';
import { LETTER_CELLS, SYMBOLS, cellsToUnicode } from '@/lib/braille/ueb';
import { inventoryKey } from '@/lib/braille/inventory';
import { SYMBOL_IDS } from '@/lib/games/contraction-sprint';
import { clearProgress } from '@/lib/progress-storage';
import oracle from '../fixtures/liblouis-oracle.json';
import rulebook from '../fixtures/iceb-rulebook-examples.json';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

const lesson = ALL_LESSONS.find((l) => l.slug === 'symbols')!;
const louis = oracle.translations as Record<string, string>;
const book = (
  rulebook as { lesson_examples: { rule: string; print: string; braille: string }[] }
).lesson_examples.filter(
  // Section 3, except the degree sign and primes (3.11, 3.15): those are the Degrees, Feet and Inches lesson's.
  (e) => e.rule.startsWith('3.') && !e.rule.startsWith('3.11.') && !e.rule.startsWith('3.15.'),
);

beforeEach(() => clearProgress());

test('it comes after Italic, Bold and Underline and before Dates, Times and Fractions, with its Sprint set', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('italic-bold-underline');
  expect(ALL_LESSONS[i + 1].slug).toBe('dates-times-and-fractions');
  expect(lesson.practiceGameId).toBe('contraction-sprint');
  expect(lesson.practiceGameProps).toEqual({ focus: 'symbols' });
});

test('every example is a section 3 example with exactly the rulebook braille', () => {
  expect(book.map((e) => e.print)).toEqual(SYMBOL_EXAMPLES.map((e) => e.phrase.word));
  expect(lesson.readingWords).toEqual(SYMBOL_EXAMPLES.map((e) => e.phrase));
  for (const e of SYMBOL_EXAMPLES) {
    const b = book.find((x) => x.print === e.phrase.word)!;
    expect([e.phrase.word, b.rule]).toEqual([e.phrase.word, e.rule]);
    // The rulebook prints a space between words; a blank cell is U+2800.
    expect([e.phrase.word, cellsToUnicode(e.phrase.cells)]).toEqual([e.phrase.word, b.braille.replace(/ /g, '⠀')]);
  }
});

test('every example is how liblouis writes it, and is in the oracle-checked inventory', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:symbols');
  for (const e of SYMBOL_EXAMPLES) {
    const item = inv.find((x) => x.print === e.phrase.word)!;
    expect([e.phrase.word, louis[inventoryKey(item)]]).toEqual([e.phrase.word, cellsToUnicode(e.phrase.cells)]);
  }
});

test('every symbol taught appears in at least one example', () => {
  const all = SYMBOL_EXAMPLES.map((e) => e.phrase.word).join(' ');
  for (const c of lesson.chars) {
    const sign = Object.values(SYMBOLS).find((s) => s.name === c.print)!;
    expect([sign.name, all.includes(sign.print)]).toEqual([sign.name, true]);
  }
});

test('what the intro says about the cells holds', () => {
  const money = [SYMBOLS.dollar, SYMBOLS.cent, SYMBOLS.euro, SYMBOLS.pound];
  for (const s of [...money, SYMBOLS.ampersand, SYMBOLS.at]) expect(s.cells[0]).toEqual(SYMBOLS.dollar.cells[0]);
  expect(money.map((s) => s.cells[1])).toEqual(['s', 'c', 'e', 'l'].map((l) => LETTER_CELLS[l]));
  for (const s of [SYMBOLS.plus, SYMBOLS.minus, SYMBOLS.times, SYMBOLS.divide, SYMBOLS.equals])
    expect(s.cells[0]).toEqual(SYMBOLS.plus.cells[0]);
  // Every sign this lesson's practice drills is two cells (the one-cell prime is taught in Degrees, Feet and Inches).
  for (const id of SYMBOL_IDS) expect([id, SYMBOLS[id].cells.length]).toEqual([id, 2]);
});

test('the eight to write are the money signs, ampersand, at, percent and hash sign', () => {
  expect(lesson.chars.map((c) => c.print)).toEqual([
    'dollar sign',
    'cent sign',
    'euro sign',
    'pound sign',
    'ampersand',
    'at sign',
    'percent sign',
    'hash sign',
  ]);
  for (const c of lesson.chars) expect(c.source).toBe('sign');
});

test('the lesson shows each example in braille, then the print and a note', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(SYMBOL_EXAMPLES.length);
  SYMBOL_EXAMPLES.forEach((e, i) => {
    const label = within(items[i] as HTMLElement)
      .getByRole('img')
      .getAttribute('aria-label')!;
    expect(label).toMatch(new RegExp(`^Example ${i + 1} in braille: `));
    expect(items[i].querySelectorAll('[data-braille-cell]')).toHaveLength(
      e.phrase.cells.filter((c) => c.length > 0).length,
    );
  });
  fireEvent.click(screen.getByText('Show example 3'));
  const answer = items[2].querySelector('.lesson-reading-answer')!;
  expect(answer.textContent).toBe(`Sell the candies @ 10¢ each. (${SYMBOL_EXAMPLES[2].note})`);
});

test('no em dash in the lesson copy', () => {
  for (const t of [
    lesson.title,
    lesson.summary,
    ...lesson.intro,
    lesson.tip ?? '',
    lesson.readingIntro ?? '',
    ...(lesson.readingNotes ?? []),
    ...lesson.chars.map((c) => c.note ?? ''),
  ])
    expect(t).not.toContain('—');
});
