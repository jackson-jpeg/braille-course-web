/**
 * Lesson: Choosing Contractions (ICEB 10.10, Preference). The review of every contraction family: which sign wins
 * when two could stand for the same letters. Its twelve reading words are examples printed under rule 10.10; each
 * must have exactly the rulebook's braille (fixture verified against the PDF by verify-rulebook-examples.py) and
 * liblouis en-ueb-g2's.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { ALL_LESSONS, PREFERENCE_WORDS, brailleInventory, getAdjacentLessons } from '@/lib/course-curriculum';
import { cellsToUnicode } from '@/lib/braille/ueb';
import { clearProgress } from '@/lib/progress-storage';
import oracle from '../fixtures/liblouis-oracle.json';
import rulebook from '../fixtures/iceb-rulebook-examples.json';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

const lesson = ALL_LESSONS.find((l) => l.slug === 'choosing-contractions')!;
const louis = oracle.translations as Record<string, string>;
const book = (
  rulebook as { lesson_examples: { rule: string; print: string; braille: string }[] }
).lesson_examples.filter((e) => e.rule.startsWith('10.10.'));

beforeEach(() => clearProgress());

test('it follows Shortforms and comes before Letters on Their Own', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('shortforms');
  expect(ALL_LESSONS[i + 1].slug).toBe('letters-on-their-own');
  expect(lesson.practiceGameId).toBe('contraction-sprint');
  expect(lesson.practiceGameProps).toEqual({ focus: 'review' });
});

test('every reading word is a rule 10.10 example with exactly the rulebook braille', () => {
  expect(lesson.readingWords!.map((w) => w.word)).toEqual(PREFERENCE_WORDS.map((p) => p.word.word));
  expect(book.map((e) => e.print)).toEqual(PREFERENCE_WORDS.map((p) => p.word.word));
  for (const p of PREFERENCE_WORDS) {
    const e = book.find((x) => x.print === p.word.word)!;
    expect([p.word.word, e.rule]).toEqual([p.word.word, p.rule]);
    expect(e.rule).toMatch(/^10\.10\.\d+$/);
    expect([p.word.word, cellsToUnicode(p.word.cells)]).toEqual([p.word.word, e.braille]);
  }
});

test('every reading word is how liblouis writes it, and is in the oracle-checked inventory', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:choosing-contractions' && x.table === 'g2');
  for (const p of PREFERENCE_WORDS) {
    expect(inv.some((x) => x.print === p.word.word)).toBe(true);
    expect([p.word.word, louis[`g2\t${p.word.word}`]]).toEqual([p.word.word, cellsToUnicode(p.word.cells)]);
  }
});

test('in each word the winning sign is used, and the sign it beat fits the print but is not used', () => {
  for (const p of PREFERENCE_WORDS) {
    const used = p.word.pieces.flatMap((x) => (x.contraction ? [x.contraction.text] : []));
    expect([p.word.word, used]).toEqual([p.word.word, expect.arrayContaining([p.wins])]);
    expect([p.word.word, used.includes(p.over)]).toEqual([p.word.word, false]);
    expect([p.word.word, p.word.word.includes(p.over), p.word.word.includes(p.wins)]).toEqual([
      p.word.word,
      true,
      true,
    ]);
  }
  // The intro names every winner and loser it uses as an example.
  const intro = lesson.intro.join(' ');
  for (const w of ['meander', 'dancer', 'timer', 'other', 'offer', 'thence', 'distance', 'beach', 'bear', 'toner'])
    expect(intro).toContain(`“${w}`);
});

test('the six to write are winning signs from four families', () => {
  expect(lesson.chars.map((c) => c.print)).toEqual(['and', 'the', 'of', 'ar', 'ance', 'time']);
  expect(new Set(lesson.chars.map((c) => c.contractionKind))).toEqual(
    new Set(['strong-contraction', 'strong-groupsign', 'final-groupsign', 'initial-letter']),
  );
  for (const c of lesson.chars)
    expect(PREFERENCE_WORDS.some((p) => p.wins === c.print || p.word.word.includes(c.print))).toBe(true);
});

test('the lesson shows each word in braille with the print hidden until asked for', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(PREFERENCE_WORDS.length);
  PREFERENCE_WORDS.forEach((p, i) => {
    const item = items[i] as HTMLElement;
    const label = within(item).getByRole('img').getAttribute('aria-label')!;
    expect(label).toMatch(new RegExp(`^Word ${i + 1} in braille: `));
    expect(label.replace(/^Word \d+ in braille: /, '')).not.toContain(p.word.word);
    expect(item.querySelectorAll('[data-braille-cell]')).toHaveLength(p.word.cells.length);
  });
  fireEvent.click(screen.getByText('Show word 1'));
  expect(items[0].querySelector('.lesson-reading-answer')!.textContent).toBe('wither (with + er)');
});

test('no em dash in the lesson copy', () => {
  for (const t of [lesson.title, lesson.summary, ...lesson.intro, lesson.tip ?? '', lesson.readingIntro ?? ''])
    expect(t).not.toContain('—');
});
