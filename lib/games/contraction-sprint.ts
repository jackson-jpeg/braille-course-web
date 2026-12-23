/**
 * Contraction Sprint: question logic (pure, no React).
 *
 * Three kinds of question:
 *   - recognition: a cell is shown; pick what it stands for in contracted braille.
 *   - recall: a contraction is named; pick its cell.
 *   - application: a word is shown in print; pick the contraction its braille uses.
 *
 * One right answer, always:
 *   - Some cells carry two contractions (dots of "ch" are also the wordsign "child"; "be" is
 *     both a lower wordsign and a lower groupsign, and shares its cell with "bb"). A recognition
 *     choice is therefore a CELL, labelled with every contraction that cell stands for
 *     ("child / ch"), so no two choices can both be right and the right choice is complete.
 *   - Recall choices are distinct cells, and no distractor cell also stands for the prompt.
 *   - Application distractors never occur in the word's print at all (so "th" is never offered
 *     for OTHER, which uses "the").
 */
import {
  type Cell,
  type Contraction,
  type ContractionKind,
  ALPHABETIC_WORDSIGNS,
  CONTRACTIONS,
  INDICATORS,
  type IndicatorId,
  FINAL_LETTER_GROUPSIGNS,
  LETTER_CELLS,
  INITIAL_LETTER_CONTRACTIONS,
  SHORTFORMS,
  SYMBOLS,
  type SymbolId,
  MODIFIERS,
  type ModifierId,
  MIDDLE_GROUPSIGNS,
  cellKey,
  cellsKey,
} from '@/lib/braille/ueb';
import {
  ABBREVIATION_EXAMPLES,
  GREEK_EXAMPLES,
  SPELLED_WORDS,
  MEASURE_EXAMPLES,
  NUMBER_EXAMPLES,
  QUOTE_EXAMPLES,
  AFFIX_WORDS,
  type BridgeWord,
  COMPOUND_WORDS,
  ENDING_WORDS,
  INITIAL_LETTER_WORDS,
  MIDDLE_WORDS,
  PREFERENCE_WORDS,
  SHORTFORM_WORDS,
  WORDSIGN_LETTERS,
  letterOnItsOwn,
} from '@/lib/course-curriculum';
import { contractionsWithCells } from '@/lib/braille/shared';
import { describeCell, describeCells } from '@/lib/braille/prose';
import type { ContractedWord } from '@/lib/braille/contracted';
import type { InventoryItem } from '@/lib/braille/inventory';
import { contractionWords, standaloneWords } from '@/lib/contraction-words';
import { type QuestionSpec, buildChoices, pickOne } from './quiz';

export type SprintDifficulty = 'beginner' | 'intermediate' | 'advanced';
export type SprintQuestionKind = 'recognition' | 'recall' | 'application';

/** Contraction families practised at each level (each level adds to the one before). */
export const LEVEL_KINDS: Readonly<Record<SprintDifficulty, readonly ContractionKind[]>> = {
  beginner: ['alphabetic-wordsign'],
  intermediate: ['alphabetic-wordsign', 'strong-wordsign', 'strong-contraction', 'strong-groupsign'],
  advanced: [
    'alphabetic-wordsign',
    'strong-wordsign',
    'strong-contraction',
    'strong-groupsign',
    'lower-wordsign',
    'lower-groupsign',
  ],
};

/** Families that can be used inside a longer word. */
const INSIDE_WORD_KINDS: readonly ContractionKind[] = ['strong-contraction', 'strong-groupsign', 'lower-groupsign'];

export const TIME_LIMITS: Readonly<Record<SprintDifficulty, number>> = { beginner: 60, intermediate: 45, advanced: 30 };

export interface SprintChoice {
  /** Identity used for answer checking: a cell key (recognition, recall) or contraction text. */
  key: string;
  /** Text shown (recognition, application) or read to screen readers (recall: dot numbers). */
  label: string;
  /** Recall choices show a cell. */
  cell?: Cell;
  /** Focus sets: recall choices show these cells (one, or two for a final-letter groupsign). */
  cells?: readonly Cell[];
}

export interface SprintPrompt {
  kind: SprintQuestionKind;
  /** Recognition: the cell shown. */
  cell?: Cell;
  /** Focus sets, recognition: the cells shown (one, or two for a final-letter groupsign). */
  cells?: readonly Cell[];
  /** Recall: the contraction named. Application: the word shown in print. */
  text?: string;
  /** Application: the word with its contracted pieces (revealed after answering). */
  word?: ContractedWord;
}

