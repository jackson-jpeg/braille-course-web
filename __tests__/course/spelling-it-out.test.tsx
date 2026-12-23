/**
 * Lesson: Spelling It Out (ICEB 5.3 to 5.5, 5.7.1, 5.9.1 and 10.12.15). Its twelve reading examples are printed in
 * the rulebook; each must have exactly the rulebook's braille (fixture verified against the PDF by
 * verify-rulebook-examples.py). The rulebook wins over liblouis: liblouis writes a grade 1 symbol indicator before each
 * spelled letter, so every example where it disagrees must be a documented discrepancy (lib/braille/discrepancies.ts)
 * that records liblouis's output and cites this very example. Each example also carries the tempting wrong form for
 * the practice set, which must differ from the rulebook and never be shown as braille to learn.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { ALL_LESSONS, SPELLED_WORDS, brailleInventory, getAdjacentLessons } from '@/lib/course-curriculum';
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

const lesson = ALL_LESSONS.find((l) => l.slug === 'spelling-it-out')!;
const louis = oracle.translations as Record<string, string>;
const book = (rulebook as { lesson_examples: { rule: string; print: string; braille: string }[] }).lesson_examples;
const rulebookCells = (print: string) => book.find((x) => x.print === print)?.braille.replace(/ /g, '\u2800');

beforeEach(() => clearProgress());

test('it comes after Letters on Their Own and before Abbreviations, with its Sprint set', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('letters-on-their-own');
  expect(ALL_LESSONS[i + 1].slug).toBe('abbreviations');
  expect(lesson.practiceGameId).toBe('contraction-sprint');
  expect(lesson.practiceGameProps).toEqual({ focus: 'spelling' });
});

test('every reading example is a rulebook example with exactly the rulebook braille', () => {
  expect(SPELLED_WORDS).toHaveLength(12);
  expect(lesson.readingWords!.map((w) => w.word)).toEqual(SPELLED_WORDS.map((b) => b.word.word));
  expect(lesson.readingNotes).toEqual(SPELLED_WORDS.map((b) => b.note));
  for (const b of SPELLED_WORDS) {
    const e = book.find((x) => x.print === b.word.word);
    expect([b.word.word, e?.rule]).toEqual([b.word.word, b.rule]);
    expect(b.rule).toMatch(/^(5\.[3-9]\.\d|10\.12\.15)$/);
    // The fixture writes a space between words; the cells hold a blank cell there.
    expect([b.word.word, cellsToUnicode(b.word.cells)]).toEqual([b.word.word, rulebookCells(b.word.word)]);
  }
});

test('where liblouis disagrees, the case is a discrepancy citing this example, and the site follows the rulebook', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:spelling-it-out' && x.table === 'g2');
  let disagree = 0;
  for (const b of SPELLED_WORDS) {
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
  // liblouis agrees only on p-p-please, where the rulebook itself uses a symbol indicator per letter.
  expect(disagree).toBe(11);
});

test('each wrong form spells the same print, differs from the rulebook, and is never braille to learn', () => {
  const site = siteInventory();
  for (const b of SPELLED_WORDS) {
    expect(b.mistake.word).toBe(b.word.word);
    expect([b.word.word, cellsKey(b.mistake.cells) === cellsKey(b.word.cells)]).toEqual([b.word.word, false]);
    expect(site.some((x) => x.print === b.word.word && cellsKey(x.cells) === cellsKey(b.mistake.cells))).toBe(false);
  }
  // The wrong form is the one-indicator-per-letter spelling, which is also what liblouis writes.
  for (const b of SPELLED_WORDS.filter((x) => x.word.word !== 'p-p-please'))
    expect([b.word.word, cellsToUnicode(b.mistake.cells)]).toEqual([b.word.word, louis[`g2\t${b.word.word}`]]);
});

test('the signs to write are the grade 1 word indicator, terminator and passage indicator', () => {
  expect(lesson.chars.map((c) => c.cells)).toEqual([
    INDICATORS.grade1Word.cells,
    INDICATORS.grade1Terminator.cells,
    INDICATORS.grade1Passage.cells,
  ]);
  expect(INDICATORS.grade1Passage.rule).toBe('5.4');
  expect(INDICATORS.grade1Terminator.rule).toBe('5.5');
});

test('the intro cites rules 5.3, 5.4, 5.5 and 5.9.1 and names its examples', () => {
  const intro = lesson.intro.join(' ');
  for (const r of ['rule 5.3', 'rule 5.4', 'rule 5.5', 'rule 5.9.1']) expect(intro).toContain(r);
  for (const w of ['s-p-e-l-l-i-n-g', 'p-p-p-p-p-p-p-perishing', 'p-p-please']) {
    expect(intro).toContain(`“${w}`);
    expect(SPELLED_WORDS.some((b) => b.word.word === w)).toBe(true);
  }
});

test('the lesson shows each example in braille with the print hidden until asked for, then the note', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(SPELLED_WORDS.length);
  SPELLED_WORDS.forEach((b, i) => {
    const item = items[i] as HTMLElement;
    const label = within(item).getByRole('img').getAttribute('aria-label')!;
    expect(label).toMatch(new RegExp(`^Example ${i + 1} in braille: `));
    expect(label.replace(/^Example \d+ in braille: /, '')).not.toContain(b.word.word);
    // Every cell is drawn, except that a space is the gap between two words rather than a blank cell.
    expect(item.querySelectorAll('[data-braille-cell]')).toHaveLength(b.word.cells.filter((c) => c.length > 0).length);
  });
  fireEvent.click(screen.getByText('Show example 1'));
  expect(items[0].querySelector('.lesson-reading-answer')!.textContent).toBe(
    `${SPELLED_WORDS[0].word.word} (${SPELLED_WORDS[0].note})`,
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
