/**
 * Lesson: Greek Letters (ICEB 4.5.1). Its six reading examples are printed in the rulebook; each must have exactly
 * the rulebook's braille (fixture verified against the PDF by verify-rulebook-examples.py). The rulebook wins over
 * liblouis: any example where liblouis disagrees must be a documented discrepancy (lib/braille/discrepancies.ts)
 * citing this very example; today liblouis agrees on all six. Each example also carries the tempting wrong form for
 * the practice set, which must differ from the rulebook and never be shown as braille to learn.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { ALL_LESSONS, GREEK_EXAMPLES, brailleInventory, getAdjacentLessons } from '@/lib/course-curriculum';
import {
  CONTRACTIONS,
  FINAL_LETTER_GROUPSIGNS,
  GREEK_BY_PRINT,
  GREEK_LETTERS,
  INDICATORS,
  LETTER_CELLS,
  cellsKey,
  cellsToUnicode,
} from '@/lib/braille/ueb';
import { DISCREPANCIES } from '@/lib/braille/discrepancies';
import { FACTS } from '@/lib/braille/prose';
import { transcribeToUnicode } from '@/lib/braille/transcribe';
import { siteInventory } from '@/lib/braille/site-inventory';
import { clearProgress } from '@/lib/progress-storage';
import oracle from '../fixtures/liblouis-oracle.json';
import rulebook from '../fixtures/iceb-rulebook-examples.json';
import signs from '../fixtures/iceb-rulebook-signs.json';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

const lesson = ALL_LESSONS.find((l) => l.slug === 'greek-letters')!;
const louis = oracle.translations as Record<string, string>;
const book = (rulebook as { lesson_examples: { rule: string; print: string; braille: string }[] }).lesson_examples;
const rulebookCells = (print: string) => book.find((x) => x.print === print)?.braille.replace(/ /g, '\u2800');

beforeEach(() => clearProgress());

test('it comes after Accented Letters and before Degrees, Feet and Inches, with its Sprint set', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('accented-letters');
  expect(ALL_LESSONS[i + 1].slug).toBe('degrees-feet-and-inches');
  expect(lesson.practiceGameId).toBe('contraction-sprint');
  expect(lesson.practiceGameProps).toEqual({ focus: 'greek' });
});

test('all 24 Greek letters, and their capitals, are exactly the 4.5 table in the rulebook', () => {
  const table = (signs.entries as { section: string; braille: string; text: string }[]).filter(
    (e) => e.section === '4.5',
  );
  expect(table).toHaveLength(48);
  expect(GREEK_LETTERS).toHaveLength(24);
  for (const g of GREEK_LETTERS) {
    const name = g.name.replace(/^Greek /, '');
    expect([g.name, table.find((e) => e.text === `Greek ${name}`)?.braille]).toEqual([g.name, cellsToUnicode(g.cells)]);
    const cap = cellsToUnicode([...INDICATORS.capitalLetter.cells, ...g.cells]);
    expect([g.name, table.find((e) => e.text === `capital Greek ${name}`)?.braille]).toEqual([g.name, cap]);
    expect(transcribeToUnicode(g.print!)).toBe(cellsToUnicode(g.cells));
    expect(transcribeToUnicode(g.print!.toUpperCase())).toBe(cap);
  }
  // Final sigma is the same sign as sigma ("ς or σ" in the table).
  expect(GREEK_BY_PRINT.get('ς')).toBe(GREEK_BY_PRINT.get('σ'));
});

test('every reading example is a rulebook example with exactly the rulebook braille', () => {
  expect(GREEK_EXAMPLES).toHaveLength(6);
  expect(book.filter((x) => x.rule === '4.5.1').map((x) => x.print)).toEqual(GREEK_EXAMPLES.map((b) => b.word.word));
  expect(lesson.readingWords!.map((w) => w.word)).toEqual(GREEK_EXAMPLES.map((b) => b.word.word));
  expect(lesson.readingNotes).toEqual(GREEK_EXAMPLES.map((b) => b.note));
  for (const b of GREEK_EXAMPLES) {
    expect(b.rule).toBe('4.5.1');
    // The fixture writes a space between words; the cells hold a blank cell there.
    expect([b.word.word, cellsToUnicode(b.word.cells)]).toEqual([b.word.word, rulebookCells(b.word.word)]);
  }
});

test('where liblouis disagrees, the case is a discrepancy citing this example, and the site follows the rulebook', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:greek-letters' && x.table === 'g2');
  let disagree = 0;
  for (const b of GREEK_EXAMPLES) {
    const print = b.word.word;
    expect(inv.some((x) => x.print === print)).toBe(true);
    const d = DISCREPANCIES.find((x) => x.table === 'g2' && x.print === print);
    if (louis[`g2\t${print}`] === cellsToUnicode(b.word.cells)) {
      expect([print, d]).toEqual([print, undefined]);
      continue;
    }
    disagree++;
    expect([print, d?.rule]).toEqual([print, b.rule]);
    expect(d!.rulebookExample.braille.replace(/ /g, '\u2800')).toBe(rulebookCells(print));
    expect(d!.site).toBe(cellsToUnicode(b.word.cells));
  }
  // liblouis agrees with the rulebook on every Greek example.
  expect(disagree).toBe(0);
});

test('each wrong form spells the same print, differs from the rulebook, and is never braille to learn', () => {
  const site = siteInventory();
  for (const b of GREEK_EXAMPLES) {
    expect(b.mistake.word).toBe(b.word.word);
    expect([b.word.word, cellsKey(b.mistake.cells) === cellsKey(b.word.cells)]).toEqual([b.word.word, false]);
    const taught = site.filter(
      (x) => x.where !== 'verification' && x.print === b.word.word && cellsKey(x.cells) === cellsKey(b.mistake.cells),
    );
    expect([b.word.word, taught.map((x) => x.where)]).toEqual([b.word.word, []]);
  }
  // No wrong form is another example's right braille.
  for (const b of GREEK_EXAMPLES)
    expect(GREEK_EXAMPLES.some((o) => cellsKey(o.word.cells) === cellsKey(b.mistake.cells))).toBe(false);
});

test('what the intro and tip say about the cells holds', () => {
  const g = (id: string) => GREEK_LETTERS.find((x) => x.id === id)!;
  expect(FACTS.greekPrefix).toEqual(g('greek-pi').cells[0]);
  expect(g('greek-pi').cells[1]).toEqual(LETTER_CELLS.p);
  expect(g('greek-sigma').cells[1]).toEqual(LETTER_CELLS.s);
  // Eta, theta and chi use the cells of "wh", "th" and "and" (one-cell groupsigns and contraction).
  const one = (text: string) => CONTRACTIONS.find((c) => c.text === text && c.cells.length === 1)!.cells[0];
  expect(g('greek-eta').cells[1]).toEqual(one('wh'));
  expect(g('greek-theta').cells[1]).toEqual(one('th'));
  expect(g('greek-chi').cells[1]).toEqual(one('and'));
  // The tip: inside a word, the same cells as sigma are the final groupsign "less".
  const less = FINAL_LETTER_GROUPSIGNS.find((c) => c.text === 'less')!;
  expect(cellsKey(less.cells)).toBe(cellsKey(g('greek-sigma').cells));
  const intro = lesson.intro.join(' ');
  expect(intro).toContain('rule 4.5)');
  expect(intro).toContain('rule 4.5.1)');
  expect(lesson.chars.map((c) => c.cells)).toEqual(
    ['greek-alpha', 'greek-pi', 'greek-sigma', 'greek-omega'].map((id) => g(id).cells),
  );
});

test('the lesson shows each example in braille with the print hidden until asked for, then the note', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(GREEK_EXAMPLES.length);
  GREEK_EXAMPLES.forEach((b, i) => {
    const item = items[i] as HTMLElement;
    const label = within(item).getByRole('img').getAttribute('aria-label')!;
    expect(label).toMatch(new RegExp(`^Example ${i + 1} in braille: `));
    expect(label.replace(/^Example \d+ in braille: /, '')).not.toContain(b.word.word);
    expect(item.querySelectorAll('[data-braille-cell]')).toHaveLength(b.word.cells.filter((c) => c.length > 0).length);
  });
  fireEvent.click(screen.getByText('Show example 1'));
  expect(items[0].querySelector('.lesson-reading-answer')!.textContent).toBe(
    `${GREEK_EXAMPLES[0].word.word} (${GREEK_EXAMPLES[0].note})`,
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
