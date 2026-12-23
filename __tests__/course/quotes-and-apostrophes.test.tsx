/**
 * Lesson: Quotes and Apostrophes (ICEB 7.6.1 to 7.6.3, 7.6.5 and 7.6.6). Its twelve reading examples are printed in
 * the rulebook; each must have exactly the rulebook's braille (fixture verified against the PDF by
 * verify-rulebook-examples.py). The rulebook wins over liblouis: where liblouis takes an apostrophe for a single quote
 * or a single quote for an apostrophe, the example must be a documented discrepancy (lib/braille/discrepancies.ts)
 * that records liblouis's output and cites this very example. Each example also carries the tempting wrong form for
 * the practice set, which must differ from the rulebook and never be shown as braille to learn.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { ALL_LESSONS, QUOTE_EXAMPLES, brailleInventory, getAdjacentLessons } from '@/lib/course-curriculum';
import { PUNCTUATION, cellsKey, cellsToUnicode } from '@/lib/braille/ueb';
import { DISCREPANCIES } from '@/lib/braille/discrepancies';
import { siteInventory } from '@/lib/braille/site-inventory';
import { clearProgress } from '@/lib/progress-storage';
import oracle from '../fixtures/liblouis-oracle.json';
import rulebook from '../fixtures/iceb-rulebook-examples.json';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

const lesson = ALL_LESSONS.find((l) => l.slug === 'quotes-and-apostrophes')!;
const louis = oracle.translations as Record<string, string>;
const book = (rulebook as { lesson_examples: { rule: string; print: string; braille: string }[] }).lesson_examples;
const rulebookCells = (print: string) => book.find((x) => x.print === print)?.braille.replace(/ /g, '\u2800');

beforeEach(() => clearProgress());

test('it comes after Italic, Bold and Underline and before Money, Percent and Other Symbols, with its Sprint set', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('italic-bold-underline');
  expect(ALL_LESSONS[i + 1].slug).toBe('symbols');
  expect(lesson.practiceGameId).toBe('contraction-sprint');
  expect(lesson.practiceGameProps).toEqual({ focus: 'quotes' });
});

test('every reading example is a rulebook example with exactly the rulebook braille', () => {
  expect(QUOTE_EXAMPLES).toHaveLength(12);
  expect(lesson.readingWords!.map((w) => w.word)).toEqual(QUOTE_EXAMPLES.map((b) => b.word.word));
  expect(lesson.readingNotes).toEqual(QUOTE_EXAMPLES.map((b) => b.note));
  for (const b of QUOTE_EXAMPLES) {
    const e = book.find((x) => x.print === b.word.word);
    expect([b.word.word, e?.rule]).toEqual([b.word.word, b.rule]);
    expect(b.rule).toMatch(/^7\.6\.[1-6]$/);
    // The fixture writes a space between words; the cells hold a blank cell there.
    expect([b.word.word, cellsToUnicode(b.word.cells)]).toEqual([b.word.word, rulebookCells(b.word.word)]);
  }
});

test('where liblouis disagrees, the case is a discrepancy citing this example, and the site follows the rulebook', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:quotes-and-apostrophes' && x.table === 'g2');
  let disagree = 0;
  for (const b of QUOTE_EXAMPLES) {
    const print = b.word.word;
    expect(inv.some((x) => x.print === print)).toBe(true);
    const d = DISCREPANCIES.find((x) => x.table === 'g2' && x.print === print);
    if (louis[`g2\t${print}`] === cellsToUnicode(b.word.cells)) {
      expect([print, d]).toEqual([print, undefined]);
      continue;
    }
    disagree++;
    expect([print, d?.rule]).toEqual([print, b.rule]);
    expect(d!.rulebookExample.print).toBe(print);
    expect(d!.rulebookExample.braille.replace(/ /g, '\u2800')).toBe(rulebookCells(print));
    expect(d!.site).toBe(cellsToUnicode(b.word.cells));
    expect(d!.liblouis).toBe(louis[`g2\t${print}`]);
  }
  // liblouis disagrees on 'Hamlet' (straight single quotes), ’n’ and ’Tis (apostrophes).
  expect(disagree).toBe(3);
});

test('each wrong form spells the same print, differs from the rulebook, and is never braille to learn', () => {
  const site = siteInventory();
  for (const b of QUOTE_EXAMPLES) {
    expect(b.mistake.word).toBe(b.word.word);
    expect([b.word.word, cellsKey(b.mistake.cells) === cellsKey(b.word.cells)]).toEqual([b.word.word, false]);
    expect(site.some((x) => x.print === b.word.word && cellsKey(x.cells) === cellsKey(b.mistake.cells))).toBe(false);
  }
  // Where liblouis disagrees, the wrong form is what liblouis writes.
  for (const b of QUOTE_EXAMPLES.filter((x) => louis[`g2\t${x.word.word}`] !== cellsToUnicode(x.word.cells)))
    expect([b.word.word, cellsToUnicode(b.mistake.cells)]).toEqual([b.word.word, louis[`g2\t${b.word.word}`]]);
  // No wrong form is another example's right braille.
  for (const b of QUOTE_EXAMPLES)
    expect(QUOTE_EXAMPLES.some((o) => cellsKey(o.word.cells) === cellsKey(b.mistake.cells))).toBe(false);
});

test('the signs to write are the single quotes and the apostrophe', () => {
  expect(lesson.chars.map((c) => c.cells)).toEqual([
    PUNCTUATION.openSingleQuote.cells,
    PUNCTUATION.closeSingleQuote.cells,
    PUNCTUATION.apostrophe.cells,
  ]);
  expect(PUNCTUATION.openSingleQuote.rule).toBe('7.6.2');
  expect(PUNCTUATION.apostrophe.rule).toBe('7.6.6');
});

test('the intro cites rules 7.6.1, 7.6.2, 7.6.3 and 7.6.6 and names its examples', () => {
  const intro = lesson.intro.join(' ');
  for (const r of ['rule 7.6.1', 'rule 7.6.2', 'rule 7.6.3', 'rule 7.6.6']) expect(intro).toContain(r);
  for (const w of ['’Tis', 'Jones’']) expect(QUOTE_EXAMPLES.some((b) => b.word.word.includes(w))).toBe(true);
  expect(intro).toContain('“’Tis”');
  expect(intro).toContain('“Jones’,”');
});

test('the lesson shows each example in braille with the print hidden until asked for, then the note', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(QUOTE_EXAMPLES.length);
  QUOTE_EXAMPLES.forEach((b, i) => {
    const item = items[i] as HTMLElement;
    const label = within(item).getByRole('img').getAttribute('aria-label')!;
    expect(label).toMatch(new RegExp(`^Example ${i + 1} in braille: `));
    expect(label.replace(/^Example \d+ in braille: /, '')).not.toContain(b.word.word);
    // Every cell is drawn, except that a space is the gap between two words rather than a blank cell.
    expect(item.querySelectorAll('[data-braille-cell]')).toHaveLength(b.word.cells.filter((c) => c.length > 0).length);
  });
  fireEvent.click(screen.getByText('Show example 1'));
  expect(items[0].querySelector('.lesson-reading-answer')!.textContent).toBe(
    `${QUOTE_EXAMPLES[0].word.word} (${QUOTE_EXAMPLES[0].note})`,
  );
});

test('no em dash in the lesson copy', () => {
  for (const t of [
    lesson.title,
    lesson.summary,
    ...lesson.intro,
    lesson.tip ?? '',
    lesson.readingIntro ?? '',
    ...(lesson.readingNotes ?? []),
  ])
    expect(t).not.toContain('—');
});
