/**
 * Contraction Sprint focus sets: practice for lesson 17 (Lower Wordsigns) and lesson 18 (Final-Letter
 * Groupsigns). Every question is enumerated and judged by the ICEB rulebook tables (10.5 and 10.8) and
 * liblouis en-ueb-g2, like the level questions in contraction-sprint.test.tsx.
 */
import { render, fireEvent, act } from '@testing-library/react';
import BrailleContractionSprint from '@/components/BrailleContractionSprint';
import {
  type SprintFocus,
  SPRINT_FOCUSES,
  brailleInventory,
  focusPool,
  focusSpecsByKind,
  focusQuestionSpecs,
  isCorrect,
  nextFocusQuestion,
} from '@/lib/games/contraction-sprint';
import {
  ALL_LESSONS,
  ENDING_WORDS,
  INITIAL_LETTER_WORDS,
  MIDDLE_WORDS,
  SHORTFORM_WORDS,
} from '@/lib/course-curriculum';
import { seededRandom } from '@/lib/games/quiz';
import { cellsToUnicode } from '@/lib/braille/ueb';
import oracle from '../fixtures/liblouis-oracle.json';
import rulebook from '../fixtures/iceb-rulebook-signs.json';
import { checkAllCells } from '../helpers/cells';

const SECTION: Record<SprintFocus, string> = {
  'middle-groupsigns': '10.6',
  'lower-wordsigns': '10.5',
  'final-groupsigns': '10.8',
  'initial-letter': '10.7',
  shortforms: '10.9',
};
const book = (focus: SprintFocus) =>
  rulebook.entries
    .filter((e) => e.section === SECTION[focus])
    .map((e) => ({ text: e.text.replace(/ \(see .*\)$/, ''), braille: e.braille }));
const brailleOf = (focus: SprintFocus, text: string) => book(focus).find((e) => e.text === text)?.braille;
const louisG2 = (print: string) => (oracle.translations as Record<string, string>)[`g2\t${print}`];

test('lower wordsigns: the six of ICEB 10.5; word endings: the twelve of 10.8', () => {
  expect(
    focusPool('lower-wordsigns')
      .map((c) => c.text)
      .sort(),
  ).toEqual(['be', 'enough', 'his', 'in', 'was', 'were'].sort());
  expect(focusPool('final-groupsigns')).toHaveLength(12);
  expect(focusPool('initial-letter')).toHaveLength(33);
  expect(focusPool('shortforms')).toHaveLength(75);
  expect(
    focusPool('middle-groupsigns')
      .map((c) => c.text)
      .sort(),
  ).toEqual(['bb', 'cc', 'ea', 'ff', 'gg']);
  for (const f of SPRINT_FOCUSES)
    for (const c of focusPool(f)) expect([c.text, cellsToUnicode(c.cells)]).toEqual([c.text, brailleOf(f, c.text)]);
});

