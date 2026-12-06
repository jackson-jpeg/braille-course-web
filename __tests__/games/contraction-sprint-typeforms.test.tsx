/**
 * Contraction Sprint "Italic, bold, underline": the practice for the Italic, Bold and Underline lesson (ICEB 9.2 to
 * 9.4), and a set on /games. Name each of the twelve typeform indicators, and find its cells.
 */
import { render, fireEvent, act } from '@testing-library/react';
import BrailleContractionSprint from '@/components/BrailleContractionSprint';
import {
  TYPEFORM_INDICATOR_IDS,
  isCorrect,
  nextSetQuestion,
  typeformSpecsByKind,
} from '@/lib/games/contraction-sprint';
import { INDICATORS, cellsKey } from '@/lib/braille/ueb';
import { seededRandom } from '@/lib/games/quiz';
import { checkAllCells } from '../helpers/cells';

test('twelve indicators, each with its own two cells', () => {
  expect(TYPEFORM_INDICATOR_IDS).toHaveLength(12);
  const keys = TYPEFORM_INDICATOR_IDS.map((id) => cellsKey(INDICATORS[id].cells));
  expect(new Set(keys).size).toBe(12);
  for (const id of TYPEFORM_INDICATOR_IDS) expect(INDICATORS[id].cells).toHaveLength(2);
});

test('each question has one right answer; every distractor is another indicator', () => {
  const k = typeformSpecsByKind();
  expect(k.recognition).toHaveLength(12);
  expect(k.recall).toHaveLength(12);
  expect(k.application).toEqual([]);
  for (const spec of [...k.recognition, ...k.recall]) {
    expect(isCorrect(spec, spec.answer)).toBe(true);
    expect(spec.distractorPool).toHaveLength(11);
    for (const d of spec.distractorPool) expect(isCorrect(spec, d)).toBe(false);
  }
  for (const spec of k.recognition)
    expect(spec.prompt.cells).toEqual(INDICATORS[spec.answer.key as keyof typeof INDICATORS].cells);
  for (const spec of k.recall) {
    expect(spec.prompt.text).toBe(INDICATORS[spec.answer.key as keyof typeof INDICATORS].name);
    expect(spec.answer.cells).toEqual(INDICATORS[spec.answer.key as keyof typeof INDICATORS].cells);
  }
});

test('random rounds always show 4 different choices with exactly one right answer, from both kinds', () => {
  const rnd = seededRandom(9);
  const kinds = new Set<string>();
  for (let i = 0; i < 500; i++) {
    const q = nextSetQuestion('typeforms', [], rnd);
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
    const { container, getByText } = render(<BrailleContractionSprint focus="typeforms" />);
    expect(getByText('Rapid-fire quiz: italic, bold, underline')).toBeTruthy();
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
    expect([...labels].sort()).toEqual(['Find the cells for this indicator', 'Which indicator is this?']);
  });

  test('on /games, "Italic, bold, underline" is a set button', () => {
    const { getByRole } = render(<BrailleContractionSprint />);
    const b = getByRole('button', { name: 'Italic, bold, underline' });
    fireEvent.click(b);
    expect(b.getAttribute('aria-pressed')).toBe('true');
  });
});
