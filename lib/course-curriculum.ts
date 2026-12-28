/**
 * Free braille course: curriculum definition.
 *
 * Accuracy guarantee: lessons never contain a dot pattern or a hand-typed dot number. Every cell
 * comes from lib/braille (letters, signs, contractions, or print transcribed to uncontracted UEB),
 * and every sentence that names dots is a template rendered by renderProse (lib/braille/prose.ts),
 * so the words always agree with the cells. __tests__/lib/course-curriculum.test.ts and the
 * liblouis oracle check the result.
 *
 * Convention (stated in the lessons): the beginner track is uncontracted UEB. Following ICEB rule
 * 5.11.1, uncontracted braille uses no grade 1 indicator for a letter standing alone; the grade 1
 * indicator appears only before a lowercase a–j right after a number (and before a question mark
 * in an unusual position). Contractions are introduced only in the Grade 2 module.
 */

import {
  type Cell,
  type Contraction,
  ALPHABETIC_WORDSIGNS,
  CONTRACTIONS,
  INDICATORS,
  LETTER_CELLS,
  PUNCTUATION,
  getContraction,
  getFinalGroupsign,
  getInitialLetter,
  FINAL_LETTER_GROUPSIGNS,
  INITIAL_LETTER_CONTRACTIONS,
  getShortform,
  SHORTFORMS,
  MIDDLE_GROUPSIGNS,
  SYMBOLS,
  MODIFIERS,
  GREEK_LETTERS,
} from './braille/ueb';
import { transcribeTokens } from './braille/transcribe';
import { type ContractedWord, contractedPhrase, contractedWord } from './braille/contracted';
import { describeCell, describeCells, loweredLetterOfCell, renderProse } from './braille/prose';
import type { Emphasis, InventoryItem } from './braille/inventory';
import type { GameId } from './progress-types';
import { CONTRACTED_SENTENCES } from './sentence-bank';
import { contractedSentence } from './sentence-generator';

/** Something the learner writes in the drill: one or more cells. */
export interface CharItem {
  /** Print label shown to the learner, e.g. "a", "S", "3b", "numeric indicator", "the". */
  print: string;
  /** The cells to write, in order. */
  cells: Cell[];
  /** What each cell is, for feedback ("capital letter indicator", "letter s"). */
  cellNames: string[];
  /** Short teaching note (already rendered). */
  note?: string;
  /**
   * Where the cells came from: a letter, a sign on its own, print transcribed, a contraction, or a letter standing
   * alone in contracted braille (grade 1 indicator first, ICEB 5.7.1; print "b on its own").
   */
  source: 'letter' | 'sign' | 'print' | 'contraction' | 'standalone';
  /** For contractions: the kind (wordsign, groupsign…). */
  contractionKind?: Contraction['kind'];
}

/** A print example shown with its braille, cell by cell. */
export interface LessonExample {
  print: string;
  note?: string;
}

export interface Lesson {
  slug: string;
  title: string;
  moduleId: string;
  summary: string;
  /** Teaching paragraphs (rendered). */
  intro: string[];
  /** Characters this lesson teaches; drives the cells and the writing drill. */
  chars: CharItem[];
  /**
   * Say the dots beside the writer's target (describeCell). Only lesson 1, which teaches where the dots
   * are, not recall (Jackson approved, Inbox 63387cb7, 2026-12-07; measured against 62% lesson 1 completion).
   */
  drillShowsDots?: boolean;
  /** Worked examples in uncontracted UEB (print → braille, cell by cell). */
  examples?: LessonExample[];
  /** Contracted words to read, each shown in braille with its print hidden until asked for. */
  readingWords?: ContractedWord[];
  /**
   * The braille lines of each reading item, when the rulebook divides it between lines (ICEB 10.13): each line's
   * print is its own fragment ("ante-", "room"). Drawn one line per row; the liblouis oracle checks each line.
   */
  readingLines?: (readonly ContractedWord[] | undefined)[];
  /** One line above the reading words (defaults to the word-endings wording). */
  readingIntro?: string;
  /** Heading over the reading words (default "Read These Words"). */
  readingHeading?: string;
  /** What one reading item is called in "Show word 1" and its label (default "word"). */
  readingItemName?: string;
  /** Shown with each answer instead of the pieces, one per reading word (e.g. why an indicator is there). */
  readingNotes?: string[];
  /** Print emphasis of each reading word (italic, bold, underline), shown in its answer. */
  readingEmphasis?: Emphasis[][];
  practiceGameId?: GameId;
  practiceGameLabel?: string;
  /** Props for the practice game, e.g. a fixed level. */
  practiceGameProps?: Record<string, unknown>;
  tip?: string;
}

export interface CourseModule {
  id: string;
  title: string;
  blurb: string;
  lessons: Lesson[];
}

/* ── Building blocks (all cells from lib/braille) ───────────────────────────── */

const P = renderProse;

/** A letter cell, labelled in lowercase: a plain letter cell is a lowercase letter (ICEB 4.1). */
function letter(l: string, note?: string): CharItem {
  const cell = LETTER_CELLS[l];
  if (!cell) throw new Error(`course-curriculum: unknown letter "${l}"`);
  return { print: l, cells: [cell], cellNames: [`letter ${l}`], note: note && P(note), source: 'letter' };
}

/** Any print, written as uncontracted UEB (capitals, digits, punctuation…). */
function printItem(print: string, note?: string): CharItem {
  const tokens = transcribeTokens(print);
  return {
    print,
    cells: tokens.flatMap((t) => t.cells),
    cellNames: tokens.flatMap((t) => t.cells.map(() => t.name)),
    note: note && P(note),
    source: 'print',
  };
}

/** An indicator or punctuation sign on its own, by id. */
function signItem(sign: { name: string; cells: readonly Cell[] }, note?: string): CharItem {
  return {
    print: sign.name,
    cells: [...sign.cells],
    cellNames: sign.cells.map((_, i) => (sign.cells.length > 1 ? `${sign.name}, cell ${i + 1}` : sign.name)),
    note: note && P(note),
    source: 'sign',
  };
}

/**
 * Lower signs are letters a to j moved down one row (be is b, were is g). Saying so turns a new shape into one
 * the learner already knows; computed from the cells, so it is never claimed for a sign it does not fit.
 */
export function lowerShapeNote(c: Contraction): string | undefined {
  if (c.kind !== 'lower-groupsign' && c.kind !== 'lower-wordsign') return undefined;
  if (c.cells.length !== 1) return undefined;
  const letter = loweredLetterOfCell(c.cells[0]);
  return letter ? `Same shape as “${letter},” one row lower.` : undefined;
}

function contractionItem(text: string, kind?: Contraction['kind'], note?: string): CharItem {
  const c = getContraction(text, kind);
  return {
    print: c.text,
    cells: [...c.cells],
    cellNames: [`${c.text} contraction`],
    note: [note ?? c.usage, lowerShapeNote(c)].filter(Boolean).join(' ') || undefined,
    source: 'contraction',
    contractionKind: c.kind,
  };
}

const STRONG_WORDSIGN_SENTENCE = (() => {
  const pairs = CONTRACTIONS.filter((c) => c.kind === 'strong-wordsign').map((w) => {
    const group = CONTRACTIONS.find(
      (g) => g.kind === 'strong-groupsign' && describeCells(g.cells) === describeCells(w.cells),
    );
    if (!group) throw new Error(`course-curriculum: no groupsign shares a cell with ${w.text}`);
    return `${group.text} → ${w.text}`;
  });
  return `Standing alone, six groupsign cells mean whole words: ${pairs.join(', ')}.`;
})();

/** “bath” = b, a, th: the example used in the strong groupsigns lesson (checked against liblouis g2). */
export const BATH = contractedWord('bath', ['b', 'a', 'th']);

const NUMBER_WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];

const LOWER_WORDSIGNS = CONTRACTIONS.filter((c) => c.kind === 'lower-wordsign').map((c) => c.text);

/** The three lower wordsigns the lesson writes; the other three share a cell with a lower groupsign. */
export const LOWER_WORDSIGN_DRILL = ['his', 'was', 'were'] as const;

/** Each lower wordsign not drilled, with the lower groupsign that has the same cell. */
export const LOWER_WORDSIGN_TWINS: readonly (readonly [string, string])[] = LOWER_WORDSIGNS.filter(
  (w) => !(LOWER_WORDSIGN_DRILL as readonly string[]).includes(w),
).map((w) => {
  const cells = describeCells(getContraction(w, 'lower-wordsign').cells);
  // Two groupsigns can share a cell (be and bb); the twin is the one the word starts with (enough: en).
  const twin = CONTRACTIONS.find(
    (g) => g.kind === 'lower-groupsign' && describeCells(g.cells) === cells && w.startsWith(g.text),
  );
  if (!twin) throw new Error(`course-curriculum: no lower groupsign shares a cell with ${w}`);
  return [w, twin.text] as const;
});

/** ICEB 10.5.1: the lower wordsigns not used next to punctuation that has only lower dots. */
export const LOWER_WORDSIGNS_NOT_NEXT_TO_LOWER = CONTRACTIONS.filter(
  (c) => c.kind === 'lower-wordsign' && c.rule === '10.5.1',
).map((c) => c.text);

/** The lesson's example pair, checked against liblouis g2 in the braille inventory. */
export const LOWER_WORDSIGN_EXAMPLES = {
  alone: contractedPhrase('his book', ['his', '= book']),
  beforePeriod: contractedPhrase('his.', ['=his.']),
} as const;