describe.each(SPRINT_FOCUSES)('%s: every question', (focus) => {
  const specs = focusSpecsByKind(focus);

  test('recognition: the answer is what the rulebook says the cells mean; no distractor is', () => {
    expect(specs.recognition).toHaveLength(focusPool(focus).length);
    for (const spec of specs.recognition) {
      const shown = cellsToUnicode(spec.prompt.cells!);
      expect(brailleOf(focus, spec.answer.label)).toBe(shown);
      expect(isCorrect(spec, spec.answer)).toBe(true);
      for (const d of spec.distractorPool) {
        expect(isCorrect(spec, d)).toBe(false);
        expect(brailleOf(focus, d.label)).not.toBe(shown);
      }
      expect(spec.distractorPool.length).toBeGreaterThanOrEqual(3);
    }
  });

  test('recall: the answer cells are the rulebook braille; every distractor is other cells', () => {
    for (const spec of specs.recall) {
      const right = brailleOf(focus, spec.prompt.text!);
      expect(cellsToUnicode(spec.answer.cells!)).toBe(right);
      expect(spec.answer.label).toMatch(/^dots? [1-6]/);
      const seen = new Set([right]);
      for (const d of spec.distractorPool) {
        expect(isCorrect(spec, d)).toBe(false);
        seen.add(cellsToUnicode(d.cells!));
      }
      expect(seen.size).toBe(spec.distractorPool.length + 1);
    }
  });

  test('application: the ending is in the liblouis braille of the word; no distractor is in its print', () => {
    if (focus === 'lower-wordsigns') {
      expect(specs.application).toEqual([]);
      return;
    }
    if (focus === 'final-groupsigns') expect(specs.application).toHaveLength(ENDING_WORDS.length);
    // Words that spell the letters out (tea, ebb) are read in the lesson only.
    else if (focus === 'middle-groupsigns')
      expect(specs.application.map((s) => s.prompt.text)).toEqual(
        MIDDLE_WORDS.map((w) => w.word).filter((w) => w !== 'tea' && w !== 'ebb'),
      );
    // Shortforms standing alone (about) are read in the lesson only; the longer words are asked.
    else if (focus === 'shortforms')
      expect(specs.application.map((s) => s.prompt.text)).toEqual(['friends', 'quickly', 'letters', 'goodness']);
    // Initial-letter words that use two signs (someone, daytime, everyone) are read in the lesson only.
    else
      expect(specs.application.map((s) => s.prompt.text)).toEqual(
        INITIAL_LETTER_WORDS.map((w) => w.word).filter((w) => !['someone', 'daytime', 'everyone'].includes(w)),
      );
    for (const spec of specs.application) {
      const word = spec.prompt.text!;
      const braille = brailleOf(focus, spec.answer.label)!;
      if (focus === 'final-groupsigns') {
        expect(word.endsWith(spec.answer.label)).toBe(true);
        expect(louisG2(word).endsWith(braille)).toBe(true);
      } else if (focus === 'middle-groupsigns') {
        // Between two letters: never the first or last letters of the word, in print or in braille.
        const at = word.indexOf(spec.answer.label);
        expect(at > 0 && at + spec.answer.label.length < word.length).toBe(true);
        const cells = [...louisG2(word)];
        expect(cells.slice(1, -1)).toContain(braille);
      } else {
        expect(word.startsWith(spec.answer.label)).toBe(true);
        expect(louisG2(word).startsWith(braille)).toBe(true);
      }
      for (const d of spec.distractorPool) {
        expect(isCorrect(spec, d)).toBe(false);
        expect(word.includes(d.label)).toBe(false);
      }
      expect(spec.distractorPool.length).toBeGreaterThanOrEqual(3);
    }
  });

  test('random rounds always show 4 different choices with exactly one right answer', () => {
    const rnd = seededRandom(11);
    const ids = new Set(focusQuestionSpecs(focus).map((s) => s.id));
    for (let i = 0; i < 800; i++) {
      const q = nextFocusQuestion(focus, [], rnd);
      expect(ids.has(q.spec.id)).toBe(true);
      expect(q.choices).toHaveLength(4);
      expect(new Set(q.choices.map((c) => c.key)).size).toBe(4);
      expect(q.choices.filter((c) => isCorrect(q.spec, c))).toEqual([q.choices[q.correctIndex]]);
    }
  });
});

test('the ending words are in the game inventory checked by the liblouis oracle', () => {
  const inv = brailleInventory().filter((x) => x.table === 'g2');
  for (const w of ENDING_WORDS) expect(inv.some((x) => x.print === w.word)).toBe(true);
});

test('each focus lesson practises its own set', () => {
  const props = (slug: string) => ALL_LESSONS.find((l) => l.slug === slug)!;
  expect(props('lower-wordsigns').practiceGameId).toBe('contraction-sprint');
  expect(props('lower-wordsigns').practiceGameProps).toEqual({ focus: 'lower-wordsigns' });
  expect(props('final-groupsigns').practiceGameId).toBe('contraction-sprint');
  expect(props('final-groupsigns').practiceGameProps).toEqual({ focus: 'final-groupsigns' });
  expect(props('initial-letter-contractions').practiceGameProps).toEqual({ focus: 'initial-letter' });
  expect(props('shortforms').practiceGameProps).toEqual({ focus: 'shortforms' });
  expect(props('middle-groupsigns').practiceGameProps).toEqual({ focus: 'middle-groupsigns' });
});

