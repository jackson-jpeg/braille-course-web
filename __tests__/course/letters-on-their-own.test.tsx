/**
 * Lesson: Letters on Their Own (ICEB 5.2.1, 5.7.1, 5.7.2, 5.8.1). Once b means "but", a lone letter b needs the
 * grade 1 indicator. Its twelve reading examples are printed in the rulebook under 5.2.1 and 5.7; each must have
 * exactly the rulebook's braille (fixture verified against the PDF by verify-rulebook-examples.py) and liblouis
 * en-ueb-g2's.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import {
  ALL_LESSONS,
  GRADE1_EXAMPLES,
  WORDSIGN_LETTERS,
  brailleInventory,
  getAdjacentLessons,
  letterOnItsOwn,
  SPELLED_WORDS,
} from '@/lib/course-curriculum';
import { contractedPhrase } from '@/lib/braille/contracted';
import { ALPHABETIC_WORDSIGNS, INDICATORS, LETTER_CELLS, cellsToUnicode, getShortform } from '@/lib/braille/ueb';
import { clearProgress } from '@/lib/progress-storage';
import oracle from '../fixtures/liblouis-oracle.json';
import rulebook from '../fixtures/iceb-rulebook-examples.json';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

const lesson = ALL_LESSONS.find((l) => l.slug === 'letters-on-their-own')!;
const louis = oracle.translations as Record<string, string>;
const book = (
  rulebook as { lesson_examples: { rule: string; print: string; braille: string }[] }
)// Rule 5 examples of spelled words belong to the Spelling It Out lesson.
.lesson_examples
  .filter((e) => e.rule.startsWith('5.') && !SPELLED_WORDS.some((b) => b.word.word === e.print));
const G1 = INDICATORS.grade1Symbol.cells[0];
const wordsign = (l: string) => ALPHABETIC_WORDSIGNS.find(([, x]) => x === l)![0];

beforeEach(() => clearProgress());

test('it comes after Prefixes and Suffixes and before Spelling It Out, with its Sprint set', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('prefixes-and-suffixes');
  expect(ALL_LESSONS[i + 1].slug).toBe('spelling-it-out');
  expect(lesson.practiceGameId).toBe('contraction-sprint');
  expect(lesson.practiceGameProps).toEqual({ focus: 'standalone' });
});

test('every example is a rule 5.2.1 or 5.7 example with exactly the rulebook braille', () => {
  expect(book.map((e) => e.print)).toEqual(GRADE1_EXAMPLES.map((e) => e.phrase.word));
  expect(lesson.readingWords).toEqual(GRADE1_EXAMPLES.map((e) => e.phrase));
  for (const ex of GRADE1_EXAMPLES) {
    const e = book.find((x) => x.print === ex.phrase.word)!;
    expect([ex.phrase.word, e.rule]).toEqual([ex.phrase.word, ex.rule]);
    // The rulebook prints a space between words; a blank cell is U+2800.
    expect([ex.phrase.word, cellsToUnicode(ex.phrase.cells)]).toEqual([
      ex.phrase.word,
      e.braille.replace(/ /g, '\u2800'),
    ]);
  }
});

test('every example and lone letter is how liblouis writes it, and is in the oracle-checked inventory', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:letters-on-their-own' && x.table === 'g2');
  for (const ex of GRADE1_EXAMPLES) {
    expect(inv.some((x) => x.print === ex.phrase.word)).toBe(true);
    expect([ex.phrase.word, louis[`g2\t${ex.phrase.word}`]]).toEqual([ex.phrase.word, cellsToUnicode(ex.phrase.cells)]);
  }
  for (const l of ['b', 'X']) {
    expect(inv.some((x) => x.print === l)).toBe(true);
    expect([l, louis[`g2\t${l}`]]).toEqual([l, cellsToUnicode(letterOnItsOwn(l))]);
  }
});

test('a lone letter: the grade 1 indicator, then (for a capital) the capital indicator, then the letter', () => {
  expect(letterOnItsOwn('b')).toEqual([G1, LETTER_CELLS.b]);
  expect(letterOnItsOwn('X')).toEqual([G1, INDICATORS.capitalLetter.cells[0], LETTER_CELLS.x]);
  // b to z without i and o: the letters that are also alphabetic wordsigns (a, i and o are not).
  expect([...WORDSIGN_LETTERS].sort().join('')).toBe('bcdefghjklmnpqrstuvwxyz');
});

test('the phrase builder: pieces must spell the print', () => {
  expect(() => contractedPhrase('al dente', ['|g1', '=al d', 'en', '=t'])).toThrow(/spell/);
  expect(contractedPhrase('What', ['^wh', '=at']).pieces[0].print).toBe('Wh');
});

test('each note says what the unguarded letters would read as, and that is what they mean', () => {
  const note = (p: string) => GRADE1_EXAMPLES.find((e) => e.phrase.word === p)!.note;
  expect(note('Mrs X and Mr O')).toContain(`“${wordsign('x')},”`);
  expect(note('J. S. Bach')).toContain(`“${wordsign('j')}”`);
  expect(note('J. S. Bach')).toContain(`“${wordsign('s')},”`);
  expect(note('b-1')).toContain(`“${wordsign('b')}.”`);
  expect(note('p. 7')).toContain(`“${wordsign('p')}.”`);
  expect(note("the people's right")).toContain(`“${wordsign('p')},”`);
  expect(note('What have you d…')).toContain(`“${wordsign('d')}.”`);
  expect(getShortform('also').cells).toEqual([LETTER_CELLS.a, LETTER_CELLS.l]);
  expect(note('al dente')).toContain('“also.”');
  expect(getShortform('altogether').cells).toEqual([LETTER_CELLS.a, LETTER_CELLS.l, LETTER_CELLS.t]);
  expect(note('Use the ALT key.')).toContain('“altogether,”');
  // Where the note says there is no indicator, there is none.
  for (const p of ['p7', "the people's right"])
    expect(GRADE1_EXAMPLES.find((e) => e.phrase.word === p)!.phrase.cells).not.toContainEqual(G1);
});

test('the four to write: the indicator, b and X on their own, and a (which needs none)', () => {
  expect(lesson.chars.map((c) => c.print)).toEqual(['grade 1 indicator', 'b on its own', 'X on its own', 'a']);
  expect(lesson.chars[1].cells).toEqual(letterOnItsOwn('b'));
  expect(lesson.chars[2].cells).toEqual(letterOnItsOwn('X'));
  expect(lesson.chars[3].cells).toEqual([LETTER_CELLS.a]);
  for (const c of lesson.chars) expect(c.cellNames).toHaveLength(c.cells.length);
});

test('the lesson shows each example in braille, word by word, with the print and note hidden until asked for', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  expect(screen.getByRole('heading', { name: 'Read These Examples' })).toBeTruthy();
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(GRADE1_EXAMPLES.length);
  GRADE1_EXAMPLES.forEach((ex, i) => {
    const item = items[i] as HTMLElement;
    const label = within(item).getByRole('img').getAttribute('aria-label')!;
    expect(label).toMatch(new RegExp(`^Example ${i + 1} in braille: `));
    // Every cell is drawn, except that a space is the gap between two words rather than a blank cell.
    expect(item.querySelectorAll('[data-braille-cell]')).toHaveLength(
      ex.phrase.cells.filter((c) => c.length > 0).length,
    );
    // One run per word: a phrase wraps between words, not inside one.
    if (ex.phrase.word.includes(' '))
      expect(item.querySelectorAll('.lesson-reading-run')).toHaveLength(ex.phrase.word.split(' ').length);
  });
  fireEvent.click(screen.getByText('Show example 2'));
  expect(items[1].querySelector('.lesson-reading-answer')!.textContent).toBe(
    `Mrs X and Mr O (${GRADE1_EXAMPLES[1].note})`,
  );
});

test('other lessons keep "Read These Words" and the pieces in each answer', () => {
  const other = ALL_LESSONS.find((l) => l.slug === 'choosing-contractions')!;
  const { prev, next } = getAdjacentLessons(other.slug);
  render(<LessonRunner lesson={other} prev={prev} next={next} />);
  expect(screen.getByRole('heading', { name: 'Read These Words' })).toBeTruthy();
  expect(screen.getByText('Show word 1')).toBeTruthy();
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