export type SprintSpec = QuestionSpec<SprintPrompt, SprintChoice>;

export function contractionPool(difficulty: SprintDifficulty): Contraction[] {
  const kinds = LEVEL_KINDS[difficulty];
  return CONTRACTIONS.filter((c) => kinds.includes(c.kind));
}

/** Every contraction a single cell stands for, e.g. "child / ch". */
export function cellMeaningLabel(cell: Cell): string {
  const texts = [...new Set(contractionsWithCells([cell]).map((c) => c.text))];
  if (texts.length === 0) throw new Error(`contraction-sprint: no contraction uses ${describeCell(cell)}`);
  return texts.join(' / ');
}

function uniqueCells(pool: readonly Contraction[]): Cell[] {
  const seen = new Map<string, Cell>();
  for (const c of pool) {
    if (c.cells.length !== 1) throw new Error(`contraction-sprint: ${c.text} is not one cell`);
    seen.set(cellKey(c.cells[0]), c.cells[0]);
  }
  return [...seen.values()];
}

function recognitionChoice(cell: Cell): SprintChoice {
  return { key: cellKey(cell), label: cellMeaningLabel(cell) };
}

function recallChoice(cell: Cell): SprintChoice {
  return { key: cellKey(cell), label: describeCell(cell), cell };
}

export function recognitionSpecs(difficulty: SprintDifficulty): SprintSpec[] {
  const cells = uniqueCells(contractionPool(difficulty));
  return cells.map((cell) => ({
    id: `contraction-sprint:${difficulty}:recognition:${cellKey(cell)}`,
    prompt: { kind: 'recognition', cell },
    answer: recognitionChoice(cell),
    distractorPool: cells.filter((c) => cellKey(c) !== cellKey(cell)).map(recognitionChoice),
  }));
}

export function recallSpecs(difficulty: SprintDifficulty): SprintSpec[] {
  const pool = contractionPool(difficulty);
  const cells = uniqueCells(pool);
  const texts = [...new Set(pool.map((c) => c.text))];
  return texts.map((text) => {
    const answerCells = uniqueCells(pool.filter((c) => c.text === text));
    if (answerCells.length !== 1) throw new Error(`contraction-sprint: "${text}" has more than one cell`);
    const answer = answerCells[0];
    return {
      id: `contraction-sprint:${difficulty}:recall:${text}`,
      prompt: { kind: 'recall', text },
      answer: recallChoice(answer),
      distractorPool: cells.filter((c) => cellKey(c) !== cellKey(answer)).map(recallChoice),
    };
  });
}

/** Words whose contractions all belong to this level's families. */
export function applicationWords(difficulty: SprintDifficulty): ContractedWord[] {
  if (difficulty === 'beginner') return [];
  const kinds = LEVEL_KINDS[difficulty];
  return contractionWords.filter((w) => w.pieces.every((p) => !p.contraction || kinds.includes(p.contraction.kind)));
}

export function applicationSpecs(difficulty: SprintDifficulty): SprintSpec[] {
  const kinds = LEVEL_KINDS[difficulty].filter((k) => INSIDE_WORD_KINDS.includes(k));
  const insideTexts = [...new Set(CONTRACTIONS.filter((c) => kinds.includes(c.kind)).map((c) => c.text))];
  return applicationWords(difficulty).flatMap((w) => {
    const used = [...new Set(w.pieces.filter((p) => p.contraction).map((p) => p.contraction!.text))];
    const distractors = insideTexts.filter((t) => !w.word.includes(t));
    return used.map((text) => ({
      id: `contraction-sprint:${difficulty}:application:${w.word}:${text}`,
      prompt: { kind: 'application' as const, text: w.word, word: w },
      answer: { key: text, label: text },
      distractorPool: distractors.map((t) => ({ key: t, label: t })),
    }));
  });
}

/** Every question this level can ask. */
export function questionSpecs(difficulty: SprintDifficulty): SprintSpec[] {
  return [...recognitionSpecs(difficulty), ...recallSpecs(difficulty), ...applicationSpecs(difficulty)];
}

