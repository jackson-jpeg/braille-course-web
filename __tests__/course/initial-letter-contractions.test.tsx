/**
 * Lesson: Initial-Letter Contractions (ICEB 10.7). Thirty-three two-cell words, six to write and twelve
 * reading words. The cells come from lib/braille (checked against the rulebook table in ueb-data.test.ts)
 * and every reading word is in the site inventory, so liblouis-oracle.test.ts checks it against en-ueb-g2.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { ALL_LESSONS, INITIAL_LETTER_WORDS, brailleInventory, getAdjacentLessons } from '@/lib/course-curriculum';
import { INITIAL_LETTER_CONTRACTIONS } from '@/lib/braille/ueb';
import { clearProgress } from '@/lib/progress-storage';
import oracle from '../fixtures/liblouis-oracle.json';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

const lesson = ALL_LESSONS.find((l) => l.slug === 'initial-letter-contractions')!;
const toUnicode = (cells: readonly (readonly number[])[]) =>
  cells.map((c) => String.fromCharCode(0x2800 + c.reduce((a, d) => a | (1 << (d - 1)), 0))).join('');

beforeEach(() => clearProgress());

test('it follows Final-Letter Groupsigns in the Grade 2 module and practises its own set', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('final-groupsigns');
  expect(lesson.practiceGameId).toBe('contraction-sprint');
  expect(lesson.practiceGameProps).toEqual({ focus: 'initial-letter' });
});

test('every reading word uses at least one initial-letter contraction; each family is read', () => {
  const used = new Set<string>();
  for (const w of INITIAL_LETTER_WORDS) {
    const signs = w.pieces.filter((p) => p.contraction?.kind === 'initial-letter');
    expect(signs.length).toBeGreaterThan(0);
    for (const p of signs) used.add(p.cells[0].join('-'));
  }
  // The three first cells: dot 5, dots 4-5, dots 4-5-6.
  expect(used).toEqual(new Set(INITIAL_LETTER_CONTRACTIONS.map((c) => c.cells[0].join('-'))));
  expect(used.size).toBe(3);
});

test('the intro lists all thirty-three, each once', () => {
  const intro = lesson.intro.join(' ');
  for (const c of INITIAL_LETTER_CONTRACTIONS) expect(intro).toContain(`“${c.text}”`);
});

test('every reading word is how liblouis writes it in contracted UEB', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:initial-letter-contractions' && x.table === 'g2');
  expect(inv.map((x) => x.print).sort()).toEqual(INITIAL_LETTER_WORDS.map((w) => w.word).sort());
  const louis = oracle.translations as Record<string, string>;
  for (const w of INITIAL_LETTER_WORDS) expect([w.word, louis[`g2\t${w.word}`]]).toEqual([w.word, toUnicode(w.cells)]);
});

test('the lesson shows each word in braille with the print hidden until asked for', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(INITIAL_LETTER_WORDS.length);

  INITIAL_LETTER_WORDS.forEach((w, i) => {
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
    `${INITIAL_LETTER_WORDS[0].word} (${INITIAL_LETTER_WORDS[0].pieces.map((p) => p.print).join(' + ')})`,
  );
});

test('no em dash in the lesson copy', () => {
  const text = [
    lesson.title,
    lesson.summary,
    ...lesson.intro,
    lesson.tip ?? '',
    lesson.readingIntro ?? '',
    ...lesson.chars.map((c) => c.note ?? ''),
  ];
  for (const t of text) expect(t).not.toContain('—');
});
