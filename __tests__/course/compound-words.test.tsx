/**
 * Lesson: Compound Words (ICEB 10.11.1, 10.11.2 and 10.11.8, Bridging). Its twelve reading words are examples printed under rule 10.11;
 * each must have exactly the rulebook's braille (fixture verified against the PDF by verify-rulebook-examples.py)
 * and liblouis en-ueb-g2's. Each word also carries its tempting wrong spelling for the practice set, which must
 * differ from the right one, spell the same print, and never be shown as braille to learn.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { ALL_LESSONS, COMPOUND_WORDS, brailleInventory, getAdjacentLessons } from '@/lib/course-curriculum';
import { cellsKey, cellsToUnicode } from '@/lib/braille/ueb';
import { siteInventory } from '@/lib/braille/site-inventory';
import { clearProgress } from '@/lib/progress-storage';
import oracle from '../fixtures/liblouis-oracle.json';
import rulebook from '../fixtures/iceb-rulebook-examples.json';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

const lesson = ALL_LESSONS.find((l) => l.slug === 'compound-words')!;
const louis = oracle.translations as Record<string, string>;
const book = (rulebook as { lesson_examples: { rule: string; print: string; braille: string }[] }).lesson_examples;

beforeEach(() => clearProgress());

test('it comes after Choosing Contractions and before Prefixes and Suffixes, with its Sprint set', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('choosing-contractions');
  expect(ALL_LESSONS[i + 1].slug).toBe('prefixes-and-suffixes');
  expect(lesson.practiceGameId).toBe('contraction-sprint');
  expect(lesson.practiceGameProps).toEqual({ focus: 'compounds' });
});

test('every reading word is a rule 10.11 example with exactly the rulebook braille', () => {
  expect(COMPOUND_WORDS).toHaveLength(12);
  expect(lesson.readingWords!.map((w) => w.word)).toEqual(COMPOUND_WORDS.map((b) => b.word.word));
  expect(lesson.readingNotes).toEqual(COMPOUND_WORDS.map((b) => b.note));
  for (const b of COMPOUND_WORDS) {
    const e = book.find((x) => x.print === b.word.word);
    expect([b.word.word, e?.rule]).toEqual([b.word.word, b.rule]);
    expect(b.rule).toMatch(/^10\.11\.\d$/);
    expect([b.word.word, cellsToUnicode(b.word.cells)]).toEqual([b.word.word, e!.braille]);
  }
});

test('every reading word is how liblouis writes it, and is in the oracle-checked inventory', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:compound-words' && x.table === 'g2');
  for (const b of COMPOUND_WORDS) {
    expect(inv.some((x) => x.print === b.word.word)).toBe(true);
    expect([b.word.word, louis[`g2\t${b.word.word}`]]).toEqual([b.word.word, cellsToUnicode(b.word.cells)]);
  }
});

test('each wrong spelling spells the same print, differs from the rulebook, and liblouis does not write it', () => {
  const site = siteInventory();
  for (const b of COMPOUND_WORDS) {
    expect(b.mistake.word).toBe(b.word.word);
    expect([b.word.word, cellsKey(b.mistake.cells) === cellsKey(b.word.cells)]).toEqual([b.word.word, false]);
    expect([b.word.word, louis[`g2\t${b.word.word}`] === cellsToUnicode(b.mistake.cells)]).toEqual([
      b.word.word,
      false,
    ]);
    // Never registered as braille to learn.
    expect(site.some((x) => x.print === b.word.word && cellsKey(x.cells) === cellsKey(b.mistake.cells))).toBe(false);
  }
});

test('the signs to write are the ones the words turn on', () => {
  expect(lesson.chars.map((c) => c.print)).toEqual(['th', 'sh', 'ea', 'gg']);
  for (const c of lesson.chars) {
    expect(c.source).toBe('contraction');
    expect(COMPOUND_WORDS.some((b) => b.word.word.includes(c.print))).toBe(true);
  }
});

test('the intro names its example words and every rule it cites is one the words are printed under', () => {
  const intro = lesson.intro.join(' ');
  for (const w of [
    'carthorse',
    'fathead',
    'pineapple',
    'toenail',
    'dumbbell',
    'tearoom',
    'northeast',
    'egghead',
    'seashore',
    'knighthood',
  ])
    expect(intro).toContain(`“${w}`);
  for (const w of [
    'carthorse',
    'fathead',
    'pineapple',
    'toenail',
    'dumbbell',
    'tearoom',
    'northeast',
    'egghead',
    'seashore',
    'knighthood',
  ])
    expect(COMPOUND_WORDS.some((b) => b.word.word === w)).toBe(true);
});

test('the lesson shows each word in braille with the print hidden until asked for, then the note', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(COMPOUND_WORDS.length);
  COMPOUND_WORDS.forEach((b, i) => {
    const item = items[i] as HTMLElement;
    const label = within(item).getByRole('img').getAttribute('aria-label')!;
    expect(label).toMatch(new RegExp(`^Word ${i + 1} in braille: `));
    expect(label.replace(/^Word \d+ in braille: /, '')).not.toContain(b.word.word);
    expect(item.querySelectorAll('[data-braille-cell]')).toHaveLength(b.word.cells.length);
  });
  fireEvent.click(screen.getByText('Show word 1'));
  expect(items[0].querySelector('.lesson-reading-answer')!.textContent).toBe(
    `${COMPOUND_WORDS[0].word.word} (${COMPOUND_WORDS[0].note})`,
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

test('a reading word of 7 to 10 cells is marked long (smaller dots on a phone), a shorter one is not', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const cells = container.querySelectorAll('.lesson-reading-cells');
  COMPOUND_WORDS.forEach((b, i) =>
    expect([b.word.word, cells[i].classList.contains('lesson-reading-cells-long')]).toEqual([
      b.word.word,
      b.word.cells.length >= 7 && b.word.cells.length <= 10,
    ]),
  );
  expect(COMPOUND_WORDS.some((b) => b.word.cells.length < 7)).toBe(true);
});

test('a reading word longer than 10 cells keeps the usual size (it wraps anyway)', () => {
  const other = ALL_LESSONS.find((l) => l.slug === 'italic-bold-underline')!;
  const { prev, next } = getAdjacentLessons(other.slug);
  const { container } = render(<LessonRunner lesson={other} prev={prev} next={next} />);
  const cells = container.querySelectorAll('.lesson-reading-cells');
  const words = other.readingWords!;
  const i = words.findIndex((w) => !w.word.includes(' ') && w.cells.length > 10);
  expect(i).toBeGreaterThanOrEqual(0);
  expect(cells[i].classList.contains('lesson-reading-cells-long')).toBe(false);
});