/** The answer checker the game uses. */
export function isCorrect(spec: SprintSpec, choice: SprintChoice): boolean {
  return choice.key === spec.answer.key;
}

export interface SprintQuestion {
  spec: SprintSpec;
  choices: SprintChoice[];
  correctIndex: number;
}

const KIND_WEIGHTS: Readonly<Record<SprintDifficulty, readonly [SprintQuestionKind, number][]>> = {
  beginner: [
    ['recognition', 0.5],
    ['recall', 0.5],
  ],
  intermediate: [
    ['recognition', 0.35],
    ['recall', 0.35],
    ['application', 0.3],
  ],
  advanced: [
    ['recognition', 0.3],
    ['recall', 0.3],
    ['application', 0.4],
  ],
};

const specCache = new Map<SprintDifficulty, Record<SprintQuestionKind, SprintSpec[]>>();

function specsByKind(difficulty: SprintDifficulty): Record<SprintQuestionKind, SprintSpec[]> {
  let specs = specCache.get(difficulty);
  if (!specs) {
    specs = {
      recognition: recognitionSpecs(difficulty),
      recall: recallSpecs(difficulty),
      application: applicationSpecs(difficulty),
    };
    specCache.set(difficulty, specs);
  }
  return specs;
}

function pickFrom(
  weights: readonly [SprintQuestionKind, number][],
  byKind: Record<SprintQuestionKind, SprintSpec[]>,
  recentIds: readonly string[],
  random: () => number,
): SprintQuestion {
  const roll = random();
  let acc = 0;
  let kind: SprintQuestionKind = weights[0][0];
  for (const [k, w] of weights) {
    acc += w;
    if (roll < acc) {
      kind = k;
      break;
    }
  }
  const specs = byKind[kind];
  const fresh = specs.filter((s) => !recentIds.includes(s.id));
  const spec = pickOne(fresh.length > 0 ? fresh : specs, random);
  const { choices, correctIndex } = buildChoices(spec, 4, random);
  return { spec, choices, correctIndex };
}

/** Pick a random question (avoiding recently asked spec ids) and its four choices. */
export function nextQuestion(
  difficulty: SprintDifficulty,
  recentIds: readonly string[] = [],
  random: () => number = Math.random,
): SprintQuestion {
  return pickFrom(KIND_WEIGHTS[difficulty], specsByKind(difficulty), recentIds, random);
}

/* ── Focus sets: one family at a time, for the lesson practice (lessons 16 to 20) ── */

export type SprintFocus =
  | 'middle-groupsigns'
  | 'lower-wordsigns'
  | 'final-groupsigns'
  | 'initial-letter'
  | 'shortforms';
export const SPRINT_FOCUSES: readonly SprintFocus[] = [
  'middle-groupsigns',
  'lower-wordsigns',
  'final-groupsigns',
  'initial-letter',
  'shortforms',
];
export const FOCUS_LABELS: Readonly<Record<SprintFocus, string>> = {
  'middle-groupsigns': 'Inside-word signs',
  'lower-wordsigns': 'Lower wordsigns',
  'final-groupsigns': 'Word endings',
  'initial-letter': 'Two-cell words',
  shortforms: 'Shortforms',
};
export const FOCUS_TIME_LIMIT = 60;

/**
 * The signs a focus set drills. Each sign is answered by its own text, and within a set no two
 * signs share cells or text, so a choice is never half right. Lower wordsigns are asked standing
 * alone (where the cell IS that word); final-letter groupsigns are two cells each.
 */
export function focusPool(focus: SprintFocus): Contraction[] {
  if (focus === 'final-groupsigns') return [...FINAL_LETTER_GROUPSIGNS];
  if (focus === 'initial-letter') return [...INITIAL_LETTER_CONTRACTIONS];
  if (focus === 'shortforms') return [...SHORTFORMS];
  if (focus === 'middle-groupsigns') return [...MIDDLE_GROUPSIGNS];
  return CONTRACTIONS.filter((c) => c.kind === 'lower-wordsign');
}

/** The sign of this focus set that a word uses, when it uses exactly one (else null). */
function focusSignIn(focus: SprintFocus, w: ContractedWord): Contraction | null {
  // Matched against the focus pool, not the kind: "muffin" also uses the lower groupsign "in" (10.6.8).
  const pool = focusPool(focus);
  const signs = w.pieces.flatMap((p) =>
    p.contraction && pool.some((c) => c.kind === p.contraction!.kind && c.text === p.contraction!.text)
      ? [p.contraction]
      : [],
  );
  return signs.length === 1 ? signs[0] : null;
}

