/**
 * Lesson: Abbreviations (ICEB 10.12.1 and 10.12.2). Its first twelve reading abbreviations are examples printed under
 * rule 10.12.2, each with exactly the rulebook's braille (fixture verified against the PDF by
 * verify-rulebook-examples.py) and liblouis en-ueb-g2's. The last six are rule 10.12.1 examples (letters said one by
 * one): the rulebook wins over liblouis, which contracts them, so each must have exactly the rulebook's braille and be
 * a documented discrepancy citing that example. Each word also carries its tempting wrong spelling for the practice set, which must
 * differ from the right one, spell the same print, and never be shown as braille to learn.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import {
  ALL_LESSONS,
  ABBREVIATIONS,
  ABBREVIATION_EXAMPLES,
  SAID_AS_LETTERS,
  brailleInventory,
  getAdjacentLessons,
} from '@/lib/course-curriculum';
import { DISCREPANCIES } from '@/lib/braille/discrepancies';
import { INDICATORS, cellsKey, cellsToUnicode } from '@/lib/braille/ueb';
import { siteInventory } from '@/lib/braille/site-inventory';
import { clearProgress } from '@/lib/progress-storage';
import oracle from '../fixtures/liblouis-oracle.json';
import rulebook from '../fixtures/iceb-rulebook-examples.json';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

const lesson = ALL_LESSONS.find((l) => l.slug === 'abbreviations')!;
const louis = oracle.translations as Record<string, string>;
const book = (rulebook as { lesson_examples: { rule: string; print: string; braille: string }[] }).lesson_examples;

beforeEach(() => clearProgress());

test('it comes after Spelling It Out and before Words Split Across Lines, with its Sprint set', () => {
  const i = ALL_LESSONS.indexOf(lesson);
  expect(lesson.moduleId).toBe('grade2');
  expect(ALL_LESSONS[i - 1].slug).toBe('spelling-it-out');
  expect(ALL_LESSONS[i + 1].slug).toBe('words-split-across-lines');
  expect(lesson.practiceGameId).toBe('contraction-sprint');
  expect(lesson.practiceGameProps).toEqual({ focus: 'abbreviations' });
});

test('every reading abbreviation is a rule 10.12.2 example with exactly the rulebook braille', () => {
  expect(ABBREVIATIONS).toHaveLength(12);
  expect(lesson.readingWords!.map((w) => w.word)).toEqual(ABBREVIATION_EXAMPLES.map((b) => b.word.word));
  expect(lesson.readingNotes).toEqual(ABBREVIATION_EXAMPLES.map((b) => b.note));
  for (const b of ABBREVIATIONS) {
    const e = book.find((x) => x.print === b.word.word && x.rule === '10.12.2');
    expect([b.word.word, e?.rule]).toEqual([b.word.word, b.rule]);
    expect(b.rule).toBe('10.12.2');
    // The fixture writes a space between words; the cells hold a blank cell there.
    expect([b.word.word, cellsToUnicode(b.word.cells)]).toEqual([b.word.word, e!.braille.replace(/ /g, '\u2800')]);
  }
});

test('the rule 10.12.1 abbreviations are said letter by letter, with exactly the rulebook braille: no contraction', () => {
  expect(SAID_AS_LETTERS.map((b) => b.word.word)).toEqual(['WHO', 'US', 'OED', 'POW', 'EST', 'DAR']);
  for (const b of SAID_AS_LETTERS) {
    const e = book.find((x) => x.print === b.word.word && x.rule === '10.12.1');
    expect([b.word.word, b.rule, e?.rule]).toEqual([b.word.word, '10.12.1', '10.12.1']);
    expect([b.word.word, cellsToUnicode(b.word.cells)]).toEqual([b.word.word, e!.braille]);
    expect(b.word.pieces.some((p) => p.contraction)).toBe(false);
  }
});

test('where liblouis contracts a 10.12.1 abbreviation, the case is a discrepancy citing it, and the site follows the rulebook', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:abbreviations' && x.table === 'g2');
  for (const b of SAID_AS_LETTERS) {
    const print = b.word.word;
    expect(inv.some((x) => x.print === print)).toBe(true);
    const d = DISCREPANCIES.find((x) => x.table === 'g2' && x.print === print);
    expect([print, d?.rule]).toEqual([print, '10.12.1']);
    expect(d!.rulebookExample.print).toBe(print);
    expect(d!.rulebookExample.braille).toBe(book.find((x) => x.print === print && x.rule === '10.12.1')!.braille);
    expect(d!.site).toBe(cellsToUnicode(b.word.cells));
    expect(d!.liblouis).toBe(louis[`g2\t${print}`]);
    expect(d!.liblouis).not.toBe(d!.site);
    // The tempting wrong answer is the contracted form: what liblouis writes.
    expect(cellsToUnicode(b.mistake.cells)).toBe(louis[`g2\t${print}`]);
  }
});

test('every rule 10.12.2 reading word is how liblouis writes it, and is in the oracle-checked inventory', () => {
  const inv = brailleInventory().filter((x) => x.where === 'lesson:abbreviations' && x.table === 'g2');
  for (const b of ABBREVIATIONS) {
    expect(inv.some((x) => x.print === b.word.word)).toBe(true);
    expect([b.word.word, louis[`g2\t${b.word.word}`]]).toEqual([b.word.word, cellsToUnicode(b.word.cells)]);
  }
});

test('each wrong spelling spells the same print, differs from the rulebook, and liblouis does not write it', () => {
  const site = siteInventory();
  for (const b of ABBREVIATIONS) {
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

test('the signs to write are the capitalised word indicator and three signs the abbreviations use', () => {
  expect(lesson.chars).toHaveLength(4);
  expect(lesson.chars[0].cells).toEqual(INDICATORS.capitalWord.cells);
  expect(lesson.chars.slice(1).map((c) => c.print)).toEqual(['for', 'st', 'con']);
  for (const c of lesson.chars.slice(1)) {
    expect(c.source).toBe('contraction');
    expect(ABBREVIATIONS.some((b) => b.word.word.toLowerCase().includes(c.print))).toBe(true);
  }
});

test('the intro names its examples and both rules', () => {
  const intro = lesson.intro.join(' ');
  for (const w of ['START', 'Inc.', 'cont.', 'Can', 'St.', 'CD']) {
    expect(intro).toContain(`“${w}`);
    expect(ABBREVIATIONS.some((b) => b.word.word === w)).toBe(true);
  }
  expect(intro).toContain('rule 10.12.1');
  expect(intro).toContain('rule 10.12.2');
  expect(intro).toContain('W-H-O');
});

test('the lesson shows each word in braille with the print hidden until asked for, then the note', () => {
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const items = container.querySelectorAll('.lesson-reading-word');
  expect(items).toHaveLength(ABBREVIATION_EXAMPLES.length);
  ABBREVIATION_EXAMPLES.forEach((b, i) => {
    const item = items[i] as HTMLElement;
    const label = within(item).getByRole('img').getAttribute('aria-label')!;
    expect(label).toMatch(new RegExp(`^Abbreviation ${i + 1} in braille: `));
    expect(label.replace(/^Abbreviation \d+ in braille: /, '')).not.toContain(b.word.word);
    // Every cell is drawn, except that a space is the gap between two words rather than a blank cell.
    expect(item.querySelectorAll('[data-braille-cell]')).toHaveLength(b.word.cells.filter((c) => c.length > 0).length);
  });
  fireEvent.click(screen.getByText('Show abbreviation 1'));
  expect(items[0].querySelector('.lesson-reading-answer')!.textContent).toBe(
    `${ABBREVIATIONS[0].word.word} (${ABBREVIATIONS[0].note})`,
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
