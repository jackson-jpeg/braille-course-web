/**
 * Unified English Braille (UEB): the ONE place on this site where braille cells are defined.
 *
 * Every letter, digit, indicator, punctuation mark, symbol and contraction that a lesson, game,
 * caption, aria-label or AI prompt shows comes from this file. Nothing else in the codebase may
 * spell out a dot pattern (a lint test in __tests__/braille/no-hardcoded-braille.test.ts enforces
 * that).
 *
 * A cell is the list of its raised dots, ascending. The standard cell is numbered:
 *
 *     1 ● ● 4
 *     2 ● ● 5
 *     3 ● ● 6
 *
 * Every sign carries `rule`: the section of the International Council on English Braille's
 * "Rules of Unified English Braille", Third Edition 2024 (ICEB), that defines it. Those
 * citations are checked against the rulebook itself (see __tests__/fixtures/iceb-rulebook-signs.json
 * and scripts/braille/extract-rulebook-signs.py), and every pattern is checked against liblouis
 * (en-ueb-g1.ctb / en-ueb-g2.ctb) and against the Unicode braille block. If you change a
 * pattern here, tests must fail. That is the point.
 */

export type Dot = 1 | 2 | 3 | 4 | 5 | 6;
/** Raised dots of one cell, ascending. An empty array is a blank cell (a space). */
export type Cell = readonly Dot[];

export const RULEBOOK = {
  title: 'Rules of Unified English Braille',
  edition: 'Third Edition 2024',
  publisher: 'International Council on English Braille (ICEB)',
  url: 'https://iceb.org/wp-content/uploads/2025/10/Rules-of-Unified-English-Braille-2024.pdf',
  sha256: 'bf742499ee2eb3cbdf4914d97bbf0b2857bd3e91621f04a4990091b64e5a105e',
} as const;

export type SignKind = 'letter' | 'digit' | 'indicator' | 'punctuation' | 'symbol' | 'modifier';

export interface Sign {
  /** Stable id used in code, tests and prose templates, e.g. "capitalWord". */
  id: string;
  kind: SignKind;
  /** Plain-language name shown to learners (BANA / US spelling). */
  name: string;
  /** The print character(s) this sign transcribes, when it has one. */
  print?: string;
  /** One or more cells, in reading order. */
  cells: readonly Cell[];
  /** ICEB Rules of UEB (2024) section that defines the sign. */
  rule: string;
  /** Short, plain-language note on how the sign is used. Shown in lessons. */
  usage?: string;
}

/* ── Letters (ICEB 4.1) ───────────────────────────────────────────────────── */

export const LETTER_CELLS: Readonly<Record<string, Cell>> = {
  a: [1],
  b: [1, 2],
  c: [1, 4],
  d: [1, 4, 5],
  e: [1, 5],
  f: [1, 2, 4],
  g: [1, 2, 4, 5],
  h: [1, 2, 5],
  i: [2, 4],
  j: [2, 4, 5],
  k: [1, 3],
  l: [1, 2, 3],
  m: [1, 3, 4],
  n: [1, 3, 4, 5],
  o: [1, 3, 5],
  p: [1, 2, 3, 4],
  q: [1, 2, 3, 4, 5],
  r: [1, 2, 3, 5],
  s: [2, 3, 4],
  t: [2, 3, 4, 5],
  u: [1, 3, 6],
  v: [1, 2, 3, 6],
  w: [2, 4, 5, 6],
  x: [1, 3, 4, 6],
  y: [1, 3, 4, 5, 6],
  z: [1, 3, 5, 6],
};

export const ALPHABET: readonly string[] = 'abcdefghijklmnopqrstuvwxyz'.split('');

export const LETTERS: readonly Sign[] = ALPHABET.map((l) => ({
  id: `letter-${l}`,
  kind: 'letter' as const,
  name: `letter ${l}`,
  print: l,
  cells: [LETTER_CELLS[l]],
  rule: '4.1',
}));

/* ── Greek letters (ICEB 4.5): dots 4, 6, then a cell ──────────────────── */

/**
 * The 24 Greek letters, in Greek alphabetical order, with the cell that follows dots 4, 6 (the 4.5
 * table). Most use the English letter cell of the same sound; eta, theta and chi use the cells
 * for "wh", "th" and "and" (⠱ ⠹ ⠯). A capital takes the capital letter indicator first, as an
 * English letter does. Final sigma (ς) is the same sign as sigma; the table lists them together.
 */
const GREEK: readonly (readonly [print: string, name: string, cell: Cell])[] = [
  ['α', 'alpha', LETTER_CELLS.a],
  ['β', 'beta', LETTER_CELLS.b],
  ['γ', 'gamma', LETTER_CELLS.g],
  ['δ', 'delta', LETTER_CELLS.d],
  ['ε', 'epsilon', LETTER_CELLS.e],
  ['ζ', 'zeta', LETTER_CELLS.z],
  ['η', 'eta', [1, 5, 6]],
  ['θ', 'theta', [1, 4, 5, 6]],
  ['ι', 'iota', LETTER_CELLS.i],
  ['κ', 'kappa', LETTER_CELLS.k],
  ['λ', 'lambda', LETTER_CELLS.l],
  ['μ', 'mu', LETTER_CELLS.m],
  ['ν', 'nu', LETTER_CELLS.n],
  ['ξ', 'xi', LETTER_CELLS.x],
  ['ο', 'omicron', LETTER_CELLS.o],
  ['π', 'pi', LETTER_CELLS.p],
  ['ρ', 'rho', LETTER_CELLS.r],
  ['σ', 'sigma', LETTER_CELLS.s],
  ['τ', 'tau', LETTER_CELLS.t],
  ['υ', 'upsilon', LETTER_CELLS.u],
  ['φ', 'phi', LETTER_CELLS.f],
  ['χ', 'chi', [1, 2, 3, 4, 6]],
  ['ψ', 'psi', LETTER_CELLS.y],
  ['ω', 'omega', LETTER_CELLS.w],
];