/**
 * Words for "which ending (or sign) does this word use?", each checked against liblouis g2 in the
 * course inventory. Initial-letter words that use two signs (someone) are read in the lesson only,
 * and so are shortforms standing alone (asking which shortform "about" uses gives the answer away).
 */
export function focusWords(focus: SprintFocus): ContractedWord[] {
  if (focus === 'final-groupsigns') return [...ENDING_WORDS];
  if (focus === 'initial-letter') return INITIAL_LETTER_WORDS.filter((w) => focusSignIn(focus, w));
  // Words that spell the letters out (tea, ebb) are read in the lesson only.
  if (focus === 'middle-groupsigns') return MIDDLE_WORDS.filter((w) => focusSignIn(focus, w));
  if (focus === 'shortforms')
    return SHORTFORM_WORDS.filter((w) => {
      const sign = focusSignIn(focus, w);
      return sign !== null && sign.text !== w.word;
    });
  return [];
}

const textChoice = (c: Contraction): SprintChoice => ({ key: cellsKey(c.cells), label: c.text });
const cellsChoice = (c: Contraction): SprintChoice => ({
  key: cellsKey(c.cells),
  label: describeCells(c.cells),
  cells: c.cells,
});

export function focusSpecsByKind(focus: SprintFocus): Record<SprintQuestionKind, SprintSpec[]> {
  const pool = focusPool(focus);
  const others = (c: Contraction) => pool.filter((o) => o !== c);
  const texts = pool.map((c) => c.text);
  return {
    recognition: pool.map((c) => ({
      id: `contraction-sprint:${focus}:recognition:${c.text}`,
      prompt: { kind: 'recognition', cells: c.cells },
      answer: textChoice(c),
      distractorPool: others(c).map(textChoice),
    })),
    recall: pool.map((c) => ({
      id: `contraction-sprint:${focus}:recall:${c.text}`,
      prompt: { kind: 'recall', text: c.text },
      answer: cellsChoice(c),
      distractorPool: others(c).map(cellsChoice),
    })),
    application: focusWords(focus).map((w) => {
      const sign = focusSignIn(focus, w)!.text;
      return {
        id: `contraction-sprint:${focus}:application:${w.word}`,
        prompt: { kind: 'application', text: w.word, word: w },
        answer: { key: sign, label: sign },
        distractorPool: texts.filter((t) => !w.word.includes(t)).map((t) => ({ key: t, label: t })),
      };
    }),
  };
}

export function focusQuestionSpecs(focus: SprintFocus): SprintSpec[] {
  const k = focusSpecsByKind(focus);
  return [...k.recognition, ...k.recall, ...k.application];
}

const FOCUS_WEIGHTS: Readonly<Record<SprintFocus, readonly [SprintQuestionKind, number][]>> = {
  'middle-groupsigns': [
    ['recognition', 0.35],
    ['recall', 0.35],
    ['application', 0.3],
  ],
  'lower-wordsigns': [
    ['recognition', 0.5],
    ['recall', 0.5],
  ],
  'final-groupsigns': [
    ['recognition', 0.35],
    ['recall', 0.35],
    ['application', 0.3],
  ],
  'initial-letter': [
    ['recognition', 0.4],
    ['recall', 0.4],
    ['application', 0.2],
  ],
  shortforms: [
    ['recognition', 0.4],
    ['recall', 0.4],
    ['application', 0.2],
  ],
};

const focusCache = new Map<SprintFocus, Record<SprintQuestionKind, SprintSpec[]>>();

/** A random question from one focus set. */
export function nextFocusQuestion(
  focus: SprintFocus,
  recentIds: readonly string[] = [],
  random: () => number = Math.random,
): SprintQuestion {
  let byKind = focusCache.get(focus);
  if (!byKind) {
    byKind = focusSpecsByKind(focus);
    focusCache.set(focus, byKind);
  }
  return pickFrom(FOCUS_WEIGHTS[focus], byKind, recentIds, random);
}

/* ── Mixed review: every family at once, for the Choosing Contractions lesson ── */