test('shortforms: "which shortform?" asks only the longer words, and each is in the liblouis-checked inventory', () => {
  const asked = focusSpecsByKind('shortforms').application.map((s) => s.prompt.text);
  expect(asked.sort()).toEqual(['friends', 'goodness', 'letters', 'quickly']);
  const inv = brailleInventory().filter((x) => x.table === 'g2');
  for (const w of SHORTFORM_WORDS.filter((w) => asked.includes(w.word)))
    expect([w.word, louisG2(w.word)]).toEqual([w.word, cellsToUnicode(w.cells)]);
  for (const w of asked) expect(inv.some((x) => x.print === w)).toBe(true);
});

test('the initial-letter words are in the game inventory checked by the liblouis oracle', () => {
  const inv = brailleInventory().filter((x) => x.table === 'g2');
  for (const w of INITIAL_LETTER_WORDS.filter(
    (w) => w.word !== 'someone' && w.word !== 'daytime' && w.word !== 'everyone',
  ))
    expect(inv.some((x) => x.print === w.word)).toBe(true);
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
      const multi = container.querySelector('.csprint-prompt .csprint-cells');
      if (multi)
        expect(multi.getAttribute('aria-label')).toMatch(/^Contraction cells, dots? [1-6].*, then dots? [1-6]/);
      for (const b of container.querySelectorAll('.csprint-choice'))
        if (b.querySelector('[data-braille-cell]'))
          expect(b.getAttribute('aria-label')).toMatch(/^Choice \d: dots? [1-6]/);
      fireEvent.click(container.querySelector('.csprint-choice')!);
      act(() => {
        jest.advanceTimersByTime(900);
      });
    }
  }

  test.each(SPRINT_FOCUSES)('lesson mode (%s): no level picker, only that set is asked', (focus) => {
    const { container, getByText, queryByRole } = render(<BrailleContractionSprint focus={focus} />);
    expect(queryByRole('radiogroup', { name: 'Difficulty level' })).toBeNull();
    expect(queryByRole('group', { name: 'Or drill one set' })).toBeNull();
    fireEvent.click(getByText('Start Sprint'));
    const labels: string[] = [];
    play(container, 30, labels);
    const allowed =
      focus === 'middle-groupsigns'
        ? [
            'Between two letters, this cell stands for…',
            'Find the cell for these letters inside a word',
            'Which inside-word sign does this word use in contracted braille?',
          ]
        : focus === 'shortforms'
          ? [
              'What word does this shortform stand for?',
              'Find the shortform for this word',
              'Which shortform does this word use in contracted braille?',
            ]
          : focus === 'initial-letter'
            ? [
                'What word do these two cells stand for?',
                'Find the cells for this word',
                'Which two-cell sign does this word use in contracted braille?',
              ]
            : focus === 'final-groupsigns'
              ? [
                  'What ending do these two cells stand for?',
                  'Find the cells for this ending',
                  'Which ending does this word use in contracted braille?',
                ]
              : ['Standing alone, this cell is the word…', 'Find the cell for this word'];
    for (const l of labels) expect(allowed).toContain(l);
  });

  test('on /games, "Word endings" drills the final-letter groupsigns and can be turned off', () => {
    const { container, getByRole, getByText } = render(<BrailleContractionSprint />);
    const endings = getByRole('button', { name: 'Word endings' });
    fireEvent.click(endings);
    expect(endings.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(getByText('Start Sprint'));
    const labels: string[] = [];
    play(container, 10, labels);
    for (const l of labels) expect(l).toMatch(/ending/i);
  });
});
