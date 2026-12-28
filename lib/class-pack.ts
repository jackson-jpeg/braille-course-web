/**
 * The World Braille Day class pack (/world-braille-day/class-pack): one twenty minute lesson for a
 * room of sighted and blind children together.
 *
 * Four pieces, all built from this file so they can never disagree:
 *   1. the class sheet in large print, with every line also drawn in braille (/sheet);
 *   2. the same sheet as two BRF files for an embosser, 40 cells by 25 lines: uncontracted (grade 1), the
 *      letters the sighted children are learning, and contracted (grade 2), what a braille reader reads
 *      every day (BRF_FILES);
 *   3. the egg carton sheet: the alphabet made with six pebbles in a six-cup egg carton, for a room with
 *      no embosser at all (/egg-carton);
 *   4. the teacher's page: what to say, minute by minute (the pack's own page).
 *
 * The braille drawn on the pages is uncontracted UEB from lib/braille/transcribe.ts; the contracted
 * file's words are built piece by piece with contractedPhrase (CONTRACTED_SPECS). Both are checked
 * against liblouis through brailleInventory() like the rest of the site. Each BRF is those cells written
 * as North American Braille ASCII; __tests__/site/class-pack.test.ts checks its page size and each line, and
 * scripts/braille/check-class-pack-brf.py compares it with liblouis' own BRF output.
 */
import { type InventoryItem } from '@/lib/braille/inventory';
import { describeCell, renderProse } from '@/lib/braille/prose';
import { contractedPhrase } from '@/lib/braille/contracted';
import { type BrailleToken, transcribeTokens } from '@/lib/braille/transcribe';
import { type Cell, LETTER_CELLS } from '@/lib/braille/ueb';

/* ── The class sheet ─────────────────────────────────────────────────────── */

export type SheetBlock =
  | { kind: 'title'; print: string }
  | { kind: 'heading'; print: string }
  /** A sentence or two, written as a paragraph. */
  | { kind: 'paragraph'; print: string }
  /** A row of letters with a space between each, read across. */
  | { kind: 'letters'; print: string };

/**
 * The class sheet, top to bottom. Facts about Louis Braille are the ones the World Braille Day page
 * already gives (Britannica): born January 4, 1809, in France; blind after an accident at three;
 * his six-dot code at fifteen.
 */
export const SHEET: readonly SheetBlock[] = [
  { kind: 'title', print: 'World Braille Day' },
  { kind: 'paragraph', print: 'January 4 is the birthday of Louis Braille.' },
  { kind: 'heading', print: 'The alphabet' },
  { kind: 'letters', print: 'a b c d e f g h i j' },
  { kind: 'letters', print: 'k l m n o p q r s t' },
  { kind: 'letters', print: 'u v w x y z' },
  { kind: 'heading', print: 'Louis Braille' },
  { kind: 'paragraph', print: 'Louis was born on January 4, 1809, in France.' },
  { kind: 'paragraph', print: 'An accident when he was 3 left him blind.' },
  { kind: 'paragraph', print: 'At 15, he made a way to read and write with six dots.' },
  { kind: 'heading', print: 'Your turn' },
  { kind: 'paragraph', print: 'Find the letters of your name. Write your name in braille.' },
  { kind: 'paragraph', print: 'Happy birthday, Louis!' },
];

export function sheetTokens(block: SheetBlock): BrailleToken[] {
  return transcribeTokens(block.print);
}

/** A row of letters in contracted braille: a letter standing alone other than a, i and o would read as a
 * wordsign ("b" as "but"), so it takes the grade 1 symbol indicator (ICEB 5.7.1). */
function letterRowSpecs(row: string): string[] {
  return row.split(' ').flatMap((l, i) => [...(i > 0 ? ['= '] : []), ...('aio'.includes(l) ? [] : ['|g1']), `=${l}`]);
}