/** A practice set: one family (a focus set) or the mixed review of all of them. */
export type SprintSet =
  | SprintFocus
  | 'review'
  | 'standalone'
  | 'typeforms'
  | 'symbols'
  | 'accents'
  | 'compounds'
  | 'affixes'
  | 'spelling'
  | 'abbreviations'
  | 'greek'
  | 'measures'
  | 'numbers'
  | 'quotes';
export const SPRINT_SETS: readonly SprintSet[] = [
  ...SPRINT_FOCUSES,
  'review',
  'standalone',
  'typeforms',
  'symbols',
  'accents',
  'compounds',
  'affixes',
  'spelling',
  'abbreviations',
  'greek',
  'measures',
  'numbers',
  'quotes',
];
export const SET_LABELS: Readonly<Record<SprintSet, string>> = {
  ...FOCUS_LABELS,
  review: 'Mixed review',
  standalone: 'Letters on their own',
  typeforms: 'Italic, bold, underline',
  symbols: 'Symbols',
  accents: 'Accents',
  compounds: 'Compound words',
  affixes: 'Prefixes and suffixes',
  spelling: 'Spelling it out',
  abbreviations: 'Abbreviations',
  greek: 'Greek letters',
  measures: 'Degrees, feet and inches',
  numbers: 'Dates, times and fractions',
  quotes: 'Quotes and apostrophes',
};

/**
 * Where a mixed-review question comes from: the advanced level (every one-cell family) or a two-cell or
 * shortform focus set. Each source keeps its own distractor pool, so its one-right-answer guarantees hold.
 */
export type ReviewSource = 'advanced' | 'final-groupsigns' | 'initial-letter' | 'shortforms' | 'preference';
const REVIEW_FOCUS_SOURCES = ['final-groupsigns', 'initial-letter', 'shortforms'] as const;

export function reviewSource(spec: SprintSpec): ReviewSource {
  const part = spec.id.split(':')[1];
  if (part === 'review') return 'preference';
  if (part === 'advanced' || (REVIEW_FOCUS_SOURCES as readonly string[]).includes(part)) return part as ReviewSource;
  throw new Error(`contraction-sprint: ${spec.id} is not a review question`);
}

/** Every sign used inside words, by its print text: the pool for "which sign won?" distractors. */
const INSIDE_WORD_TEXTS: readonly string[] = [
  ...new Set(
    [
      ...CONTRACTIONS.filter((c) => INSIDE_WORD_KINDS.includes(c.kind)),
      ...FINAL_LETTER_GROUPSIGNS,
      ...INITIAL_LETTER_CONTRACTIONS,
    ].map((c) => c.text),
  ),
];

/**
 * "Two signs could fit; which one is used?" on the ICEB 10.10 example words. The sign that lost is always
 * one of the four choices; the others are signs whose letters are not in the word at all.
 */
export function preferenceSpecs(): SprintSpec[] {
  return PREFERENCE_WORDS.map((p) => {
    const over = { key: p.over, label: p.over };
    return {
      id: `contraction-sprint:review:application:${p.word.word}`,
      prompt: { kind: 'application' as const, text: p.word.word, word: p.word },
      answer: { key: p.wins, label: p.wins },
      distractorPool: [
        over,
        ...INSIDE_WORD_TEXTS.filter((t) => !p.word.word.includes(t)).map((t) => ({ key: t, label: t })),
      ],
      alwaysShow: [over],
    };
  });
}

export function reviewSpecsByKind(): Record<SprintQuestionKind, SprintSpec[]> {
  const focus = REVIEW_FOCUS_SOURCES.map((f) => focusSpecsByKind(f));
  return {
    recognition: [...recognitionSpecs('advanced'), ...focus.flatMap((k) => k.recognition)],
    recall: [...recallSpecs('advanced'), ...focus.flatMap((k) => k.recall)],
    application: preferenceSpecs(),
  };
}

const REVIEW_WEIGHTS: readonly [SprintQuestionKind, number][] = [
  ['recognition', 0.35],
  ['recall', 0.35],
  ['application', 0.3],
];
let reviewCache: Record<SprintQuestionKind, SprintSpec[]> | null = null;

/* ── Letters on their own: the grade 1 indicator (ICEB 5.7.1), for the Letters on Their Own lesson ── */

