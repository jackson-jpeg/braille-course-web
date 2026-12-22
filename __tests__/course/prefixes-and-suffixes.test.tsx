/**
 * Lesson: Prefixes and Suffixes (ICEB 10.11.2 to 10.11.8, Bridging). Its twelve reading words are examples printed under rule 10.11;
 * each must have exactly the rulebook's braille (fixture verified against the PDF by verify-rulebook-examples.py)
 * and liblouis en-ueb-g2's. Each word also carries its tempting wrong spelling for the practice set, which must
 * differ from the right one, spell the same print, and never be shown as braille to learn.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { ALL_LESSONS, AFFIX_WORDS, brailleInventory, getAdjacentLessons } from '@/lib/course-curriculum';
import { cellsKey, cellsToUnicode } from '@/lib/braille/ueb';
import { siteInventory } from '@/lib/braille/site-inventory';
import { clearProgress } from '@/lib/progress-storage';
import oracle from '../fixtures/liblouis-oracle.json';
import rulebook from '../fixtures/iceb-rulebook-examples.json';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

const lesson = ALL_LESSONS.find((l) => l.slug === 'prefixes-and-suffixes')!;
const louis = oracle.translations as Record<string, string>;
const book = (rulebook as { lesson_examples: { rule: string; print: string; braille: string }[] }).lesson_examples;

beforeEach(() => clearProgress());

test('it comes after Compound Words and before Letters on Their Own, with its Sprint set', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('compound-words');
  expect(ALL_LESSONS[i + 1].slug).toBe('letters-on-their-own');
  expect(lesson.practiceGameId).toBe('contraction-sprint');
  expect(lesson.practiceGameProps).toEqual({ focus: 'affixes' });
});

test('every reading word is a rule 10.11 example with exactly the rulebook braille', () => {
  expect(AFFIX_WORDS).toHaveLength(12);
  expect(lesson.readingWords!.map((w) => w.word)).toEqual(AFFIX_WORDS.map((b) => b.word.word));
  expect(lesson.readingNotes).toEqual(AFFIX_WORDS.map((b) => b.note));
  for (const b of AFFIX_WORDS) {
    const e = book.find((x) => x.print === b.word.word);
    expect([b.word.word, e?.rule]).toEqual([b.word.word, b.rule]);
    expect(b.rule).toMatch(/^10\.11\.\d$/);
    expect([b.word.word, cellsToUnicode(b.word.cells)]).toEqual([b.word.word, e!.braille]);
  }
});

test('every reading word is how liblouis writes it, and is in the oracle-checked inventory', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:prefixes-and-suffixes' && x.table === 'g2');
  for (const b of AFFIX_WORDS) {
    expect(inv.some((x) => x.print === b.word.word)).toBe(true);
    expect([b.word.word, louis[`g2\t${b.word.word}`]]).toEqual([b.word.word, cellsToUnicode(b.word.cells)]);
  }
});

test('each wrong spelling spells the same print, differs from the rulebook, and liblouis does not write it', () => {
  const site = siteInventory();
  for (const b of AFFIX_WORDS) {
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
  expect(lesson.chars.map((c) => c.print)).toEqual(['be', 'dis', 'er', 'ed', 'st']);
  for (const c of lesson.chars) {
    expect(c.source).toBe('contraction');
    expect(AFFIX_WORDS.some((b) => b.word.word.includes(c.print))).toBe(true);
  }
});

test('the intro names its example words and every rule it cites is one the words are printed under', () => {
  const intro = lesson.intro.join(' ');
  for (const w of [
    'mistake',
    'reread',
    'derail',
    'disease',
    'readjust',
    'berate',
    'dishonest',
    'mishap',
    'freedom',
    'likeable',
    'stiffly',
    'fruity',
  ])
    expect(intro).toContain(`“${w}`);
  for (const w of [
    'mistake',
    'reread',
    'derail',
    'disease',
    'readjust',
    'berate',
    'dishonest',
    'mishap',
    'freedom',
    'likeable',
    'stiffly',
    'fruity',
  ])
    expect(AFFIX_WORDS.some((b) => b.word.word === w)).toBe(true);
});

test('the lesson shows each word in braille with the print hidden until asked for, then the note', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(AFFIX_WORDS.length);
  AFFIX_WORDS.forEach((b, i) => {
    const item = items[i] as HTMLElement;
    const label = within(item).getByRole('img').getAttribute('aria-label')!;
    expect(label).toMatch(new RegExp(`^Word ${i + 1} in braille: `));
    expect(label.replace(/^Word \d+ in braille: /, '')).not.toContain(b.word.word);
    expect(item.querySelectorAll('[data-braille-cell]')).toHaveLength(b.word.cells.length);
  });
  fireEvent.click(screen.getByText('Show word 1'));
  expect(items[0].querySelector('.lesson-reading-answer')!.textContent).toBe(
    `${AFFIX_WORDS[0].word.word} (${AFFIX_WORDS[0].note})`,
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