/**
 * The same sheet in contracted UEB, one list of pieces per SHEET block, in the same order. Each piece is
 * a contraction the course teaches, a plain run of print ("=..."), or an indicator; contractedPhrase
 * checks that the pieces spell the line, and the oracle checks every line against liblouis.
 */
export const CONTRACTED_SPECS: readonly (readonly string[])[] = [
  ['^world/initial-letter', '= ', '^braille/shortform', '= ', '^day/initial-letter'],
  [
    '^j',
    '=anu',
    'ar',
    '=y 4 is ',
    'the/strong-contraction',
    '= bir',
    'th',
    'day/initial-letter',
    '= ',
    'of/strong-contraction',
    '= ',
    '^l',
    'ou',
    '=is ',
    '^braille/shortform',
    '|period',
  ],
  ['^the/strong-contraction', '= alphabet'],
  letterRowSpecs('a b c d e f g h i j'),
  letterRowSpecs('k l m n o p q r s t'),
  letterRowSpecs('u v w x y z'),
  ['^l', 'ou', '=is ', '^braille/shortform'],
  [
    '^l',
    'ou',
    '=is ',
    'was/lower-wordsign',
    '= born on ',
    '^j',
    '=anu',
    'ar',
    '=y 4, 1809, ',
    'in/lower-wordsign',
    '= ',
    '^f',
    '=r',
    'ance/final-groupsign',
    '|period',
  ],
  [
    '=An a',
    'cc/lower-groupsign',
    '=id',
    'en/lower-groupsign',
    '=t ',
    'wh',
    'en/lower-groupsign',
    '= he ',
    'was/lower-wordsign',
    '= 3 left ',
    'him/shortform',
    '= ',
    'blind/shortform',
    '|period',
  ],
  [
    '=At 15, he made a way to r',
    'ea/lower-groupsign',
    '=d ',
    'and/strong-contraction',
    '= write ',
    'with/strong-contraction',
    '= six dots',
    '|period',
  ],
  ['^your/shortform', '= turn'],
  [
    '^f',
    'in/lower-groupsign',
    '=d ',
    'the/strong-contraction',
    '= ',
    'letter/shortform',
    '=s ',
    'of/strong-contraction',
    '= ',
    'your/shortform',
    '= ',
    'name/initial-letter',
    '|period',
    '= Write ',
    'your/shortform',
    '= ',
    'name/initial-letter',
    '= ',
    'in/lower-wordsign',
    '= ',
    'braille/shortform',
    '|period',
  ],
  ['=Happy bir', 'th', 'day/initial-letter', '=, ', '^l', 'ou', '=is', '|exclamation'],
];

export type BrailleGrade = 'uncontracted' | 'contracted';

/** The cells of one sheet block, spaces as blank cells. */
export function blockCells(index: number, grade: BrailleGrade): Cell[] {
  const block = SHEET[index];
  if (grade === 'uncontracted') return sheetTokens(block).flatMap((t) => t.cells);
  return contractedPhrase(block.print, [...CONTRACTED_SPECS[index]]).cells;
}

/* ── The BRF file ────────────────────────────────────────────────────────── */

export const BRF_CELLS_PER_LINE = 40;
export const BRF_LINES_PER_PAGE = 25;

/**
 * North American Braille ASCII: the character for each cell, indexed by the cell's dot bits (the
 * first dot is bit 0, the sixth is bit 5), so index 0 is a blank cell.
 */
const BRAILLE_ASCII = ' A1B\'K2L@CIF/MSP"E3H9O6R^DJG>NTQ,*5<-U8V.%[$+X!&;:4\\0Z7(_?W]#Y)=';

export function cellToBrailleAscii(cell: Cell): string {
  const bits = cell.reduce((n, d) => n | (1 << (d - 1)), 0);
  return BRAILLE_ASCII[bits];
}

export function cellsToBrailleAscii(cells: readonly Cell[]): string {
  return cells.map(cellToBrailleAscii).join('');
}

