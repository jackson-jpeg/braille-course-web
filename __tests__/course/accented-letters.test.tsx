/**
 * Lesson: Accented Letters (ICEB 4.2, modifiers). Its twelve reading examples are printed in the rulebook under
 * 4.2.1 to 4.2.4; each must have exactly the rulebook's braille (fixture verified against the PDF by
 * verify-rulebook-examples.py) and liblouis en-ueb-g2's.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { ALL_LESSONS, ACCENT_EXAMPLES, brailleInventory, getAdjacentLessons } from '@/lib/course-curriculum';
import { INDICATORS, LETTER_CELLS, MODIFIERS, cellsToUnicode, getContraction } from '@/lib/braille/ueb';
import { transcribe } from '@/lib/braille/transcribe';
import { inventoryKey } from '@/lib/braille/inventory';
import { clearProgress } from '@/lib/progress-storage';
import oracle from '../fixtures/liblouis-oracle.json';
import rulebook from '../fixtures/iceb-rulebook-examples.json';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

const lesson = ALL_LESSONS.find((l) => l.slug === 'accented-letters')!;
const louis = oracle.translations as Record<string, string>;
const book = (
  rulebook as { lesson_examples: { rule: string; print: string; braille: string }[] }
).lesson_examples.filter(
  // Section 4, except the Greek letters (4.5): those are the Greek Letters lesson's.
  (e) => e.rule.startsWith('4.') && !e.rule.startsWith('4.5.'),
);
const ex = (p: string) => ACCENT_EXAMPLES.find((e) => e.phrase.word === p)!;

beforeEach(() => clearProgress());

test('it comes after Dates, Times and Fractions and before Greek Letters, with its Sprint set', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('dates-times-and-fractions');
  expect(ALL_LESSONS[i + 1].slug).toBe('greek-letters');
  expect(lesson.practiceGameId).toBe('contraction-sprint');
  expect(lesson.practiceGameProps).toEqual({ focus: 'accents' });
});

test('every example is a rule 4.2 example with exactly the rulebook braille', () => {
  expect(book.map((e) => e.print)).toEqual(ACCENT_EXAMPLES.map((e) => e.phrase.word));
  expect(lesson.readingWords).toEqual(ACCENT_EXAMPLES.map((e) => e.phrase));
  for (const e of ACCENT_EXAMPLES) {
    const b = book.find((x) => x.print === e.phrase.word)!;
    expect([e.phrase.word, b.rule]).toEqual([e.phrase.word, e.rule]);
    // The rulebook prints a space between words; a blank cell is U+2800.
    expect([e.phrase.word, cellsToUnicode(e.phrase.cells)]).toEqual([e.phrase.word, b.braille.replace(/ /g, '⠀')]);
  }
});

test('every example is how liblouis writes it, and is in the oracle-checked inventory', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:accented-letters');
  for (const e of ACCENT_EXAMPLES) {
    const item = inv.find((x) => x.print === e.phrase.word)!;
    expect([e.phrase.word, louis[inventoryKey(item)]]).toEqual([e.phrase.word, cellsToUnicode(e.phrase.cells)]);
  }
});

test('transcribe writes an accented letter as the modifier, then the letter; a capital indicator goes first', () => {
  expect(transcribe('é')).toEqual([...MODIFIERS.acute.cells, LETTER_CELLS.e]);
  expect(transcribe('É')).toEqual([...INDICATORS.capitalLetter.cells, ...MODIFIERS.acute.cells, LETTER_CELLS.e]);
  expect(transcribe('ñ')).toEqual([...MODIFIERS.tilde.cells, LETTER_CELLS.n]);
  expect(transcribe('ç')).toEqual([...MODIFIERS.cedilla.cells, LETTER_CELLS.c]);
  // 4.2.3: a modifier does not end capitalized word mode.
  expect(transcribe('AOÛT')).toEqual([
    ...INDICATORS.capitalWord.cells,
    LETTER_CELLS.a,
    LETTER_CELLS.o,
    ...MODIFIERS.circumflex.cells,
    LETTER_CELLS.u,
    LETTER_CELLS.t,
  ]);
});

test('what the notes say about contractions holds', () => {
  // 4.2.4: a modified letter is never part of a contraction.
  const has = (p: string, text: string) => ex(p).phrase.pieces.some((x) => x.contraction?.text === text);
  expect(has('Händel', 'and')).toBe(false);
  expect(has('théâtre', 'the')).toBe(false);
  expect(has('théâtre', 'th')).toBe(true);
  expect(has('blessèd', 'less')).toBe(true);
  expect(has('blessèd', 'ed')).toBe(false);
  expect(has('Général de Gaulle', 'en')).toBe(false);
  expect(has('Général de Gaulle', 'er')).toBe(false);
  expect(has('Étienne', 'en')).toBe(true);
  expect(has('Im Frühling', 'ing')).toBe(true);
  expect(getContraction('and').cells).not.toEqual([]);
});

test('what the intro says about the cells holds', () => {
  const taught = [MODIFIERS.acute, MODIFIERS.grave, MODIFIERS.circumflex, MODIFIERS.diaeresis, MODIFIERS.cedilla];
  for (const m of [...taught, MODIFIERS.tilde]) expect(m.cells[0]).toEqual(MODIFIERS.acute.cells[0]);
  const all = Object.values(MODIFIERS);
  const sameStart = all.filter((m) => m.cells[0].join() === MODIFIERS.acute.cells[0].join());
  expect(sameStart.length * 2).toBeGreaterThan(all.length); // "Most modifiers start with" that cell
  for (const m of all) expect(m.cells).toHaveLength(2);
});

test('the six to write are the acute, grave, circumflex, diaeresis, cedilla and tilde', () => {
  expect(lesson.chars.map((c) => c.print)).toEqual([
    'acute accent',
    'grave accent',
    'circumflex',
    'diaeresis (umlaut)',
    'cedilla',
    'tilde',
  ]);
  for (const c of lesson.chars) expect(c.source).toBe('sign');
  const all = ACCENT_EXAMPLES.map((e) => e.phrase.word.normalize('NFD')).join(' ');
  for (const c of lesson.chars) {
    const m = Object.values(MODIFIERS).find((x) => x.name === c.print)!;
    expect([m.name, all.includes(m.print)]).toEqual([m.name, true]);
  }
});

test('the lesson shows each example in braille, then the print and a note', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(ACCENT_EXAMPLES.length);
  ACCENT_EXAMPLES.forEach((e, i) => {
    const label = within(items[i] as HTMLElement)
      .getByRole('img')
      .getAttribute('aria-label')!;
    expect(label).toMatch(new RegExp(`^Example ${i + 1} in braille: `));
    expect(items[i].querySelectorAll('[data-braille-cell]')).toHaveLength(
      e.phrase.cells.filter((c) => c.length > 0).length,
    );
  });
  fireEvent.click(screen.getByText('Show example 1'));
  const answer = items[0].querySelector('.lesson-reading-answer')!;
  expect(answer.textContent).toBe(`crème brûlée (${ACCENT_EXAMPLES[0].note})`);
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