function andList(words: readonly string[]): string {
  return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

/** A final-letter groupsign as a lesson item: two cells, named cell by cell. */
function finalGroupsignItem(text: string): CharItem {
  const c = getFinalGroupsign(text);
  return {
    print: c.text,
    cells: [...c.cells],
    cellNames: c.cells.map((_, i) => `${c.text} groupsign, cell ${i + 1}`),
    note: c.usage,
    source: 'contraction',
    contractionKind: c.kind,
  };
}

/** A word that ends in a final-letter groupsign: plain letters, then the groupsign. */
function endingWord(word: string, ending: string): ContractedWord {
  if (!word.endsWith(ending)) throw new Error(`course-curriculum: "${word}" does not end in "${ending}"`);
  return contractedWord(word, [...word.slice(0, -ending.length).split(''), `${ending}/final-groupsign`]);
}

/** The reading words for the final-letter groupsigns lesson: one per groupsign, checked against liblouis g2. */
export const ENDING_WORDS: readonly ContractedWord[] = [
  endingWord('sound', 'ound'),
  endingWord('dance', 'ance'),
  endingWord('mission', 'sion'),
  endingWord('helpless', 'less'),
  endingWord('count', 'ount'),
  endingWord('fence', 'ence'),
  endingWord('song', 'ong'),
  endingWord('helpful', 'ful'),
  endingWord('nation', 'tion'),
  endingWord('sadness', 'ness'),
  endingWord('moment', 'ment'),
  endingWord('city', 'ity'),
];

/** "“ound”, “ance”, …" for the groupsigns whose first cell is this one. */
function endingList(first: Cell): string {
  const group = FINAL_LETTER_GROUPSIGNS.filter((c) => describeCell(c.cells[0]) === describeCell(first));
  return group.map((c) => `“${c.text}”`).join(', ');
}
/** The two first cells the final-letter groupsigns use (the ound family and the ence family). */
const FINAL_FIRST_CELLS: Cell[] = [getFinalGroupsign('ound').cells[0], getFinalGroupsign('ence').cells[0]];
const OUND = getFinalGroupsign('ound');

/** An initial-letter contraction as a lesson item: two cells, named cell by cell. */
function initialLetterItem(text: string): CharItem {
  const c = getInitialLetter(text);
  return {
    print: c.text,
    cells: [...c.cells],
    cellNames: c.cells.map((_, i) => `${c.text} contraction, cell ${i + 1}`),
    note: c.usage,
    source: 'contraction',
    contractionKind: c.kind,
  };
}

/**
 * The reading words for the initial-letter contractions lesson, checked against liblouis g2.
 * Pieces: plain letters, `x/initial-letter`, or another taught contraction (`er`).
 */
export const INITIAL_LETTER_WORDS: readonly ContractedWord[] = [
  contractedWord('someone', ['some/initial-letter', 'one/initial-letter']),
  contractedWord('daytime', ['day/initial-letter', 'time/initial-letter']),
  contractedWord('everyone', ['ever/initial-letter', 'y', 'one/initial-letter']),
  contractedWord('named', ['name/initial-letter', 'd']),
  contractedWord('partly', ['part/initial-letter', 'l', 'y']),
  contractedWord('knows', ['know/initial-letter', 's']),
  contractedWord('worker', ['work/initial-letter', 'er']),
  contractedWord('upon', ['upon/initial-letter']),
  contractedWord('these', ['these/initial-letter']),
  contractedWord('words', ['word/initial-letter', 's']),
  contractedWord('cannot', ['cannot/initial-letter']),
  contractedWord('world', ['world/initial-letter']),
];

/**
 * The reading words for the middle-groupsigns lesson, all examples under ICEB 10.6.5 and checked
 * against liblouis g2: ten use one of ea, bb, cc, ff, gg between letters; "tea" and "ebb" (from the
 * rule's "But:" list) show that the sign is not used at the end of a word.
 */
export const MIDDLE_WORDS: readonly ContractedWord[] = [
  contractedWord('head', ['h', 'ea/lower-groupsign', 'd']),
  contractedWord('beat', ['b', 'ea/lower-groupsign', 't']),
  contractedWord('peanut', ['p', 'ea/lower-groupsign', 'n', 'u', 't']),
  contractedWord('create', ['c', 'r', 'ea/lower-groupsign', 't', 'e']),
  contractedWord('accept', ['a', 'cc/lower-groupsign', 'e', 'p', 't']),
  contractedWord('occupy', ['o', 'cc/lower-groupsign', 'u', 'p', 'y']),
  contractedWord('tobacco', ['t', 'o', 'b', 'a', 'cc/lower-groupsign', 'o']),
  contractedWord('bubble', ['b', 'u', 'bb/lower-groupsign', 'l', 'e']),
  contractedWord('muffin', ['m', 'u', 'ff/lower-groupsign', 'in/lower-groupsign']),
  contractedWord('eggnog', ['e', 'gg/lower-groupsign', 'n', 'o', 'g']),
  contractedWord('tea', ['t', 'e', 'a']),
  contractedWord('ebb', ['e', 'b', 'b']),
];

/**
 * The words for the lower-groupsigns lesson (ICEB 10.6.2 and 10.6.8), checked against liblouis g2. The lesson
 * showed none, and kept 21% of its learners (docs/reviews/2026-11-18-learner-dropoff.md). "start": be, con and
 * dis begin a word; "anywhere": en and in at the start, middle and end; "notAtStart": be and con inside a word
 * are spelled out. Only signs taught by this lesson are used (no st, ou or ed yet).
 */
export const LOWER_GROUPSIGN_WORDS = {
  start: [
    contractedWord('begin', ['be/lower-groupsign', 'g', 'in/lower-groupsign']),
    contractedWord('become', ['be/lower-groupsign', 'c', 'o', 'm', 'e']),
    contractedWord('concert', ['con/lower-groupsign', 'c', 'er/strong-groupsign', 't']),
    contractedWord('content', ['con/lower-groupsign', 't', 'en/lower-groupsign', 't']),
    contractedWord('discover', ['dis/lower-groupsign', 'c', 'o', 'v', 'er/strong-groupsign']),
    contractedWord('dislike', ['dis/lower-groupsign', 'l', 'i', 'k', 'e']),
  ],
  anywhere: [
    contractedWord('enter', ['en/lower-groupsign', 't', 'er/strong-groupsign']),
    contractedWord('open', ['o', 'p', 'en/lower-groupsign']),
    contractedWord('inside', ['in/lower-groupsign', 's', 'i', 'd', 'e']),
    contractedWord('find', ['f', 'in/lower-groupsign', 'd']),
  ],
  notAtStart: [
    contractedWord('rebel', ['r', 'e', 'b', 'e', 'l']),
    contractedWord('second', ['s', 'e', 'c', 'o', 'n', 'd']),
  ],
} as const;

/** Punctuation from the two punctuation lessons that shares its one cell with a lower groupsign ("dis" is the period). */
const EARLIER_PUNCTUATION = [
  PUNCTUATION.period,
  PUNCTUATION.comma,
  PUNCTUATION.question,
  PUNCTUATION.exclamation,
  PUNCTUATION.apostrophe,
  PUNCTUATION.openQuote,
  PUNCTUATION.closeQuote,
  PUNCTUATION.hyphen,
  PUNCTUATION.colon,
];
export const LOWER_GROUPSIGN_PUNCTUATION_TWINS: readonly (readonly [string, string])[] = [
  'be',
  'con',
  'dis',
  'en',
  'in',
].flatMap((t) => {
  const cells = describeCells(getContraction(t, 'lower-groupsign').cells);
  const p = EARLIER_PUNCTUATION.find((s) => s.cells.length === 1 && describeCells(s.cells) === cells);
  return p ? [[t, p.name] as const] : [];
});

/**
 * Reading Contracted Sentences shows sentences to read before the Sentence Decoder opens (it showed none: the
 * learner wrote three cells and waited on a locked game). Each is a Sentence Decoder sentence, so it is already
 * checked against liblouis, and each leans on a different family the course taught.
 */
const READING_SENTENCE_PRINTS = [
  'The child can go out.',
  'She was in the park.',
  'I shall bring the cake.',
  'Bread and cheese are for us.',
  'Was it enough for you?',
  'Dad will begin the concert.',
] as const;
export const READING_SENTENCES: readonly { sentence: ContractedWord; contractions: string[] }[] =
  READING_SENTENCE_PRINTS.map((print) => {
    const spec = CONTRACTED_SENTENCES.find((s) => s.print === print);
    if (!spec) throw new Error(`course-curriculum: "${print}" is not a Sentence Decoder sentence`);
    const { tokens, cells } = contractedSentence(spec);
    const contractions = [...new Set(tokens.filter((t) => t.kind === 'contraction').map((t) => t.print))];
    return {
      sentence: {
        word: print,
        pieces: tokens.filter((t) => t.print !== '').map((t) => ({ print: t.print, cells: t.cells })),
        cells,
      },
      contractions,
    };
  });

/** Quoted words in house style, commas and a closing mark inside the quotes: “begin,” “concert,” and “discover.” */
function quoted(words: readonly { word: string }[], end = ''): string {
  const q = words.map((w) => w.word);
  if (q.length === 1) return `“${q[0]}${end}”`;
  if (q.length === 2) return `“${q[0]}” and “${q[1]}${end}”`;
  return `${q
    .slice(0, -1)
    .map((w) => `“${w},”`)
    .join(' ')} and “${q[q.length - 1]}${end}”`;
}

/** A shortform as a lesson item: two to five cells, named cell by cell. */
function shortformItem(text: string): CharItem {
  const c = getShortform(text);
  return {
    print: c.text,
    cells: [...c.cells],
    cellNames: c.cells.map((_, i) => `${c.text} shortform, cell ${i + 1}`),
    note: c.usage,
    source: 'contraction',
    contractionKind: c.kind,
  };
}

/**
 * The reading words for the shortforms lesson, checked against liblouis g2: shortforms standing
 * alone, then longer words that rule 10.9.3 allows (friends, quickly, letters, goodness).
 */
export const SHORTFORM_WORDS: readonly ContractedWord[] = [
  contractedWord('about', ['about/shortform']),
  contractedWord('could', ['could/shortform']),
  contractedWord('said', ['said/shortform']),
  contractedWord('would', ['would/shortform']),
  contractedWord('children', ['children/shortform']),
  contractedWord('tomorrow', ['tomorrow/shortform']),
  contractedWord('because', ['because/shortform']),
  contractedWord('braille', ['braille/shortform']),
  contractedWord('friends', ['friend/shortform', 's']),
  contractedWord('quickly', ['quick/shortform', 'l', 'y']),
  contractedWord('letters', ['letter/shortform', 's']),
  contractedWord('goodness', ['good/shortform', 'ness/final-groupsign']),
];

/** A word where two signs could cover the same letters, and which one ICEB rule 10.10 picks. */
export interface PreferenceWord {
  word: ContractedWord;
  /** The rule under which the rulebook prints this word as an example. */
  rule: string;
  /** The sign the word uses. */
  wins: string;
  /** A sign that could also fit its print letters but is not used. */
  over: string;
}

const pref = (word: string, specs: string[], rule: string, wins: string, over: string): PreferenceWord => ({
  word: contractedWord(word, specs),
  rule,
  wins,
  over,
});

/**
 * The reading words for the Choosing Contractions lesson: every one printed as an example under ICEB 10.10
 * (Preference), in __tests__/fixtures/iceb-rulebook-examples.json ("lesson_examples"), verified verbatim
 * against the rulebook PDF and checked against liblouis g2.
 */
export const PREFERENCE_WORDS: readonly PreferenceWord[] = [
  pref('wither', ['with', 'er'], '10.10.2', 'with', 'th'),
  pref('meander', ['m', 'e', 'and', 'er'], '10.10.2', 'and', 'ea'),
  pref('dancer', ['d', 'ance/final-groupsign', 'r'], '10.10.2', 'ance', 'er'),
  pref('timer', ['time/initial-letter', 'r'], '10.10.2', 'time', 'er'),
  pref('thence', ['th/strong-groupsign', 'ence/final-groupsign'], '10.10.2', 'th', 'the'),
  pref('other', ['o', 'the', 'r'], '10.10.3', 'the', 'th'),
  pref('offer', ['of', 'f', 'er'], '10.10.3', 'of', 'ff'),
  pref('distance', ['dis/lower-groupsign', 't', 'ance/final-groupsign'], '10.10.4', 'dis', 'st'),
  pref('beach', ['b', 'ea/lower-groupsign', 'ch/strong-groupsign'], '10.10.4', 'ea', 'be'),
  pref('bear', ['b', 'e', 'ar'], '10.10.5', 'ar', 'ea'),
  pref('sting', ['st', 'ing'], '10.10.5', 'ing', 'in'),
  pref('toner', ['t', 'o', 'n', 'er'], '10.10.7', 'er', 'one'),
];
/**
 * A word from ICEB 10.11 (Bridging): how the rulebook writes it, and the tempting wrong spelling. In a compound
 * word a groupsign must not reach across the join (10.11.1); after a prefix or before a suffix it usually may
 * (10.11.5, 10.11.7), with the exceptions the rule lists. `mistake` is never shown as right: it is the wrong
 * answer the practice set always offers, so it is not in the oracle-checked inventory.
 */
export interface BridgeWord {
  word: ContractedWord;
  /** The same print, spelled the tempting wrong way. */
  mistake: ContractedWord;
  /** The ICEB rule the rulebook prints it under. */
  rule: string;
  note: string;
}

const bridge = (word: string, specs: string[], mistake: string[], rule: string, note: string): BridgeWord => ({
  word: contractedWord(word, specs),
  mistake: contractedWord(word, mistake),
  rule,
  note,
});

/**
 * The reading words for the Compound Words lesson: every one printed as an example under ICEB 10.11.1, 10.11.2
 * or 10.11.8 in __tests__/fixtures/iceb-rulebook-examples.json ("lesson_examples"), verified verbatim against
 * the rulebook PDF and checked against liblouis g2.
 */
export const COMPOUND_WORDS: readonly BridgeWord[] = [
  bridge(
    'carthorse',
    ['c', 'ar', 't', 'h', 'o', 'r', 's', 'e'],
    ['c', 'ar', 'th/strong-groupsign', 'o', 'r', 's', 'e'],
    '10.11.1',
    'cart + horse: t and h are in different words, so no “th.” “ar” is inside cart, so it stays.',
  ),
  bridge(
    'fathead',
    ['f', 'a', 't', 'h', 'ea', 'd'],
    ['f', 'a', 'th/strong-groupsign', 'ea', 'd'],
    '10.11.1',
    'fat + head: no “th” across the join. “ea” is inside head, so it stays.',
  ),
  bridge(
    'sweetheart',
    ['s', 'w', 'e', 'e', 't', 'h', 'e', 'ar', 't'],
    ['s', 'w', 'e', 'e', 'the', 'ar', 't'],
    '10.11.1',
    'sweet + heart: the letters t, h, e cross the join, so neither “the” nor “th.”',
  ),
  bridge(
    'pineapple',
    ['p', 'in/lower-groupsign', 'e', 'a', 'p', 'p', 'l', 'e'],
    ['p', 'in/lower-groupsign', 'ea', 'p', 'p', 'l', 'e'],
    '10.11.1',
    'pine + apple: e and a are in different words, so no “ea.” “in” is inside pine, so it stays.',
  ),
  bridge(
    'toenail',
    ['t', 'o', 'e', 'n', 'a', 'i', 'l'],
    ['t', 'o', 'en/lower-groupsign', 'a', 'i', 'l'],
    '10.11.1',
    'toe + nail: no “en” across the join, so every letter is spelled out.',
  ),
  bridge(
    'grasshopper',
    ['g', 'r', 'a', 's', 's', 'h', 'o', 'p', 'p', 'er'],
    ['g', 'r', 'a', 's', 'sh', 'o', 'p', 'p', 'er'],
    '10.11.1',
    'grass + hopper: no “sh” across the join. “er” is inside hopper.',
  ),
  bridge(
    'dumbbell',
    ['d', 'u', 'm', 'b', 'b', 'e', 'l', 'l'],
    ['d', 'u', 'm', 'bb', 'e', 'l', 'l'],
    '10.11.1',
    'dumb + bell: the two b’s are in different words, so no “bb.”',
  ),
  bridge(
    'tearoom',
    ['t', 'ea', 'r', 'o', 'o', 'm'],
    ['t', 'e', 'ar', 'o', 'o', 'm'],
    '10.11.1',
    'tea + room: “ar” would cross the join, so it is “ea” inside tea, then r.',
  ),
  bridge(
    'northeast',
    ['n', 'o', 'r', 'th/strong-groupsign', 'ea', 'st/strong-groupsign'],
    ['n', 'o', 'r', 'the', 'a', 'st/strong-groupsign'],
    '10.11.1',
    'north + east: “the” would cross the join, so it is “th,” then “ea” and “st” inside east.',
  ),
  bridge(
    'egghead',
    ['e', 'gg', 'h', 'ea', 'd'],
    ['e', 'g', 'g', 'h', 'ea', 'd'],
    '10.11.1',
    'egg + head: “gg” ends the first word, so it stays (rule 10.11.8). Only a sign across the join is dropped.',
  ),
  bridge(
    'seashore',
    ['s', 'ea', 'sh', 'o', 'r', 'e'],
    ['s', 'e', 'a', 'sh', 'o', 'r', 'e'],
    '10.11.8',
    'sea + shore: “ea” at the end of the first word is used (rule 10.11.8), and “sh” is inside shore.',
  ),
  bridge(
    'knighthood',
    ['k', 'n', 'i', 'gh', 't', 'h', 'o', 'o', 'd'],
    ['k', 'n', 'i', 'gh', 'th/strong-groupsign', 'o', 'o', 'd'],
    '10.11.2',
    'knight + hood: you hear the h, so no “th” (rule 10.11.2). “gh” is silent and inside knight, so it stays.',
  ),
];

/**
 * The reading words for the Prefixes and Suffixes lesson: every one printed as an example under ICEB 10.11.2
 * to 10.11.8 in __tests__/fixtures/iceb-rulebook-examples.json ("lesson_examples"), verified verbatim against
 * the rulebook PDF and checked against liblouis g2.
 */
export const AFFIX_WORDS: readonly BridgeWord[] = [
  bridge(
    'mistake',
    ['m', 'i', 'st/strong-groupsign', 'a', 'k', 'e'],
    ['m', 'i', 's', 't', 'a', 'k', 'e'],
    '10.11.5',
    'mis + take: a groupsign may join a prefix to the rest of the word, so “st” is used.',
  ),
  bridge(
    'reread',
    ['r', 'er', 'ea', 'd'],
    ['r', 'e', 'r', 'ea', 'd'],
    '10.11.5',
    're + read: “er” joins the prefix to read. Rule 10.11.5 names er, ed, en, of and st.',
  ),
  bridge(
    'derail',
    ['d', 'er', 'a', 'i', 'l'],
    ['d', 'e', 'r', 'a', 'i', 'l'],
    '10.11.5',
    'de + rail: “er” across the prefix again.',
  ),
  bridge(
    'readjust',
    ['r', 'e', 'a', 'd', 'j', 'u', 'st/strong-groupsign'],
    ['r', 'ea', 'd', 'j', 'u', 'st/strong-groupsign'],
    '10.11.4',
    're + adjust: the exception. “ea” never joins a prefix to the rest of the word.',
  ),
  bridge(
    'berate',
    ['be/lower-groupsign', 'r', 'a', 't', 'e'],
    ['b', 'er', 'a', 't', 'e'],
    '10.11.3',
    '“be” is the first syllable, so its sign wins (rule 10.11.3), not “er.”',
  ),
  bridge(
    'dishonest',
    ['dis/lower-groupsign', 'h', 'one/initial-letter', 'st/strong-groupsign'],
    ['d', 'i', 'sh', 'one/initial-letter', 'st/strong-groupsign'],
    '10.11.3',
    '“dis” is the first syllable, so its sign wins, not “sh.” Then h, the two-cell word “one,” and “st.”',
  ),
  bridge(
    'disease',
    ['dis/lower-groupsign', 'ea', 's', 'e'],
    ['dis/lower-groupsign', 'e', 'a', 's', 'e'],
    '10.11.6',
    'dis + ease: adding a prefix can make room for a sign the plain word lacks, here “ea” (rule 10.11.6).',
  ),
  bridge(
    'mishap',
    ['m', 'i', 's', 'h', 'a', 'p'],
    ['m', 'i', 'sh', 'a', 'p'],
    '10.11.2',
    'mis + hap: you hear the h, so no “sh” (rule 10.11.2).',
  ),
  bridge(
    'freedom',
    ['f', 'r', 'e', 'ed', 'o', 'm'],
    ['f', 'r', 'e', 'e', 'd', 'o', 'm'],
    '10.11.7',
    'free + dom: a groupsign may join a word to its suffix, so “ed” is used.',
  ),
  bridge(
    'likeable',
    ['l', 'i', 'k', 'ea', 'b', 'l', 'e'],
    ['l', 'i', 'k', 'e', 'a', 'b', 'l', 'e'],
    '10.11.7',
    'like + able: “ea” joins the word to its suffix.',
  ),
  bridge(
    'fruity',
    ['f', 'r', 'u', 'i', 't', 'y'],
    ['f', 'r', 'u', 'ity/final-groupsign'],
    '10.11.7',
    'fruit + y: the rulebook’s exception. The ending “ity” would hide the word fruit, so it is spelled out.',
  ),
  bridge(
    'stiffly',
    ['st/strong-groupsign', 'i', 'ff', 'l', 'y'],
    ['st/strong-groupsign', 'i', 'f', 'f', 'l', 'y'],
    '10.11.8',
    'stiff + ly: “ff” at the end of a word stays when a suffix is added (rule 10.11.8).',
  ),
];

const abbr = (print: string, specs: string[], mistake: string[], note: string): BridgeWord => ({
  word: contractedPhrase(print, specs),
  mistake: contractedPhrase(print, mistake),
  rule: '10.12.2',
  note,
});

/**
 * The reading examples for the Abbreviations lesson: every one printed under ICEB 10.12.2 in
 * __tests__/fixtures/iceb-rulebook-examples.json ("lesson_examples"), verified verbatim against the rulebook PDF
 * and checked against liblouis g2. Rule 10.12.1 (letters said one by one are not contracted, as in WHO) has its own
 * examples, SAID_AS_LETTERS, below.
 */
export const ABBREVIATIONS: readonly BridgeWord[] = [
  abbr(
    'FORTRAN',
    ['|capitalWord', '!for', '!=tran'],
    ['|capitalWord', '!=fortran'],
    'An acronym said as a word still uses contractions: “for” at the start is one cell.',
  ),
  abbr(
    'START',
    ['|capitalWord', '!st/strong-groupsign', '!ar', '!=t'],
    ['|capitalWord', '!=start'],
    'Said as a word, so “st” and “ar” are used, after the capitalised word indicator.',
  ),
  abbr(
    'ASEAN',
    ['|capitalWord', '!=as', '!ea', '!=n'],
    ['|capitalWord', '!=asean'],
    'Said as a word: “ea” is used inside it.',
  ),
  abbr('NOW', ['|capitalWord', '!=n', '!ow'], ['|capitalWord', '!=now'], '“ow” is used, as in the word now.'),
  abbr(
    'Inc.',
    ['^in/lower-groupsign', '=c.'],
    ['=Inc.'],
    'Short for Incorporated: “in” is used, then c and the period.',
  ),
  abbr('cont.', ['con', '=t.'], ['=cont.'], 'Short for continued: “con” at the start is used, as in the full word.'),
  abbr(
    'Gov. Gen.',
    ['=Gov. G', 'en', '=.'],
    ['=Gov. Gen.'],
    'Short for Governor General: “en” is used inside Gen., and each capital takes its own indicator.',
  ),
  abbr(
    'Can',
    ['^can'],
    ['=Can'],
    'Short for Canada. The letters spell the word “can,” so the wordsign is used: one cell.',
  ),
  abbr('It.', ['^it', '=.'], ['=It.'], 'Short for Italian. The letters spell “it,” so the wordsign is used.'),
  abbr(
    'CD',
    ['|g1', '|capitalWord', '!=cd'],
    ['|capitalWord', '!=cd'],
    'The letters cd on their own are the shortform for “could,” so the grade 1 indicator comes first (rule 5.7.2).',
  ),
  abbr(
    'ch. 7',
    ['=ch. 7'],
    ['ch/strong-groupsign', '=. 7'],
    'Short for chapter. With a space after the period, ch stands alone, where its sign would mean “child,” so c and h are spelled out.',
  ),
  abbr(
    'St.',
    ['=St.'],
    ['^st/strong-groupsign', '=.'],
    'Short for Street or Saint. On its own the “st” sign means “still,” so s and t are spelled out.',
  ),
];

const saidAsLetters = (print: string, specs: string[], mistake: string[], note: string): BridgeWord => ({
  word: contractedPhrase(print, specs),
  mistake: contractedPhrase(print, mistake),
  rule: '10.12.1',
  note,
});

/**
 * The rule 10.12.1 reading examples for the Abbreviations lesson: letters said one by one take no contraction. Every
 * one is printed under 10.12.1 in __tests__/fixtures/iceb-rulebook-examples.json ("lesson_examples"), verified
 * verbatim against the rulebook PDF. liblouis cannot know how an acronym is said, so it contracts each of them; the
 * site follows the rulebook, and each is a documented discrepancy in lib/braille/discrepancies.ts. The tempting wrong
 * answer is the contracted form, which is exactly what liblouis writes.
 */
export const SAID_AS_LETTERS: readonly BridgeWord[] = [
  saidAsLetters(
    'WHO',
    ['|capitalWord', '!=who'],
    ['|capitalWord', '!wh', '!=o'],
    'Said W-H-O, letter by letter (the World Health Organization): no “wh” sign.',
  ),
  saidAsLetters(
    'US',
    ['|capitalWord', '!=us'],
    ['|capitalWord', '!us'],
    'Said U-S (the United States). Written u, s: the one-cell wordsign would say the word “us.”',
  ),
  saidAsLetters(
    'OED',
    ['|capitalWord', '!=oed'],
    ['|capitalWord', '!=o', '!ed'],
    'Said O-E-D (the Oxford English Dictionary): no “ed” sign for the E and D.',
  ),
  saidAsLetters(
    'POW',
    ['|capitalWord', '!=pow'],
    ['|capitalWord', '!=p', '!ow'],
    'Said P-O-W (prisoner of war): no “ow” sign.',
  ),
  saidAsLetters(
    'EST',
    ['|capitalWord', '!=est'],
    ['|capitalWord', '!=e', '!st/strong-groupsign'],
    'Said E-S-T (Eastern Standard Time): no “st” sign.',
  ),
  saidAsLetters(
    'DAR',
    ['|capitalWord', '!=dar'],
    ['|capitalWord', '!=d', '!ar'],
    'Said D-A-R (the Daughters of the American Revolution): no “ar” sign.',
  ),
];

/** Everything the Abbreviations lesson reads and its Sprint set drills: rule 10.12.2, then rule 10.12.1. */
export const ABBREVIATION_EXAMPLES: readonly BridgeWord[] = [...ABBREVIATIONS, ...SAID_AS_LETTERS];

const spelled = (print: string, specs: string[], mistake: string[], rule: string, note: string): BridgeWord => ({
  word: contractedPhrase(print, specs),
  mistake: contractedPhrase(print, mistake),
  rule,
  note,
});

/**
 * Spelled letters written the long way, a grade 1 symbol indicator before each lone letter (not a, i or o):
 * the tempting wrong answer for a spelled word, and what liblouis writes. Rule 5.9.1 asks for the fewest
 * indicators and cells, so the rulebook uses one grade 1 word indicator instead. "s-p-e-l-l" gives
 * ["|g1", "=s-", "|g1", "=p-", ...]; a part longer than one letter is written as it is.
 */
function eachLetter(text: string): string[] {
  const parts = text.split('-');
  return parts.flatMap((part, i) => {
    const written = `=${part}${i < parts.length - 1 ? '-' : ''}`;
    const letter = part.replace(/[.!?]$/, '');
    const lone = /^[a-z]$/i.test(letter) && !'aio'.includes(letter.toLowerCase());
    return lone ? ['|g1', written] : [written];
  });
}

/**
 * The reading examples for the Spelling It Out lesson (ICEB 5.3 to 5.5, 5.7.1, 5.9.1 and 10.12.15): every one
 * printed in the rulebook, in __tests__/fixtures/iceb-rulebook-examples.json ("lesson_examples"), verified verbatim
 * against the rulebook PDF. liblouis puts a grade 1 symbol indicator before each spelled letter instead of the
 * rulebook's word and passage indicators, so every example but "p-p-please" is a documented discrepancy in
 * lib/braille/discrepancies.ts, and the site follows the rulebook.
 */
export const SPELLED_WORDS: readonly BridgeWord[] = [
  spelled(
    's-p-e-l-l-i-n-g',
    ['|grade1Word', '=s-p-e-l-l-i-n-g'],
    eachLetter('s-p-e-l-l-i-n-g'),
    '5.7.1',
    'One grade 1 word indicator at the start covers every letter, up to the space.',
  ),
  spelled(
    'c-h-e-e-s-e',
    ['|grade1Word', '=c-h-e-e-s-e'],
    eachLetter('c-h-e-e-s-e'),
    '5.9.1',
    'On its own, c would read as “can” and h as “have.” One word indicator does the work of six symbol indicators.',
  ),
  spelled(
    'w-i-n-d-o-w',
    ['|grade1Word', '=w-i-n-d-o-w'],
    eachLetter('w-i-n-d-o-w'),
    '10.12.15',
    'A spelled word follows print: every hyphen stays, and the word indicator goes once, at the start.',
  ),
  spelled(
    'Take the dog for a w-a-l-k.',
    ['=Take ', 'the', '= dog ', 'for', '= a ', '|grade1Word', '=w-a-l-k.'],
    ['=Take ', 'the', '= dog ', 'for', '= a ', ...eachLetter('w-a-l-k.')],
    '10.12.15',
    'The sentence keeps its contractions, “the” and “for.” Grade 1 starts only where the spelling starts.',
  ),
  spelled(
    'I spell it u-n-t-i-d-y.',
    ['=I spell ', 'it', '= ', '|grade1Word', '=u-n-t-i-d-y.'],
    ['=I spell ', 'it', '= ', ...eachLetter('u-n-t-i-d-y.')],
    '5.3.2',
    '“it” is still its one-cell wordsign. The word indicator comes just before the spelled letters.',
  ),
  spelled(
    'M-a-c-L-e-a-n',
    ['|grade1Word', '=M-a-c-L-e-a-n'],
    eachLetter('M-a-c-L-e-a-n'),
    '10.12.15',
    'Capitals follow print. The grade 1 word indicator comes first, before the first capital (rule 5.8.1).',
  ),
  spelled(
    'U-N-I-T-E-D',
    ['|grade1Word', '=U-N-I-T-E-D'],
    eachLetter('U-N-I-T-E-D'),
    '10.12.15',
    'Each capital letter has its own capital indicator, and the word indicator still goes once, at the start.',
  ),
  spelled(
    'd-d-d-don’t',
    ['|grade1Word', '=d-d-d-don’t'],
    eachLetter('d-d-d-don’t'),
    '5.9.1',
    'A stammer: three lone d’s. One word indicator before the first covers them all.',
  ),
  spelled(
    'about-f-f-f-face',
    ['about/shortform', '=-', '|grade1Word', '=f-f-f-face'],
    ['about/shortform', '=-', ...eachLetter('f-f-f-face')],
    '5.9.1',
    '“about” keeps its shortform. The word indicator goes where the spelled letters start, partway through the word.',
  ),
  spelled(
    'p-p-please',
    ['|g1', '=p-', '|g1', '=p-p', 'l', 'ea', '=se'],
    ['|grade1Word', '=p-p-please'],
    '5.9.1',
    'Only two lone letters: two symbol indicators take fewer cells than a word indicator, and “please” keeps its “ea” sign.',
  ),
  spelled(
    'p-p-p-p-p-p-p-perishing',
    ['|grade1Word', '=p-p-p-p-p-p-p-', '|grade1Terminator', '=p', 'er', '=i', 'sh', 'ing'],
    [...eachLetter('p-p-p-p-p-p-p'), '=-p', 'er', '=i', 'sh', 'ing'],
    '5.5.2',
    'The grade 1 terminator ends grade 1 partway through the word, so “perishing” gets its contractions back: er, sh, ing.',
  ),
  spelled(
    'He spelt H-o C-h-i M-i-n-h City.',
    ['=He spelt ', '|grade1Passage', '=H-o C-h-i M-i-n-h', '|grade1Terminator', '= C', 'ity/final-groupsign', '=.'],
    [
      '=He spelt ',
      ...eachLetter('H-o'),
      '= ',
      ...eachLetter('C-h-i'),
      '= ',
      ...eachLetter('M-i-n-h'),
      '= C',
      'ity/final-groupsign',
      '=.',
    ],
    '5.4.2',
    'Three spelled words in a row: the passage indicator opens grade 1 and the terminator closes it. “City” is contracted again.',
  ),
];

const measureExample = (print: string, specs: string[], mistake: string[], rule: string, note: string): BridgeWord => ({
  word: contractedPhrase(print, specs),
  mistake: contractedPhrase(print, mistake),
  rule,
  note,
});

/**
 * The reading examples for the Degrees, Feet and Inches lesson (ICEB 3.11.1 and 3.15.1): every one printed in the
 * rulebook, in __tests__/fixtures/iceb-rulebook-examples.json ("lesson_examples"), verified verbatim against the
 * rulebook PDF. liblouis agrees with the rulebook on every one. Each mistake is the slip the rule guards against: a
 * number run on past a sign, a quotation mark or apostrophe for a prime, or a missing or extra grade 1 indicator.
 * No mistake is another example's right braille.
 */
export const MEASURE_EXAMPLES: readonly BridgeWord[] = [
  measureExample(
    '60 °',
    ['=60 °'],
    ['=60', '|degree: °'],
    '3.11.1',
    'Print puts a space before the degree sign, so braille does too. Follow print.',
  ),
  measureExample(
    '21°C',
    ['=21°C'],
    ['=21°', '|g1', '=C'],
    '3.11.1',
    'The degree sign right after the number, then capital C. The C is part of the same word, so it needs no grade 1 indicator.',
  ),
  measureExample(
    '70° F',
    ['=70° ', '|g1', '=F'],
    ['=70° F'],
    '3.11.1',
    'Here the F stands alone, where it could be read as the word “from,” so it takes the grade 1 indicator.',
  ),
  measureExample(
    '°C',
    ['=°C'],
    ['=°', '|g1', '=C'],
    '3.11.1',
    'The degree sign with no number, as in the name of the scale.',
  ),
  measureExample(
    '250°, 350°, or 450°?',
    ['=250°, 350°, or 450°?'],
    ['=250°, ', '#350', '=°, or ', '#450', '=°?'],
    '3.11.1',
    'Every number starts with its own numeric indicator. The degree sign ends each one.',
  ),
  measureExample(
    '33°51′35.9″S',
    ['=33°51′35.9″S'],
    ['=33°', '#51', '|prime', '#35', '|period', '#9', '|doublePrime', '=S'],
    '3.11.1',
    'Degrees, minutes and seconds of latitude. After the degree sign and after the prime, the next number needs a new numeric indicator.',
  ),
  measureExample('6′', ['=6′'], ['=6', '|apostrophe:′'], '3.15.1', 'Six feet: the prime, not an apostrophe.'),
  measureExample(
    '9″',
    ['=9″'],
    ['=9', '|closeQuote:″'],
    '3.15.1',
    'Nine inches: the double prime is the prime twice, not a closing quotation mark.',
  ),
  measureExample(
    '5′10″',
    ['=5′10″'],
    ['=5′', '#10', '=″'],
    '3.15.1',
    'Five feet ten inches. The prime ends the 5, so 10 starts with its own numeric indicator.',
  ),
  measureExample(
    'X″ long',
    ['=X″ l', 'ong/final-groupsign'],
    ['=X″ long'],
    '3.15.1',
    'A letter can stand for the number of inches. “long” keeps its “ong” contraction.',
  ),
];

const numberExample = (print: string, specs: string[], mistake: string[], rule: string, note: string): BridgeWord => ({
  word: contractedPhrase(print, specs),
  mistake: contractedPhrase(print, mistake),
  rule,
  note,
});

/**
 * The reading examples for the Dates, Times and Fractions lesson (ICEB 6.6.1, 6.7.1, 11.3.2 and 11.3.3): every one
 * printed in the rulebook, in __tests__/fixtures/iceb-rulebook-examples.json ("lesson_examples"), verified verbatim
 * against the rulebook PDF. liblouis cannot tell that "3 245 000" is one number, so it starts a new number after each
 * space where the rulebook uses the numeric space: those four are documented discrepancies in
 * lib/braille/discrepancies.ts, and the site follows the rulebook. Each mistake is the slip the rule guards against
 * (for those four, what liblouis writes). No mistake is another example's right braille.
 */
export const NUMBER_EXAMPLES: readonly BridgeWord[] = [
  numberExample(
    'population: 3 245 000',
    ['=popula', 'tion/final-groupsign', '=: 3', '|numericSpace: ', '#245', '|numericSpace: ', '#000'],
    ['=popula', 'tion/final-groupsign', '=: 3 245 000'],
    '6.6.1',
    'One number with spaces in it: each space is a numeric space, and the number never stops.',
  ),
  numberExample(
    'phone: (61) 3 1234 5678',
    ['=ph', 'one/initial-letter', '=: (61) 3', '|numericSpace: ', '#1234', '|numericSpace: ', '#5678'],
    ['=ph', 'one/initial-letter', '=: (61) 3 1234 5678'],
    '6.6.1',
    'A phone number is one number. The bracketed code is separate; the spaces after it are numeric spaces.',
  ),
  numberExample(
    'date: 1947 08 31',
    ['=date: 1947', '|numericSpace: ', '#08', '|numericSpace: ', '#31'],
    ['=date: 1947 08 31'],
    '6.6.1',
    'Year, month and day written with spaces, as one number.',
  ),
  numberExample(
    'time: 16 00',
    ['time/initial-letter', '=: 16', '|numericSpace: ', '#00'],
    ['time/initial-letter', '=: 16 00'],
    '6.6.1',
    'A 24-hour time with a space: one numeric indicator, then a numeric space.',
  ),
  numberExample(
    '10:30 a.m.',
    ['=10:30 a.m.'],
    ['=10:', '#30', '= a.m.'],
    '6.7.1',
    'Follow print. The colon ends the number, so 30 needs its own numeric indicator.',
  ),
  numberExample(
    '10.30 am',
    ['=10.30 am'],
    ['=10.', '=30', '= am'],
    '6.7.1',
    'The same time with a period: a period keeps the number going, so 30 needs no new indicator.',
  ),
  numberExample(
    "1960's",
    ['=1960', "|apostrophe:'", '=s'],
    ['=1960', "|closeSingleQuote:'", '=s'],
    '6.7.1',
    'The apostrophe ends the number, and the s after it is a plain letter.',
  ),
  numberExample(
    "'70s and '80s",
    ["|apostrophe:'", '=70s ', 'and', '= ', "|apostrophe:'", '=80s'],
    ["|closeSingleQuote:'", '=70s ', 'and', '= ', "|closeSingleQuote:'", '=80s'],
    '6.7.1',
    'An apostrophe for the missing century, then the numeric indicator. “and” keeps its one-cell sign.',
  ),
  numberExample(
    '2d',
    ['=2d'],
    ['=2', '=d'],
    '6.7.1',
    'An old way of writing 2nd. d right after a digit needs the grade 1 indicator, or it would read as 24.',
  ),
  numberExample(
    '(416) 486-2500',
    ['=(416) 486-2500'],
    ['=(416) 486-', '#2500'],
    '6.7.1',
    'A phone number with a hyphen: the hyphen ends the number, so 2500 starts with a new numeric indicator.',
  ),
  numberExample(
    '2½ cups of sugar',
    ['=2', '|numeric', '#1:', '|fractionLine:½', '#2:', '= cups ', 'of', '= sug', 'ar'],
    ['=2', '#1:', '|fractionLine:½', '#2:', '= cups ', 'of', '= sug', 'ar'],
    '11.3.2',
    'A mixed number is two numbers side by side: 2, then the fraction with its own numeric indicator.',
  ),
  numberExample(
    '3/8 of the class are girls.',
    ['=3/8 ', 'of', '= ', 'the', '= class ', 'ar', '=e girls.'],
    ['=3', '|fractionLine:/', '#8', '= ', 'of', '= ', 'the', '= class ', 'ar', '=e girls.'],
    '11.3.3',
    'Print uses a slash here, so braille does too, and 8 gets its own numeric indicator. The fraction line is only for a fraction printed one number above the other.',
  ),
];

const quoteExample = (print: string, specs: string[], mistake: string[], rule: string, note: string): BridgeWord => ({
  word: contractedPhrase(print, specs),
  mistake: contractedPhrase(print, mistake),
  rule,
  note,
});

/**
 * The reading examples for the Quotes and Apostrophes lesson (ICEB 7.6.1 to 7.6.3, 7.6.5 and 7.6.6): every one
 * printed in the rulebook, in __tests__/fixtures/iceb-rulebook-examples.json ("lesson_examples"), verified verbatim
 * against the rulebook PDF. liblouis writes an apostrophe for the straight single quotes of 'Hamlet' and a closing
 * single quote for the apostrophes of ’n’ and ’Tis, so those three are documented discrepancies in
 * lib/braille/discrepancies.ts and the site follows the rulebook. Each mistake is the other mark: single for double
 * quotes, the opening mark again where a quote closes, an apostrophe for a closing single quote and back, or (for
 * those three) what liblouis writes. No mistake is another example's right braille.
 */
export const QUOTE_EXAMPLES: readonly BridgeWord[] = [
  quoteExample(
    '“Why is that?” he asked.',
    ['|openQuote', '^wh', '=y is ', 'that', '|question', '|closeQuote', '= he ask', 'ed', '=.'],
    ['|openQuote', '^wh', '=y is ', 'that', '|question', '|openQuote:”', '= he ask', 'ed', '=.'],
    '7.6.1',
    'Double quotes are one cell each. The question mark just before the closing quote is the same cell as the opening quote.',
  ),
  quoteExample(
    '“yes”es and “no”s',
    ['|openQuote', '=yes', '|closeQuote', '=es ', 'and', '= ', '|openQuote', '=no', '|closeQuote', '=s'],
    [
      '|openSingleQuote:“',
      '=yes',
      '|closeSingleQuote:”',
      '=es ',
      'and',
      '= ',
      '|openSingleQuote:“',
      '=no',
      '|closeSingleQuote:”',
      '=s',
    ],
    '7.6.1',
    'A closing quote can sit inside a word: here “es” and “s” come straight after it.',
  ),
  quoteExample(
    '‘Why is that?’ he asked.',
    ['|openSingleQuote', '^wh', '=y is ', 'that', '|question', '|closeSingleQuote', '= he ask', 'ed', '=.'],
    ['|openSingleQuote', '^wh', '=y is ', 'that', '|question', '|apostrophe', '= he ask', 'ed', '=.'],
    '7.6.2',
    'The same sentence in single quotes. Each single quote is two cells: one cell first, then the double quote’s cell.',
  ),
  quoteExample(
    "the play 'Hamlet'",
    ['the', '= play ', "|openSingleQuote:'", '=Hamlet', "|closeSingleQuote:'"],
    ['the', '= play ', "|apostrophe:'", '=Hamlet', "|apostrophe:'"],
    '7.6.2',
    'Straight marks around a title are single quotes, not apostrophes: they open and close the title.',
  ),
  quoteExample(
    'mother-‘in-law’',
    ['mother/initial-letter', '=-', '|openSingleQuote', 'in/lower-groupsign', '=-law', '|closeSingleQuote'],
    ['mother/initial-letter', '=-', '|openSingleQuote', 'in/lower-groupsign', '=-law', '|apostrophe'],
    '7.6.2',
    'The quote opens after the hyphen. The mark at the end closes it, so it is a single quote, not an apostrophe.',
  ),
  quoteExample(
    'She said, “Read ‘Peter Rabbit’ again.”',
    [
      '^sh',
      '=e ',
      'said/shortform',
      '=, ',
      '|openQuote',
      '=R',
      'ea/lower-groupsign',
      '=d ',
      '|openSingleQuote',
      '=Pet',
      'er',
      '= ',
      '=Ra',
      'bb/lower-groupsign',
      '=it',
      '|closeSingleQuote',
      '= ',
      'again/shortform',
      '=.',
      '|closeQuote',
    ],
    [
      '^sh',
      '=e ',
      'said/shortform',
      '=, ',
      '|openSingleQuote:“',
      '=R',
      'ea/lower-groupsign',
      '=d ',
      '|openQuote:‘',
      '=Pet',
      'er',
      '= ',
      '=Ra',
      'bb/lower-groupsign',
      '=it',
      '|closeQuote:’',
      '= ',
      'again/shortform',
      '=.',
      '|closeSingleQuote:”',
    ],
    '7.6.3',
    'A quote inside a quote: follow print. Double quotes outside, single quotes for the title inside.',
  ),
  quoteExample(
    '"Bah," said Scrooge. "Humbug!"',
    [
      '|openQuote:"',
      '=Bah,',
      '|closeQuote:"',
      '= ',
      'said/shortform',
      '= Scrooge. ',
      '|openQuote:"',
      '=Humbug!',
      '|closeQuote:"',
    ],
    [
      '|openQuote:"',
      '=Bah,',
      '|openQuote:"',
      '= ',
      'said/shortform',
      '= Scrooge. ',
      '|openQuote:"',
      '=Humbug!',
      '|openQuote:"',
    ],
    '7.6.5',
    'Straight quotes look the same at both ends in print. In braille they still open and close with different cells.',
  ),
  quoteExample(
    'Jones’',
    ['=J', 'one/initial-letter', '=s', '|apostrophe'],
    ['=J', 'one/initial-letter', '=s', '|closeSingleQuote'],
    '7.6.6',
    'An apostrophe that shows belonging is one cell, even at the end of a word, where a closing single quote would be two.',
  ),
  quoteExample(
    "the '90s",
    ['the', '= ', "|apostrophe:'", '=90s'],
    ['the', '= ', "|closeSingleQuote:'", '=90s'],
    '7.6.6',
    'The apostrophe stands for the missing 19, so it comes before the numeric indicator.',
  ),
  quoteExample(
    'rock ’n’ roll',
    ['=rock ', '|apostrophe', '|g1', '=n', '|apostrophe', '= roll'],
    ['=rock ', '|closeSingleQuote', '=n', '|closeSingleQuote', '= roll'],
    '7.6.6',
    'Both marks are apostrophes: letters are left out on each side of n. The lone n takes a grade 1 indicator.',
  ),
  quoteExample(
    '“’Tis late.”',
    ['|openQuote', '|apostrophe', '=Tis late.', '|closeQuote'],
    ['|openQuote', '|closeSingleQuote', '=Tis late.', '|closeQuote'],
    '7.6.6',
    '’Tis is short for “it is.” The mark after the opening quote stands for the missing i, so it is an apostrophe.',
  ),
  quoteExample(
    "It's done.",
    ['^it', "|apostrophe:'", '=s ', '=d', 'one/initial-letter', '=.'],
    ['^it', "|closeSingleQuote:'", '=s ', '=d', 'one/initial-letter', '=.'],
    '7.6.6',
    '“It” is its one-cell wordsign, then the apostrophe and s. “Done” uses the sign for “one.”',
  ),
];

/** A letter on its own, as contracted braille writes it: the grade 1 indicator, then the letter (ICEB 5.7.1). */
export function letterOnItsOwn(l: string): Cell[] {
  const cells: Cell[] = [...INDICATORS.grade1Symbol.cells];
  if (l !== l.toLowerCase()) cells.push(...INDICATORS.capitalLetter.cells);
  return [...cells, LETTER_CELLS[l.toLowerCase()]];
}

/** The letters a lone letter must be guarded for: every letter that is also an alphabetic wordsign. */
export const WORDSIGN_LETTERS: readonly string[] = ALPHABETIC_WORDSIGNS.map(([, l]) => l);

export interface Grade1Example {
  phrase: ContractedWord;
  /** The ICEB rule the rulebook prints it under. */
  rule: string;
  note: string;
}

/** Examples printed under ICEB 5.2.1, 5.7.1 and 5.7.2 (rulebook fixture), with what each one shows. */
export const GRADE1_EXAMPLES: readonly Grade1Example[] = [
  {
    phrase: contractedPhrase('the vowels are: a, e, i, o and u', [
      'the',
      '= v',
      'ow',
      '=els ',
      'ar',
      '=e: a, ',
      '|g1',
      '=e, i, o ',
      'and',
      '= ',
      '|g1',
      '=u',
    ]),
    rule: '5.2.1',
    note: 'a, i and o need no indicator: on their own they have no contraction meaning. e and u do, so each takes the grade 1 indicator.',
  },
  {
    phrase: contractedPhrase('Mrs X and Mr O', ['=Mrs ', '|g1', '=X ', 'and', '= Mr O']),
    rule: '5.2.1',
    note: 'X on its own would read as “it,” so it takes the grade 1 indicator, before the capital indicator. O needs none.',
  },
  {
    phrase: contractedPhrase('J. S. Bach', ['|g1', '=J. ', '|g1', '=S. Ba', 'ch']),
    rule: '5.2.1',
    note: 'J would read as “just” and S as “so,” so each takes the grade 1 indicator. “Bach” uses “ch.”',
  },
  {
    phrase: contractedPhrase('b-1', ['|g1', '=b-1']),
    rule: '5.7.1',
    note: 'A hyphen does not join b to the number: b stands alone, and without the indicator it reads as “but.”',
  },
  {
    phrase: contractedPhrase('B-team', ['|g1', '=B-t', 'ea', '=m']),
    rule: '5.7.1',
    note: 'B stands alone before the hyphen. The grade 1 indicator comes first, then the capital indicator.',
  },
  {
    phrase: contractedPhrase('p. 7', ['|g1', '=p. 7']),
    rule: '5.7.1',
    note: 'p before a period and a space stands alone, so it takes the indicator. On its own it reads as “people.”',
  },
  {
    phrase: contractedPhrase('p7', ['=p7']),
    rule: '5.7.1',
    note: 'Here p touches the 7, so it is not standing alone and needs no indicator.',
  },
  {
    phrase: contractedPhrase("p's and q's.", ['|g1', "=p's ", 'and', '= ', '|g1', "=q's."]),
    rule: '5.7.1',
    note: 'An apostrophe and s do not stop a letter standing alone, so p and q each take the grade 1 indicator.',
  },
  {
    phrase: contractedPhrase("the people's right", ['the', '= ', 'people', "='s ", 'right/initial-letter']),
    rule: '5.7.1',
    note: 'Here the cell is the word “people,” so there is no indicator. “right” is a two-cell word.',
  },
  {
    phrase: contractedPhrase('What have you d…', ['^wh', '=at ', 'have', '= ', 'you', '= ', '|g1', '=d…']),
    rule: '5.7.1',
    note: 'A cut-off d still stands alone. Without the indicator it would read as “do.”',
  },
  {
    phrase: contractedPhrase('al dente', ['|g1', '=al d', 'en', '=te']),
    rule: '5.7.2',
    note: 'Without the indicator, the letters al would read as the shortform for “also.”',
  },
  {
    phrase: contractedPhrase('Use the ALT key.', ['=Use ', 'the', '= ', '|g1', '=ALT key.']),
    rule: '5.7.2',
    note: 'The letters ALT would read as the shortform for “altogether,” so the grade 1 indicator comes first.',
  },
];

export interface TypeformExample {
  phrase: ContractedWord;
  /** Which print characters are in italic, bold or underline. */
  emphasis: Emphasis[];
  /** The ICEB rule the rulebook prints it under. */
  rule: string;
  note: string;
}

const it = (start: number, end: number): Emphasis => ({ start, end, typeform: 'italic' });
const bd = (start: number, end: number): Emphasis => ({ start, end, typeform: 'bold' });
const ul = (start: number, end: number): Emphasis => ({ start, end, typeform: 'underline' });

/** Examples printed under ICEB 9.2 to 9.4 (rulebook fixture), with the print emphasis each one shows. */
export const TYPEFORM_EXAMPLES: readonly TypeformExample[] = [
  {
    phrase: contractedPhrase('pneumonia', ['|italicSymbol', '=pneumonia']),
    emphasis: [it(0, 1)],
    rule: '9.2.1',
    note: 'Only the p is in italics. The italic symbol indicator covers just the next letter.',
  },
  {
    phrase: contractedPhrase('bright blue ball', [
      '|boldSymbol',
      '=b',
      'right/initial-letter',
      '= ',
      '|boldSymbol',
      '=blue ',
      '|boldSymbol',
      '=ball',
    ]),
    emphasis: [bd(0, 1), bd(7, 8), bd(12, 13)],
    rule: '9.2.1',
    note: 'Each first b is bold, so each one gets its own boldface symbol indicator.',
  },
  {
    phrase: contractedPhrase('I have enough knowledge.', [
      '|underlineSymbol',
      '=I ',
      '|underlineSymbol',
      'have',
      '= ',
      '|underlineSymbol',
      'enough',
      '= ',
      '|underlineSymbol',
      'knowledge',
      '|period',
    ]),
    emphasis: [ul(0, 1), ul(2, 3), ul(7, 8), ul(14, 15)],
    rule: '9.2.2',
    note: 'The first letter of each word is underlined. Before a wordsign, the symbol indicator still covers only that first letter.',
  },
  {
    phrase: contractedPhrase('She was right.', [
      '^sh',
      '=e ',
      '|boldWord',
      'was',
      '= ',
      'right/initial-letter',
      '|period',
    ]),
    emphasis: [bd(4, 7)],
    rule: '9.3.2',
    note: '“was” is bold. The boldface word indicator covers the word up to the next space.',
  },
  {
    phrase: contractedPhrase('Who is for the people?', [
      '^wh',
      '=o is ',
      '|underlineWord',
      'for',
      '= ',
      'the',
      '= ',
      'people',
      '|question',
    ]),
    emphasis: [ul(7, 10)],
    rule: '9.3.2',
    note: '“for” is underlined. A word indicator works before a contraction too.',
  },
  {
    phrase: contractedPhrase('R.S.V.P.', ['|italicWord', '=R.S.V.P.']),
    emphasis: [it(0, 8)],
    rule: '9.3.2',
    note: 'All of it is in italics. Periods do not end a word indicator: only a space does.',
  },
  {
    phrase: contractedPhrase('briefly', ['=brief', '|italicWord', '=ly']),
    emphasis: [it(5, 7)],
    rule: '9.3.2',
    note: 'Only “ly” is in italics. A word indicator inside a word covers the rest of that word.',
  },
  {
    phrase: contractedPhrase('daytime', ['day/initial-letter', '|underlineWord', 'time/initial-letter']),
    emphasis: [ul(3, 7)],
    rule: '9.3.2',
    note: '“time” is underlined, so the word indicator comes after the two-cell word “day.”',
  },
  {
    phrase: contractedPhrase('textbook', ['|boldWord', '=text', '|boldTerminator', '=book']),
    emphasis: [bd(0, 4)],
    rule: '9.4.4',
    note: '“text” is bold and “book” is not: the boldface terminator ends the bold inside the word.',
  },
  {
    phrase: contractedPhrase('and/or', ['|underlineWord', 'and', '|underlineTerminator', '=/or']),
    emphasis: [ul(0, 3)],
    rule: '9.4.4',
    note: 'Only “and” is underlined, so the underlined terminator comes before the slash.',
  },
  {
    phrase: contractedPhrase("the Globe's business section", [
      'the',
      '= ',
      '|italicWord',
      '=Globe',
      '|italicTerminator',
      "='s busi",
      'ness/final-groupsign',
      '= sec',
      'tion/final-groupsign',
    ]),
    emphasis: [it(4, 9)],
    rule: '9.4.4',
    note: '“Globe” is in italics but the apostrophe and s are not, so the italic terminator comes before them.',
  },
  {
    phrase: contractedPhrase('Click the Up One Level button.', [
      '=Click ',
      'the',
      '= ',
      '|boldPassage',
      '=Up ',
      '^one/initial-letter',
      '= Level',
      '|boldTerminator',
      '= button',
      '|period',
    ]),
    emphasis: [bd(10, 22)],
    rule: '9.4.4',
    note: '“Up One Level” is three bold words, a passage: the boldface passage indicator starts it and the boldface terminator ends it.',
  },
];

/** A word the rulebook divides between two braille lines (ICEB 10.13), with the rule its division follows. */
export interface DividedWord {
  /** The word as print shows it, undivided. */
  word: ContractedWord;
  /** Its two braille lines; the first ends with the hyphen. */
  lines: readonly [ContractedWord, ContractedWord];
  rule: string;
  note: string;
}

const divided = (
  word: string,
  [first, firstSpecs]: [string, string[]],
  [second, secondSpecs]: [string, string[]],
  rule: string,
  note: string,
): DividedWord => {
  const lines = [contractedPhrase(first, firstSpecs), contractedPhrase(second, secondSpecs)] as const;
  if (first.replace(/-$/, '') + second !== word) throw new Error(`divided: "${first}" + "${second}" is not "${word}"`);
  return {
    word: { word, pieces: [...lines[0].pieces, ...lines[1].pieces], cells: [...lines[0].cells, ...lines[1].cells] },
    lines,
    rule,
    note: P(note),
  };
};

/**
 * The reading examples for the Words Split Across Lines lesson (ICEB 10.13): every one printed in the rulebook, in
 * __tests__/fixtures/iceb-rulebook-examples.json ("lesson_examples", the line break written as one space), verified
 * verbatim against the rulebook PDF. liblouis translates each line as a word of its own; where that gives a
 * wordsign or shortform the rule forbids across a line break, the line is a documented discrepancy.
 */
export const DIVIDED_WORDS: readonly DividedWord[] = [
  divided(
    'anteroom',
    ['ante-', ['=ante-']],
    ['room', ['=room']],
    '10.13.1',
    'Divide between syllables, ante and room, even though that loses the “er” groupsign.',
  ),
  divided(
    'Catherine',
    ['Cath-', ['=Ca', 'th/strong-groupsign', '=-']],
    ['erine', ['er/strong-groupsign', 'in/lower-groupsign', '=e']],
    '10.13.1',
    'Divided between syllables. Undivided, the word would use the “the” contraction, which the break splits.',
  ),
  divided(
    'whichever',
    ['which-', ['wh/strong-groupsign', '=i', 'ch/strong-groupsign', '=-']],
    ['ever', ['ever/initial-letter']],
    '10.13.3',
    'Not the wordsign for “which”: “which” is part of one word, so it is spelled with the “wh” and “ch” groupsigns.',
  ),
  divided(
    'outcome',
    ['out-', ['ou/strong-groupsign', '=t-']],
    ['come', ['=come']],
    '10.13.3',
    'Not the wordsign for “out”: the “ou” groupsign, then t.',
  ),
  divided(
    'meningitis',
    ['men-', ['=m', 'en/lower-groupsign', '=-']],
    ['ingitis', ['in/lower-groupsign', '=gitis']],
    '10.13.4',
    'A line never starts with the “ing” groupsign: “in,” then g.',
  ),
  divided(
    'enjoy',
    ['en-', ['=en-']],
    ['joy', ['=joy']],
    '10.13.5',
    'The “en” groupsign and the hyphen would be only lower dots, with no upper dot in the sequence, so e and n are written out.',
  ),
  divided(
    'disinherit',
    ['disin-', ['dis/lower-groupsign', '=in-']],
    ['herit', ['=h', 'er/strong-groupsign', '=it']],
    '10.13.5',
    '“dis,” “in” and the hyphen would be only lower dots, so the last lower groupsign, “in,” is spelled i, n.',
  ),
  divided(
    'bacon',
    ['ba-', ['=ba-']],
    ['con', ['=con']],
    '10.13.9',
    'A line never starts with the “con” groupsign: c, o, n.',
  ),
  divided(
    'peanut',
    ['pea-', ['=pea-']],
    ['nut', ['=nut']],
    '10.13.10',
    'No “ea” groupsign right before the hyphen: e, a.',
  ),
  divided(
    'carefully',
    ['care-', ['=c', 'ar/strong-groupsign', '=e-']],
    ['fully', ['=fully']],
    '10.13.11',
    'A line never starts with a final-letter groupsign, so “ful” is spelled out.',
  ),
  divided(
    'blindness',
    ['blind-', ['blind/shortform', '=-']],
    ['ness', ['=ness']],
    '10.13.12',
    'A shortform is never divided: “blind” keeps its shortform before the hyphen.',
  ),
  divided(
    'afterimage',
    ['after-', ['=aft', 'er/strong-groupsign', '=-']],
    ['image', ['=image']],
    '10.13.12',
    'Not the shortform for “after”: the whole word afterimage does not use it, so its first line does not either.',
  ),
];

const greekExample = (print: string, specs: string[], mistake: string[], note: string): BridgeWord => ({
  word: contractedPhrase(print, specs),
  mistake: contractedPhrase(print, mistake),
  rule: '4.5.1',
  note: P(note),
});

/**
 * The reading examples for the Greek Letters lesson (ICEB 4.5.1): all six printed in the rulebook, in
 * __tests__/fixtures/iceb-rulebook-examples.json ("lesson_examples"), verified verbatim against the rulebook PDF.
 * liblouis agrees with the rulebook on every one. Each mistake is the slip the rule guards against: a Greek letter
 * written as the English letter it looks or sounds like, one Greek indicator for two letters, or capitals marked
 * letter by letter. No mistake is another example's right braille.
 */
export const GREEK_EXAMPLES: readonly BridgeWord[] = [
  greekExample(
    'Use π in the equation.',
    ['=Use π ', 'in/lower-groupsign', '= ', 'the/strong-contraction', '= equa', 'tion/final-groupsign', '=.'],
    [
      '=Use ',
      '|letter-p:π',
      '= ',
      'in/lower-groupsign',
      '= ',
      'the/strong-contraction',
      '= equa',
      'tion/final-groupsign',
      '=.',
    ],
    'Pi is {fact:greekPrefix}, then p. The p cell standing alone would be the word “people.”',
  ),
  greekExample(
    'For Σ read sum.',
    ['^for/strong-contraction', '= Σ r', 'ea/lower-groupsign', '=d sum.'],
    ['^for/strong-contraction', '= ', '|greek-sigma:Σ', '= r', 'ea/lower-groupsign', '=d sum.'],
    'A capital Greek letter takes the capital indicator first, the same as an English capital.',
  ),
  greekExample(
    'μμ stands for micromicron.',
    ['=μμ ', 'st/strong-groupsign', 'and/strong-contraction', '=s ', 'for/strong-contraction', '= micromicron.'],
    [
      '|greek-mu',
      '|letter-m:μ',
      '= ',
      'st/strong-groupsign',
      'and/strong-contraction',
      '=s ',
      'for/strong-contraction',
      '= micromicron.',
    ],
    'Two Greek letters in a row: each one starts with its own {fact:greekPrefix}.',
  ),
  greekExample(
    'She is a member of ΦΒΚ.',
    ['^sh/strong-groupsign', '=e is a memb', 'er/strong-groupsign', '= ', 'of/strong-contraction', '= ΦΒΚ.'],
    ['^sh/strong-groupsign', '=e is a memb', 'er/strong-groupsign', '= ', 'of/strong-contraction', '= Φ', '=Β', '=Κ.'],
    'Three capital Greek letters are a capitalized word: one capitalized word indicator covers them all.',
  ),
  greekExample(
    'the Α and the Ω',
    ['the/strong-contraction', '= Α ', 'and/strong-contraction', '= ', 'the/strong-contraction', '= Ω'],
    [
      'the/strong-contraction',
      '= ',
      '|capitalLetter',
      '|letter-a:Α',
      '= ',
      'and/strong-contraction',
      '= ',
      'the/strong-contraction',
      '= Ω',
    ],
    'Capital alpha looks like a capital A in print, but it is Greek: {fact:greekPrefix} go before the a.',
  ),
  greekExample(
    'THE Α AND THE Ω',
    [
      '|capitalPassage',
      '!the/strong-contraction',
      '= ',
      '|greek-alpha:Α',
      '= ',
      '!and/strong-contraction',
      '= ',
      '!the/strong-contraction',
      '= ',
      '|greek-omega:Ω',
      '|capitalsTerminator',
    ],
    [
      '|capitalPassage',
      '!the/strong-contraction',
      '= Α ',
      '!and/strong-contraction',
      '= ',
      '!the/strong-contraction',
      '= Ω',
      '|capitalsTerminator',
    ],
    'Inside a capitalized passage the Greek capitals need no capital indicator of their own. The terminator ends the passage.',
  ),
];

export interface SymbolExample {
  phrase: ContractedWord;
  /** The ICEB rule the rulebook prints it under. */
  rule: string;
  note: string;
}

/** Examples printed under ICEB 3.1, 3.7, 3.10, 3.17, 3.19 and 3.21 (rulebook fixture). */
export const SYMBOL_EXAMPLES: readonly SymbolExample[] = [
  {
    phrase: contractedPhrase('Marks & Spencer', ['^m', 'ar', '=ks & Sp', 'ence/final-groupsign', '=r']),
    rule: '3.1.1',
    note: 'The ampersand is a word of its own here, with a space on each side, as in print.',
  },
  {
    phrase: contractedPhrase('B&B', ['=B&B']),
    rule: '3.1.1',
    note: 'No spaces, as in print. Each B takes its own capital indicator.',
  },
  {
    phrase: contractedPhrase('Sell the candies @ 10¢ each.', [
      '=Sell ',
      'the',
      '= c',
      'and',
      '=ies @ 10¢ ea',
      'ch',
      '|period',
    ]),
    rule: '3.7.1',
    note: 'The at sign stands alone; the cent sign comes after the number, as in print.',
  },
  {
    phrase: contractedPhrase('$6', ['=$6']),
    rule: '3.10.1',
    note: 'The dollar sign comes first, then the numeric indicator and the digit.',
  },
  {
    phrase: contractedPhrase('$19.95', ['=$19.95']),
    rule: '3.10.1',
    note: 'The decimal point keeps the number going, so the numeric indicator is written once.',
  },
  {
    phrase: contractedPhrase('The $ rose.', ['^the', '= $ rose.']),
    rule: '3.10.1',
    note: 'Here the dollar sign is a word of its own: it means the dollar.',
  },
  {
    phrase: contractedPhrase('€75', ['=€75']),
    rule: '3.10.1',
    note: 'The euro sign: the same first cell as the dollar, then e.',
  },
  {
    phrase: contractedPhrase('£24', ['=£24']),
    rule: '3.10.1',
    note: 'The pound sign: the same first cell, then l.',
  },
  {
    phrase: contractedPhrase('#4', ['=#4']),
    rule: '3.19.1',
    note: 'The hash sign is two cells, before the numeric indicator.',
  },
  {
    phrase: contractedPhrase('5%', ['=5%']),
    rule: '3.21.1',
    note: 'The percent sign follows the number, with no space.',
  },
  {
    phrase: contractedPhrase('a 50% increase', ['=a 50% ', 'in/lower-groupsign', '=cr', 'ea', '=se']),
    rule: '3.21.1',
    note: 'The symbols sit among contracted words: “increase” uses the in and ea groupsigns.',
  },
  {
    phrase: contractedPhrase('as easy as 2 + 2 = 4', ['as', '= easy ', 'as', '= 2 + 2 = 4']),
    rule: '3.17.1',
    note: 'The plus and equals signs keep the spaces print gives them. Each number takes its own numeric indicator.',
  },
];

export interface AccentExample {
  phrase: ContractedWord;
  /** The ICEB rule the rulebook prints it under. */
  rule: string;
  note: string;
}

/** Examples printed under ICEB 4.2.1 to 4.2.4 (rulebook fixture). */
export const ACCENT_EXAMPLES: readonly AccentExample[] = [
  {
    phrase: contractedPhrase('crème brûlée', ['=crème brûlée']),
    rule: '4.2.1',
    note: 'Three accents: grave on è, circumflex on û, acute on é. Each modifier comes just before its letter.',
  },
  {
    phrase: contractedPhrase('curação', ['=curação']),
    rule: '4.2.1',
    note: 'The cedilla goes below the c in print, but in braille it still comes before the letter. Then a tilde on ã.',
  },
  {
    phrase: contractedPhrase('skål!', ['=skål!']),
    rule: '4.2.1',
    note: 'The ring above the a.',
  },
  {
    phrase: contractedPhrase("maître d'hôtel", ["=maître d'hôtel"]),
    rule: '4.2.1',
    note: 'A circumflex on î and another on ô.',
  },
  {
    phrase: contractedPhrase('háček', ['=háček']),
    rule: '4.2.1',
    note: 'An acute on á and a caron (háček) on č.',
  },
  {
    phrase: contractedPhrase('Im Frühling', ['=Im Frühl', 'ing']),
    rule: '4.2.1',
    note: 'The diaeresis (umlaut) on ü. The rest of the word still uses contractions: ing at the end.',
  },
  {
    phrase: contractedPhrase('Étienne', ['=Éti', 'en', '=ne']),
    rule: '4.2.1',
    note: 'A capital with an accent: the capital indicator first, then the modifier, then the letter.',
  },
  {
    phrase: contractedPhrase('Händel', ['=Händel']),
    rule: '4.2.4',
    note: 'The a has an umlaut, so “and” is not contracted: a modified letter is never part of a contraction.',
  },
  {
    phrase: contractedPhrase('AOÛT', ['=AOÛT']),
    rule: '4.2.3',
    note: 'A word in capitals: one capitalized word indicator covers it all. The modifier does not end it.',
  },
  {
    phrase: contractedPhrase('blessèd', ['=b', 'less/final-groupsign', '=èd']),
    rule: '4.2.4',
    note: 'The less groupsign is used, but è has a grave accent, so “ed” is written letter by letter.',
  },
  {
    phrase: contractedPhrase('théâtre', ['th', '=éâtre']),
    rule: '4.2.4',
    note: 'The é is accented, so “the” is not contracted. The th groupsign is used instead.',
  },
  {
    phrase: contractedPhrase('Général de Gaulle', ['=Général de Gaulle']),
    rule: '4.2.4',
    note: 'With é accented, neither “en” nor “er” is contracted in Général.',
  },
];

const STRONG_CONTRACTION_TEXTS = CONTRACTIONS.filter((c) => c.kind === 'strong-contraction').map((c) => c.text);

/** The three first cells, each with the words it starts ("“day”, “ever”, …"). */
const INITIAL_FIRST_CELLS: Cell[] = ['day', 'upon', 'cannot'].map((t) => getInitialLetter(t).cells[0]);
function initialList(first: Cell): string {
  const group = INITIAL_LETTER_CONTRACTIONS.filter((c) => describeCell(c.cells[0]) === describeCell(first));
  return group.map((c) => `“${c.text}”`).join(', ');
}
const initialCount = (first: Cell) =>
  INITIAL_LETTER_CONTRACTIONS.filter((c) => describeCell(c.cells[0]) === describeCell(first)).length;

/* ── The curriculum ────────────────────────────────────────────────────────── */

export const COURSE_MODULES: CourseModule[] = [
  {
    id: 'orientation',
    title: 'Orientation',
    blurb: 'Meet the braille cell and learn how its six dots are numbered.',
    lessons: [
      {
        slug: 'the-braille-cell',
        title: 'The Braille Cell',
        moduleId: 'orientation',
        summary: 'How the six-dot cell is arranged and numbered.',
        drillShowsDots: true,
        intro: [
          'Every braille character lives inside one “cell”: six dot positions arranged in two columns of three.',
          P(
            'The left column holds {fact:leftColumn}, top to bottom. The right column holds {fact:rightColumn}. Raising different dots makes every letter, number and symbol. Write a few to feel how position works.',
          ),
          'This course teaches Unified English Braille (UEB). By 2016 every member country of the International Council on English Braille, the United States among them, had adopted UEB as its national code.',
        ],
        chars: [
          letter('a', 'A single dot in the top left: {letter:a}.'),
          letter('c', 'The whole top row: {fact:topRow}.'),
          letter('l', 'The whole left column: {fact:leftColumn}.'),
        ],
        practiceGameId: 'explorer',
        practiceGameLabel: 'Dot Explorer',
        tip: 'There’s no need to memorize everything now. You’ll build the cell up letter by letter.',
      },
    ],
  },
  {
    id: 'grade1-letters',
    title: 'Grade 1 · The Alphabet',
    blurb: 'Learn all 26 letters in the order braille was designed to be learned.',
    lessons: [
      {
        slug: 'letters-a-j',
        title: 'Letters a–j',
        moduleId: 'grade1-letters',
        summary: 'The first ten letters, the foundation of the whole system.',
        intro: [
          P(
            'Braille’s first ten letters use only the top two rows of the cell: {fact:firstDecadeDots}. Master these and you’ve learned the pattern the entire alphabet is built from.',
          ),
          'A plain letter cell is a lowercase letter. Capitals come later, in their own lesson. Write each letter below by raising its dots.',
        ],
        chars: 'abcdefghij'.split('').map((c) => letter(c)),
        practiceGameId: 'explorer',
        practiceGameLabel: 'Dot Explorer',
        tip: P('Look for mirror images: {fact:firstDecadeMirrors} are left–right mirrors of each other.'),
      },
      {
        slug: 'letters-k-t',
        title: 'Letters k–t',
        moduleId: 'grade1-letters',
        summary: P('a–j again, plus {fact:secondDecadeAdds}.'),
        intro: [
          P(
            'Here’s the elegant trick: k through t are exactly a through j with {fact:secondDecadeAdds} added. k is a plus {fact:secondDecadeAdds}, l is b plus {fact:secondDecadeAdds}, and so on.',
          ),
          P(
            'If you know the first ten letters, you already know these. Just add {fact:secondDecadeAdds}, the {fact:secondDecadeAddsPlace} dot.',
          ),
        ],
        chars: 'klmnopqrst'.split('').map((c) => letter(c)),
        practiceGameId: 'speedmatch',
        practiceGameLabel: 'Speed Match',
        tip: 'Try covering the labels and reading the cells by their dot numbers alone.',
      },
      {
        slug: 'letters-u-z',
        title: 'Letters u–z',
        moduleId: 'grade1-letters',
        summary: 'The final letters, and w, the famous exception.',
        intro: [
          P('u, v, x, y and z are a, b, c, d and e with {fact:thirdDecadeAdds} added.'),
          P(
            'w is the odd one out. Louis Braille designed his code for French, which rarely used w, so w was fitted in later. It is j plus {fact:wAddsToJ}.',
          ),
        ],
        chars: [
          letter('u'),
          letter('v'),
          letter('x'),
          letter('y'),
          letter('z'),
          letter('w', 'The exception: j plus {fact:wAddsToJ}.'),
        ],
        practiceGameId: 'memorymatch',
        practiceGameLabel: 'Memory Match',
        tip: 'That’s the whole alphabet! From here, it’s all about reading speed.',
      },
      {
        slug: 'reading-words',
        title: 'Reading Your First Words',
        moduleId: 'grade1-letters',
        summary: 'Put letters together and read whole words.',
        intro: [
          'Letters become words when you read them left to right, one cell at a time, with a blank cell between words. Warm up by writing the letters in a few short words, then head to the Word Game to read whole words under gentle pressure.',
          'Everything in these first lessons is uncontracted braille: every letter is written out. A single letter on its own, like the “b” in “plan b”, is simply that letter. (In contracted braille, which comes later, a lone letter can stand for a whole word, so there it needs an extra cell.)',
        ],
        chars: [letter('c'), letter('a'), letter('t'), letter('d'), letter('o'), letter('g')],
        examples: [{ print: 'cat' }, { print: 'dog' }, { print: 'a big red bus' }],
        practiceGameId: 'wordgame',
        practiceGameLabel: 'Word Game',
        tip: 'Reading braille is a skill of recognition. The more words you meet, the faster it clicks.',
      },
    ],
  },
  {
    id: 'numbers-indicators',
    title: 'Capitals, Numbers & Punctuation',
    blurb: 'Capital letters, numbers and punctuation marks: everything you need to read a whole sentence.',
    lessons: [
      {
        slug: 'capitals',
        title: 'Capital Letters',
        moduleId: 'numbers-indicators',
        summary: 'The capital letter indicator and how it works.',
        intro: [
          P(
            'Braille has no separate shapes for capital letters. Every letter cell you have learned is a lowercase letter. To make a capital, write the {name:capitalLetter} ({dots:capitalLetter}) just before the letter.',
          ),
          'So “Sam” takes four cells: the capital letter indicator, then s, a and m. The indicator changes only the one letter right after it.',
          'Braille alphabet charts often print the letter names as capitals, A to Z, but the cells they show are the lowercase letters.',
        ],
        chars: [
          signItem(INDICATORS.capitalLetter, 'Placed right before a letter: {dots:capitalLetter}.'),
          printItem('S', 'The capital letter indicator, then s.'),
          printItem('I', 'The word “I” is always a capital.'),
        ],
        examples: [
          { print: 'Sam', note: 'One capital letter: one capital letter indicator.' },
          { print: 'I am Ana.', note: 'Each capital gets its own indicator.' },
          { print: 'McKay', note: 'A capital in the middle of a word gets the indicator too.' },
        ],
        practiceGameId: 'capital-quest',
        practiceGameLabel: 'Capital Quest',
        tip: 'The capital letter indicator and the numeric indicator are both “indicators”: cells that change how the next cells are read.',
      },
      {
        slug: 'capital-words',
        title: 'Words in Capitals',
        moduleId: 'numbers-indicators',
        summary: 'Capitalized words, capitalized passages, and the capitals terminator.',
        intro: [
          P(
            'When a whole word is in capitals, write the {name:capitalWord} ({dots:capitalWord}) once, before the word. “CAT” is the indicator followed by c, a, t.',
          ),
          'The capitals stop at the end of the word, or at any symbol that is not a letter, such as an apostrophe or a hyphen. That’s why “DON’T” needs a capital letter indicator again before the T.',
          P(
            'For three or more capitalized words in a row, use the {name:capitalPassage} ({dots:capitalPassage}) at the start and the {name:capitalsTerminator} ({dots:capitalsTerminator}) right after the last capitalized word.',
          ),
          'The capitals terminator also ends capitals partway through a word, as in “ABCs”.',
        ],
        chars: [
          signItem(INDICATORS.capitalWord),
          signItem(INDICATORS.capitalPassage),
          signItem(INDICATORS.capitalsTerminator),
          printItem('CAT'),
        ],
        examples: [
          { print: 'CAT', note: 'One capitalized word indicator covers the whole word.' },
          { print: 'BIG DOG', note: 'Only two words, so each gets its own capitalized word indicator.' },
          {
            print: 'I LOVE YOU',
            note: 'Three capitalized words: passage indicator at the start, terminator at the end.',
          },
          { print: 'DON’T', note: 'The apostrophe ends the capitals, so T gets its own capital letter indicator.' },
          { print: 'ABCs', note: 'The terminator ends the capitals before the lowercase s.' },
        ],
        practiceGameId: 'capital-quest',
        practiceGameLabel: 'Capital Quest',
        tip: P('Count the {dots:capitalLetter} cells: one for a letter, two for a word, three for a passage.'),
      },
      {
        slug: 'numbers',
        title: 'Numbers',
        moduleId: 'numbers-indicators',
        summary: 'The numeric indicator, and how digits reuse a–j.',
        intro: [
          P(
            'Braille uses the first ten letters for the digits. The {name:numeric} ({dots:numeric}) in front tells the reader that what follows is a number: 1 is the numeric indicator then a, 2 is the numeric indicator then b, and so on up to 9. Zero uses j.',
          ),
          P(
            'One numeric indicator covers the whole number. “2026” is the numeric indicator followed by {digit:2}, {digit:0}, {digit:2}, {digit:6}. You don’t repeat it before each digit.',
          ),
        ],
        chars: [
          signItem(INDICATORS.numeric, 'Placed before a number: {dots:numeric}.'),
          printItem('1', 'The numeric indicator, then {digit:1}.'),
          printItem('2', 'The numeric indicator, then {digit:2}.'),
          printItem('3', 'The numeric indicator, then {digit:3}.'),
          printItem('0', 'The numeric indicator, then {digit:0}.'),
          printItem('10', 'One numeric indicator for both digits.'),
        ],
        examples: [
          { print: '7' },
          { print: '10' },
          { print: '2026', note: 'One numeric indicator for the whole number.' },
          { print: 'I am 9.', note: 'The period after the number is an ordinary period.' },
        ],
        practiceGameId: 'number-lock',
        practiceGameLabel: 'Number Lock',
        tip: 'One numeric indicator covers a whole run of digits.',
      },
      {
        slug: 'numbers-in-text',
        title: 'Numbers in Real Text',
        moduleId: 'numbers-indicators',
        summary: 'Commas and decimals, times and ranges, and letters after numbers.',
        intro: [
          'A comma or a period inside a number keeps the number going, so “1,000” and “3.5” each need only one numeric indicator.',
          'A space, a hyphen, a colon or a slash ends the number. A new number after it gets its own numeric indicator, as in the time 5:30 or the range 3-4.',
          P(
            'Watch for letters right after a number. Because a to j double as digits, a lowercase a to j written straight after a number needs the {name:grade1Symbol} ({dots:grade1Symbol}) first, so “3b” can’t be misread as 32. Letters k to z don’t need it (“3rd”), and neither do capitals, because the capital indicator already ends the number (“4B”).',
          ),
          'This is where you’ll meet the grade 1 indicator most often in uncontracted braille. You may also see it before a question mark at the start of a word or after a hyphen or dash.',
        ],
        chars: [
          signItem(INDICATORS.grade1Symbol, 'Before a lowercase a–j right after a number: {dots:grade1Symbol}.'),
          printItem('3.5'),
          printItem('3b'),
        ],
        examples: [
          { print: '1,000', note: 'The comma stays inside the number.' },
          { print: '3.5', note: 'So does the decimal point.' },
          { print: '5:30', note: 'The colon ends the number; 30 needs a new numeric indicator.' },
          { print: '3-4', note: 'So does the hyphen.' },
          { print: '3b', note: 'b right after a digit: grade 1 indicator first.' },
          { print: '32', note: 'Without the grade 1 indicator, the same cells read as 32.' },
          { print: '3rd', note: 'r is not one of a–j, so no grade 1 indicator.' },
          { print: '4B', note: 'A capital letter indicator ends the number by itself.' },
        ],
        practiceGameId: 'number-lock',
        practiceGameLabel: 'Number Lock',
        tip: 'If a letter right after a number could be a digit, it needs the grade 1 indicator.',
      },
      {
        slug: 'punctuation',
        title: 'Punctuation Basics',
        moduleId: 'numbers-indicators',
        summary: 'Period, comma, question mark, exclamation mark and apostrophe.',
        intro: [
          P(
            'Punctuation marks have their own cells. Several are letter shapes moved down one row: the period is a lowered {lowered:period}, the comma a lowered {lowered:comma}, the question mark a lowered {lowered:question}, the exclamation mark a lowered {lowered:exclamation}.',
          ),
          'Like print, they come right after the last letter of a word, with no space.',
          P(
            'Watch the question mark: its cell ({dots:question}) is also the opening quotation mark. Position tells you which it is: a question mark comes at the end of a word, an opening quotation mark at the start.',
          ),
          P('The apostrophe is {dots:apostrophe}, as in “it’s”.'),
        ],
        chars: [
          signItem(PUNCTUATION.period, 'A lowered {lowered:period}: {dots:period}.'),
          signItem(PUNCTUATION.comma, 'A lowered {lowered:comma}: {dots:comma}.'),
          signItem(PUNCTUATION.question, 'A lowered {lowered:question}: {dots:question}.'),
          signItem(PUNCTUATION.exclamation, 'A lowered {lowered:exclamation}: {dots:exclamation}.'),
          signItem(PUNCTUATION.apostrophe, 'One cell, low in the cell: {dots:apostrophe}.'),
        ],
        examples: [
          { print: 'Hi, Sam.' },
          { print: 'Can you see it?' },
          { print: 'We won!' },
          { print: 'It’s Ben’s hat.', note: 'The apostrophe is one cell.' },
        ],
        practiceGameId: 'punctuation-detective',
        practiceGameLabel: 'Punctuation Detective',
        tip: 'Only one blank cell follows a period in braille, even if print uses two spaces.',
      },
      {
        slug: 'punctuation-more',
        title: 'More Punctuation',
        moduleId: 'numbers-indicators',
        summary: 'Quotation marks, hyphen and dash, parentheses, colon, semicolon and slash.',
        intro: [
          P(
            'Quotation marks open and close with different cells: the {name:openQuote} is {dots:openQuote} and the {name:closeQuote} is {dots:closeQuote}.',
          ),
          'Remember: the opening quotation mark shares its cell with the question mark. At the start of a word it is a quotation mark; at the end, a question mark.',
          P('The hyphen is one cell ({dots:hyphen}). The dash is two cells: {dots:dash}.'),
          P(
            'Parentheses take two cells each: {dots:openParen} to open and {dots:closeParen} to close. If an older braille book uses one cell for both, it was written in the older American code; the United States has used UEB since 2016.',
          ),
          P('The colon is {dots:colon}, the semicolon {dots:semicolon}, and the slash is two cells: {dots:slash}.'),
        ],
        chars: [
          // Lesson 11 kept 24% (docs/reviews/2026-11-18-learner-dropoff.md) with six of seven signs bare; each note
          // ties a new sign to one already known, and __tests__/course/punctuation-more-notes.test.ts checks each claim.
          signItem(PUNCTUATION.openQuote, 'A lowered {lowered:openQuote}, the same cell as the question mark.'),
          signItem(PUNCTUATION.closeQuote, 'A lowered {lowered:closeQuote}.'),
          signItem(PUNCTUATION.hyphen, 'One cell, low in the cell.'),
          signItem(PUNCTUATION.dash, 'Two cells. The second is the hyphen.'),
          signItem(PUNCTUATION.openParen, 'Two cells. The closing one starts the same way.'),
          signItem(PUNCTUATION.closeParen, 'Two cells. The first is the same as in the opening one.'),
          signItem(PUNCTUATION.colon, 'A lowered {lowered:colon}: {dots:colon}.'),
        ],
        examples: [
          { print: '“Hi,” said Mom.' },
          {
            print: '“Is it time?”',
            note: 'Opening quotation mark at the start, question mark then closing quotation mark at the end.',
          },
          { print: 'a well-known song', note: 'Hyphen: one cell.' },
          { print: 'Wait – look!', note: 'Dash: two cells.' },
          { print: 'my dog (Max)' },
          { print: 'Note: bring 2 pens; yes/no.' },
        ],
        practiceGameId: 'brailler-challenge',
        practiceGameLabel: 'Brailler Challenge',
        tip: 'You can now read any uncontracted sentence: letters, capitals, numbers and punctuation.',
      },
    ],
  },
  {
    id: 'grade2',
    title: 'Grade 2 · Contractions',
    blurb: 'The shortcuts that make braille fast to read and write.',
    lessons: [
      {
        slug: 'alphabet-wordsigns',
        title: 'Alphabet Wordsigns',
        moduleId: 'grade2',
        summary: 'Single letters that stand for whole words.',
        intro: [
          'Everything so far has been uncontracted braille. Grade 2 (contracted) braille adds contractions: shortcuts that save space and speed up reading. Most braille books are written in contracted braille.',
          'The simplest are alphabetic wordsigns: a single letter, standing alone, that means a whole word. b means “but,” c means “can,” d means “do.” The cell is identical to the letter; only its standing-alone use changes the meaning.',
        ],
        chars: [
          contractionItem('but'),
          contractionItem('can'),
          contractionItem('do'),
          contractionItem('every'),
          contractionItem('from'),
          contractionItem('go'),
        ],
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        tip: `There are ${ALPHABETIC_WORDSIGNS.length} alphabetic wordsigns in all. You’ve just met the first handful.`,
      },
      {
        slug: 'strong-contractions',
        title: 'Strong Contractions',
        moduleId: 'grade2',
        summary: 'One-cell shortcuts for the most common words.',
        intro: [
          'Some of the most common words in English get their own one-cell contraction: and, for, of, the, and with. These cells don’t match any letter.',
          'They are used for the whole word and inside longer words too, so learning them gives an immediate reading-speed boost.',
        ],
        chars: [
          contractionItem('and'),
          contractionItem('for'),
          contractionItem('of'),
          contractionItem('the'),
          contractionItem('with'),
        ],
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        tip: 'These five words alone make up a big share of everyday text.',
      },
      {
        slug: 'strong-groupsigns',
        title: 'Strong Groupsigns',
        moduleId: 'grade2',
        summary: 'Single cells for common letter groups like ch and th.',
        intro: [
          'Groupsigns stand for letter groups inside words. One cell can stand for “ch,” “sh,” “th,” “wh,” “er,” or “ing.”',
          'So “bath” is b, a, then the th groupsign. Most groupsigns are used anywhere in a word; the ing sign is never used at the very beginning of a word.',
          STRONG_WORDSIGN_SENTENCE,
        ],
        chars: [
          contractionItem('ch', 'strong-groupsign'),
          contractionItem('sh', 'strong-groupsign'),
          contractionItem('th', 'strong-groupsign'),
          contractionItem('wh', 'strong-groupsign'),
          contractionItem('er', 'strong-groupsign'),
          contractionItem('ing', 'strong-groupsign'),
        ],
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        tip: 'If one of those six cells stands alone, read it as the whole word.',
      },
      {
        slug: 'lower-groupsigns',
        title: 'Lower Groupsigns',
        moduleId: 'grade2',
        summary: 'Contractions written in the lower part of the cell.',
        intro: [
          'Lower groupsigns sit in the lower part of the cell, never using the top row. Each one is the shape of a letter from a to j, moved down one row; the note under each sign names its letter.',
          `“be,” “con,” and “dis” are used only when they are the first syllable of a word, with more letters after them: ${quoted(
            LOWER_GROUPSIGN_WORDS.start.filter((_, i) => i % 2 === 0),
            '.',
          )} When the word only starts with those letters, write the letters: in “best” the first syllable is not “be,” so it is b, e, then “st” (rule 10.6.1). Inside a word, write the letters: ${quoted(LOWER_GROUPSIGN_WORDS.notAtStart)} are spelled out.`,
          `“en” and “in” are used anywhere in a word: ${quoted(LOWER_GROUPSIGN_WORDS.anywhere, '.')}`,
          `Write all five below, then read ${Object.values(LOWER_GROUPSIGN_WORDS).flat().length} words.`,
        ],
        chars: [
          contractionItem('be', 'lower-groupsign', ''),
          contractionItem('con', 'lower-groupsign', ''),
          contractionItem('dis', 'lower-groupsign', ''),
          contractionItem('en', 'lower-groupsign', ''),
          contractionItem('in', 'lower-groupsign', ''),
        ],
        readingWords: Object.values(LOWER_GROUPSIGN_WORDS).flat(),
        readingIntro: `Each word is in contracted braille. Most use one of the five signs; the last ${NUMBER_WORDS[LOWER_GROUPSIGN_WORDS.notAtStart.length].toLowerCase()} show where they are not used. Read it, then check yourself.`,
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        tip: `${LOWER_GROUPSIGN_PUNCTUATION_TWINS.map(([g, p], i) => `${i === 0 ? 'The' : 'the'} cell for “${g}” is also the ${p}`).join(', and ')}: at the start of a word, read the groupsign; after a word, read the punctuation. Next come five more lower groupsigns, used only inside a word.`,
      },
      {
        slug: 'middle-groupsigns',
        title: 'Middle Groupsigns',
        moduleId: 'grade2',
        summary: 'Five lower signs used only inside a word: “ea,” “bb,” “cc,” “ff” and “gg.”',
        intro: [
          `${NUMBER_WORDS[MIDDLE_GROUPSIGNS.length]} more lower groupsigns stand for ${MIDDLE_GROUPSIGNS.slice(0, -1)
            .map((c) => `“${c.text},”`)
            .join(
              ' ',
            )} and “${MIDDLE_GROUPSIGNS[MIDDLE_GROUPSIGNS.length - 1].text}.” Like the last lesson’s signs, they leave the top row empty.`,
          'Use one only when a letter comes both before and after it, as in “head,” “accept” and “bubble.” At the start or end of a word, write the letters: “tea” and “ebb” are spelled out. “ea” is also spelled out where a prefix ends in e, as in “reaction.”',
          `Write all ${NUMBER_WORDS[MIDDLE_GROUPSIGNS.length].toLowerCase()} below, then read ${MIDDLE_WORDS.length} words.`,
        ],
        chars: MIDDLE_GROUPSIGNS.map((c) => contractionItem(c.text, 'lower-groupsign')),
        readingWords: [...MIDDLE_WORDS],
        readingIntro:
          'Each word is in contracted braille. Most use one of the five signs; the last two show where they are not used. Read it, then check yourself.',
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'middle-groupsigns' },
        tip: 'The same cells mean other things elsewhere: after a word, the cell for “ea” is a comma. Between two letters, read them as letters.',
      },
      {
        slug: 'lower-wordsigns',
        title: 'Lower Wordsigns',
        moduleId: 'grade2',
        summary: 'Whole words written in the lower part of the cell.',
        intro: [
          `${NUMBER_WORDS[LOWER_WORDSIGNS.length]} whole words are written in the lower part of the cell: ${andList(LOWER_WORDSIGNS)}. You already know the cells for ${andList(LOWER_WORDSIGN_TWINS.map(([w]) => w))}: they are the groupsigns ${LOWER_WORDSIGN_TWINS.slice(
            0,
            -1,
          )
            .map(([, g]) => `“${g},”`)
            .join(
              ' ',
            )} and “${LOWER_WORDSIGN_TWINS[LOWER_WORDSIGN_TWINS.length - 1][1]}” from Lower Groupsigns. Here are the other ${NUMBER_WORDS[LOWER_WORDSIGN_DRILL.length].toLowerCase()}.`,
          `Each one means the whole word only when the word stands alone. ${andList(LOWER_WORDSIGNS_NOT_NEXT_TO_LOWER.map((w, i) => (i === 0 ? w[0].toUpperCase() + w.slice(1) : w)))} have one more limit: next to a period, comma or other mark that is also low in the cell, the sign is not used. So “${LOWER_WORDSIGN_EXAMPLES.alone.word}” uses the sign, but “${LOWER_WORDSIGN_EXAMPLES.beforePeriod.word}” at the end of a sentence is written h, i, s, then the period.`,
          '“enough” and “in” have a limit too. Next to low marks, they are used only if something with a top dot also touches them. At the end of a sentence nothing does: “Take enough.” spells enough with the groupsigns en, ou and gh, and “stay in.” ends with the letters i, n (rule 10.5.4).',
        ],
        // The rule is in the intro once; each card keeps only its shape hint.
        chars: LOWER_WORDSIGN_DRILL.map((w) => contractionItem(w, 'lower-wordsign', '')),
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'lower-wordsigns' },
        tip: 'You now know the most common one-cell contractions. Next come the two-cell signs for common word endings.',
      },
      {
        slug: 'final-groupsigns',
        title: 'Final-Letter Groupsigns',
        moduleId: 'grade2',
        summary: 'Two-cell signs for common word endings, like “ound,” “tion” and “ness.”',
        intro: [
          `Final-letter groupsigns are two-cell contractions for common word endings. The first cell is ${describeCell(FINAL_FIRST_CELLS[0])} or ${describeCell(FINAL_FIRST_CELLS[1])}, and the second is the last letter of the group. So “ound” is ${describeCell(OUND.cells[0])}, then the letter d.`,
          `There are ${FINAL_LETTER_GROUPSIGNS.length} of these endings. Starting with ${describeCell(FINAL_FIRST_CELLS[0])}: ${endingList(FINAL_FIRST_CELLS[0])}. Starting with ${describeCell(FINAL_FIRST_CELLS[1])}: ${endingList(FINAL_FIRST_CELLS[1])}.`,
          `They are used only in the middle or at the end of a word, never at the beginning. Write six of them below, then read ${ENDING_WORDS.length} words that end with one.`,
        ],
        chars: ['ound', 'ance', 'less', 'tion', 'ness', 'ment'].map(finalGroupsignItem),
        readingWords: [...ENDING_WORDS],
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'final-groupsigns' },
        tip: 'In the middle or at the end of a word, when one of these two shapes comes before one of the letters taught here, read the two cells together as one group of letters. Next come two-cell signs for whole words.',
      },
      {
        slug: 'initial-letter-contractions',
        title: 'Initial-Letter Contractions',
        moduleId: 'grade2',
        summary: 'Two-cell signs for whole words, like “day,” “some” and “world.”',
        intro: [
          `Initial-letter contractions are two-cell signs for common words. The first cell is ${describeCell(INITIAL_FIRST_CELLS[0])}, ${describeCell(INITIAL_FIRST_CELLS[1])} or ${describeCell(INITIAL_FIRST_CELLS[2])}. The second is the first letter of the word, so “day” is ${describeCell(INITIAL_FIRST_CELLS[0])}, then the letter d.`,
          `A few words start with a sound that has its own contraction, and the second cell is that sign instead: “there” ends with the cell for “the,” “through” with “th,” “where” with “wh,” “character” with “ch” and “ought” with “ou.”`,
          `There are ${INITIAL_LETTER_CONTRACTIONS.length} of them. Starting with ${describeCell(INITIAL_FIRST_CELLS[0])} (${initialCount(INITIAL_FIRST_CELLS[0])}): ${initialList(INITIAL_FIRST_CELLS[0])}.`,
          `Starting with ${describeCell(INITIAL_FIRST_CELLS[1])}: ${initialList(INITIAL_FIRST_CELLS[1])}. Starting with ${describeCell(INITIAL_FIRST_CELLS[2])}: ${initialList(INITIAL_FIRST_CELLS[2])}.`,
          `Most are also used inside longer words that contain them, like “someone” and “daytime.” Write six below, then read ${INITIAL_LETTER_WORDS.length} words that use them.`,
        ],
        chars: ['day', 'know', 'time', 'word', 'these', 'many'].map(initialLetterItem),
        readingWords: [...INITIAL_LETTER_WORDS],
        readingIntro:
          'Each word is in contracted braille and uses one or two of these signs. Read it, then check yourself.',
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'initial-letter' },
        tip: 'Learn them in their three groups: the first cell tells you the group, and the second gives the word’s first letter or sound. Next come shortforms, short spellings of common words.',
      },
      {
        slug: 'shortforms',
        title: 'Shortforms',
        moduleId: 'grade2',
        summary: 'Short spellings of common words, like “about,” “could” and “tomorrow.”',
        intro: [
          'Shortforms are short spellings of common words. Most keep a few letters of the word: “about” is the letters a and b, “could” is c and d, and “tomorrow” is t and m.',
          'Some use a contraction you already know: “first” is the letter f and the cell for “st,” “children” is the cell for “ch” and the letter n, and “because” starts with the cell for “be.”',
          `There are ${SHORTFORMS.length} of them: ${SHORTFORMS.map((c) => `“${c.text}”`).join(', ')}.`,
          'Use a shortform when its word stands alone. Ten also go inside longer words: “braille” and “great” anywhere, “children” when no vowel or y comes after it, and “blind,” “first,” “friend,” “good,” “letter,” “little” and “quick” at the start of a word when no vowel or y comes after, like “friends” and “quickly.” The others go only in the longer words on the ICEB Shortforms List.',
          `Write six below, then read ${SHORTFORM_WORDS.length} words that use them.`,
        ],
        chars: ['about', 'could', 'said', 'little', 'children', 'braille'].map(shortformItem),
        readingWords: [...SHORTFORM_WORDS],
        readingIntro: 'Each word is in contracted braille and uses one shortform. Read it, then check yourself.',
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'shortforms' },
        tip: 'Most shortforms start with the word’s first letter. Say the word aloud and listen for the letters that stay.',
      },
      {
        slug: 'choosing-contractions',
        title: 'Choosing Contractions',
        moduleId: 'grade2',
        summary: 'When two signs could fit, which one wins. A review of every family.',
        intro: [
          'You have now met every family of contractions. In real words they meet, and sometimes two signs could stand for the same letters. ICEB rule 10.10, Preference, says which one to write. A few ideas cover most words.',
          'Fewer cells wins. “meander” uses the sign for “and,” not “ea.” “dancer” uses the ending “ance,” not “er.” “timer” is the two-cell word “time,” then r.',
          `A strong contraction (${STRONG_CONTRACTION_TEXTS.slice(0, -1).join(', ')} or ${STRONG_CONTRACTION_TEXTS[STRONG_CONTRACTION_TEXTS.length - 1]}) beats a groupsign when it costs no extra cells: “other” uses “the,” not “th,” and “offer” uses “of,” not “ff.” But “thence” is “th” and the ending “ence,” because that is shorter.`,
          '“be,” “con” and “dis” win when they are the first syllable, as in “distance.” In “beach” the first syllable is not “be,” so it is b, “ea,” then “ch.”',
          'Strong groupsigns beat lower ones: “bear” uses “ar,” not “ea.” And one-cell groupsigns beat two-cell words and endings that save nothing: “toner” is t, o, n, then “er,” not “one.”',
          `Write six winning signs below, then read ${PREFERENCE_WORDS.length} words, every one printed as an example under rule 10.10.`,
        ],
        chars: [
          contractionItem('and'),
          contractionItem('the'),
          contractionItem('of'),
          contractionItem('ar', 'strong-groupsign'),
          finalGroupsignItem('ance'),
          initialLetterItem('time'),
        ],
        readingWords: PREFERENCE_WORDS.map((p) => p.word),
        readingIntro:
          'Each word is in contracted braille, the way the rulebook prints it. Before you check, name the sign that won.',
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'review' },
        tip: 'When two signs could fit, count the cells: the shorter spelling wins. Next, what happens where two words are joined into one.',
      },
      {
        slug: 'compound-words',
        title: 'Compound Words',
        moduleId: 'grade2',
        summary: 'Why “carthorse” has no “th”: signs stop at the join between two words.',
        intro: [
          'Many English words are two words joined: cart and horse make “carthorse.” Spell the join with a contraction and the reader sees the wrong word: with “th,” carthorse starts to read as “car-thorse.”',
          'ICEB rule 10.11.1 settles it: in a compound word, never use a groupsign whose letters sit on both sides of the join. Use any sign that fits inside either part.',
          'So “fathead” has no “th,” “pineapple” no “ea,” “toenail” no “en” and “dumbbell” no “bb.” But “tearoom” keeps the “ea” of tea, and “northeast” keeps the “th” of north and the “ea” and “st” of east.',
          'Two more rules finish the picture. A sign that ends the first word stays, so “egghead” keeps its “gg” and “seashore” its “ea” (rule 10.11.8). And when you hear the h, as in “knighthood,” t and h are spelled out (rule 10.11.2).',
          `Write four signs that a join can split below, then read ${COMPOUND_WORDS.length} words, every one printed as an example under rule 10.11.`,
        ],
        chars: [
          contractionItem('th', 'strong-groupsign'),
          contractionItem('sh', 'strong-groupsign'),
          contractionItem('ea', 'lower-groupsign'),
          contractionItem('gg', 'lower-groupsign'),
        ],
        readingWords: COMPOUND_WORDS.map((b) => b.word),
        readingNotes: COMPOUND_WORDS.map((b) => b.note),
        readingIntro:
          'Each word is in contracted braille, the way the rulebook prints it. Before you check, find the join and say which sign it stopped.',
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'compounds' },
        tip: 'Find the join first. A sign may sit inside either word, never across the join. Next, prefixes and suffixes, where the rule is different.',
      },
      {
        slug: 'prefixes-and-suffixes',
        title: 'Prefixes and Suffixes',
        moduleId: 'grade2',
        summary: 'When a sign may reach across a prefix or suffix, and the exceptions.',
        intro: [
          'A prefix (re, mis, dis) or a suffix (dom, able, ly) is not a word of its own, so the join is weaker than in a compound word. ICEB rule 10.11 lets a groupsign reach across it, with a few exceptions.',
          'Across a prefix, use the sign (rule 10.11.5): “mistake” uses “st,” and “reread” and “derail” use “er.” The rule names er, ed, en, of and st in particular. A prefix can even make room for a sign the plain word lacks: “disease” uses “ea” (rule 10.11.6).',
          'The exceptions: “ea” never joins a prefix to the rest of the word, so “readjust” spells out e and a (rule 10.11.4). And when “be,” “con” or “dis” is the first syllable, its own sign wins: “berate” and “dishonest” (rule 10.11.3). Where you hear the h, as in “mishap,” s and h are spelled out (rule 10.11.2).',
          'Across a suffix, use the sign too (rule 10.11.7): “freedom” uses “ed” and “likeable” uses “ea.” “stiffly” keeps the “ff” that ends stiff (rule 10.11.8). Only when a sign would hide the word is it dropped: “fruity” is fruit and y, not the ending “ity.”',
          `Write five signs below, then read ${AFFIX_WORDS.length} words, every one printed as an example under rule 10.11.`,
        ],
        chars: [
          contractionItem('be', 'lower-groupsign'),
          contractionItem('dis', 'lower-groupsign'),
          contractionItem('er'),
          contractionItem('ed'),
          contractionItem('st', 'strong-groupsign'),
        ],
        readingWords: AFFIX_WORDS.map((b) => b.word),
        readingNotes: AFFIX_WORDS.map((b) => b.note),
        readingIntro:
          'Each word is in contracted braille, the way the rulebook prints it. Before you check, find the prefix or suffix and say whether a sign crosses it.',
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'affixes' },
        tip: 'Across a prefix or suffix, use the sign, except “ea” after a prefix, “be,” “con” or “dis” as the first syllable, and a sign that would hide the word. Next, how to write a letter on its own.',
      },
      {
        slug: 'letters-on-their-own',
        title: 'Letters on Their Own',
        moduleId: 'grade2',
        summary: 'Now that b means “but,” how to write just the letter b.',
        intro: [
          'In contracted braille most letters are also words: on its own, b is “but” and p is “people.” So how do you write just the letter? ICEB rule 5.7.1 answers: put the grade 1 indicator in front.',
          P(
            'The {name:grade1Symbol} ({dots:grade1Symbol}) says “the next cell is a plain letter, not a contraction.” You need it whenever a letter stands alone, with a space or punctuation on each side: a list of letters, an initial, “plan b.”',
          ),
          `${WORDSIGN_LETTERS.length} letters, b to z without i and o, are alphabetic wordsigns, so a lone one takes the indicator. a, i and o never need it, because on their own they have no contraction meaning (rule 5.2.1).`,
          'With a capital, the grade 1 indicator comes first, then the capital indicator, as in “Mrs X” (rule 5.8.1). Inside a word, or written just before a number, a letter is not standing alone and needs nothing: “p7.” Just after a number it is different: a letter from a to j needs the grade 1 indicator, or “3b” would read as 32 (rule 6.5.2).',
          'Letter groups need it too when they would read as a shortform: “al” on its own is the shortform for “also,” so the letters al take the grade 1 indicator (rule 5.7.2).',
          `Write the indicator and three lone letters below, then read ${GRADE1_EXAMPLES.length} examples, every one printed in the rulebook under rule 5.2.1 or 5.7.`,
        ],
        chars: [
          signItem(INDICATORS.grade1Symbol, 'Before a letter standing alone: {dots:grade1Symbol}.'),
          {
            print: 'b on its own',
            cells: letterOnItsOwn('b'),
            cellNames: ['grade 1 indicator', 'letter b'],
            note: 'Without the indicator, b on its own reads as “but.”',
            source: 'standalone',
          },
          {
            print: 'X on its own',
            cells: letterOnItsOwn('X'),
            cellNames: ['grade 1 indicator', 'capital letter indicator', 'letter x'],
            note: 'The grade 1 indicator comes before the capital indicator.',
            source: 'standalone',
          },
          letter('a', 'a, i and o need no indicator on their own.'),
        ],
        readingWords: GRADE1_EXAMPLES.map((e) => e.phrase),
        readingHeading: 'Read These Examples',
        readingItemName: 'example',
        readingNotes: GRADE1_EXAMPLES.map((e) => e.note),
        readingIntro:
          'Each example is in contracted braille, the way the rulebook prints it. Before you check, find every grade 1 indicator and say why it is there.',
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'standalone' },
        tip: 'Ask: could this letter be read as a word? If it stands alone and is not a, i or o, it needs the grade 1 indicator. Next, whole words spelled out letter by letter.',
      },
      {
        slug: 'spelling-it-out',
        title: 'Spelling It Out',
        moduleId: 'grade2',
        summary: 'How to write “s-p-e-l-l-i-n-g” with one indicator, not eight.',
        intro: [
          'Sometimes print spells a word out, letter by letter: “s-p-e-l-l-i-n-g.” In contracted braille, each of those lone letters could be read as a word (s is “so,” p is “people”). The last lesson put a grade 1 indicator before a lone letter. For a whole spelled word there is a shorter way.',
          P(
            'The {name:grade1Word} ({dots:grade1Word}) sets grade 1 for the rest of the word (ICEB rule 5.3). Put it once, before the first spelled letter. A space ends it.',
          ),
          P(
            'To end grade 1 partway through a word, use the {name:grade1Terminator} ({dots:grade1Terminator}), rule 5.5. In a stammer like “p-p-p-p-p-p-p-perishing,” it comes just before “perishing,” so that word gets its contractions back.',
          ),
          P(
            'For several spelled words in a row, the {name:grade1Passage} ({dots:grade1Passage}) opens grade 1 and the grade 1 terminator closes it (rule 5.4).',
          ),
          'Choose whatever takes the fewest cells (rule 5.9.1). With only one or two lone letters, as in “p-p-please,” a grade 1 indicator before each letter is shorter.',
          `Write the three signs below, then read ${SPELLED_WORDS.length} examples, every one printed in the rulebook.`,
        ],
        chars: [
          signItem(INDICATORS.grade1Word, 'Before a spelled word: {dots:grade1Word}.'),
          signItem(
            INDICATORS.grade1Terminator,
            'Ends grade 1 partway through a word, or after a passage: {dots:grade1Terminator}.',
          ),
          signItem(INDICATORS.grade1Passage, 'Before several spelled words in a row: {dots:grade1Passage}.'),
        ],
        readingWords: SPELLED_WORDS.map((b) => b.word),
        readingHeading: 'Read These Examples',
        readingItemName: 'example',
        readingNotes: SPELLED_WORDS.map((b) => b.note),
        readingIntro:
          'Each example is in contracted braille, the way the rulebook prints it. Before you check, find where grade 1 starts and where it ends.',
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'spelling' },
        tip: 'Use the fewest indicators and cells (rule 5.9.1). Often that is one word indicator at the start, as in c-h-e-e-s-e. But in d-d-d-dictionary a grade 1 indicator before each d is shorter than a word indicator and a terminator. Next, abbreviations.',
      },
      {
        slug: 'abbreviations',
        title: 'Abbreviations',
        moduleId: 'grade2',
        summary: 'Why “FORTRAN” starts with the “for” sign: contractions still count in abbreviations.',
        intro: [
          'Abbreviations and acronyms are written with the same contractions as any word (ICEB rule 10.12.2). “START” uses “st” and “ar,” “Inc.” uses “in” and “cont.” uses “con.”',
          'There is one exception (rule 10.12.1). When the letters are said one by one, as in W-H-O for the World Health Organization, do not use a contraction for them. If you are not sure how it is said, use the contraction.',
          'A short abbreviation can be a whole word in braille. “Can,” short for Canada, is written with the wordsign for “can”: same letters, same sign. But “St.” is written s, t: on its own, the “st” sign means “still.”',
          P(
            'The grade 1 rules still apply. The letters cd on their own are the shortform for “could,” so “CD” starts with the {name:grade1Symbol}, then the {name:capitalWord}.',
          ),
          `Write four signs below, then read ${ABBREVIATION_EXAMPLES.length} abbreviations, every one printed in the rulebook: ${ABBREVIATIONS.length} under rule 10.12.2, then ${SAID_AS_LETTERS.length} said letter by letter, under rule 10.12.1.`,
        ],
        chars: [
          signItem(INDICATORS.capitalWord, 'Before a word in capitals: {dots:capitalWord}.'),
          contractionItem('for', 'strong-contraction'),
          contractionItem('st', 'strong-groupsign'),
          contractionItem('con', 'lower-groupsign'),
        ],
        readingWords: ABBREVIATION_EXAMPLES.map((b) => b.word),
        readingHeading: 'Read These Abbreviations',
        readingItemName: 'abbreviation',
        readingNotes: ABBREVIATION_EXAMPLES.map((b) => b.note),
        readingIntro:
          'Each abbreviation is in contracted braille, the way the rulebook prints it. Before you check, find every contraction and every indicator.',
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'abbreviations' },
        tip: 'Ask how the abbreviation is said. Said as a word, or a plain shortening: contract it. Said letter by letter: spell those letters out.',
      },
      {
        slug: 'words-split-across-lines',
        title: 'Words Split Across Lines',
        moduleId: 'grade2',
        summary: 'How braille divides a word at the end of a line, and which contractions change.',
        intro: [
          P(
            'In printed braille, a word too long for the end of a line is divided with a {name:hyphen} ({dots:hyphen}), and the rest goes on the next line (ICEB rule 10.13). Divide between syllables, even when that loses a contraction.',
          ),
          'A contraction that only works for a whole word is not used for a part. “child” in childlike is not the wordsign for “child,” and a shortform is never split.',
          'Some groupsigns cannot start the new line: “ing,” the final-letter groupsigns such as “ful,” and “be,” “con” and “dis,” which are not used just before the hyphen either. “ea,” “bb,” “cc,” “ff” and “gg” are not used on either side of the split: “peanut” ends the line with p, e, a, hyphen (rules 10.13.9 and 10.13.10). And a run of lower signs before the hyphen needs a sign with upper dots, or its last lower groupsign is spelled out.',
          `Write the hyphen below, then read ${DIVIDED_WORDS.length} divided words, every one printed in the rulebook (rules 10.13.1 to 10.13.12). Each shows its two lines.`,
        ],
        chars: [signItem(PUNCTUATION.hyphen, 'At the end of the first line: {dots:hyphen}.')],
        readingWords: DIVIDED_WORDS.map((d) => d.word),
        readingLines: DIVIDED_WORDS.map((d) => d.lines),
        readingHeading: 'Read These Divided Words',
        readingItemName: 'word',
        readingNotes: DIVIDED_WORDS.map((d) => d.note),
        readingIntro:
          'Each word is split across two braille lines, the way the rulebook prints it. Read both lines as one word, then check yourself.',
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        tip: 'At the end of a line, a hyphen means the word goes on. Read the next line as the rest of the same word.',
      },
      {
        slug: 'italic-bold-underline',
        title: 'Italic, Bold and Underline',
        moduleId: 'grade2',
        summary: 'How braille shows the emphasis print shows with italics, bold and underlining.',
        intro: [
          'Print stresses a word with italics, bold or underlining. Braille shows it with typeform indicators (ICEB section 9). Each one is two cells: the first says which typeform, the second says how far it reaches.',
          P(
            'For italics: the {name:italicSymbol} ({dots:italicSymbol}) covers the next letter only. The {name:italicWord} ({dots:italicWord}) covers the rest of the word, up to the next space.',
          ),
          P(
            'Three words or more are a passage: the {name:italicPassage} ({dots:italicPassage}) starts it, and the {name:italicTerminator} ({dots:italicTerminator}) ends it after the last letter. The terminator also ends italics partway through a word, as in “textbook” with only “text” in bold.',
          ),
          P(
            'Bold and underlining work the same way with their own first cell: the {name:boldWord} is {dots:boldWord} and the {name:underlineWord} is {dots:underlineWord}. Only the first cell changes.',
          ),
          'Contractions still apply. Before a contraction, a symbol indicator covers only its first letter, and a word indicator covers the whole word.',
          `Write the four italic indicators and two word indicators below, then read ${TYPEFORM_EXAMPLES.length} examples, every one printed in the rulebook under section 9. When you check, the emphasized print is shown in italic, bold or underline, and the note says which.`,
        ],
        chars: [
          signItem(INDICATORS.italicSymbol, 'The next letter or symbol: {dots:italicSymbol}.'),
          signItem(INDICATORS.italicWord, 'The rest of the word: {dots:italicWord}.'),
          signItem(INDICATORS.italicPassage, 'Three words or more: {dots:italicPassage}.'),
          signItem(INDICATORS.italicTerminator, 'Ends a passage, or italics inside a word: {dots:italicTerminator}.'),
          signItem(INDICATORS.boldWord, 'A bold word: {dots:boldWord}.'),
          signItem(INDICATORS.underlineWord, 'An underlined word: {dots:underlineWord}.'),
        ],
        readingWords: TYPEFORM_EXAMPLES.map((e) => e.phrase),
        readingHeading: 'Read These Examples',
        readingItemName: 'example',
        readingNotes: TYPEFORM_EXAMPLES.map((e) => e.note),
        readingEmphasis: TYPEFORM_EXAMPLES.map((e) => e.emphasis),
        readingIntro:
          'Each example is in contracted braille, the way the rulebook prints it. Before you check, say which letters are emphasized and how.',
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'typeforms' },
        tip: 'Read the second cell first: it tells you how far the emphasis reaches. The first cell tells you which kind.',
      },
      {
        slug: 'quotes-and-apostrophes',
        title: 'Quotes and Apostrophes',
        moduleId: 'grade2',
        summary: 'Single quotes, quotes inside quotes, and telling an apostrophe from a closing quote.',
        intro: [
          P(
            'Double quotation marks are one cell each: the {name:openQuote} ({dots:openQuote}) and the {name:closeQuote} ({dots:closeQuote}), ICEB rule 7.6.1. Straight quotes in print are written the same way.',
          ),
          P(
            'Single quotation marks are two cells: {dots:openSingleQuote} to open and {dots:closeSingleQuote} to close (rule 7.6.2). When there is a quote inside a quote, follow print for which marks are double and which are single (rule 7.6.3).',
          ),
          P(
            'The {name:apostrophe} is one cell, {dots:apostrophe} (rule 7.6.6). In print, an apostrophe and a closing single quote are often the very same mark. Ask what it does: if it closes a quote, it is a quotation mark; if it stands for missing letters or shows belonging, as in “’Tis” or “Jones’,” it is an apostrophe.',
          ),
          `Write the three signs below, then read ${QUOTE_EXAMPLES.length} examples, every one printed in the rulebook.`,
        ],
        chars: [
          signItem(PUNCTUATION.openSingleQuote, 'Opens a single quote: {dots:openSingleQuote}.'),
          signItem(PUNCTUATION.closeSingleQuote, 'Closes a single quote: {dots:closeSingleQuote}.'),
          signItem(PUNCTUATION.apostrophe, 'Missing letters or belonging: {dots:apostrophe}.'),
        ],
        readingWords: QUOTE_EXAMPLES.map((b) => b.word),
        readingHeading: 'Read These Examples',
        readingItemName: 'example',
        readingNotes: QUOTE_EXAMPLES.map((b) => b.note),
        readingIntro:
          'Each example is in contracted braille, the way the rulebook prints it. Before you check, find every quotation mark and every apostrophe, and say which is which.',
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'quotes' },
        tip: 'At the end of a word, ask what the mark does. If it closes a quote, it is two cells. If it stands for missing letters or shows belonging, it is the one-cell apostrophe. Next, money, percent and other symbols.',
      },
      {
        slug: 'symbols',
        title: 'Money, Percent and Other Symbols',
        moduleId: 'grade2',
        summary: 'The braille for &, @, $, ¢, €, £, #, % and the math signs.',
        intro: [
          'Print is full of symbols: prices, email addresses, percentages, sums. Braille writes each one where print does (ICEB section 3), and most of them take two cells.',
          P(
            `Money signs share a first cell, ${describeCell(SYMBOLS.dollar.cells[0])}. The second cell is a letter: s for the {name:dollar} ({dots:dollar}), c for the {name:cent}, e for the {name:euro} and l for the {name:pound}. Write the sign where print puts it: “$6” starts with the dollar sign, “10¢” ends with the cent sign.`,
          ),
          P(
            'The {name:ampersand} ({dots:ampersand}) and the {name:at} ({dots:at}) use the same first cell too. The {name:percent} is {dots:percent} and the {name:hash} (#) is {dots:hash}.',
          ),
          P(
            `The math signs start with ${describeCell(SYMBOLS.plus.cells[0])}: the {name:plus} is {dots:plus} and the {name:equals} is {dots:equals}. In ordinary text, keep the spaces print gives them.`,
          ),
          `Write the eight signs below, then read ${SYMBOL_EXAMPLES.length} examples, every one printed in the rulebook under section 3.`,
        ],
        chars: [
          signItem(SYMBOLS.dollar),
          signItem(SYMBOLS.cent),
          signItem(SYMBOLS.euro),
          signItem(SYMBOLS.pound),
          signItem(SYMBOLS.ampersand),
          signItem(SYMBOLS.at),
          signItem(SYMBOLS.percent),
          signItem(SYMBOLS.hash),
        ],
        readingWords: SYMBOL_EXAMPLES.map((e) => e.phrase),
        readingHeading: 'Read These Examples',
        readingItemName: 'example',
        readingNotes: SYMBOL_EXAMPLES.map((e) => e.note),
        readingIntro:
          'Each example is in contracted braille, the way the rulebook prints it. Find the symbol first, then read the words around it.',
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'symbols' },
        tip: `A first cell of ${describeCell(SYMBOLS.dollar.cells[0])} alone often starts a symbol. Read the next cell to learn which one.`,
      },
      {
        slug: 'dates-times-and-fractions',
        title: 'Dates, Times and Fractions',
        moduleId: 'grade2',
        summary: 'Phone numbers, dates and times with spaces, and fractions like ½.',
        intro: [
          'For dates, times, money, phone numbers and postal codes, follow print: the same punctuation, in the same order (ICEB rule 6.7.1). You already know the rest: a period or comma keeps a number going, and a colon, hyphen or slash ends it.',
          P(
            'Some numbers have spaces inside them, like the population 3 245 000. When a space is part of one number, write the {name:numericSpace} ({dots:numericSpace}) in its place (rule 6.6.1). The number goes on, so the next digit has no numeric indicator.',
          ),
          P(
            'A fraction printed one number above the other, like ½, uses the {name:fractionLine} ({dots:fractionLine}) between the two numbers, all under one numeric indicator (rule 11.3.1). If print writes the fraction with a slash, as in 3/8, braille uses the slash too (rule 11.3.3).',
          ),
          `Write the two signs below, then read ${NUMBER_EXAMPLES.length} examples, every one printed in the rulebook.`,
        ],
        chars: [
          signItem(INDICATORS.numericSpace, 'A space inside one number: {dots:numericSpace}, then the next digit.'),
          signItem(INDICATORS.fractionLine, 'Between the top and bottom of a fraction: {dots:fractionLine}.'),
        ],
        readingWords: NUMBER_EXAMPLES.map((b) => b.word),
        readingHeading: 'Read These Examples',
        readingItemName: 'example',
        readingNotes: NUMBER_EXAMPLES.map((b) => b.note),
        readingIntro:
          'Each example is in contracted braille, the way the rulebook prints it. Before you check, find every numeric indicator and say where each number ends.',
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'numbers' },
        tip: 'Ask whether a space is inside one number or between two. Inside one number, it is a numeric space and the number goes on. Between two, the next number needs its own numeric indicator.',
      },
      {
        slug: 'accented-letters',
        title: 'Accented Letters',
        moduleId: 'grade2',
        summary: 'How braille writes é, è, ê, ü, ç, ñ and other letters with accents.',
        intro: [
          'English borrows words with accents: café, crème brûlée, señor, naïve. Braille writes each accent with a modifier, a sign of its own (ICEB 4.2).',
          'The modifier always comes before the letter it marks, whether print puts the accent above, below or through the letter. “é” is the acute accent, then e.',
          P(
            `Most modifiers start with ${describeCell(MODIFIERS.acute.cells[0])}: the {name:acute} is {dots:acute}, the {name:grave} is {dots:grave}, the {name:circumflex} is {dots:circumflex}, the {name:diaeresis} is {dots:diaeresis}, the {name:cedilla} is {dots:cedilla} and the {name:tilde} is {dots:tilde}.`,
          ),
          'Before a capital, the capital indicator comes first: “É” is the capital indicator, the acute accent, then e.',
          'A letter with an accent is never part of a contraction. In “théâtre” the é is accented, so “the” is not contracted, and th is.',
          `Write the six accents below, then read ${ACCENT_EXAMPLES.length} examples, every one printed in the rulebook under rule 4.2.`,
        ],
        chars: [
          signItem(MODIFIERS.acute),
          signItem(MODIFIERS.grave),
          signItem(MODIFIERS.circumflex),
          signItem(MODIFIERS.diaeresis),
          signItem(MODIFIERS.cedilla),
          signItem(MODIFIERS.tilde),
        ],
        readingWords: ACCENT_EXAMPLES.map((e) => e.phrase),
        readingHeading: 'Read These Examples',
        readingItemName: 'example',
        readingNotes: ACCENT_EXAMPLES.map((e) => e.note),
        readingIntro:
          'Each example is in contracted braille, the way the rulebook prints it. Find each modifier, then the letter after it.',
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'accents' },
        tip: 'When you meet a cell you do not expect before a letter, check whether it is an accent.',
      },
      {
        slug: 'greek-letters',
        title: 'Greek Letters',
        moduleId: 'grade2',
        summary: 'Greek letters such as π, Σ and Ω in English text.',
        intro: [
          P(
            'A Greek letter in English text is two cells (ICEB rule 4.5): {fact:greekPrefix}, then a cell. For most letters the second cell is the English letter of the same sound: pi is {fact:greekPrefix}, then p, and sigma is {fact:greekPrefix}, then s.',
          ),
          P(
            'Five are different. Eta uses the cell for “wh” ({dots:greek-eta}), theta the cell for “th” ({dots:greek-theta}), chi the cell for “and” ({dots:greek-chi}), psi the letter y ({dots:greek-psi}) and omega the letter w ({dots:greek-omega}).',
          ),
          P(
            'Capitals work as they do in English. One capital Greek letter takes the {name:capitalLetter} first; a run of them, as in a club name like ΦΒΚ, takes the {name:capitalWord}.',
          ),
          `Write the four letters below, then read ${GREEK_EXAMPLES.length} examples, every one printed in the rulebook (rule 4.5.1).`,
        ],
        chars: ['greek-alpha', 'greek-pi', 'greek-sigma', 'greek-omega'].map((id) => {
          const g = GREEK_LETTERS.find((x) => x.id === id)!;
          return signItem(g, `${g.print}: {dots:${id}}.`);
        }),
        readingWords: GREEK_EXAMPLES.map((b) => b.word),
        readingHeading: 'Read These Examples',
        readingItemName: 'example',
        readingNotes: GREEK_EXAMPLES.map((b) => b.note),
        readingIntro: P(
          'Each example is in contracted braille, the way the rulebook prints it. Before you check, find every {fact:greekPrefix} and the cell after it.',
        ),
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'greek' },
        tip: P(
          'Standing alone or starting a word, {fact:greekPrefix} and a letter is a Greek letter. After letters inside a word, the same cells are a final groupsign, such as “less.”',
        ),
      },
      {
        slug: 'degrees-feet-and-inches',
        title: 'Degrees, Feet and Inches',
        moduleId: 'grade2',
        summary: 'The degree sign and the primes, in temperatures, heights and map readings.',
        intro: [
          P(
            'The {name:degree} is two cells, {dots:degree} (ICEB rule 3.11). Follow print and write it where print puts it: straight after the number in “21°C,” after a space in “60 °.”',
          ),
          P(
            'The {name:prime} ({dots:prime}) marks feet or minutes, and the {name:doublePrime} ({dots:doublePrime}) marks inches or seconds (rules 3.11.1 and 3.15.1). They are symbols, not quotation marks: “6′” is six feet.',
          ),
          'Each of these signs ends the number before it. A number after one, as in 5′10″, starts with a new numeric indicator.',
          P(
            'A lone letter may still need the {name:grade1Symbol}. In “70° F” the F stands alone, where it could be read as the word “from.” In “21°C” the C is part of the same word, so it needs none.',
          ),
          `Write the three signs below, then read ${MEASURE_EXAMPLES.length} examples, every one printed in the rulebook.`,
        ],
        chars: [
          signItem(SYMBOLS.degree, 'Degrees: {dots:degree}.'),
          signItem(SYMBOLS.prime, 'Feet or minutes: {dots:prime}.'),
          signItem(SYMBOLS.doublePrime, 'Inches or seconds: {dots:doublePrime}.'),
        ],
        readingWords: MEASURE_EXAMPLES.map((b) => b.word),
        readingHeading: 'Read These Examples',
        readingItemName: 'example',
        readingNotes: MEASURE_EXAMPLES.map((b) => b.note),
        readingIntro:
          'Each example is in contracted braille, the way the rulebook prints it. Before you check, find every numeric indicator and the sign that ends each number.',
        practiceGameId: 'contraction-sprint',
        practiceGameLabel: 'Contraction Sprint',
        practiceGameProps: { focus: 'measures' },
        tip: 'A degree sign or prime ends the number. If another number follows, it needs its own numeric indicator.',
      },
    ],
  },
  {
    id: 'bring-it-together',
    title: 'Bring It Together',
    blurb: 'Read real sentences and plan your next steps.',
    lessons: [
      {
        slug: 'reading-sentences',
        title: 'Reading Contracted Sentences',
        moduleId: 'bring-it-together',
        summary: 'Combine letters and contractions into full sentences.',
        intro: [
          'Real braille mixes letters and contractions in every sentence. Read the six sentences below: each is built only from signs you have learned, and you can check each one yourself.',
          'Then write three of the most common contractions, “the,” “and,” and “of,” to open the Sentence Decoder and read more.',
        ],
        chars: [contractionItem('the'), contractionItem('and'), contractionItem('of')],
        readingHeading: 'Read These Sentences',
        readingItemName: 'sentence',
        readingIntro:
          'Read one word at a time: a space ends each word. Then open the sentence to check yourself and see the contractions it uses.',
        readingWords: READING_SENTENCES.map((r) => r.sentence),
        readingNotes: READING_SENTENCES.map((r) => `contractions: ${r.contractions.join(', ')}`),
        practiceGameId: 'sentence-decoder',
        practiceGameLabel: 'Sentence Decoder',
        practiceGameProps: { fixedLevel: 'advanced' },
        tip: 'A cell standing alone between spaces is often a whole word: “c” alone is “can,” and the cell for “the” alone is “the.” Fluency comes from meeting these patterns again and again.',
      },
      {
        slug: 'wrap-up',
        title: 'Wrap-Up & Next Steps',
        moduleId: 'bring-it-together',
        summary: 'Celebrate, and choose where to go next.',
        intro: [
          'You’ve gone from a blank cell to the whole of contracted braille: capitals, numbers, punctuation, every family of contractions, compound words and prefixes, spelled words, abbreviations, shortforms, bold and italic, symbols and accented letters. From here, fluency is a matter of practice.',
          'Mark this lesson complete below, then play a round of Braille Bingo. Keep the practice games in rotation, and when you’re ready for personalized instruction, the summer course and 1-on-1 sessions are here for you.',
        ],
        chars: [],
        practiceGameId: 'bingo',
        practiceGameLabel: 'Braille Bingo',
        tip: 'Consistency beats intensity. Even a few minutes a day builds lasting recognition.',
      },
    ],
  },
];

