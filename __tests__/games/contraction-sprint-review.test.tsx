/**
 * Contraction Sprint "Mixed review": the practice for Choosing Contractions, and a set on /games. It draws from the
 * advanced level (every one-cell family) and the word-ending, two-cell and shortform sets, each with its own
 * distractor pool (already checked in contraction-sprint.test.tsx and contraction-sprint-focus.test.tsx), plus
 * "which sign won?" on the ICEB 10.10 example words, checked here.
 */
import { render, fireEvent, act } from '@testing-library/react';
import BrailleContractionSprint from '@/components/BrailleContractionSprint';
import {
  focusSpecsByKind,
  isCorrect,
  nextSetQuestion,
  preferenceSpecs,
  recallSpecs,
  recognitionSpecs,
  reviewSource,
  reviewSpecsByKind,
  brailleInventory,
} from '@/lib/games/contraction-sprint';
import { PREFERENCE_WORDS } from '@/lib/course-curriculum';
import { seededRandom } from '@/lib/games/quiz';
import { checkAllCells } from '../helpers/cells';

test('the mixed review is exactly the advanced level plus the endings, two-cell and shortform sets', () => {
  const k = reviewSpecsByKind();
  const sources = ['final-groupsigns', 'initial-letter', 'shortforms'] as const;
  expect(k.recognition).toEqual([
    ...recognitionSpecs('advanced'),
    ...sources.flatMap((f) => focusSpecsByKind(f).recognition),
  ]);
  expect(k.recall).toEqual([...recallSpecs('advanced'), ...sources.flatMap((f) => focusSpecsByKind(f).recall)]);
  expect(k.application).toEqual(preferenceSpecs());
  const ids = [...k.recognition, ...k.recall, ...k.application].map((s) => s.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const s of [...k.recognition, ...k.recall]) expect(reviewSource(s)).not.toBe('preference');
  for (const s of k.application) expect(reviewSource(s)).toBe('preference');
});

test('"which sign won?": the winner is right, the sign it beat is always shown and wrong, and no other choice fits the print', () => {
  const specs = preferenceSpecs();
  expect(specs).toHaveLength(PREFERENCE_WORDS.length);
  specs.forEach((spec, i) => {
    const p = PREFERENCE_WORDS[i];
    expect(spec.prompt.word).toBe(p.word);
    expect(spec.answer.key).toBe(p.wins);
    expect(isCorrect(spec, spec.answer)).toBe(true);
    expect(spec.alwaysShow).toEqual([{ key: p.over, label: p.over }]);
    expect(spec.distractorPool).toContainEqual({ key: p.over, label: p.over });
    for (const d of spec.distractorPool) {
      expect(isCorrect(spec, d)).toBe(false);
      if (d.key !== p.over) expect(p.word.word.includes(d.key)).toBe(false);
    }
    expect(spec.distractorPool.length).toBeGreaterThanOrEqual(3);
    for (let s = 0; s < 20; s++) {
      const q = nextSetQuestionFor(spec.id, s);
      if (q) expect(q.choices.map((c) => c.key)).toContain(p.over);
    }
  });
});

/** A round of the review whose spec has this id (by trying seeds), or null. */
function nextSetQuestionFor(id: string, seed: number) {
  const rnd = seededRandom(seed * 7919 + id.length);
  for (let i = 0; i < 400; i++) {
    const q = nextSetQuestion('review', [], rnd);
    if (q.spec.id === id) return q;
  }
  return null;
}

test('random rounds always show 4 different choices with exactly one right answer, from every source', () => {
  const rnd = seededRandom(23);
  const seen = new Set<string>();
  for (let i = 0; i < 2000; i++) {
    const q = nextSetQuestion('review', [], rnd);
    seen.add(reviewSource(q.spec));
    expect(q.choices).toHaveLength(4);
    expect(new Set(q.choices.map((c) => c.key)).size).toBe(4);
    expect(q.choices.filter((c) => isCorrect(q.spec, c))).toEqual([q.choices[q.correctIndex]]);
  }
  expect([...seen].sort()).toEqual(['advanced', 'final-groupsigns', 'initial-letter', 'preference', 'shortforms']);
});

test('the preference words are in the game inventory checked by the liblouis oracle', () => {
  const inv = brailleInventory().filter((x) => x.table === 'g2');
  for (const p of PREFERENCE_WORDS) expect(inv.some((x) => x.print === p.word.word)).toBe(true);
});

describe('component', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    window.localStorage.clear();
  });
  afterEach(() => jest.useRealTimers());

  function play(container: HTMLElement, rounds: number, labels: string[]) {
    for (let i = 0; i < rounds && !container.textContent!.includes('Play Again'); i++) {
      expect(checkAllCells(container)).toEqual([]);
      labels.push(container.querySelector('.csprint-question-label')!.textContent!);
      fireEvent.click(container.querySelector('.csprint-choice')!);
      act(() => {
        jest.advanceTimersByTime(900);
      });
    }
  }

  test('lesson mode: no level picker; questions come from every family with their own wording', () => {
    const { container, getByText, queryByRole } = render(<BrailleContractionSprint focus="review" />);
    expect(queryByRole('radiogroup', { name: 'Difficulty level' })).toBeNull();
    expect(getByText('Rapid-fire quiz: mixed review')).toBeTruthy();
    fireEvent.click(getByText('Start Sprint'));
    const labels: string[] = [];
    play(container, 60, labels);
    const allowed = [
      'What does this cell stand for in contracted braille?',
      'Find the cell for this contraction',
      'What ending do these two cells stand for?',
      'Find the cells for this ending',
      'What word do these two cells stand for?',
      'Find the cells for this word',
      'What word does this shortform stand for?',
      'Find the shortform for this word',
      'Two signs could fit. Which one does contracted braille use in this word?',
    ];
    for (const l of labels) expect(allowed).toContain(l);
    expect(new Set(labels).size).toBeGreaterThan(3);
  });

  test('on /games, "Mixed review" is a set button that can be turned on and off', () => {
    const { getByRole } = render(<BrailleContractionSprint />);
    const b = getByRole('button', { name: 'Mixed review' });
    fireEvent.click(b);
    expect(b.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(b);
    expect(b.getAttribute('aria-pressed')).toBe('false');
  });
});
