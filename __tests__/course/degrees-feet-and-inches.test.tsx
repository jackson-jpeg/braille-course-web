/**
 * Lesson: Degrees, Feet and Inches (ICEB 3.11.1 and 3.15.1). Its ten reading examples are printed in the rulebook;
 * each must have exactly the rulebook's braille (fixture verified against the PDF by verify-rulebook-examples.py).
 * The rulebook wins over liblouis: any example where liblouis disagrees must be a documented discrepancy
 * (lib/braille/discrepancies.ts) citing this very example; today liblouis agrees on all ten. Each example also carries
 * the tempting wrong form for the practice set, which must differ from the rulebook and never be shown as braille to
 * learn.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { SYMBOL_IDS } from '@/lib/games/contraction-sprint';
import { ALL_LESSONS, MEASURE_EXAMPLES, brailleInventory, getAdjacentLessons } from '@/lib/course-curriculum';
import { SYMBOLS, cellsKey, cellsToUnicode } from '@/lib/braille/ueb';
import { DISCREPANCIES } from '@/lib/braille/discrepancies';
import { siteInventory } from '@/lib/braille/site-inventory';
import { clearProgress } from '@/lib/progress-storage';
import oracle from '../fixtures/liblouis-oracle.json';
import rulebook from '../fixtures/iceb-rulebook-examples.json';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

const lesson = ALL_LESSONS.find((l) => l.slug === 'degrees-feet-and-inches')!;
const louis = oracle.translations as Record<string, string>;
const book = (rulebook as { lesson_examples: { rule: string; print: string; braille: string }[] }).lesson_examples;
const rulebookCells = (print: string) => book.find((x) => x.print === print)?.braille.replace(/ /g, '\u2800');

beforeEach(() => clearProgress());

test('it comes after Accented Letters and before Reading Contracted Sentences, with its Sprint set', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('accented-letters');
  expect(ALL_LESSONS[i + 1].slug).toBe('reading-sentences');
  expect(lesson.practiceGameId).toBe('contraction-sprint');
  expect(lesson.practiceGameProps).toEqual({ focus: 'measures' });
});

test('every reading example is a rulebook example with exactly the rulebook braille', () => {
  expect(MEASURE_EXAMPLES).toHaveLength(10);
  expect(lesson.readingWords!.map((w) => w.word)).toEqual(MEASURE_EXAMPLES.map((b) => b.word.word));
  expect(lesson.readingNotes).toEqual(MEASURE_EXAMPLES.map((b) => b.note));
  for (const b of MEASURE_EXAMPLES) {
    const e = book.find((x) => x.print === b.word.word);
    expect([b.word.word, e?.rule]).toEqual([b.word.word, b.rule]);
    expect(b.rule).toMatch(/^3\.(11|15)\.1$/);
    // The fixture writes a space between words; the cells hold a blank cell there.
    expect([b.word.word, cellsToUnicode(b.word.cells)]).toEqual([b.word.word, rulebookCells(b.word.word)]);
  }
});

test('where liblouis disagrees, the case is a discrepancy citing this example, and the site follows the rulebook', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:degrees-feet-and-inches' && x.table === 'g2');
  let disagree = 0;
  for (const b of MEASURE_EXAMPLES) {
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
  // liblouis agrees with the rulebook on every degree and prime example.
  expect(disagree).toBe(0);
});

test('each wrong form spells the same print, differs from the rulebook, and is never braille to learn', () => {
  const site = siteInventory();
  for (const b of MEASURE_EXAMPLES) {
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
  for (const b of MEASURE_EXAMPLES.filter((x) => louis[`g2\t${x.word.word}`] !== cellsToUnicode(x.word.cells)))
    expect([b.word.word, cellsToUnicode(b.mistake.cells)]).toEqual([b.word.word, louis[`g2\t${b.word.word}`]]);
  // No wrong form is another example's right braille.
  for (const b of MEASURE_EXAMPLES)
    expect(MEASURE_EXAMPLES.some((o) => cellsKey(o.word.cells) === cellsKey(b.mistake.cells))).toBe(false);
});

test('the signs to write are the degree sign, prime and double prime', () => {
  expect(lesson.chars.map((c) => c.cells)).toEqual([
    SYMBOLS.degree.cells,
    SYMBOLS.prime.cells,
    SYMBOLS.doublePrime.cells,
  ]);
  expect(SYMBOLS.degree.rule).toBe('3.11');
  expect(SYMBOLS.doublePrime.cells).toEqual([...SYMBOLS.prime.cells, ...SYMBOLS.prime.cells]);
});

test('the intro cites rules 3.11, 3.11.1 and 3.15.1 and names its examples', () => {
  const intro = lesson.intro.join(' ');
  for (const r of ['rule 3.11)', 'rules 3.11.1 and 3.15.1']) expect(intro).toContain(r);
  for (const w of ['21°C', '60 °', '6′', '5′10″', '70° F']) {
    expect(intro).toContain(w);
    expect(MEASURE_EXAMPLES.some((x) => x.word.word === w)).toBe(true);
  }
});

test('the Symbols lesson practice does not quiz the degree sign or primes before this lesson', () => {
  expect(SYMBOL_IDS).not.toContain('degree');
  expect(SYMBOL_IDS).not.toContain('prime');
  expect(SYMBOL_IDS).not.toContain('doublePrime');
});

test('the lesson shows each example in braille with the print hidden until asked for, then the note', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(MEASURE_EXAMPLES.length);
  MEASURE_EXAMPLES.forEach((b, i) => {
    const item = items[i] as HTMLElement;
    const label = within(item).getByRole('img').getAttribute('aria-label')!;
    expect(label).toMatch(new RegExp(`^Example ${i + 1} in braille: `));
    expect(label.replace(/^Example \d+ in braille: /, '')).not.toContain(b.word.word);
    // Every cell is drawn, except that a space is the gap between two words rather than a blank cell.
    expect(item.querySelectorAll('[data-braille-cell]')).toHaveLength(b.word.cells.filter((c) => c.length > 0).length);
  });
  fireEvent.click(screen.getByText('Show example 1'));
  expect(items[0].querySelector('.lesson-reading-answer')!.textContent).toBe(
    `${MEASURE_EXAMPLES[0].word.word} (${MEASURE_EXAMPLES[0].note})`,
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
