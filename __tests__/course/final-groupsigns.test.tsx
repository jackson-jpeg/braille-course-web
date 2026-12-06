/**
 * Lesson: Final-Letter Groupsigns (ICEB 10.8). Two-cell endings, six to write and one reading word per
 * groupsign. The cells come from lib/braille (checked against the rulebook table in ueb-data.test.ts)
 * and every reading word is in the site inventory, so liblouis-oracle.test.ts checks it against en-ueb-g2.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { ALL_LESSONS, ENDING_WORDS, brailleInventory, getAdjacentLessons } from '@/lib/course-curriculum';
import { FINAL_LETTER_GROUPSIGNS } from '@/lib/braille/ueb';
import { clearProgress } from '@/lib/progress-storage';
import oracle from '../fixtures/liblouis-oracle.json';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

const lesson = ALL_LESSONS.find((l) => l.slug === 'final-groupsigns')!;
const toUnicode = (cells: readonly (readonly number[])[]) =>
  cells.map((c) => String.fromCharCode(0x2800 + c.reduce((a, d) => a | (1 << (d - 1)), 0))).join('');

beforeEach(() => clearProgress());

test('it follows Lower Wordsigns in the Grade 2 module', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('lower-wordsigns');
});

test('each groupsign has exactly one reading word, which ends with it', () => {
  const endings = ENDING_WORDS.map((w) => w.pieces[w.pieces.length - 1].contraction?.text);
  expect([...endings].sort()).toEqual(FINAL_LETTER_GROUPSIGNS.map((c) => c.text).sort());
  for (const w of ENDING_WORDS) {
    const last = w.pieces[w.pieces.length - 1];
    expect(w.word.endsWith(last.print)).toBe(true);
    // Never at the beginning of a word (ICEB 10.8).
    expect(w.pieces.length).toBeGreaterThan(1);
  }
});

test('every reading word is how liblouis writes it in contracted UEB', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:final-groupsigns' && x.table === 'g2');
  expect(inv.map((x) => x.print).sort()).toEqual(ENDING_WORDS.map((w) => w.word).sort());
  const louis = oracle.translations as Record<string, string>;
  for (const w of ENDING_WORDS) expect([w.word, louis[`g2\t${w.word}`]]).toEqual([w.word, toUnicode(w.cells)]);
});

test('the lesson shows each word in braille with the print hidden until asked for', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(ENDING_WORDS.length);

  ENDING_WORDS.forEach((w, i) => {
    const item = items[i] as HTMLElement;
    const img = within(item).getByRole('img');
    expect(img.getAttribute('aria-label')).toMatch(new RegExp(`^Word ${i + 1} in braille: `));
    expect(img.getAttribute('aria-label')).not.toContain(w.word);
    expect(item.querySelectorAll('[data-braille-cell]')).toHaveLength(w.cells.length);
    const details = item.querySelector('details')!;
    expect(details.open).toBe(false);
  });

  fireEvent.click(screen.getByText('Show word 1'));
  expect((items[0].querySelector('details') as HTMLDetailsElement).open).toBe(true);
  expect(items[0].querySelector('.lesson-reading-answer')!.textContent).toBe(
    `${ENDING_WORDS[0].word} (${ENDING_WORDS[0].pieces.map((p) => p.print).join(' + ')})`,
  );
});

test('no em dash in the lesson copy', () => {
  const text = [
    lesson.title,
    lesson.summary,
    ...lesson.intro,
    lesson.tip ?? '',
    ...lesson.chars.map((c) => c.note ?? ''),
  ];
  for (const t of text) expect(t).not.toContain('—');
});
