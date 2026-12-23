/**
 * Lesson: Dates, Times and Fractions (ICEB 6.6.1, 6.7.1, 11.3.2 and 11.3.3). Its twelve reading examples are printed
 * in the rulebook; each must have exactly the rulebook's braille (fixture verified against the PDF by
 * verify-rulebook-examples.py). The rulebook wins over liblouis: where liblouis starts a new number after a space that
 * is part of one number, the example must be a documented discrepancy (lib/braille/discrepancies.ts) that records
 * liblouis's output and cites this very example. Each example also carries the tempting wrong form for the practice
 * set, which must differ from the rulebook and never be shown as braille to learn.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { ALL_LESSONS, NUMBER_EXAMPLES, brailleInventory, getAdjacentLessons } from '@/lib/course-curriculum';
import { INDICATORS, cellsKey, cellsToUnicode } from '@/lib/braille/ueb';
import { DISCREPANCIES } from '@/lib/braille/discrepancies';
import { siteInventory } from '@/lib/braille/site-inventory';
import { clearProgress } from '@/lib/progress-storage';
import oracle from '../fixtures/liblouis-oracle.json';
import rulebook from '../fixtures/iceb-rulebook-examples.json';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

const lesson = ALL_LESSONS.find((l) => l.slug === 'dates-times-and-fractions')!;
const louis = oracle.translations as Record<string, string>;
const book = (rulebook as { lesson_examples: { rule: string; print: string; braille: string }[] }).lesson_examples;
const rulebookCells = (print: string) => book.find((x) => x.print === print)?.braille.replace(/ /g, '\u2800');

beforeEach(() => clearProgress());

test('it comes after Money, Percent and Other Symbols and before Accented Letters, with its Sprint set', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('symbols');
  expect(ALL_LESSONS[i + 1].slug).toBe('accented-letters');
  expect(lesson.practiceGameId).toBe('contraction-sprint');
  expect(lesson.practiceGameProps).toEqual({ focus: 'numbers' });
});

test('every reading example is a rulebook example with exactly the rulebook braille', () => {
  expect(NUMBER_EXAMPLES).toHaveLength(12);
  expect(lesson.readingWords!.map((w) => w.word)).toEqual(NUMBER_EXAMPLES.map((b) => b.word.word));
  expect(lesson.readingNotes).toEqual(NUMBER_EXAMPLES.map((b) => b.note));
  for (const b of NUMBER_EXAMPLES) {
    const e = book.find((x) => x.print === b.word.word);
    expect([b.word.word, e?.rule]).toEqual([b.word.word, b.rule]);
    expect(b.rule).toMatch(/^(6\.6\.1|6\.7\.1|11\.3\.[23])$/);
    // The fixture writes a space between words; the cells hold a blank cell there.
    expect([b.word.word, cellsToUnicode(b.word.cells)]).toEqual([b.word.word, rulebookCells(b.word.word)]);
  }
});

test('where liblouis disagrees, the case is a discrepancy citing this example, and the site follows the rulebook', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:dates-times-and-fractions' && x.table === 'g2');
  let disagree = 0;
  for (const b of NUMBER_EXAMPLES) {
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
  // liblouis disagrees on the four numbers with spaces inside them (the numeric space, rule 6.6.1).
  expect(disagree).toBe(4);
  expect(NUMBER_EXAMPLES.filter((x) => x.rule === '6.6.1')).toHaveLength(4);
});

test('each wrong form spells the same print, differs from the rulebook, and is never braille to learn', () => {
  const site = siteInventory();
  for (const b of NUMBER_EXAMPLES) {
    expect(b.mistake.word).toBe(b.word.word);
    expect([b.word.word, cellsKey(b.mistake.cells) === cellsKey(b.word.cells)]).toEqual([b.word.word, false]);
    // "verification" items are strings the oracle checks (every discrepancy print, run through the uncontracted
    // transcriber), never shown to a learner. "date: 1947 08 31" has no contraction, so its uncontracted check string
    // is the same cells as the mistake; everything the site teaches must still differ.
    const taught = site.filter(
      (x) => x.where !== 'verification' && x.print === b.word.word && cellsKey(x.cells) === cellsKey(b.mistake.cells),
    );
    expect([b.word.word, taught.map((x) => x.where)]).toEqual([b.word.word, []]);
  }
  // Where liblouis disagrees, the wrong form is what liblouis writes.
  for (const b of NUMBER_EXAMPLES.filter((x) => louis[`g2\t${x.word.word}`] !== cellsToUnicode(x.word.cells)))
    expect([b.word.word, cellsToUnicode(b.mistake.cells)]).toEqual([b.word.word, louis[`g2\t${b.word.word}`]]);
  // No wrong form is another example's right braille.
  for (const b of NUMBER_EXAMPLES)
    expect(NUMBER_EXAMPLES.some((o) => cellsKey(o.word.cells) === cellsKey(b.mistake.cells))).toBe(false);
});

test('the signs to write are the numeric space and the simple fraction line', () => {
  expect(lesson.chars.map((c) => c.cells)).toEqual([INDICATORS.numericSpace.cells, INDICATORS.fractionLine.cells]);
  expect(INDICATORS.numericSpace.rule).toBe('6.6');
  expect(INDICATORS.fractionLine.rule).toBe('11.3.1');
});

test('the intro cites rules 6.7.1, 6.6.1, 11.3.1 and 11.3.3 and names its examples', () => {
  const intro = lesson.intro.join(' ');
  for (const r of ['rule 6.7.1', 'rule 6.6.1', 'rule 11.3.1', 'rule 11.3.3']) expect(intro).toContain(r);
  for (const w of ['3 245 000', '3/8', '½']) {
    expect(intro).toContain(w);
    expect(NUMBER_EXAMPLES.some((b) => b.word.word.includes(w))).toBe(true);
  }
});

test('the lesson shows each example in braille with the print hidden until asked for, then the note', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(NUMBER_EXAMPLES.length);
  NUMBER_EXAMPLES.forEach((b, i) => {
    const item = items[i] as HTMLElement;
    const label = within(item).getByRole('img').getAttribute('aria-label')!;
    expect(label).toMatch(new RegExp(`^Example ${i + 1} in braille: `));
    expect(label.replace(/^Example \d+ in braille: /, '')).not.toContain(b.word.word);
    // Every cell is drawn, except that a space is the gap between two words rather than a blank cell.
    expect(item.querySelectorAll('[data-braille-cell]')).toHaveLength(b.word.cells.filter((c) => c.length > 0).length);
  });
  fireEvent.click(screen.getByText('Show example 1'));
  expect(items[0].querySelector('.lesson-reading-answer')!.textContent).toBe(
    `${NUMBER_EXAMPLES[0].word.word} (${NUMBER_EXAMPLES[0].note})`,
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