/** The word each alphabetic wordsign letter stands for on its own, e.g. b: "but". */
const WORDSIGN_OF: Readonly<Record<string, string>> = Object.fromEntries(ALPHABETIC_WORDSIGNS.map(([w, l]) => [l, w]));
const letterChoice = (l: string): SprintChoice => ({ key: `letter:${l}`, label: `the letter ${l}` });
const wordChoice = (l: string): SprintChoice => ({ key: `word:${WORDSIGN_OF[l]}`, label: WORDSIGN_OF[l] });
const standaloneCells = (cells: readonly Cell[]): SprintChoice => ({
  key: cellsKey(cells),
  label: describeCells(cells),
  cells,
});

/**
 * For each letter that is also a wordsign (b to z without i and o):
 * - recognition: the grade 1 indicator and the letter → "the letter b"; the wordsign "but" is always a choice;
 * - recognition: the letter's cell alone → "but"; "the letter b" is always a choice;
 * - recall: "the letter b, on its own" → the indicator and b; b without the indicator is always a choice.
 * Every other choice is about a different letter, so it is wrong.
 */
export function standaloneSpecsByKind(): Record<SprintQuestionKind, SprintSpec[]> {
  const others = (l: string) => WORDSIGN_LETTERS.filter((m) => m !== l);
  return {
    recognition: WORDSIGN_LETTERS.flatMap((l) => {
      // alwaysShow holds the very pool entry (buildChoices matches by reference).
      const [word, letter] = [wordChoice(l), letterChoice(l)];
      return [
        {
          id: `contraction-sprint:standalone:recognition:g1-${l}`,
          prompt: { kind: 'recognition' as const, cells: letterOnItsOwn(l) },
          answer: letter,
          distractorPool: [word, ...others(l).map(letterChoice)],
          alwaysShow: [word],
        },
        {
          id: `contraction-sprint:standalone:recognition:word-${l}`,
          prompt: { kind: 'recognition' as const, cells: [LETTER_CELLS[l]] },
          answer: word,
          distractorPool: [letter, ...others(l).map(wordChoice)],
          alwaysShow: [letter],
        },
      ];
    }),
    recall: WORDSIGN_LETTERS.map((l) => {
      const bare = standaloneCells([LETTER_CELLS[l]]);
      return {
        id: `contraction-sprint:standalone:recall:${l}`,
        prompt: { kind: 'recall' as const, text: `the letter ${l}, on its own` },
        answer: standaloneCells(letterOnItsOwn(l)),
        distractorPool: [bare, ...others(l).map((m) => standaloneCells(letterOnItsOwn(m)))],
        alwaysShow: [bare],
      };
    }),
    application: [],
  };
}

const STANDALONE_WEIGHTS: readonly [SprintQuestionKind, number][] = [
  ['recognition', 0.6],
  ['recall', 0.4],
];
let standaloneCache: Record<SprintQuestionKind, SprintSpec[]> | null = null;

/* ── Italic, bold, underline: the typeform indicators (ICEB 9.2 to 9.4), for the Italic, Bold and Underline lesson ── */

/** The twelve typeform indicators taught: symbol, word, passage and terminator for italic, bold and underline. */
export const TYPEFORM_INDICATOR_IDS: readonly IndicatorId[] = (['italic', 'bold', 'underline'] as const).flatMap((t) =>
  (['Symbol', 'Word', 'Passage', 'Terminator'] as const).map((k) => `${t}${k}` as IndicatorId),
);

/**
 * recognition: an indicator's cells → its name; recall: its name → its cells. Every indicator has its own two
 * cells, so every other indicator is a wrong answer.
 */
export function typeformSpecsByKind(): Record<SprintQuestionKind, SprintSpec[]> {
  return signSpecsByKind(
    'typeforms',
    TYPEFORM_INDICATOR_IDS.map((id) => INDICATORS[id]),
  );
}

