/**
 * Contraction Sprint "Accents": the practice for the Accented Letters lesson (ICEB
 * 4.2), and a set on /games. Name each modifier, and find its cells.
 */
import { render, fireEvent, act } from '@testing-library/react';
import BrailleContractionSprint from '@/components/BrailleContractionSprint';
import { MODIFIER_IDS, isCorrect, nextSetQuestion, accentSpecsByKind } from '@/lib/games/contraction-sprint';
import { MODIFIERS, cellsKey } from '@/lib/braille/ueb';
import { seededRandom } from '@/lib/games/quiz';
import { checkAllCells } from '../helpers/cells';

test('ten modifiers, each with its own two cells', () => {
  expect(MODIFIER_IDS).toHaveLength(10);
  const keys = MODIFIER_IDS.map((id) => cellsKey(MODIFIERS[id].cells));
  expect(new Set(keys).size).toBe(10);
  for (const id of MODIFIER_IDS) expect(MODIFIERS[id].cells).toHaveLength(2);
});

test('each question has one right answer; every distractor is another modifier', () => {
  const k = accentSpecsByKind();
  expect(k.recognition).toHaveLength(10);
  expect(k.recall).toHaveLength(10);
  expect(k.application).toEqual([]);
  for (const spec of [...k.recognition, ...k.recall]) {
    expect(isCorrect(spec, spec.answer)).toBe(true);
    expect(spec.distractorPool).toHaveLength(9);
    for (const d of spec.distractorPool) expect(isCorrect(spec, d)).toBe(false);
  }
  for (const spec of k.recognition)
    expect(spec.prompt.cells).toEqual(MODIFIERS[spec.answer.key as keyof typeof MODIFIERS].cells);
  for (const spec of k.recall) {
    expect(spec.prompt.text).toBe(MODIFIERS[spec.answer.key as keyof typeof MODIFIERS].name);
    expect(spec.answer.cells).toEqual(MODIFIERS[spec.answer.key as keyof typeof MODIFIERS].cells);
  }
});

test('random rounds always show 4 different choices with exactly one right answer, from both kinds', () => {
  const rnd = seededRandom(9);
  const kinds = new Set<string>();
  for (let i = 0; i < 500; i++) {
    const q = nextSetQuestion('accents', [], rnd);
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
    const { container, getByText } = render(<BrailleContractionSprint focus="accents" />);
    expect(getByText('Rapid-fire quiz: accents')).toBeTruthy();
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
    expect([...labels].sort()).toEqual(['Find the cells for this accent', 'Which accent is this?']);
  });

  test('on /games, "Accents" is a set button', () => {
    const { getByRole } = render(<BrailleContractionSprint />);
    const b = getByRole('button', { name: 'Accents' });
    fireEvent.click(b);
    expect(b.getAttribute('aria-pressed')).toBe('true');
  });
});