/** Words of a block as braille cells (the blank cell between words dropped), for filling lines. */
function brailleWords(cells: readonly Cell[]): Cell[][] {
  const words: Cell[][] = [[]];
  for (const c of cells) {
    if (c.length === 0) words.push([]);
    else words[words.length - 1].push(c);
  }
  return words.filter((w) => w.length > 0);
}

/** Fill lines of at most `width` cells, breaking only between words, first line from `firstIndent`. */
function fillLines(words: readonly Cell[][], width: number, firstIndent: number, runover: number): string[] {
  const lines: string[] = [];
  let line = ' '.repeat(firstIndent);
  let empty = true;
  for (const w of words) {
    const ascii = cellsToBrailleAscii(w);
    const indent = lines.length === 0 ? firstIndent : runover;
    if (ascii.length + indent > width) throw new Error(`class pack: a word is wider than a braille line: ${ascii}`);
    if (!empty && line.length + 1 + ascii.length > width) {
      lines.push(line);
      line = ' '.repeat(runover);
      empty = true;
    }
    line += (empty ? '' : ' ') + ascii;
    empty = false;
  }
  if (!empty) lines.push(line);
  return lines;
}

/**
 * The braille lines of the sheet, laid out as BANA Braille Formats 2016 does for a short handout:
 * the title and headings centered (a blank line before each heading), paragraphs starting in cell 3
 * with runover lines in cell 1, letter rows in cell 1. Lines carry no trailing spaces.
 */
export function brfBodyLines(grade: BrailleGrade): string[] {
  const out: string[] = [];
  for (const [index, block] of SHEET.entries()) {
    const words = brailleWords(blockCells(index, grade));
    if (block.kind === 'title' || block.kind === 'heading') {
      // A centered heading leaves at least three blank cells on each side (34 cells at most).
      const text = fillLines(words, BRF_CELLS_PER_LINE - 6, 0, 0);
      if (block.kind === 'heading' && out.length > 0) out.push('');
      for (const t of text) out.push(' '.repeat(Math.floor((BRF_CELLS_PER_LINE - t.length) / 2)) + t);
      if (block.kind === 'title') out.push('');
    } else if (block.kind === 'paragraph') {
      out.push(...fillLines(words, BRF_CELLS_PER_LINE, 2, 0));
    } else {
      out.push(...fillLines(words, BRF_CELLS_PER_LINE, 0, 0));
    }
  }
  return out;
}

/** The braille page number, "#a" for page 1, as North American Braille ASCII. */
export function braillePageNumber(page: number): string {
  return cellsToBrailleAscii(transcribeTokens(String(page)).flatMap((t) => t.cells));
}

/**
 * The whole BRF: one page of 25 lines, the braille page number at the right margin of line 25 with
 * at least three blank cells before it, lines ending CR LF, the page ending with a form feed.
 */
export function brfFile(grade: BrailleGrade): string {
  const body = brfBodyLines(grade);
  if (body.length > BRF_LINES_PER_PAGE - 2) throw new Error('class pack: the sheet no longer fits one braille page');
  const lines = [...body];
  while (lines.length < BRF_LINES_PER_PAGE - 1) lines.push('');
  const num = braillePageNumber(1);
  lines.push(' '.repeat(BRF_CELLS_PER_LINE - num.length) + num);
  return lines.join('\r\n') + '\r\n\f';
}

/**
 * The two files, named so the grade comes first and nobody embosses the wrong one: "uncontracted"
 * contains "contracted", so the names lead with grade 1 and grade 2 instead.
 */
export const BRF_FILES: Readonly<Record<BrailleGrade, { filename: string; label: string }>> = {
  uncontracted: {
    filename: 'world-braille-day-sheet-grade-1-uncontracted.brf',
    label: 'grade 1 (uncontracted) BRF file',
  },
  contracted: {
    filename: 'world-braille-day-sheet-grade-2-contracted.brf',
    label: 'grade 2 (contracted) BRF file',
  },
};

