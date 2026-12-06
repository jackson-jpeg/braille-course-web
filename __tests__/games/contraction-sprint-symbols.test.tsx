/**
 * Contraction Sprint "Symbols": the practice for the Money, Percent and Other Symbols lesson (ICEB section
 * 3), and a set on /games. Name each symbol, and find its cells.
 */
import { render, fireEvent, act } from '@testing-library/react';
import BrailleContractionSprint from '@/components/BrailleContractionSprint';
import { SYMBOL_IDS, isCorrect, nextSetQuestion, symbolSpecsByKind } from '@/lib/games/contraction-sprint';
import { SYMBOLS, cellsKey } from '@/lib/braille/ueb';
import { seededRandom } from '@/lib/games/quiz';
import { checkAllCells } from '../helpers/cells';

test('thirteen symbols, each with its own two cells', () => {
  expect(SYMBOL_IDS).toHaveLength(13);
  const keys = SYMBOL_IDS.map((id) => cellsKey(SYMBOLS[id].cells));
  expect(new Set(keys).size).toBe(13);
  for (const id of SYMBOL_IDS) expect(SYMBOLS[id].cells).toHaveLength(2);
});

test('each question has one right answer; every distractor is another symbol', () => {
  const k = symbolSpecsByKind();
  expect(k.recognition).toHaveLength(13);
  expect(k.recall).toHaveLength(13);
  expect(k.application).toEqual([]);
  for (const spec of [...k.recognition, ...k.recall]) {
    expect(isCorrect(spec, spec.answer)).toBe(true);
    expect(spec.distractorPool).toHaveLength(12);
    for (const d of spec.distractorPool) expect(isCorrect(spec, d)).toBe(false);
  }
  for (const spec of k.recognition)
    expect(spec.prompt.cells).toEqual(SYMBOLS[spec.answer.key as keyof typeof SYMBOLS].cells);
  for (const spec of k.recall) {
    expect(spec.prompt.text).toBe(SYMBOLS[spec.answer.key as keyof typeof SYMBOLS].name);
    expect(spec.answer.cells).toEqual(SYMBOLS[spec.answer.key as keyof typeof SYMBOLS].cells);
  }
});

test('random rounds always show 4 different choices with exactly one right answer, from both kinds', () => {
  const rnd = seededRandom(9);
  const kinds = new Set<string>();
  for (let i = 0; i < 500; i++) {
    const q = nextSetQuestion('symbols', [], rnd);
    kinds.add(q.spec.prompt.kind);
    expect(q.choices).toHaveLength(4);
    expect(new Set(q.choices.map((c) => c.key)).size).toBe(4);
    expect(q.choices.filter((c) => isCorrect(q.spec, c))).toEqual([q.choices[q.correctIndex]]);
  }
  expect([...kinds].sort()).toEqual(['recall', 'recognition']);
});

describe('component', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    window.localStorage.clear();
  });
  afterEach(() => jest.useRealTimers());

  test('lesson mode: its own wording, cells drawn right', () => {
    const { container, getByText } = render(<BrailleContractionSprint focus="symbols" />);
    expect(getByText('Rapid-fire quiz: symbols')).toBeTruthy();
    fireEvent.click(getByText('Start Sprint'));
    const labels = new Set<string>();
    for (let i = 0; i < 40 && !container.textContent!.includes('Play Again'); i++) {
      expect(checkAllCells(container)).toEqual([]);
      labels.add(container.querySelector('.csprint-question-label')!.textContent!);
      fireEvent.click(container.querySelector('.csprint-choice')!);
      act(() => {
        jest.advanceTimersByTime(900);
      });
    }
    expect([...labels].sort()).toEqual(['Find the cells for this symbol', 'Which symbol is this?']);
  });

  test('on /games, "Symbols" is a set button', () => {
    const { getByRole } = render(<BrailleContractionSprint />);
    const b = getByRole('button', { name: 'Symbols' });
    fireEvent.click(b);
    expect(b.getAttribute('aria-pressed')).toBe('true');
  });
});
