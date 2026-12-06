/**
 * Contraction Sprint "Letters on their own": the practice for Letters on Their Own (ICEB 5.7.1), and a set on
 * /games. For each letter that is also a wordsign: what the indicator and letter say, what the bare cell says
 * standing alone, and how to write the lone letter.
 */
import { render, fireEvent, act } from '@testing-library/react';
import BrailleContractionSprint from '@/components/BrailleContractionSprint';
import { isCorrect, nextSetQuestion, standaloneSpecsByKind, brailleInventory } from '@/lib/games/contraction-sprint';
import { WORDSIGN_LETTERS, letterOnItsOwn } from '@/lib/course-curriculum';
import { ALPHABETIC_WORDSIGNS, LETTER_CELLS, cellsKey } from '@/lib/braille/ueb';
import { seededRandom } from '@/lib/games/quiz';
import oracle from '../fixtures/liblouis-oracle.json';
import { checkAllCells } from '../helpers/cells';

const louis = oracle.translations as Record<string, string>;
const wordsign = (l: string) => ALPHABETIC_WORDSIGNS.find(([, x]) => x === l)![0];

test('three questions per wordsign letter, every id unique, no application questions', () => {
  const k = standaloneSpecsByKind();
  expect(k.recognition).toHaveLength(2 * WORDSIGN_LETTERS.length);
  expect(k.recall).toHaveLength(WORDSIGN_LETTERS.length);
  expect(k.application).toEqual([]);
  const ids = [...k.recognition, ...k.recall].map((s) => s.id);
  expect(new Set(ids).size).toBe(ids.length);
});

test('each answer is right, the look-alike is always shown and wrong, and every other choice is another letter', () => {
  const k = standaloneSpecsByKind();
  for (const spec of [...k.recognition, ...k.recall]) {
    expect(isCorrect(spec, spec.answer)).toBe(true);
    expect(spec.alwaysShow).toHaveLength(1);
    expect(spec.distractorPool).toContainEqual(spec.alwaysShow![0]);
    const keys = spec.distractorPool.map((d) => d.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).not.toContain(spec.answer.key);
    for (const d of spec.distractorPool) expect(isCorrect(spec, d)).toBe(false);
  }
  WORDSIGN_LETTERS.forEach((l, i) => {
    const [g1, bare] = [k.recognition[2 * i], k.recognition[2 * i + 1]];
    expect(g1.prompt.cells).toEqual(letterOnItsOwn(l));
    expect(g1.answer.label).toBe(`the letter ${l}`);
    expect(g1.alwaysShow![0].label).toBe(wordsign(l));
    expect(bare.prompt.cells).toEqual([LETTER_CELLS[l]]);
    expect(bare.answer.label).toBe(wordsign(l));
    expect(bare.alwaysShow![0].label).toBe(`the letter ${l}`);
    const recall = k.recall[i];
    expect(recall.prompt.text).toBe(`the letter ${l}, on its own`);
    expect(recall.answer.cells).toEqual(letterOnItsOwn(l));
    expect(recall.alwaysShow![0].cells).toEqual([LETTER_CELLS[l]]);
    for (const d of recall.distractorPool.slice(1)) expect(d.cells!.length).toBe(2);
  });
});

test('every lone letter is how liblouis writes it, and is in the oracle-checked game inventory', () => {
  const inv = brailleInventory().filter((x) => x.table === 'g2');
  for (const l of WORDSIGN_LETTERS) {
    const item = inv.find((x) => x.print === l)!;
    expect(cellsKey(item.cells)).toBe(cellsKey(letterOnItsOwn(l)));
    expect(louis[`g2\t${l}`]).toBeDefined();
  }
});

test('random rounds always show 4 different choices with exactly one right answer, from both kinds', () => {
  const rnd = seededRandom(5);
  const kinds = new Set<string>();
  for (let i = 0; i < 1000; i++) {
    const q = nextSetQuestion('standalone', [], rnd);
    kinds.add(q.spec.prompt.kind);
    expect(q.choices).toHaveLength(4);
    expect(new Set(q.choices.map((c) => c.key)).size).toBe(4);
    expect(q.choices.filter((c) => isCorrect(q.spec, c))).toEqual([q.choices[q.correctIndex]]);
    expect(q.choices).toContainEqual(q.spec.alwaysShow![0]);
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
    const { container, getByText } = render(<BrailleContractionSprint focus="standalone" />);
    expect(getByText('Rapid-fire quiz: letters on their own')).toBeTruthy();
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
    expect([...labels].sort()).toEqual(['Find the cells for this', 'Standing alone, what do these cells say?']);
  });

  test('on /games, "Letters on their own" is a set button', () => {
    const { getByRole } = render(<BrailleContractionSprint />);
    const b = getByRole('button', { name: 'Letters on their own' });
    fireEvent.click(b);
    expect(b.getAttribute('aria-pressed')).toBe('true');
  });
});
