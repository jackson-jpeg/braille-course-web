/**
 * Lesson: Italic, Bold and Underline (ICEB 9.2 to 9.4, typeform indicators). Its twelve reading examples are
 * printed in the rulebook under section 9; each must have exactly the rulebook's braille (fixture verified against
 * the PDF by verify-rulebook-examples.py) and liblouis en-ueb-g2's when given the same emphasis as typeforms.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { ALL_LESSONS, TYPEFORM_EXAMPLES, brailleInventory, getAdjacentLessons } from '@/lib/course-curriculum';
import { INDICATORS, cellsToUnicode } from '@/lib/braille/ueb';
import { inventoryKey } from '@/lib/braille/inventory';
import { clearProgress } from '@/lib/progress-storage';
import oracle from '../fixtures/liblouis-oracle.json';
import rulebook from '../fixtures/iceb-rulebook-examples.json';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

const lesson = ALL_LESSONS.find((l) => l.slug === 'italic-bold-underline')!;
const louis = oracle.translations as Record<string, string>;
const book = (
  rulebook as { lesson_examples: { rule: string; print: string; braille: string }[] }
).lesson_examples.filter((e) => e.rule.startsWith('9.'));
const ex = (p: string) => TYPEFORM_EXAMPLES.find((e) => e.phrase.word === p)!;

beforeEach(() => clearProgress());

test('it comes after Letters on Their Own and before Quotes and Apostrophes, with its Sprint set', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('words-split-across-lines');
  expect(ALL_LESSONS[i + 1].slug).toBe('quotes-and-apostrophes');
  expect(lesson.practiceGameId).toBe('contraction-sprint');
  expect(lesson.practiceGameProps).toEqual({ focus: 'typeforms' });
});

test('every example is a section 9 example with exactly the rulebook braille', () => {
  expect(book.map((e) => e.print)).toEqual(TYPEFORM_EXAMPLES.map((e) => e.phrase.word));
  expect(lesson.readingWords).toEqual(TYPEFORM_EXAMPLES.map((e) => e.phrase));
  expect(lesson.readingEmphasis).toEqual(TYPEFORM_EXAMPLES.map((e) => e.emphasis));
  for (const e of TYPEFORM_EXAMPLES) {
    const b = book.find((x) => x.print === e.phrase.word)!;
    expect([e.phrase.word, b.rule]).toEqual([e.phrase.word, e.rule]);
    // The rulebook prints a space between words; a blank cell is U+2800.
    expect([e.phrase.word, cellsToUnicode(e.phrase.cells)]).toEqual([e.phrase.word, b.braille.replace(/ /g, '⠀')]);
  }
});

test('every example is how liblouis writes it with the same emphasis, and is in the oracle-checked inventory', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:italic-bold-underline');
  for (const e of TYPEFORM_EXAMPLES) {
    const item = inv.find((x) => x.print === e.phrase.word)!;
    expect(item.emphasis).toEqual(e.emphasis);
    const key = inventoryKey(item);
    expect(key).toContain('\t');
    expect([e.phrase.word, louis[key]]).toEqual([e.phrase.word, cellsToUnicode(e.phrase.cells)]);
  }
});

test('the emphasis marks what each note says', () => {
  const marked = (p: string) => ex(p).emphasis.map((m) => `${m.typeform}:${ex(p).phrase.word.slice(m.start, m.end)}`);
  expect(marked('pneumonia')).toEqual(['italic:p']);
  expect(marked('bright blue ball')).toEqual(['bold:b', 'bold:b', 'bold:b']);
  expect(marked('I have enough knowledge.')).toEqual(['underline:I', 'underline:h', 'underline:e', 'underline:k']);
  expect(marked('She was right.')).toEqual(['bold:was']);
  expect(marked('Who is for the people?')).toEqual(['underline:for']);
  expect(marked('R.S.V.P.')).toEqual(['italic:R.S.V.P.']);
  expect(marked('briefly')).toEqual(['italic:ly']);
  expect(marked('daytime')).toEqual(['underline:time']);
  expect(marked('textbook')).toEqual(['bold:text']);
  expect(marked('and/or')).toEqual(['underline:and']);
  expect(marked("the Globe's business section")).toEqual(['italic:Globe']);
  expect(marked('Click the Up One Level button.')).toEqual(['bold:Up One Level']);
  for (const e of TYPEFORM_EXAMPLES)
    for (const m of e.emphasis) {
      expect(m.start).toBeGreaterThanOrEqual(0);
      expect(m.end).toBeLessThanOrEqual(e.phrase.word.length);
      expect(m.end).toBeGreaterThan(m.start);
    }
});

test('the indicators follow one pattern: a first cell per typeform, a second cell per reach', () => {
  const first = {
    italic: INDICATORS.italicWord.cells[0],
    bold: INDICATORS.boldWord.cells[0],
    underline: INDICATORS.underlineWord.cells[0],
  };
  const second = {
    Symbol: INDICATORS.italicSymbol.cells[1],
    Word: INDICATORS.italicWord.cells[1],
    Passage: INDICATORS.italicPassage.cells[1],
    Terminator: INDICATORS.italicTerminator.cells[1],
  };
  for (const [t, c1] of Object.entries(first))
    for (const [k, c2] of Object.entries(second)) {
      const id = `${t}${k}` as keyof typeof INDICATORS;
      expect([id, INDICATORS[id].cells]).toEqual([id, [c1, c2]]);
    }
});

test('the six to write are the four italic indicators and the bold and underlined word indicators', () => {
  expect(lesson.chars.map((c) => c.print)).toEqual([
    'italic symbol indicator',
    'italic word indicator',
    'italic passage indicator',
    'italic terminator',
    'boldface word indicator',
    'underlined word indicator',
  ]);
  for (const c of lesson.chars) expect(c.source).toBe('sign');
});

test('the lesson shows each example in braille, then the print with its emphasis and a note', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(TYPEFORM_EXAMPLES.length);
  TYPEFORM_EXAMPLES.forEach((e, i) => {
    const label = within(items[i] as HTMLElement)
      .getByRole('img')
      .getAttribute('aria-label')!;
    expect(label).toMatch(new RegExp(`^Example ${i + 1} in braille: `));
    expect(items[i].querySelectorAll('[data-braille-cell]')).toHaveLength(
      e.phrase.cells.filter((c) => c.length > 0).length,
    );
  });
  fireEvent.click(screen.getByText('Show example 4'));
  const answer = items[3].querySelector('.lesson-reading-answer')!;
  expect(answer.textContent).toBe(`She was right. (${TYPEFORM_EXAMPLES[3].note})`);
  expect(answer.querySelector('strong')!.textContent).toBe('was');
  expect(items[0].querySelector('em')!.textContent).toBe('p');
  expect(items[9].querySelector('u')!.textContent).toBe('and');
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
