/**
 * Lesson: Words Split Across Lines (ICEB 10.13). Its twelve reading words are printed in the rulebook, divided between
 * two braille lines; each must have exactly the rulebook's two lines (fixture verified against the PDF by
 * verify-rulebook-examples.py, the line break written as one space). The liblouis oracle checks each line as the
 * print it shows. The rulebook wins over liblouis: where liblouis reads a lone line as a whole word and gives it a
 * wordsign or shortform, the line must be a documented discrepancy (lib/braille/discrepancies.ts) citing this very
 * example.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { ALL_LESSONS, DIVIDED_WORDS, brailleInventory, getAdjacentLessons } from '@/lib/course-curriculum';
import { PUNCTUATION, cellsToUnicode } from '@/lib/braille/ueb';
import { DISCREPANCIES } from '@/lib/braille/discrepancies';
import { clearProgress } from '@/lib/progress-storage';
import oracle from '../fixtures/liblouis-oracle.json';
import rulebook from '../fixtures/iceb-rulebook-examples.json';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

const lesson = ALL_LESSONS.find((l) => l.slug === 'words-split-across-lines')!;
const louis = oracle.translations as Record<string, string>;
const book = (rulebook as { lesson_examples: { rule: string; print: string; braille: string }[] }).lesson_examples;

beforeEach(() => clearProgress());

test('it comes after Abbreviations and before Italic, Bold and Underline', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('abbreviations');
  expect(ALL_LESSONS[i + 1].slug).toBe('italic-bold-underline');
  expect(lesson.practiceGameId).toBe('contraction-sprint');
});

test('every reading word is a rulebook example with exactly the rulebook lines', () => {
  expect(DIVIDED_WORDS).toHaveLength(12);
  expect(book.filter((x) => x.rule.startsWith('10.13.')).map((x) => x.print)).toEqual(
    DIVIDED_WORDS.map((d) => d.word.word),
  );
  expect(lesson.readingWords).toEqual(DIVIDED_WORDS.map((d) => d.word));
  expect(lesson.readingLines).toEqual(DIVIDED_WORDS.map((d) => d.lines));
  expect(lesson.readingNotes).toEqual(DIVIDED_WORDS.map((d) => d.note));
  for (const d of DIVIDED_WORDS) {
    const e = book.find((x) => x.print === d.word.word)!;
    expect([d.word.word, e.rule]).toEqual([d.word.word, d.rule]);
    // The fixture's one space is the line break: the first line, then the second.
    const [first, second] = e.braille.split(' ');
    expect([d.word.word, cellsToUnicode(d.lines[0].cells), cellsToUnicode(d.lines[1].cells)]).toEqual([
      d.word.word,
      first,
      second,
    ]);
    // The first line ends with the hyphen; the two lines' print is the word, divided.
    expect(d.lines[0].cells.at(-1)).toEqual(PUNCTUATION.hyphen.cells[0]);
    expect(d.lines[0].word.replace(/-$/, '') + d.lines[1].word).toBe(d.word.word);
    expect(d.word.cells).toEqual([...d.lines[0].cells, ...d.lines[1].cells]);
  }
});

test('the oracle checks every line; where liblouis disagrees, the line is a discrepancy citing this example', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:words-split-across-lines');
  // Each line, not the whole word, is in the inventory.
  expect(inv.map((x) => x.print).sort()).toEqual(DIVIDED_WORDS.flatMap((d) => d.lines.map((l) => l.word)).sort());
  let disagree = 0;
  for (const d of DIVIDED_WORDS)
    for (const line of d.lines) {
      const disc = DISCREPANCIES.find((x) => x.table === 'g2' && x.print === line.word);
      if (louis[`g2\t${line.word}`] === cellsToUnicode(line.cells)) {
        expect([line.word, disc]).toEqual([line.word, undefined]);
        continue;
      }
      disagree++;
      expect([line.word, disc?.rule]).toEqual([line.word, d.rule]);
      expect(disc!.rulebookExample.print).toBe(d.word.word);
      expect(disc!.rulebookExample.braille).toBe(book.find((x) => x.print === d.word.word)!.braille);
      expect(disc!.site).toBe(cellsToUnicode(line.cells));
    }
  // which-, out-, disin- and after-: liblouis reads each as a whole word.
  expect(disagree).toBe(4);
});

test('the lesson draws each word on its two lines, labelled line by line, with the print hidden until asked for', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(DIVIDED_WORDS.length);
  DIVIDED_WORDS.forEach((d, i) => {
    const item = items[i] as HTMLElement;
    const lines = item.querySelectorAll('.lesson-reading-line');
    expect(lines).toHaveLength(2);
    d.lines.forEach((l, k) => expect(lines[k].querySelectorAll('[data-braille-cell]')).toHaveLength(l.cells.length));
    const label = within(item).getByRole('img').getAttribute('aria-label')!;
    expect(label).toMatch(new RegExp(`^Word ${i + 1} in braille, on 2 lines: line 1, .+; line 2, .+$`));
    expect(label).not.toContain(d.word.word);
  });
  fireEvent.click(screen.getByText('Show word 1'));
  expect(items[0].querySelector('.lesson-reading-answer')!.textContent).toBe(
    `${DIVIDED_WORDS[0].word.word} (${DIVIDED_WORDS[0].note})`,
  );
});

test('the intro cites rule 10.13 and the sign to write is the hyphen', () => {
  const intro = lesson.intro.join(' ');
  expect(intro).toContain('rule 10.13)');
  expect(intro).toContain('rules 10.13.1 to 10.13.12');
  expect(lesson.chars.map((c) => c.cells)).toEqual([PUNCTUATION.hyphen.cells]);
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