/** The one sentence on the teacher's page that says which child gets which file. */
export const WHICH_FILE =
  'A child who reads contracted braille every day gets the grade 2 file; a child who is new to braille gets the grade 1 file, the same letters the sighted children are learning.';

/* ── The large print sheet: one sheet of paper, two sides ───────────────── */

/**
 * The sighted children's sheet (/sheet) is one sheet, printed on both sides (the lead, 2026-12-25): the front is the
 * whole alphabet, big enough to copy; the back is "Louis Braille" in braille with its letters under it, then ten
 * empty cells to write a name in. The sentences for reading are in the braille readers' BRF files, not here.
 */
export const LARGE_PRINT = {
  title: 'The braille alphabet',
  subtitle: 'World Braille Day, January 4',
  backTitle: 'Louis Braille',
  /** Shown beside the cells marked "capital", so a child knows what they mean. */
  capitalNote: 'A cell marked “capital” means: the next letter is a capital letter.',
  writeTitle: 'Write your name in braille',
  writeHowTo: 'Fill in a circle for each dot. Use one cell for each letter.',
  writeCells: 10,
} as const;

export interface CaptionedCell {
  cell: Cell;
  /** What is printed under the cell: the letter, or "capital" for the capital letter indicator. */
  caption: string;
  /** The cell's accessible name before its dots: "letter l", "capital sign". */
  name: string;
}

/** Words of print as captioned cells, one list per word (uncontracted, from transcribe.ts). */
export function captionedWords(print: string): CaptionedCell[][] {
  const words: CaptionedCell[][] = [[]];
  for (const t of transcribeTokens(print)) {
    if (t.kind === 'space') {
      words.push([]);
      continue;
    }
    for (const cell of t.cells) {
      const caption = t.kind === 'indicator' ? 'capital' : t.print.toLowerCase();
      const name = t.kind === 'indicator' ? 'capital sign' : `letter ${caption}`;
      words[words.length - 1].push({ cell, caption, name });
    }
  }
  return words.filter((w) => w.length > 0);
}

/* ── The egg carton sheet ───────────────────────────────────────────────────── */

export interface EggCartonLetter {
  letter: string;
  cell: Cell;
  /** "a pebble in cup 1", "pebbles in cups 1, 2 and 5": the cups are the dot numbers. */
  cups: string;
}

export function cupsInWords(cell: Cell): string {
  if (cell.length === 1) return `a pebble in cup ${cell[0]}`;
  const head = cell.slice(0, -1).join(', ');
  return `pebbles in cups ${head} and ${cell[cell.length - 1]}`;
}

export const EGG_CARTON_LETTERS: readonly EggCartonLetter[] = 'abcdefghijklmnopqrstuvwxyz'.split('').map((letter) => {
  const cell = LETTER_CELLS[letter];
  return { letter, cell, cups: cupsInWords(cell) };
});

/** The cups of each column, worded from the cell's own numbering: "cups 1, 2 and 3". */
export const CUPS = {
  left: renderProse('{fact:leftColumn}').replace(/^dots/, 'cups'),
  right: renderProse('{fact:rightColumn}').replace(/^dots/, 'cups'),
  leftDots: renderProse('{fact:leftColumn}'),
  rightDots: renderProse('{fact:rightColumn}'),
};

/** The class word: one egg carton per letter, lined up left to right. */
export const EGG_CARTON_WORD = 'louis';

/** The capital sign is its own egg carton with one pebble in cup 6, set before the letter. */
export const CAPITAL_CUPS = (() => {
  const capital = transcribeTokens('L').find((t) => t.kind === 'indicator');
  if (!capital || capital.cells.length !== 1) throw new Error('class pack: no capital letter indicator');
  return { cell: capital.cells[0], cups: cupsInWords(capital.cells[0]), dots: describeCell(capital.cells[0]) };
})();

/* ── The teacher's page ──────────────────────────────────────────────────── */

