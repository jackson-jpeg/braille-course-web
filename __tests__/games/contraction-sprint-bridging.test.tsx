/**
 * Contraction Sprint "Compound words" and "Prefixes and suffixes" (the two ICEB 10.11 Bridging lessons), "Spelling
 * it out" (ICEB section 5) and "Abbreviations" (10.12.2) and "Greek letters" (4.5.1): the practice for those lessons, and sets on /games. Read a rulebook word, and pick its right braille over the tempting
 * wrong spelling.
 */
import { render, fireEvent, act } from '@testing-library/react';
import BrailleContractionSprint from '@/components/BrailleContractionSprint';
import {
  BRIDGE_WORDS,
  bridgeSpecsByKind,
  brailleInventory,
  isCorrect,
  nextSetQuestion,
} from '@/lib/games/contraction-sprint';
import { cellsKey } from '@/lib/braille/ueb';
import { seededRandom } from '@/lib/games/quiz';
import { checkAllCells } from '../helpers/cells';

const SETS = ['compounds', 'affixes', 'spelling', 'abbreviations', 'greek', 'measures', 'numbers', 'quotes'] as const;

describe.each(SETS)('%s', (set) => {
  const words = BRIDGE_WORDS[set];

  test('one recognition and one recall question per rulebook word, each with one right answer', () => {
    const k = bridgeSpecsByKind(set);
    expect(k.recognition).toHaveLength(words.length);
    expect(k.recall).toHaveLength(words.length);
    expect(k.application).toEqual([]);
    for (const spec of [...k.recognition, ...k.recall]) {
      expect(isCorrect(spec, spec.answer)).toBe(true);
      expect(spec.distractorPool.length).toBeGreaterThanOrEqual(3);
      for (const d of spec.distractorPool) expect(isCorrect(spec, d)).toBe(false);
      expect(new Set(spec.distractorPool.map((d) => d.key)).size).toBe(spec.distractorPool.length);
    }
    words.forEach((b, i) => {
      expect(k.recognition[i].prompt.cells).toEqual(b.word.cells);
      expect(k.recognition[i].answer.label).toBe(b.word.word);
      expect(k.recall[i].prompt.text).toBe(b.word.word);
      expect(k.recall[i].answer.cells).toEqual(b.word.cells);
    });
  });

  test('every recall round offers the tempting wrong spelling', () => {
    const k = bridgeSpecsByKind(set);
    words.forEach((b, i) => {
      const spec = k.recall[i];
      expect(spec.alwaysShow).toHaveLength(1);
      expect(spec.alwaysShow![0].key).toBe(cellsKey(b.mistake.cells));
      expect(spec.distractorPool).toContain(spec.alwaysShow![0]);
    });
  });

  test('random rounds always show 4 different choices with exactly one right answer, from both kinds', () => {
    const rnd = seededRandom(11);
    const kinds = new Set<string>();
    for (let i = 0; i < 500; i++) {
      const q = nextSetQuestion(set, [], rnd);
      kinds.add(q.spec.prompt.kind);
      expect(q.choices).toHaveLength(4);
      expect(new Set(q.choices.map((c) => c.key)).size).toBe(4);
      expect(q.choices.filter((c) => isCorrect(q.spec, c))).toEqual([q.choices[q.correctIndex]]);
      if (q.spec.prompt.kind === 'recall') {
        const b = words.find((w) => w.word.word === q.spec.prompt.text)!;
        expect(q.choices.some((c) => c.key === cellsKey(b.mistake.cells))).toBe(true);
      }
    }
    expect([...kinds].sort()).toEqual(['recall', 'recognition']);
  });
});

