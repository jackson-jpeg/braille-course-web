/**
 * Lesson: Middle Groupsigns (ICEB 10.6.5 to 10.6.7). The five lower groupsigns used only between letters (ea, bb, cc,
 * ff, gg), all five to write and twelve reading words, every one an example under rule 10.6.5. The cells come from
 * lib/braille (checked against the rulebook table in ueb-data.test.ts) and every reading word is in the site
 * inventory, so liblouis-oracle.test.ts checks it against en-ueb-g2.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { ALL_LESSONS, MIDDLE_WORDS, brailleInventory, getAdjacentLessons } from '@/lib/course-curriculum';
import { MIDDLE_GROUPSIGNS } from '@/lib/braille/ueb';
import { clearProgress } from '@/lib/progress-storage';
import oracle from '../fixtures/liblouis-oracle.json';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

const lesson = ALL_LESSONS.find((l) => l.slug === 'middle-groupsigns')!;
const toUnicode = (cells: readonly (readonly number[])[]) =>
  cells.map((c) => String.fromCharCode(0x2800 + c.reduce((a, d) => a | (1 << (d - 1)), 0))).join('');
const FIVE = MIDDLE_GROUPSIGNS.map((c) => c.text);

beforeEach(() => clearProgress());

test('it follows Lower Groupsigns in the Grade 2 module and practises its own set', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('lower-groupsigns');
  expect(ALL_LESSONS[i + 1].slug).toBe('lower-wordsigns');
  expect(lesson.practiceGameId).toBe('contraction-sprint');
  expect(lesson.practiceGameProps).toEqual({ focus: 'middle-groupsigns' });
});

test('the five to write are ea, bb, cc, ff and gg, one cell each, and the intro names them', () => {
  expect(FIVE.sort()).toEqual(['bb', 'cc', 'ea', 'ff', 'gg']);
  expect(lesson.chars.map((c) => c.print).sort()).toEqual([...FIVE].sort());
  for (const c of lesson.chars) {
    expect(c.contractionKind).toBe('lower-groupsign');
    expect(c.cells).toHaveLength(1);
  }
  const intro = lesson.intro.join(' ');
  for (const t of FIVE) expect(intro).toContain(`“${t}`);
});

test('a sign is used only with a letter before and after it (10.6.5); tea and ebb spell the letters', () => {
  let used = 0;
  for (const w of MIDDLE_WORDS) {
    w.pieces.forEach((p, i) => {
      if (!p.contraction || !FIVE.includes(p.contraction.text)) return;
      used++;
      expect([w.word, i > 0 && i < w.pieces.length - 1]).toEqual([w.word, true]);
    });
  }
  expect(used).toBe(10);
  for (const word of ['tea', 'ebb']) {
    const w = MIDDLE_WORDS.find((x) => x.word === word)!;
    expect(w.pieces.every((p) => !p.contraction)).toBe(true);
  }
  // Every sign is read at least once.
  for (const t of FIVE) expect(MIDDLE_WORDS.some((w) => w.pieces.some((p) => p.contraction?.text === t))).toBe(true);
});

test('every reading word is how liblouis writes it in contracted UEB', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:middle-groupsigns' && x.table === 'g2');
  expect(inv.map((x) => x.print).sort()).toEqual(MIDDLE_WORDS.map((w) => w.word).sort());
  const louis = oracle.translations as Record<string, string>;
  for (const w of MIDDLE_WORDS) expect([w.word, louis[`g2\t${w.word}`]]).toEqual([w.word, toUnicode(w.cells)]);
});

test('the lesson shows each word in braille with the print hidden until asked for', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(MIDDLE_WORDS.length);

  MIDDLE_WORDS.forEach((w, i) => {
    const item = items[i] as HTMLElement;
    const img = within(item).getByRole('img');
    expect(img.getAttribute('aria-label')).toMatch(new RegExp(`^Word ${i + 1} in braille: `));
    expect(img.getAttribute('aria-label')!.replace(/^Word \d+ in braille: /, '')).not.toContain(w.word);
    expect(item.querySelectorAll('[data-braille-cell]')).toHaveLength(w.cells.length);
    expect(item.querySelector('details')!.open).toBe(false);
  });

  fireEvent.click(screen.getByText('Show word 1'));
  expect((items[0].querySelector('details') as HTMLDetailsElement).open).toBe(true);
  expect(items[0].querySelector('.lesson-reading-answer')!.textContent).toBe(
    `${MIDDLE_WORDS[0].word} (${MIDDLE_WORDS[0].pieces.map((p) => p.print).join(' + ')})`,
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