export interface TeacherStep {
  minutes: string;
  title: string;
  /** What to say, in the teacher's words. */
  say: string[];
  /** What the children do. */
  do: string[];
}

/** The class the pack is sized for, and how many of each piece to print for it (said on the teacher page's first page). */
export const CLASS_SIZE = 25;

export interface PrintItem {
  what: string;
  /** Sides of paper in one copy. */
  sides: number;
  copies: string;
}

/** The pack is eight sides of paper: 2 + 2 + 2 + 2. */
export const PRINT_LIST: readonly PrintItem[] = [
  { what: 'This teacher page', sides: 2, copies: '1 copy' },
  {
    what: 'The class sheet, one sheet printed on both sides',
    sides: 2,
    copies: `1 for each child who reads print: up to ${CLASS_SIZE}`,
  },
  {
    what: 'The egg carton sheet',
    sides: 2,
    copies: `1 for each pair: ${Math.ceil(CLASS_SIZE / 2)}`,
  },
  { what: 'The substitute lesson', sides: 2, copies: '1, only if a substitute gives the lesson' },
];

export const MATERIALS: readonly string[] = [
  'For each pair: a six-cup egg carton and six pebbles, buttons or dried beans. A pencil for each child.',
];

export const TEACHER_STEPS: readonly TeacherStep[] = [
  {
    minutes: '0 to 3 minutes',
    title: 'Whose birthday is it?',
    say: [
      'Today, January 4, is World Braille Day, the birthday of Louis Braille. He was born in France in 1809. An accident when he was 3 left him blind.',
      'When he was 15, he worked out a way to read and write with six raised dots. People all over the world still use it.',
    ],
    do: ['Everyone finds the alphabet on their sheet; braille readers on their braille sheet.'],
  },
  {
    minutes: '3 to 8 minutes',
    title: 'Six dots, six cups',
    say: [
      `Every braille letter lives in a cell of six dots, two columns of three: ${CUPS.leftDots} down the left, ${CUPS.rightDots} down the right.`,
      `Your egg carton is a giant braille cell. Turn it so a short end faces you. The first cup is on the left, farthest from you; ${CUPS.left} come toward you on the left, ${CUPS.right} on the right.`,
    ],
    do: [
      `Pairs touch the cups 1 to 6, counting out loud, then put ${EGG_CARTON_LETTERS[0].cups}: that is the letter ${EGG_CARTON_LETTERS[0].letter}.`,
    ],
  },
  {
    minutes: '8 to 15 minutes',
    title: 'Make your first letter',
    say: [
      'Find the first letter of your name on the egg carton sheet and make it. Your partner reads it, by touch or by sight.',
    ],
    do: ['Partners take turns. Braille readers can check a letter against their braille sheet.'],
  },
  {
    minutes: '15 to 20 minutes',
    title: 'Spell louis together',
    say: [
      `Five pairs, five egg cartons: let us spell louis, left to right. A capital L needs one more egg carton in front, with ${CAPITAL_CUPS.cups}: the capital sign. Happy birthday, Louis!`,
    ],
    do: ['On the back of the class sheet, everyone writes their name in the empty cells, to take home.'],
  },
];

/* ── Accuracy ────────────────────────────────────────────────────────────── */

export function brailleInventory(): InventoryItem[] {
  const words = [EGG_CARTON_WORD, 'L', ...EGG_CARTON_LETTERS.map((l) => l.letter), '1'];
  const g1 = [...SHEET.map((b) => b.print), ...words].map((print) => ({
    where: 'page:class-pack',
    print,
    table: 'g1' as const,
    cells: transcribeTokens(print).flatMap((t) => t.cells),
  }));
  const g2 = SHEET.map((b, i) => ({
    where: 'page:class-pack:grade-2-brf',
    print: b.print,
    table: 'g2' as const,
    cells: blockCells(i, 'contracted'),
  }));
  return [...g1, ...g2];
}