test('the game inventory holds the rulebook spellings only, never a wrong one', () => {
  const inv = brailleInventory();
  for (const b of [
    ...BRIDGE_WORDS.compounds,
    ...BRIDGE_WORDS.affixes,
    ...BRIDGE_WORDS.spelling,
    ...BRIDGE_WORDS.abbreviations,
    ...BRIDGE_WORDS.greek,
    ...BRIDGE_WORDS.measures,
    ...BRIDGE_WORDS.numbers,
    ...BRIDGE_WORDS.quotes,
  ]) {
    expect(inv.some((x) => x.print === b.word.word && cellsKey(x.cells) === cellsKey(b.word.cells))).toBe(true);
    expect(inv.some((x) => cellsKey(x.cells) === cellsKey(b.mistake.cells))).toBe(false);
  }
});

describe('component', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    window.localStorage.clear();
  });
  afterEach(() => jest.useRealTimers());

  test.each([
    ['compounds', 'Rapid-fire quiz: compound words'],
    ['affixes', 'Rapid-fire quiz: prefixes and suffixes'],
  ] as const)('lesson mode (%s): its own wording, cells drawn right, the note on a wrong answer', (set, title) => {
    const { container, getByText } = render(<BrailleContractionSprint focus={set} />);
    expect(getByText(title)).toBeTruthy();
    fireEvent.click(getByText('Start Sprint'));
    const labels = new Set<string>();
    let notes = 0;
    for (let i = 0; i < 40 && !container.textContent!.includes('Play Again'); i++) {
      expect(checkAllCells(container)).toEqual([]);
      labels.add(container.querySelector('.csprint-question-label')!.textContent!);
      const choices = [...container.querySelectorAll('.csprint-choice')] as HTMLElement[];
      fireEvent.click(choices[0]);
      const reveal = container.querySelector('.csprint-answer-reveal');
      if (reveal) {
        const text = reveal.textContent!;
        const b = BRIDGE_WORDS[set].find((w) => text.includes(`${w.word.word}. ${w.note}`));
        if (b) notes++;
      }
      act(() => {
        jest.advanceTimersByTime(2500);
      });
    }
    expect([...labels].sort()).toEqual(['Which is the right braille for this word?', 'Which word is this?']);
    expect(notes).toBeGreaterThan(0);
  });

  test('lesson mode (abbreviations): asks about abbreviations, and a note after a period has no second period', () => {
    // Fixed dice: a random round could miss every six-cell answer and fail the wide check by chance (2026-12-25).
    const rnd = seededRandom(7);
    const spy = jest.spyOn(Math, 'random').mockImplementation(rnd);
    try {
      const { container, getByText } = render(<BrailleContractionSprint focus="abbreviations" />);
      expect(getByText('Rapid-fire quiz: abbreviations')).toBeTruthy();
      fireEvent.click(getByText('Start Sprint'));
      const labels = new Set<string>();
      let notes = 0;
      let wide = 0;
      for (let i = 0; i < 60 && !container.textContent!.includes('Play Again'); i++) {
        expect(checkAllCells(container)).toEqual([]);
        labels.add(container.querySelector('.csprint-question-label')!.textContent!);
        // The print keeps its own capitals (the prompt style is otherwise all capitals): "It." is not "IT."
        const printed = container.querySelector('.csprint-prompt-text');
        if (printed) expect(printed.classList.contains('csprint-prompt-text-as-printed')).toBe(true);
        const choices = [...container.querySelectorAll('.csprint-choice')] as HTMLElement[];
        // Two answers of six cells or more do not fit side by side on a desktop card: one answer per row.
        const most = Math.max(...choices.map((c) => c.querySelectorAll('[data-braille-cell]').length));
        if (most >= 6) expect(container.querySelector('.csprint-choices')!.classList).toContain('csprint-choices-wide');
        else expect(container.querySelector('.csprint-choices')!.classList).not.toContain('csprint-choices-wide');
        wide += most >= 6 ? 1 : 0;
        fireEvent.click(choices[0]);
        const reveal = container.querySelector('.csprint-answer-reveal');
        if (reveal) {
          const text = reveal.textContent!;
          expect(text).not.toContain('..');
          if (BRIDGE_WORDS.abbreviations.some((w) => text.includes(w.note))) notes++;
        }
        act(() => {
          jest.advanceTimersByTime(2500);
        });
      }
      expect([...labels].sort()).toEqual([
        'Which abbreviation is this?',
        'Which is the right braille for this abbreviation?',
      ]);
      expect(notes).toBeGreaterThan(0);
      expect(wide).toBeGreaterThan(0);
    } finally {
      spy.mockRestore();
    }
  });

  test('lesson mode (spelling): asks about spellings, and the print keeps its own capitals and hyphens', () => {
    const { container, getByText } = render(<BrailleContractionSprint focus="spelling" />);
    expect(getByText('Rapid-fire quiz: spelling it out')).toBeTruthy();
    fireEvent.click(getByText('Start Sprint'));
    const labels = new Set<string>();
    let notes = 0;
    for (let i = 0; i < 60 && !container.textContent!.includes('Play Again'); i++) {
      expect(checkAllCells(container)).toEqual([]);
      labels.add(container.querySelector('.csprint-question-label')!.textContent!);
      const printed = container.querySelector('.csprint-prompt-text');
      if (printed) expect(printed.classList.contains('csprint-prompt-text-as-printed')).toBe(true);
      const choices = [...container.querySelectorAll('.csprint-choice')] as HTMLElement[];
      fireEvent.click(choices[0]);
      const reveal = container.querySelector('.csprint-answer-reveal');
      if (reveal) {
        const text = reveal.textContent!;
        expect(text).not.toContain('..');
        if (BRIDGE_WORDS.spelling.some((w) => text.includes(w.note))) notes++;
      }
      act(() => {
        jest.advanceTimersByTime(2500);
      });
    }
    expect([...labels].sort()).toEqual(['Which is the right braille for this spelling?', 'Which spelling is this?']);
    expect(notes).toBeGreaterThan(0);
  });

  test('lesson mode (greek): asks about examples, and the print keeps its own Greek letters', () => {
    const { container, getByText } = render(<BrailleContractionSprint focus="greek" />);
    expect(getByText('Rapid-fire quiz: Greek letters')).toBeTruthy();
    fireEvent.click(getByText('Start Sprint'));
    const labels = new Set<string>();
    let notes = 0;
    for (let i = 0; i < 60 && !container.textContent!.includes('Play Again'); i++) {
      expect(checkAllCells(container)).toEqual([]);
      labels.add(container.querySelector('.csprint-question-label')!.textContent!);
      const printed = container.querySelector('.csprint-prompt-text');
      if (printed) {
        expect(printed.classList.contains('csprint-prompt-text-as-printed')).toBe(true);
        expect(BRIDGE_WORDS.greek.map((w) => w.word.word)).toContain(printed.textContent);
      }
      const choices = [...container.querySelectorAll('.csprint-choice')] as HTMLElement[];
      fireEvent.click(choices[0]);
      const reveal = container.querySelector('.csprint-answer-reveal');
      if (reveal && BRIDGE_WORDS.greek.some((w) => reveal.textContent!.includes(w.note))) notes++;
      act(() => {
        jest.advanceTimersByTime(2500);
      });
    }
    expect([...labels].sort()).toEqual(['Which example is this?', 'Which is the right braille for this example?']);
    expect(notes).toBeGreaterThan(0);
  });

  test('lesson mode (measures): asks about examples, and the print keeps its own degree signs and primes', () => {
    const { container, getByText } = render(<BrailleContractionSprint focus="measures" />);
    expect(getByText('Rapid-fire quiz: degrees, feet and inches')).toBeTruthy();
    fireEvent.click(getByText('Start Sprint'));
    const labels = new Set<string>();
    let notes = 0;
    for (let i = 0; i < 60 && !container.textContent!.includes('Play Again'); i++) {
      expect(checkAllCells(container)).toEqual([]);
      labels.add(container.querySelector('.csprint-question-label')!.textContent!);
      const printed = container.querySelector('.csprint-prompt-text');
      if (printed) {
        expect(printed.classList.contains('csprint-prompt-text-as-printed')).toBe(true);
        expect(BRIDGE_WORDS.measures.map((w) => w.word.word)).toContain(printed.textContent);
      }
      const choices = [...container.querySelectorAll('.csprint-choice')] as HTMLElement[];
      fireEvent.click(choices[0]);
      const reveal = container.querySelector('.csprint-answer-reveal');
      if (reveal && BRIDGE_WORDS.measures.some((w) => reveal.textContent!.includes(w.note))) notes++;
      act(() => {
        jest.advanceTimersByTime(2500);
      });
    }
    expect([...labels].sort()).toEqual(['Which example is this?', 'Which is the right braille for this example?']);
    expect(notes).toBeGreaterThan(0);
  });

  test('lesson mode (numbers): asks about examples, and the print keeps its own digits and spaces', () => {
    const { container, getByText } = render(<BrailleContractionSprint focus="numbers" />);
    expect(getByText('Rapid-fire quiz: dates, times and fractions')).toBeTruthy();
    fireEvent.click(getByText('Start Sprint'));
    const labels = new Set<string>();
    let notes = 0;
    for (let i = 0; i < 60 && !container.textContent!.includes('Play Again'); i++) {
      expect(checkAllCells(container)).toEqual([]);
      labels.add(container.querySelector('.csprint-question-label')!.textContent!);
      const printed = container.querySelector('.csprint-prompt-text');
      if (printed) {
        expect(printed.classList.contains('csprint-prompt-text-as-printed')).toBe(true);
        expect(BRIDGE_WORDS.numbers.map((w) => w.word.word)).toContain(printed.textContent);
      }
      const choices = [...container.querySelectorAll('.csprint-choice')] as HTMLElement[];
      fireEvent.click(choices[0]);
      const reveal = container.querySelector('.csprint-answer-reveal');
      if (reveal && BRIDGE_WORDS.numbers.some((w) => reveal.textContent!.includes(w.note))) notes++;
      act(() => {
        jest.advanceTimersByTime(2500);
      });
    }
    expect([...labels].sort()).toEqual(['Which example is this?', 'Which is the right braille for this example?']);
    expect(notes).toBeGreaterThan(0);
  });

  test('lesson mode (quotes): asks about examples, and the print keeps its own quotes and apostrophes', () => {
    const { container, getByText } = render(<BrailleContractionSprint focus="quotes" />);
    expect(getByText('Rapid-fire quiz: quotes and apostrophes')).toBeTruthy();
    fireEvent.click(getByText('Start Sprint'));
    const labels = new Set<string>();
    let notes = 0;
    for (let i = 0; i < 60 && !container.textContent!.includes('Play Again'); i++) {
      expect(checkAllCells(container)).toEqual([]);
      labels.add(container.querySelector('.csprint-question-label')!.textContent!);
      const printed = container.querySelector('.csprint-prompt-text');
      if (printed) {
        expect(printed.classList.contains('csprint-prompt-text-as-printed')).toBe(true);
        expect(BRIDGE_WORDS.quotes.map((w) => w.word.word)).toContain(printed.textContent);
      }
      const choices = [...container.querySelectorAll('.csprint-choice')] as HTMLElement[];
      fireEvent.click(choices[0]);
      const reveal = container.querySelector('.csprint-answer-reveal');
      if (reveal && BRIDGE_WORDS.quotes.some((w) => reveal.textContent!.includes(w.note))) notes++;
      act(() => {
        jest.advanceTimersByTime(2500);
      });
    }
    expect([...labels].sort()).toEqual(['Which example is this?', 'Which is the right braille for this example?']);
    expect(notes).toBeGreaterThan(0);
  });

  test.each([
    'Compound words',
    'Prefixes and suffixes',
    'Spelling it out',
    'Abbreviations',
    'Greek letters',
    'Degrees, feet and inches',
    'Dates, times and fractions',
    'Quotes and apostrophes',
  ])('on /games, "%s" is a set button', (name) => {
    const { getByRole } = render(<BrailleContractionSprint />);
    const b = getByRole('button', { name });
    fireEvent.click(b);
    expect(b.getAttribute('aria-pressed')).toBe('true');
  });
});