/** A set of signs with their own cells each: recognition (cells → name) and recall (name → cells). */
function signSpecsByKind(
  set: 'typeforms' | 'symbols' | 'accents',
  signs: readonly { id: string; name: string; cells: readonly Cell[] }[],
): Record<SprintQuestionKind, SprintSpec[]> {
  const name = (s: (typeof signs)[number]): SprintChoice => ({ key: s.id, label: s.name });
  const cells = (s: (typeof signs)[number]): SprintChoice => ({
    key: s.id,
    label: describeCells(s.cells),
    cells: s.cells,
  });
  return {
    recognition: signs.map((s) => ({
      id: `contraction-sprint:${set}:recognition:${s.id}`,
      prompt: { kind: 'recognition' as const, cells: s.cells },
      answer: name(s),
      distractorPool: signs.filter((o) => o !== s).map(name),
    })),
    recall: signs.map((s) => ({
      id: `contraction-sprint:${set}:recall:${s.id}`,
      prompt: { kind: 'recall' as const, text: s.name },
      answer: cells(s),
      distractorPool: signs.filter((o) => o !== s).map(cells),
    })),
    application: [],
  };
}

/* ── Symbols: the general symbols of ICEB section 3, for the Symbols lesson ── */

/** The signs of the Degrees, Feet and Inches lesson, drilled in its own set, not in the Symbols lesson's. */
const MEASURE_SYMBOL_IDS: readonly SymbolId[] = ['degree', 'prime', 'doublePrime'];

/** Every other symbol in lib/braille/ueb.ts: ampersand, at, money, hash, percent and the math signs. */
export const SYMBOL_IDS: readonly SymbolId[] = (Object.keys(SYMBOLS) as SymbolId[]).filter(
  (id) => !MEASURE_SYMBOL_IDS.includes(id),
);

/** recognition: a symbol's cells → its name; recall: its name → its cells. Each symbol has its own cells. */
export function symbolSpecsByKind(): Record<SprintQuestionKind, SprintSpec[]> {
  return signSpecsByKind(
    'symbols',
    SYMBOL_IDS.map((id) => SYMBOLS[id]),
  );
}
let symbolCache: Record<SprintQuestionKind, SprintSpec[]> | null = null;

/* ── Accents: the modifiers of ICEB 4.2, for the Accented Letters lesson ── */

/** Every modifier in lib/braille/ueb.ts: the accents and other marks written before a letter. */
export const MODIFIER_IDS: readonly ModifierId[] = Object.keys(MODIFIERS) as ModifierId[];

/** recognition: a modifier's cells → its name; recall: its name → its cells. Each has its own cells. */
export function accentSpecsByKind(): Record<SprintQuestionKind, SprintSpec[]> {
  return signSpecsByKind(
    'accents',
    MODIFIER_IDS.map((id) => MODIFIERS[id]),
  );
}
let accentCache: Record<SprintQuestionKind, SprintSpec[]> | null = null;

/* ── Bridging (ICEB 10.11), spelled words (section 5) and abbreviations (10.12.2): a word, its braille and the tempting wrong spelling ── */

/** The sets drilled word by word against a tempting wrong spelling. */
export type BridgeSet =
  | 'compounds'
  | 'affixes'
  | 'spelling'
  | 'abbreviations'
  | 'greek'
  | 'measures'
  | 'numbers'
  | 'quotes';

/** The rulebook words each bridging set drills. */
export const BRIDGE_WORDS: Readonly<Record<BridgeSet, readonly BridgeWord[]>> = {
  compounds: COMPOUND_WORDS,
  affixes: AFFIX_WORDS,
  spelling: SPELLED_WORDS,
  abbreviations: ABBREVIATION_EXAMPLES,
  greek: GREEK_EXAMPLES,
  measures: MEASURE_EXAMPLES,
  numbers: NUMBER_EXAMPLES,
  quotes: QUOTE_EXAMPLES,
};
const printChoice = (w: ContractedWord): SprintChoice => ({ key: `word:${w.word}`, label: w.word });
const spellingChoice = (w: ContractedWord): SprintChoice => ({
  key: cellsKey(w.cells),
  label: describeCells(w.cells),
  cells: w.cells,
});

/**
 * For each rulebook word:
 * - recognition: its braille → the word in print; the other words of the set are the wrong choices;
 * - recall: the word in print → its braille; the tempting wrong spelling (a sign across the join, or a sign left
 *   out where the rule uses one) is always a choice, and the other words' braille fill the rest.
 */
