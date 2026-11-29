/**
 * Lesson: Shortforms (ICEB 10.9). Seventy-five shortforms, six to write and twelve reading words. The cells come from lib/braille (checked against the rulebook table in ueb-data.test.ts)
 * and every reading word is in the site inventory, so liblouis-oracle.test.ts checks it against en-ueb-g2.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { ALL_LESSONS, SHORTFORM_WORDS, brailleInventory, getAdjacentLessons } from '@/lib/course-curriculum';
import { SHORTFORMS } from '@/lib/braille/ueb';
import { clearProgress } from '@/lib/progress-storage';
import oracle from '../fixtures/liblouis-oracle.json';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

const lesson = ALL_LESSONS.find((l) => l.slug === 'shortforms')!;
const toUnicode = (cells: readonly (readonly number[])[]) =>
  cells.map((c) => String.fromCharCode(0x2800 + c.reduce((a, d) => a | (1 << (d - 1)), 0))).join('');

beforeEach(() => clearProgress());

test('it follows Initial-Letter Contractions in the Grade 2 module and practises its own set', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('initial-letter-contractions');
  expect(ALL_LESSONS[i + 1].slug).toBe('choosing-contractions');
  expect(lesson.practiceGameId).toBe('contraction-sprint');
  expect(lesson.practiceGameProps).toEqual({ focus: 'shortforms' });
});

test('every reading word uses exactly one shortform; standing alone or allowed by rule 10.9.3', () => {
  const ten = ['braille', 'great', 'children', 'blind', 'first', 'friend', 'good', 'letter', 'little', 'quick'];
  for (const w of SHORTFORM_WORDS) {
    const signs = w.pieces.filter((p) => p.contraction?.kind === 'shortform');
    expect([w.word, signs.length]).toEqual([w.word, 1]);
    const sf = signs[0].contraction!.text;
    if (sf !== w.word) {
      expect(ten).toContain(sf);
      expect(w.word.startsWith(sf)).toBe(true);
      expect(w.word[sf.length]).not.toMatch(/[aeiouy]/);
    }
  }
});

test('the six to write are shortforms, two to three cells', () => {
  for (const c of lesson.chars) {
    expect(c.contractionKind).toBe('shortform');
    expect(c.cells.length).toBeGreaterThanOrEqual(2);
    expect(c.cells.length).toBeLessThanOrEqual(3);
  }
});

test('the intro lists all seventy-five', () => {
  const intro = lesson.intro.join(' ');
  for (const c of SHORTFORMS) expect(intro).toContain(`“${c.text}”`);
});

test('every reading word is how liblouis writes it in contracted UEB', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:shortforms' && x.table === 'g2');
  expect(inv.map((x) => x.print).sort()).toEqual(SHORTFORM_WORDS.map((w) => w.word).sort());
  const louis = oracle.translations as Record<string, string>;
  for (const w of SHORTFORM_WORDS) expect([w.word, louis[`g2\t${w.word}`]]).toEqual([w.word, toUnicode(w.cells)]);
});

test('the lesson shows each word in braille with the print hidden until asked for', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(SHORTFORM_WORDS.length);

  SHORTFORM_WORDS.forEach((w, i) => {
    const item = items[i] as HTMLElement;
    const img = within(item).getByRole('img');
    expect(img.getAttribute('aria-label')).toMatch(new RegExp(`^Word ${i + 1} in braille: `));
    // The label after "in braille: " never gives the word away (word 8 is "braille" itself).
    expect(img.getAttribute('aria-label')!.replace(/^Word \d+ in braille: /, '')).not.toContain(w.word);
    expect(item.querySelectorAll('[data-braille-cell]')).toHaveLength(w.cells.length);
    const details = item.querySelector('details')!;
    expect(details.open).toBe(false);
  });

  fireEvent.click(screen.getByText('Show word 1'));
  expect((items[0].querySelector('details') as HTMLDetailsElement).open).toBe(true);
  expect(items[0].querySelector('.lesson-reading-answer')!.textContent).toBe(
    `${SHORTFORM_WORDS[0].word} (${SHORTFORM_WORDS[0].pieces.map((p) => p.print).join(' + ')})`,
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