/* ── Derived helpers ───────────────────────────────────────────────────────── */

export const ALL_LESSONS: Lesson[] = COURSE_MODULES.flatMap((m) => m.lessons);

export const LESSON_SLUGS: string[] = ALL_LESSONS.map((l) => l.slug);

export const TOTAL_LESSONS = ALL_LESSONS.length;

export function getLessonBySlug(slug: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.slug === slug);
}

export function getLessonIndex(slug: string): number {
  return ALL_LESSONS.findIndex((l) => l.slug === slug);
}

export function getModuleForLesson(lesson: Lesson): CourseModule | undefined {
  return COURSE_MODULES.find((m) => m.id === lesson.moduleId);
}

/** Previous / next lesson slugs for in-lesson navigation (null at the ends). */
export function getAdjacentLessons(slug: string): { prev: Lesson | null; next: Lesson | null } {
  const idx = getLessonIndex(slug);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? ALL_LESSONS[idx - 1] : null,
    next: idx < ALL_LESSONS.length - 1 ? ALL_LESSONS[idx + 1] : null,
  };
}

/** Every uncontracted print string the course shows as braille (checked against liblouis). */
export function brailleInventory(): InventoryItem[] {
  const items: InventoryItem[] = [];
  for (const lesson of ALL_LESSONS) {
    const where = `lesson:${lesson.slug}`;
    for (const ex of lesson.examples ?? []) {
      items.push({ where, print: ex.print, table: 'g1', cells: transcribeTokens(ex.print).flatMap((t) => t.cells) });
    }
    for (const c of lesson.chars) {
      if (c.source === 'letter' || c.source === 'print')
        items.push({ where, print: c.print, table: 'g1', cells: c.cells });
      // A wordsign or strong contraction shown for a whole word must be how contracted braille writes that word.
      const wholeWord = ['alphabetic-wordsign', 'strong-contraction', 'strong-wordsign', 'lower-wordsign'];
      if (c.source === 'contraction' && wholeWord.includes(c.contractionKind!))
        items.push({ where, print: c.print, table: 'g2', cells: c.cells });
    }
  }
  // Words the lessons spell out in contracted braille.
  items.push({ where: 'lesson:strong-groupsigns', print: 'bath', table: 'g2', cells: BATH.cells });
  for (const ex of Object.values(LOWER_WORDSIGN_EXAMPLES))
    items.push({ where: 'lesson:lower-wordsigns', print: ex.word, table: 'g2', cells: ex.cells });
  for (const l of ['b', 'X'])
    items.push({ where: 'lesson:letters-on-their-own', print: l, table: 'g2', cells: letterOnItsOwn(l) });
  for (const lesson of ALL_LESSONS)
    (lesson.readingWords ?? []).forEach((w, i) => {
      const lines = lesson.readingLines?.[i];
      if (lines) {
        // A word divided between braille lines: each line is checked as the print it shows.
        for (const line of lines)
          items.push({ where: `lesson:${lesson.slug}`, print: line.word, table: 'g2', cells: line.cells });
        return;
      }
      const emphasis = lesson.readingEmphasis?.[i];
      items.push({
        where: `lesson:${lesson.slug}`,
        print: w.word,
        table: 'g2',
        cells: w.cells,
        ...(emphasis ? { emphasis } : {}),
      });
    });
  return items;
}