export function bridgeSpecsByKind(set: BridgeSet): Record<SprintQuestionKind, SprintSpec[]> {
  const words = BRIDGE_WORDS[set];
  const others = (b: BridgeWord) => words.filter((o) => o !== b);
  return {
    recognition: words.map((b) => ({
      id: `contraction-sprint:${set}:recognition:${b.word.word}`,
      prompt: { kind: 'recognition' as const, cells: b.word.cells },
      answer: printChoice(b.word),
      distractorPool: others(b).map((o) => printChoice(o.word)),
    })),
    recall: words.map((b) => {
      // alwaysShow holds the very pool entry (buildChoices matches by reference).
      const mistake = spellingChoice(b.mistake);
      return {
        id: `contraction-sprint:${set}:recall:${b.word.word}`,
        prompt: { kind: 'recall' as const, text: b.word.word, word: b.word },
        answer: spellingChoice(b.word),
        distractorPool: [mistake, ...others(b).map((o) => spellingChoice(o.word))],
        alwaysShow: [mistake],
      };
    }),
    application: [],
  };
}
const bridgeCache = new Map<BridgeSet, Record<SprintQuestionKind, SprintSpec[]>>();

const TYPEFORM_WEIGHTS: readonly [SprintQuestionKind, number][] = [
  ['recognition', 0.5],
  ['recall', 0.5],
];
let typeformCache: Record<SprintQuestionKind, SprintSpec[]> | null = null;

/** A random question from a practice set (a focus set, the mixed review, letters on their own or typeforms). */
export function nextSetQuestion(
  set: SprintSet,
  recentIds: readonly string[] = [],
  random: () => number = Math.random,
): SprintQuestion {
  if (
    set === 'compounds' ||
    set === 'affixes' ||
    set === 'spelling' ||
    set === 'abbreviations' ||
    set === 'greek' ||
    set === 'measures' ||
    set === 'numbers' ||
    set === 'quotes'
  ) {
    let byKind = bridgeCache.get(set);
    if (!byKind) {
      byKind = bridgeSpecsByKind(set);
      bridgeCache.set(set, byKind);
    }
    return pickFrom(TYPEFORM_WEIGHTS, byKind, recentIds, random);
  }
  if (set === 'accents') {
    accentCache ??= accentSpecsByKind();
    return pickFrom(TYPEFORM_WEIGHTS, accentCache, recentIds, random);
  }
  if (set === 'symbols') {
    symbolCache ??= symbolSpecsByKind();
    return pickFrom(TYPEFORM_WEIGHTS, symbolCache, recentIds, random);
  }
  if (set === 'typeforms') {
    typeformCache ??= typeformSpecsByKind();
    return pickFrom(TYPEFORM_WEIGHTS, typeformCache, recentIds, random);
  }
  if (set === 'standalone') {
    standaloneCache ??= standaloneSpecsByKind();
    return pickFrom(STANDALONE_WEIGHTS, standaloneCache, recentIds, random);
  }
  if (set !== 'review') return nextFocusQuestion(set, recentIds, random);
  reviewCache ??= reviewSpecsByKind();
  return pickFrom(REVIEW_WEIGHTS, reviewCache, recentIds, random);
}

/** Every piece of braille this game can show (checked against liblouis en-ueb-g2). */
export function brailleInventory(): InventoryItem[] {
  return [
    ...standaloneWords,
    ...contractionWords,
    ...focusWords('final-groupsigns'),
    ...focusWords('initial-letter'),
    ...focusWords('shortforms'),
    ...focusWords('middle-groupsigns'),
    ...PREFERENCE_WORDS.map((p) => p.word),
    // Bridging: only the rulebook spellings; the wrong spellings are answers to reject, not braille to learn.
    ...COMPOUND_WORDS.map((b) => b.word),
    ...AFFIX_WORDS.map((b) => b.word),
    ...SPELLED_WORDS.map((b) => b.word),
    ...ABBREVIATION_EXAMPLES.map((b) => b.word),
    ...GREEK_EXAMPLES.map((b) => b.word),
    ...MEASURE_EXAMPLES.map((b) => b.word),
    ...NUMBER_EXAMPLES.map((b) => b.word),
    ...QUOTE_EXAMPLES.map((b) => b.word),
  ]
    .map((w) => ({
      where: 'game:contraction-sprint',
      print: w.word,
      table: 'g2' as const,
      cells: w.cells,
    }))
    .concat(
      // Letters on their own: each letter written alone, as contracted braille writes it.
      WORDSIGN_LETTERS.map((l) => ({
        where: 'game:contraction-sprint',
        print: l,
        table: 'g2' as const,
        cells: letterOnItsOwn(l),
      })),
    );
}