export const GREEK_LETTERS: readonly Sign[] = GREEK.map(([print, name, cell]) => ({
  id: `greek-${name}`,
  kind: 'letter' as const,
  name: `Greek ${name}`,
  print,
  cells: [[4, 6], cell],
  rule: '4.5',
}));

/** A lowercase Greek letter (final sigma included) → its sign. */
export const GREEK_BY_PRINT: ReadonlyMap<string, Sign> = new Map([
  ...GREEK_LETTERS.map((g) => [g.print!, g] as const),
  ['ς', GREEK_LETTERS.find((g) => g.id === 'greek-sigma')!],
]);

/* ── Digits (ICEB 6.1): the numeric indicator, then a letter a–j ─────────── */

/** Digit → the letter whose cell it uses in numeric mode. */
export const DIGIT_LETTER: Readonly<Record<string, string>> = {
  '1': 'a',
  '2': 'b',
  '3': 'c',
  '4': 'd',
  '5': 'e',
  '6': 'f',
  '7': 'g',
  '8': 'h',
  '9': 'i',
  '0': 'j',
};

export const DIGITS_IN_ORDER: readonly string[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

/** The cell a digit uses once numeric mode is set (the same cell as its letter). */
export const DIGIT_CELLS: Readonly<Record<string, Cell>> = Object.fromEntries(
  DIGITS_IN_ORDER.map((d) => [d, LETTER_CELLS[DIGIT_LETTER[d]]]),
);

/* ── Indicators (ICEB sections 5, 6 and 8) ────────────────────────────────── */

const CAP: Cell = [6];
const NUM: Cell = [3, 4, 5, 6];
const G1: Cell = [5, 6];

export const INDICATORS = {
  capitalLetter: {
    id: 'capitalLetter',
    kind: 'indicator',
    name: 'capital letter indicator',
    cells: [CAP],
    rule: '8.3.1',
    usage: 'Makes the next letter a capital.',
  },
  capitalWord: {
    id: 'capitalWord',
    kind: 'indicator',
    name: 'capitalized word indicator',
    cells: [CAP, CAP],
    rule: '8.4',
    usage:
      'Makes every letter capital until a space, a non-letter (like an apostrophe or hyphen), or a capitals terminator.',
  },
  capitalPassage: {
    id: 'capitalPassage',
    kind: 'indicator',
    name: 'capitalized passage indicator',
    cells: [CAP, CAP, CAP],
    rule: '8.5',
    usage: 'Used before three or more capitalized words in a row. Ended by the capitals terminator.',
  },
  capitalsTerminator: {
    id: 'capitalsTerminator',
    kind: 'indicator',
    name: 'capitals terminator',
    cells: [CAP, [3]],
    rule: '8.6',
    usage: 'Ends a capitalized passage, or ends capitals partway through a word.',
  },
  numeric: {
    id: 'numeric',
    kind: 'indicator',
    name: 'numeric indicator',
    cells: [NUM],
    rule: '6.1',
    usage: 'Placed before a number. Letters a to j that follow it are read as the digits 1 to 9 and 0.',
  },
  numericSpace: {
    id: 'numericSpace',
    kind: 'indicator',
    name: 'numeric space',
    cells: [[5]],
    rule: '6.6',
    usage: 'Stands for a space inside one number, as in 3 245 000. The next digit follows with no numeric indicator.',
  },
  fractionLine: {
    id: 'fractionLine',
    kind: 'indicator',
    name: 'simple numeric fraction line',
    cells: [[3, 4]],
    rule: '11.3.1',
    usage:
      'Between the top and bottom numbers of a fraction such as ½. The number goes on: no second numeric indicator.',
  },
  grade1Symbol: {
    id: 'grade1Symbol',
    kind: 'indicator',
    name: 'grade 1 indicator',
    cells: [G1],
    rule: '5.2',
    usage:
      'In uncontracted braille, used mainly before a lowercase letter a to j right after a number, and before a question mark at the start of a word.',
  },
  grade1Word: {
    id: 'grade1Word',
    kind: 'indicator',
    name: 'grade 1 word indicator',
    cells: [G1, G1],
    rule: '5.3',
    usage:
      'Sets grade 1 for the rest of the word, as in a word spelled out letter by letter. Ended by a space or the grade 1 terminator.',
  },
  grade1Passage: {
    id: 'grade1Passage',
    kind: 'indicator',
    name: 'grade 1 passage indicator',
    cells: [G1, G1, G1],
    rule: '5.4',
    usage: 'Sets grade 1 for a passage of several words. Ended by the grade 1 terminator.',
  },
  grade1Terminator: {
    id: 'grade1Terminator',
    kind: 'indicator',
    name: 'grade 1 terminator',
    cells: [G1, [3]],
    rule: '5.5',
    usage: 'Ends a grade 1 passage, or ends grade 1 partway through a word.',
  },
  italicSymbol: {
    id: 'italicSymbol',
    kind: 'indicator',
    name: 'italic symbol indicator',
    cells: [
      [4, 6],
      [2, 3],
    ],
    rule: '9.2',
  },
  italicWord: { id: 'italicWord', kind: 'indicator', name: 'italic word indicator', cells: [[4, 6], [2]], rule: '9.3' },
  boldSymbol: {
    id: 'boldSymbol',
    kind: 'indicator',
    name: 'boldface symbol indicator',
    cells: [
      [4, 5],
      [2, 3],
    ],
    rule: '9.2',
  },
  boldWord: { id: 'boldWord', kind: 'indicator', name: 'boldface word indicator', cells: [[4, 5], [2]], rule: '9.3' },
  underlineSymbol: {
    id: 'underlineSymbol',
    kind: 'indicator',
    name: 'underlined symbol indicator',
    cells: [
      [4, 5, 6],
      [2, 3],
    ],
    rule: '9.2',
  },
  underlineWord: {
    id: 'underlineWord',
    kind: 'indicator',
    name: 'underlined word indicator',
    cells: [[4, 5, 6], [2]],
    rule: '9.3',
  },
  italicPassage: {
    id: 'italicPassage',
    kind: 'indicator',
    name: 'italic passage indicator',
    cells: [
      [4, 6],
      [2, 3, 5, 6],
    ],
    rule: '9.4',
    usage: 'Starts a passage of three or more italic words. Ended by the italic terminator.',
  },
  italicTerminator: {
    id: 'italicTerminator',
    kind: 'indicator',
    name: 'italic terminator',
    cells: [[4, 6], [3]],
    rule: '9.4',
    usage: 'Ends an italic passage, or ends italic partway through a word.',
  },
  boldPassage: {
    id: 'boldPassage',
    kind: 'indicator',
    name: 'boldface passage indicator',
    cells: [
      [4, 5],
      [2, 3, 5, 6],
    ],
    rule: '9.4',
    usage: 'Starts a passage of three or more boldface words. Ended by the boldface terminator.',
  },
  boldTerminator: {
    id: 'boldTerminator',
    kind: 'indicator',
    name: 'boldface terminator',
    cells: [[4, 5], [3]],
    rule: '9.4',
    usage: 'Ends a boldface passage, or ends boldface partway through a word.',
  },
  underlinePassage: {
    id: 'underlinePassage',
    kind: 'indicator',
    name: 'underlined passage indicator',
    cells: [
      [4, 5, 6],
      [2, 3, 5, 6],
    ],
    rule: '9.4',
    usage: 'Starts a passage of three or more underlined words. Ended by the underlined terminator.',
  },
  underlineTerminator: {
    id: 'underlineTerminator',
    kind: 'indicator',
    name: 'underlined terminator',
    cells: [[4, 5, 6], [3]],
    rule: '9.4',
    usage: 'Ends an underlined passage, or ends underlined partway through a word.',
  },
} as const satisfies Record<string, Sign>;

export type IndicatorId = keyof typeof INDICATORS;

/* ── Punctuation (ICEB section 7) ─────────────────────────────────────────── */

export const PUNCTUATION = {
  period: { id: 'period', kind: 'punctuation', name: 'period', print: '.', cells: [[2, 5, 6]], rule: '7.1' },
  comma: { id: 'comma', kind: 'punctuation', name: 'comma', print: ',', cells: [[2]], rule: '7.1' },
  question: {
    id: 'question',
    kind: 'punctuation',
    name: 'question mark',
    print: '?',
    cells: [[2, 3, 6]],
    rule: '7.5',
    usage: 'Shares its cell with the opening quotation mark. Its place in the sentence tells you which it is.',
  },
  exclamation: {
    id: 'exclamation',
    kind: 'punctuation',
    name: 'exclamation mark',
    print: '!',
    cells: [[2, 3, 5]],
    rule: '7.1',
  },
  colon: { id: 'colon', kind: 'punctuation', name: 'colon', print: ':', cells: [[2, 5]], rule: '7.1' },
  semicolon: { id: 'semicolon', kind: 'punctuation', name: 'semicolon', print: ';', cells: [[2, 3]], rule: '7.1' },
  apostrophe: { id: 'apostrophe', kind: 'punctuation', name: 'apostrophe', print: '’', cells: [[3]], rule: '7.6.6' },
  hyphen: { id: 'hyphen', kind: 'punctuation', name: 'hyphen', print: '-', cells: [[3, 6]], rule: '7.2' },
  dash: { id: 'dash', kind: 'punctuation', name: 'dash', print: '–', cells: [[6], [3, 6]], rule: '7.2' },
  openQuote: {
    id: 'openQuote',
    kind: 'punctuation',
    name: 'opening quotation mark',
    print: '“',
    cells: [[2, 3, 6]],
    rule: '7.6.1',
    usage: 'Shares its cell with the question mark. It comes at the start of a word; a question mark comes at the end.',
  },
  closeQuote: {
    id: 'closeQuote',
    kind: 'punctuation',
    name: 'closing quotation mark',
    print: '”',
    cells: [[3, 5, 6]],
    rule: '7.6.1',
  },
  openSingleQuote: {
    id: 'openSingleQuote',
    kind: 'punctuation',
    name: 'opening single quotation mark',
    print: '‘',
    cells: [[6], [2, 3, 6]],
    rule: '7.6.2',
  },
  closeSingleQuote: {
    id: 'closeSingleQuote',
    kind: 'punctuation',
    name: 'closing single quotation mark',
    print: '’',
    cells: [[6], [3, 5, 6]],
    rule: '7.6.2',
  },
  openParen: {
    id: 'openParen',
    kind: 'punctuation',
    name: 'opening parenthesis',
    print: '(',
    cells: [[5], [1, 2, 6]],
    rule: '7.1',
  },
  closeParen: {
    id: 'closeParen',
    kind: 'punctuation',
    name: 'closing parenthesis',
    print: ')',
    cells: [[5], [3, 4, 5]],
    rule: '7.1',
  },
  slash: {
    id: 'slash',
    kind: 'punctuation',
    name: 'slash',
    print: '/',
    cells: [
      [4, 5, 6],
      [3, 4],
    ],
    rule: '7.4',
  },
  ellipsis: {
    id: 'ellipsis',
    kind: 'punctuation',
    name: 'ellipsis',
    print: '...',
    cells: [
      [2, 5, 6],
      [2, 5, 6],
      [2, 5, 6],
    ],
    rule: '7.3',
  },
} as const satisfies Record<string, Sign>;

export type PunctuationId = keyof typeof PUNCTUATION;

/* ── General symbols (ICEB section 3) ─────────────────────────────────────── */

export const SYMBOLS = {
  degree: {
    id: 'degree',
    kind: 'symbol',
    name: 'degree sign',
    print: '°',
    cells: [
      [4, 5],
      [2, 4, 5],
    ],
    rule: '3.11',
    usage: 'For degrees of temperature or of an angle. Follow print: “21°C” puts it straight after the number.',
  },
  prime: {
    id: 'prime',
    kind: 'symbol',
    name: 'prime',
    print: '′',
    cells: [[2, 3, 5, 6]],
    rule: '3.15',
    usage: 'A single prime: feet, as in 6′, or minutes of an angle.',
  },
  doublePrime: {
    id: 'doublePrime',
    kind: 'symbol',
    name: 'double prime',
    print: '″',
    cells: [
      [2, 3, 5, 6],
      [2, 3, 5, 6],
    ],
    rule: '3.15',
    usage: 'A double prime: inches, as in 9″, or seconds of an angle.',
  },
  ampersand: {
    id: 'ampersand',
    kind: 'symbol',
    name: 'ampersand',
    print: '&',
    cells: [[4], [1, 2, 3, 4, 6]],
    rule: '3.1',
  },
  at: { id: 'at', kind: 'symbol', name: 'at sign', print: '@', cells: [[4], [1]], rule: '3.7' },
  dollar: { id: 'dollar', kind: 'symbol', name: 'dollar sign', print: '$', cells: [[4], [2, 3, 4]], rule: '3.10' },
  cent: { id: 'cent', kind: 'symbol', name: 'cent sign', print: '¢', cells: [[4], [1, 4]], rule: '3.10' },
  euro: { id: 'euro', kind: 'symbol', name: 'euro sign', print: '€', cells: [[4], [1, 5]], rule: '3.10' },
  pound: { id: 'pound', kind: 'symbol', name: 'pound sign', print: '£', cells: [[4], [1, 2, 3]], rule: '3.10' },
  hash: {
    id: 'hash',
    kind: 'symbol',
    name: 'hash sign',
    print: '#',
    cells: [
      [4, 5, 6],
      [1, 4, 5, 6],
    ],
    rule: '3.19',
  },
  percent: {
    id: 'percent',
    kind: 'symbol',
    name: 'percent sign',
    print: '%',
    cells: [
      [4, 6],
      [3, 5, 6],
    ],
    rule: '3.21',
  },
  plus: { id: 'plus', kind: 'symbol', name: 'plus sign', print: '+', cells: [[5], [2, 3, 5]], rule: '3.17' },
  minus: { id: 'minus', kind: 'symbol', name: 'minus sign', print: '−', cells: [[5], [3, 6]], rule: '3.17' },
  times: {
    id: 'times',
    kind: 'symbol',
    name: 'multiplication sign',
    print: '×',
    cells: [[5], [2, 3, 6]],
    rule: '3.17',
  },
  divide: { id: 'divide', kind: 'symbol', name: 'division sign', print: '÷', cells: [[5], [3, 4]], rule: '3.17' },
  equals: { id: 'equals', kind: 'symbol', name: 'equals sign', print: '=', cells: [[5], [2, 3, 5, 6]], rule: '3.17' },
} as const satisfies Record<string, Sign>;

export type SymbolId = keyof typeof SYMBOLS;

/* ── Modifiers (ICEB 4.2): accents and other marks on a letter ──────────────────────────────────── */

/**
 * A modifier comes before the letter it marks, wherever print puts the mark (4.2.1); before a capital,
 * the capital indicator comes first (4.2.2). `print` is the Unicode combining mark (NFD) it stands for.
 */
export const MODIFIERS = {
  grave: {
    id: 'grave',
    kind: 'modifier',
    name: 'grave accent',
    print: '\u0300',
    cells: [
      [4, 5],
      [1, 6],
    ],
    rule: '4.2',
  },
  acute: {
    id: 'acute',
    kind: 'modifier',
    name: 'acute accent',
    print: '\u0301',
    cells: [
      [4, 5],
      [3, 4],
    ],
    rule: '4.2',
  },
  circumflex: {
    id: 'circumflex',
    kind: 'modifier',
    name: 'circumflex',
    print: '\u0302',
    cells: [
      [4, 5],
      [1, 4, 6],
    ],
    rule: '4.2',
  },
  tilde: {
    id: 'tilde',
    kind: 'modifier',
    name: 'tilde',
    print: '\u0303',
    cells: [
      [4, 5],
      [1, 2, 4, 5, 6],
    ],
    rule: '4.2',
  },
  diaeresis: {
    id: 'diaeresis',
    kind: 'modifier',
    name: 'diaeresis (umlaut)',
    print: '\u0308',
    cells: [
      [4, 5],
      [2, 5],
    ],
    rule: '4.2',
  },
  ring: {
    id: 'ring',
    kind: 'modifier',
    name: 'ring',
    print: '\u030a',
    cells: [
      [4, 5],
      [1, 2, 4, 6],
    ],
    rule: '4.2',
  },
  caron: {
    id: 'caron',
    kind: 'modifier',
    name: 'caron (háček)',
    print: '\u030c',
    cells: [
      [4, 5],
      [3, 4, 6],
    ],
    rule: '4.2',
  },
  cedilla: {
    id: 'cedilla',
    kind: 'modifier',
    name: 'cedilla',
    print: '\u0327',
    cells: [
      [4, 5],
      [1, 2, 3, 4, 6],
    ],
    rule: '4.2',
  },
  breve: {
    id: 'breve',
    kind: 'modifier',
    name: 'breve',
    print: '\u0306',
    cells: [[4], [3, 4, 6]],
    rule: '4.2',
  },
  macron: {
    id: 'macron',
    kind: 'modifier',
    name: 'macron',
    print: '\u0304',
    cells: [[4], [3, 6]],
    rule: '4.2',
  },
} as const satisfies Record<string, Sign>;

export type ModifierId = keyof typeof MODIFIERS;

/** The modifier for a Unicode combining mark, by the mark. */
export const MODIFIER_BY_MARK: ReadonlyMap<string, Sign> = new Map(Object.values(MODIFIERS).map((m) => [m.print, m]));

/* ── All non-contraction signs ───────────────────────────────────────────── */

export const DIGIT_SIGNS: readonly Sign[] = DIGITS_IN_ORDER.map((d) => ({
  id: `digit-${d}`,
  kind: 'digit' as const,
  name: `Digit ${d}`,
  print: d,
  cells: [NUM, DIGIT_CELLS[d]],
  rule: '6.1',
}));

export const ALL_SIGNS: readonly Sign[] = [
  ...LETTERS,
  ...GREEK_LETTERS,
  ...DIGIT_SIGNS,
  ...Object.values(INDICATORS),
  ...Object.values(PUNCTUATION),
  ...Object.values(SYMBOLS),
  ...Object.values(MODIFIERS),
];

const SIGN_BY_ID = new Map<string, Sign>(ALL_SIGNS.map((s) => [s.id, s]));

export function getSign(id: string): Sign {
  const s = SIGN_BY_ID.get(id);
  if (!s) throw new Error(`ueb: unknown sign "${id}"`);
  return s;
}

/* ── Contractions (UEB contracted / grade 2, ICEB section 10) ─────────────── */

export type ContractionKind =
  | 'alphabetic-wordsign'
  | 'strong-wordsign'
  | 'strong-contraction'
  | 'strong-groupsign'
  | 'lower-wordsign'
  | 'lower-groupsign'
  | 'final-groupsign'
  | 'initial-letter'
  | 'shortform';

export interface Contraction {
  /** The print letters it stands for, e.g. "the", "ch". */
  text: string;
  cells: readonly Cell[];
  kind: ContractionKind;
  rule: string;
  /** Short, plain-language rule of use for learners. */
  usage: string;
}

const ALONE = 'Means the whole word only when it stands alone.';
const LOWER_ALONE =
  'Means the whole word when it stands alone and does not touch punctuation that uses only lower dots.';

/** ICEB 2.2 / 10.1: the 23 alphabetic wordsigns, as [word, letter]. */
export const ALPHABETIC_WORDSIGNS: readonly (readonly [string, string])[] = [
  ['but', 'b'],
  ['can', 'c'],
  ['do', 'd'],
  ['every', 'e'],
  ['from', 'f'],
  ['go', 'g'],
  ['have', 'h'],
  ['just', 'j'],
  ['knowledge', 'k'],
  ['like', 'l'],
  ['more', 'm'],
  ['not', 'n'],
  ['people', 'p'],
  ['quite', 'q'],
  ['rather', 'r'],
  ['so', 's'],
  ['that', 't'],
  ['us', 'u'],
  ['very', 'v'],
  ['will', 'w'],
  ['it', 'x'],
  ['you', 'y'],
  ['as', 'z'],
];

function contraction(text: string, cell: Cell, kind: ContractionKind, rule: string, usage: string): Contraction {
  return { text, cells: [cell], kind, rule, usage };
}

export const CONTRACTIONS: readonly Contraction[] = [
  ...ALPHABETIC_WORDSIGNS.map(([text, l]) =>
    contraction(text, LETTER_CELLS[l], 'alphabetic-wordsign', '10.1', `The letter ${l} standing alone. ${ALONE}`),
  ),

  contraction('child', [1, 6], 'strong-wordsign', '10.2', `The ch cell standing alone. ${ALONE}`),
  contraction('shall', [1, 4, 6], 'strong-wordsign', '10.2', `The sh cell standing alone. ${ALONE}`),
  contraction('this', [1, 4, 5, 6], 'strong-wordsign', '10.2', `The th cell standing alone. ${ALONE}`),
  contraction('which', [1, 5, 6], 'strong-wordsign', '10.2', `The wh cell standing alone. ${ALONE}`),
  contraction('out', [1, 2, 5, 6], 'strong-wordsign', '10.2', `The ou cell standing alone. ${ALONE}`),
  contraction('still', [3, 4], 'strong-wordsign', '10.2', `The st cell standing alone. ${ALONE}`),

  contraction('and', [1, 2, 3, 4, 6], 'strong-contraction', '10.3', 'Used as a whole word or inside longer words.'),
  contraction('for', [1, 2, 3, 4, 5, 6], 'strong-contraction', '10.3', 'Used as a whole word or inside longer words.'),
  contraction('of', [1, 2, 3, 5, 6], 'strong-contraction', '10.3', 'Used as a whole word or inside longer words.'),
  contraction('the', [2, 3, 4, 6], 'strong-contraction', '10.3', 'Used as a whole word or inside longer words.'),
  contraction('with', [2, 3, 4, 5, 6], 'strong-contraction', '10.3', 'Used as a whole word or inside longer words.'),

  contraction('ch', [1, 6], 'strong-groupsign', '10.4', 'Used anywhere in a word.'),
  contraction('gh', [1, 2, 6], 'strong-groupsign', '10.4', 'Used anywhere in a word.'),
  contraction('sh', [1, 4, 6], 'strong-groupsign', '10.4', 'Used anywhere in a word.'),
  contraction('th', [1, 4, 5, 6], 'strong-groupsign', '10.4', 'Used anywhere in a word.'),
  contraction('wh', [1, 5, 6], 'strong-groupsign', '10.4', 'Used anywhere in a word.'),
  contraction('ed', [1, 2, 4, 6], 'strong-groupsign', '10.4', 'Used anywhere in a word.'),
  contraction('er', [1, 2, 4, 5, 6], 'strong-groupsign', '10.4', 'Used anywhere in a word.'),
  contraction('ou', [1, 2, 5, 6], 'strong-groupsign', '10.4', 'Used anywhere in a word.'),
  contraction('ow', [2, 4, 6], 'strong-groupsign', '10.4', 'Used anywhere in a word.'),
  contraction('st', [3, 4], 'strong-groupsign', '10.4', 'Used anywhere in a word.'),
  contraction('ar', [3, 4, 5], 'strong-groupsign', '10.4', 'Used anywhere in a word.'),
  contraction('ing', [3, 4, 6], 'strong-groupsign', '10.4.3', 'Used anywhere in a word except at the beginning.'),

  contraction('be', [2, 3], 'lower-wordsign', '10.5.1', LOWER_ALONE),
  contraction(
    'enough',
    [2, 6],
    'lower-wordsign',
    '10.5.2',
    'Only when it stands alone. Next to low marks it needs something with a top dot touching it too: “Take enough.” is spelled out (rule 10.5.4).',
  ),
  contraction('were', [2, 3, 5, 6], 'lower-wordsign', '10.5.1', LOWER_ALONE),
  contraction('his', [2, 3, 6], 'lower-wordsign', '10.5.1', LOWER_ALONE),
  contraction(
    'in',
    [3, 5],
    'lower-wordsign',
    '10.5.3',
    'Used for the word “in” when it stands alone. Next to low marks it needs something with a top dot touching it too: “stay in.” is spelled out (rule 10.5.4).',
  ),
  contraction('was', [3, 5, 6], 'lower-wordsign', '10.5.1', LOWER_ALONE),

  contraction('ea', [2], 'lower-groupsign', '10.6.5', 'Only between two letters inside a word.'),
  contraction('bb', [2, 3], 'lower-groupsign', '10.6.5', 'Only between two letters inside a word.'),
  contraction('cc', [2, 5], 'lower-groupsign', '10.6.5', 'Only between two letters inside a word.'),
  contraction('ff', [2, 3, 5], 'lower-groupsign', '10.6.5', 'Only between two letters inside a word.'),
  contraction('gg', [2, 3, 5, 6], 'lower-groupsign', '10.6.5', 'Only between two letters inside a word.'),
  contraction(
    'be',
    [2, 3],
    'lower-groupsign',
    '10.6.1',
    'Only when it is the first syllable of a word, with more letters after it: “become,” but not “best” (rule 10.6.1).',
  ),
  contraction(
    'con',
    [2, 5],
    'lower-groupsign',
    '10.6.1',
    'Only when it is the first syllable of a word, with more letters after it: “concept” (rule 10.6.1).',
  ),
  contraction(
    'dis',
    [2, 5, 6],
    'lower-groupsign',
    '10.6.1',
    'Only when it is the first syllable of a word, with more letters after it: “distance” (rule 10.6.1).',
  ),
  contraction('en', [2, 6], 'lower-groupsign', '10.6.8', 'Used anywhere in a word.'),
  contraction('in', [3, 5], 'lower-groupsign', '10.6.8', 'Used anywhere in a word.'),
];

/**
 * ICEB 10.6.5: the five lower groupsigns used only between letters inside a word (ea, bb, cc, ff,
 * gg). Taught in the middle-groupsigns lesson; the same cells are punctuation or wordsigns elsewhere.
 */
export const MIDDLE_GROUPSIGNS: readonly Contraction[] = CONTRACTIONS.filter(
  (c) => c.kind === 'lower-groupsign' && c.rule === '10.6.5',
);

/**
 * ICEB 10.8: the twelve final-letter groupsigns, two cells each (dots 4-6 or 5-6, then the last
 * letter of the group). Kept out of CONTRACTIONS on purpose: the games, the Explorer and the admin
 * tools read CONTRACTIONS as one-cell signs. Taught in the final-groupsigns lesson.
 */
const FINAL_USAGE = 'Only in the middle or at the end of a word, never at the beginning.';
const DOTS_46: Cell = [4, 6];
const DOTS_56: Cell = [5, 6];
function finalGroupsign(text: string, first: Cell, lastLetter: string): Contraction {
  return { text, cells: [first, LETTER_CELLS[lastLetter]], kind: 'final-groupsign', rule: '10.8', usage: FINAL_USAGE };
}
export const FINAL_LETTER_GROUPSIGNS: readonly Contraction[] = [
  finalGroupsign('ound', DOTS_46, 'd'),
  finalGroupsign('ance', DOTS_46, 'e'),
  finalGroupsign('sion', DOTS_46, 'n'),
  finalGroupsign('less', DOTS_46, 's'),
  finalGroupsign('ount', DOTS_46, 't'),
  finalGroupsign('ence', DOTS_56, 'e'),
  finalGroupsign('ong', DOTS_56, 'g'),
  finalGroupsign('ful', DOTS_56, 'l'),
  finalGroupsign('tion', DOTS_56, 'n'),
  finalGroupsign('ness', DOTS_56, 's'),
  finalGroupsign('ment', DOTS_56, 't'),
  finalGroupsign('ity', DOTS_56, 'y'),
];

export function getFinalGroupsign(text: string): Contraction {
  const found = FINAL_LETTER_GROUPSIGNS.find((c) => c.text === text);
  if (!found) throw new Error(`ueb: unknown final-letter groupsign "${text}"`);
  return found;
}

/**
 * ICEB 10.7: the 33 initial-letter contractions, two cells each (dots 5, 4-5 or 4-5-6, then the
 * cell of the word's first letter, or of its first strong contraction: "the" in there, "th" in
 * those, "wh" in where, "ch" in character, "ou" in ought). Kept out of CONTRACTIONS like the
 * final-letter groupsigns. Taught in the initial-letter-contractions lesson.
 */
const INITIAL_USAGE = 'Used as a whole word, and in many longer words that contain it, like someone.';
const DOTS_5: Cell = [5];
const DOTS_45: Cell = [4, 5];
const DOTS_456: Cell = [4, 5, 6];
function initialLetter(text: string, first: Cell, second: string): Contraction {
  const secondCell =
    second.length === 1
      ? LETTER_CELLS[second]
      : CONTRACTIONS.find((c) => c.text === second && c.cells.length === 1)?.cells[0];
  if (!secondCell) throw new Error(`ueb: no cell for "${second}"`);
  return { text, cells: [first, secondCell], kind: 'initial-letter', rule: '10.7', usage: INITIAL_USAGE };
}
export const INITIAL_LETTER_CONTRACTIONS: readonly Contraction[] = [
  // Dot 5
  initialLetter('day', DOTS_5, 'd'),
  initialLetter('ever', DOTS_5, 'e'),
  initialLetter('father', DOTS_5, 'f'),
  initialLetter('here', DOTS_5, 'h'),
  initialLetter('know', DOTS_5, 'k'),
  initialLetter('lord', DOTS_5, 'l'),
  initialLetter('mother', DOTS_5, 'm'),
  initialLetter('name', DOTS_5, 'n'),
  initialLetter('one', DOTS_5, 'o'),
  initialLetter('part', DOTS_5, 'p'),
  initialLetter('question', DOTS_5, 'q'),
  initialLetter('right', DOTS_5, 'r'),
  initialLetter('some', DOTS_5, 's'),
  initialLetter('time', DOTS_5, 't'),
  initialLetter('under', DOTS_5, 'u'),
  initialLetter('work', DOTS_5, 'w'),
  initialLetter('young', DOTS_5, 'y'),
  initialLetter('there', DOTS_5, 'the'),
  initialLetter('character', DOTS_5, 'ch'),
  initialLetter('through', DOTS_5, 'th'),
  initialLetter('where', DOTS_5, 'wh'),
  initialLetter('ought', DOTS_5, 'ou'),
  // Dots 4-5
  initialLetter('upon', DOTS_45, 'u'),
  initialLetter('word', DOTS_45, 'w'),
  initialLetter('these', DOTS_45, 'the'),
  initialLetter('those', DOTS_45, 'th'),
  initialLetter('whose', DOTS_45, 'wh'),
  // Dots 4-5-6
  initialLetter('cannot', DOTS_456, 'c'),
  initialLetter('had', DOTS_456, 'h'),
  initialLetter('many', DOTS_456, 'm'),
  initialLetter('spirit', DOTS_456, 's'),
  initialLetter('world', DOTS_456, 'w'),
  initialLetter('their', DOTS_456, 'the'),
];

export function getInitialLetter(text: string): Contraction {
  const found = INITIAL_LETTER_CONTRACTIONS.find((c) => c.text === text);
  if (!found) throw new Error(`ueb: unknown initial-letter contraction "${text}"`);
  return found;
}

/**
 * ICEB 10.9: the 75 shortforms, each spelled with letter cells and one-cell contractions (st, er,
 * ch, th, the, sh, ou, the groupsigns be and con) and, in oneself, the 10.7 sign for "one".
 * Pieces are written as print, so "f st" is the letter f then the "st" cell. Taught in the
 * shortforms lesson; kept out of CONTRACTIONS like the 10.7 and 10.8 signs.
 */
const SHORTFORM_ANYWHERE = ['braille', 'great'];
const SHORTFORM_NOT_BEFORE_VOWEL = ['children'];
const SHORTFORM_AT_START = ['blind', 'first', 'friend', 'good', 'letter', 'little', 'quick'];
function shortformUsage(text: string): string {
  if (SHORTFORM_ANYWHERE.includes(text)) return 'Used as a whole word, and anywhere inside a longer word.';
  if (SHORTFORM_NOT_BEFORE_VOWEL.includes(text))
    return 'Used as a whole word, and inside a longer word when no vowel or y comes after it.';
  if (SHORTFORM_AT_START.includes(text))
    return 'Used as a whole word, and at the start of a longer word when no vowel or y comes after it, like friends.';
  return 'Used as a whole word, and only in the longer words on the ICEB Shortforms List.';
}
function shortform(text: string, pieces: string): Contraction {
  const cells = pieces.split(' ').flatMap((p): readonly Cell[] => {
    if (p.length === 1) {
      const cell = LETTER_CELLS[p];
      if (!cell) throw new Error(`ueb: no letter "${p}"`);
      return [cell];
    }
    if (p === 'one') return getInitialLetter('one').cells;
    const c = CONTRACTIONS.find((x) => x.text === p && x.cells.length === 1);
    if (!c) throw new Error(`ueb: no one-cell contraction "${p}"`);
    return c.cells;
  });
  return { text, cells, kind: 'shortform', rule: '10.9', usage: shortformUsage(text) };
}
export const SHORTFORMS: readonly Contraction[] = [
  shortform('about', 'a b'),
  shortform('above', 'a b v'),
  shortform('according', 'a c'),
  shortform('across', 'a c r'),
  shortform('after', 'a f'),
  shortform('afternoon', 'a f n'),
  shortform('afterward', 'a f w'),
  shortform('again', 'a g'),
  shortform('against', 'a g st'),
  shortform('also', 'a l'),
  shortform('almost', 'a l m'),
  shortform('already', 'a l r'),
  shortform('altogether', 'a l t'),
  shortform('although', 'a l th'),
  shortform('always', 'a l w'),
  shortform('blind', 'b l'),
  shortform('braille', 'b r l'),
  shortform('could', 'c d'),
  shortform('declare', 'd c l'),
  shortform('declaring', 'd c l g'),
  shortform('deceive', 'd c v'),
  shortform('deceiving', 'd c v g'),
  shortform('either', 'e i'),
  shortform('friend', 'f r'),
  shortform('first', 'f st'),
  shortform('good', 'g d'),
  shortform('great', 'g r t'),
  shortform('him', 'h m'),
  shortform('himself', 'h m f'),
  shortform('herself', 'h er f'),
  shortform('immediate', 'i m m'),
  shortform('little', 'l l'),
  shortform('letter', 'l r'),
  shortform('myself', 'm y f'),
  shortform('much', 'm ch'),
  shortform('must', 'm st'),
  shortform('necessary', 'n e c'),
  shortform('neither', 'n e i'),
  shortform('paid', 'p d'),
  shortform('perceive', 'p er c v'),
  shortform('perceiving', 'p er c v g'),
  shortform('perhaps', 'p er h'),
  shortform('quick', 'q k'),
  shortform('receive', 'r c v'),
  shortform('receiving', 'r c v g'),
  shortform('rejoice', 'r j c'),
  shortform('rejoicing', 'r j c g'),
  shortform('said', 's d'),
  shortform('such', 's ch'),
  shortform('today', 't d'),
  shortform('together', 't g r'),
  shortform('tomorrow', 't m'),
  shortform('tonight', 't n'),
  shortform('itself', 'x f'),
  shortform('its', 'x s'),
  shortform('your', 'y r'),
  shortform('yourself', 'y r f'),
  shortform('yourselves', 'y r v s'),
  shortform('themselves', 'the m v s'),
  shortform('children', 'ch n'),
  shortform('should', 'sh d'),
  shortform('thyself', 'th y f'),
  shortform('ourselves', 'ou r v s'),
  shortform('would', 'w d'),
  shortform('because', 'be c'),
  shortform('before', 'be f'),
  shortform('behind', 'be h'),
  shortform('below', 'be l'),
  shortform('beneath', 'be n'),
  shortform('beside', 'be s'),
  shortform('between', 'be t'),
  shortform('beyond', 'be y'),
  shortform('conceive', 'con c v'),
  shortform('conceiving', 'con c v g'),
  shortform('oneself', 'one f'),
];

export function getShortform(text: string): Contraction {
  const found = SHORTFORMS.find((c) => c.text === text);
  if (!found) throw new Error(`ueb: unknown shortform "${text}"`);
  return found;
}

export const CONTRACTION_KIND_LABELS: Readonly<Record<ContractionKind, string>> = {
  'alphabetic-wordsign': 'Alphabetic wordsign',
  'strong-wordsign': 'Strong wordsign',
  'strong-contraction': 'Strong contraction',
  'strong-groupsign': 'Strong groupsign',
  'lower-wordsign': 'Lower wordsign',
  'lower-groupsign': 'Lower groupsign',
  'final-groupsign': 'Final-letter groupsign',
  'initial-letter': 'Initial-letter contraction',
  shortform: 'Shortform',
};

/** Find a contraction by its print text, optionally restricted to one kind. */
export function getContraction(text: string, kind?: ContractionKind): Contraction {
  const found = CONTRACTIONS.find((c) => c.text === text && (!kind || c.kind === kind));
  if (!found) throw new Error(`ueb: unknown contraction "${text}"${kind ? ` (${kind})` : ''}`);
  return found;
}

/* ── Cell utilities ───────────────────────────────────────────────────────── */

export function cellKey(cell: Cell): string {
  return cell.join('');
}

export function cellsKey(cells: readonly Cell[]): string {
  return cells.map(cellKey).join('|');
}

export function sameCell(a: Cell, b: Cell): boolean {
  return cellKey(a) === cellKey(b);
}

export function sameCells(a: readonly Cell[], b: readonly Cell[]): boolean {
  return cellsKey(a) === cellsKey(b);
}

/** Validate and normalise an arbitrary list of dot numbers into a Cell. Throws on bad input. */
export function toCell(dots: readonly number[]): Cell {
  const set = new Set(dots);
  for (const d of set) if (!Number.isInteger(d) || d < 1 || d > 6) throw new Error(`ueb: bad dot ${d}`);
  return [...set].sort((a, b) => a - b) as Dot[];
}

/** Dots → Unicode braille pattern character (U+2800 block, dot n = bit 2^(n-1)). */
export function cellToUnicode(cell: Cell): string {
  let code = 0x2800;
  for (const d of cell) code |= 1 << (d - 1);
  return String.fromCharCode(code);
}

/** Unicode braille pattern character → dots. Rejects 8-dot patterns (dots 7, 8). */
export function unicodeToCell(ch: string): Cell {
  const code = ch.codePointAt(0)! - 0x2800;
  if (ch.length !== 1 || code < 0 || code > 0x3f) throw new Error(`ueb: not a 6-dot braille character: "${ch}"`);
  const dots: Dot[] = [];
  for (let d = 1; d <= 6; d++) if (code & (1 << (d - 1))) dots.push(d as Dot);
  return dots;
}

export function cellsToUnicode(cells: readonly Cell[]): string {
  return cells.map(cellToUnicode).join('');
}

export function unicodeToCells(text: string): Cell[] {
  return [...text].map(unicodeToCell);
}

/**
 * Where a dot is drawn in the cell: column 1 holds dots 1-2-3 (top to bottom), column 2 holds
 * dots 4-5-6. Every renderer uses this, and the rendering tests check it.
 */
export function dotPosition(dot: Dot): { column: 1 | 2; row: 1 | 2 | 3 } {
  return { column: dot <= 3 ? 1 : 2, row: (((dot - 1) % 3) + 1) as 1 | 2 | 3 };
}

export const ALL_DOTS: readonly Dot[] = [1, 2, 3, 4, 5, 6];

/** All 64 possible six-dot cells (including the blank cell). */
export const ALL_CELLS: readonly Cell[] = Array.from({ length: 64 }, (_, n) =>
  ALL_DOTS.filter((d) => n & (1 << (d - 1))),
);

/** Left-right mirror (dot 1↔4, 2↔5, 3↔6): how a cell looks from the back of the page. */
export function mirrorCell(cell: Cell): Cell {
  return toCell(cell.map((d) => (d <= 3 ? d + 3 : d - 3)));
}

/* ── Legacy grid adapter ──────────────────────────────────────────────────── */

/**
 * The older components store a cell as a 6-slot array in [d1, d4, d2, d5, d3, d6] order.
 * These adapters exist only so they can be fed from this module.
 */
export const GRID_ORDER: readonly Dot[] = [1, 4, 2, 5, 3, 6];

export function cellToGrid(cell: Cell): number[] {
  return GRID_ORDER.map((d) => (cell.includes(d) ? 1 : 0));
}

export function gridToCell(grid: readonly number[]): Cell {
  if (grid.length !== 6) throw new Error('ueb: grid must have 6 slots');
  return toCell(GRID_ORDER.filter((_, i) => grid[i]));
}
