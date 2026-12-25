/**
 * The World Braille Day class pack (/world-braille-day/class-pack): one twenty minute lesson for a
 * room of sighted and blind children together.
 *
 * Four pieces, all built from this file so they can never disagree:
 *   1. the class sheet in large print, with every line also drawn in braille (/sheet);
 *   2. the same sheet as a BRF file for an embosser, 40 cells by 25 lines (/world-braille-day.brf);
 *   3. the egg box sheet: the alphabet made with six pebbles in a six-cup egg box, for a room with
 *      no embosser at all (/egg-box);
 *   4. the teacher's page: what to say, minute by minute (the pack's own page).
 *
 * Every line of braille is uncontracted UEB from lib/braille/transcribe.ts, checked against liblouis
 * through brailleInventory() like the rest of the site. The BRF is the same cells written as North
 * American Braille ASCII; __tests__/site/class-pack.test.ts checks its page size and each line, and
 * scripts/braille/check-class-pack-brf.py compares it with liblouis' own BRF output.
 */
import { type InventoryItem } from '@/lib/braille/inventory';
import { describeCell, renderProse } from '@/lib/braille/prose';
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

/** Words of a block as braille cells (the space between words dropped), for filling lines. */
function brailleWords(tokens: readonly BrailleToken[]): Cell[][] {
  const words: Cell[][] = [[]];
  for (const t of tokens) {
    if (t.kind === 'space') words.push([]);
    else words[words.length - 1].push(...t.cells);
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
export function brfBodyLines(): string[] {
  const out: string[] = [];
  for (const block of SHEET) {
    const words = brailleWords(sheetTokens(block));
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
export function brfFile(): string {
  const body = brfBodyLines();
  if (body.length > BRF_LINES_PER_PAGE - 2) throw new Error('class pack: the sheet no longer fits one braille page');
  const lines = [...body];
  while (lines.length < BRF_LINES_PER_PAGE - 1) lines.push('');
  const num = braillePageNumber(1);
  lines.push(' '.repeat(BRF_CELLS_PER_LINE - num.length) + num);
  return lines.join('\r\n') + '\r\n\f';
}

export const BRF_FILENAME = 'world-braille-day-class-sheet.brf';

/* ── The egg box sheet ───────────────────────────────────────────────────── */

export interface EggBoxLetter {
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

export const EGG_BOX_LETTERS: readonly EggBoxLetter[] = 'abcdefghijklmnopqrstuvwxyz'.split('').map((letter) => {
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

/** The class word: one egg box per letter, lined up left to right. */
export const EGG_BOX_WORD = 'louis';

/** The capital sign is its own egg box with one pebble in cup 6, set before the letter. */
export const CAPITAL_CUPS = (() => {
  const capital = transcribeTokens('L').find((t) => t.kind === 'indicator');
  if (!capital || capital.cells.length !== 1) throw new Error('class pack: no capital letter indicator');
  return { cell: capital.cells[0], cups: cupsInWords(capital.cells[0]), dots: describeCell(capital.cells[0]) };
})();

function capitalize(s: string): string {
  return s[0].toUpperCase() + s.slice(1);
}

/* ── The teacher's page ──────────────────────────────────────────────────── */

export interface TeacherStep {
  minutes: string;
  title: string;
  /** What to say, in the teacher's words. */
  say: string[];
  /** What the children do. */
  do: string[];
}

export const MATERIALS: readonly string[] = [
  'The class sheet in large print, one for each sighted child.',
  'The class sheet in braille, embossed from the BRF file, one for each braille reader.',
  'For each pair of children: a six-cup egg box and six pebbles, buttons or dried beans.',
  'The egg box sheet, one for each pair, in large print.',
];

export const TEACHER_STEPS: readonly TeacherStep[] = [
  {
    minutes: '0 to 3 minutes',
    title: 'Whose birthday is it?',
    say: [
      'Today, January 4, is World Braille Day. It is the birthday of Louis Braille.',
      'Louis was born in France in 1809. An accident when he was 3 left him blind.',
      'When he was 15, he worked out a way to read and write with six raised dots. People all over the world still use it.',
    ],
    do: ['Braille readers find the title at the top of their sheet. Sighted children find it on theirs.'],
  },
  {
    minutes: '3 to 8 minutes',
    title: 'Six dots, six cups',
    say: [
      'Every braille letter lives in a cell of six dots: two columns of three.',
      `Down the left side are ${CUPS.leftDots}. Down the right side are ${CUPS.rightDots}.`,
      'Your egg box is a giant braille cell. Set it on the table so it is long going away from you: three cups going away from you, two cups across.',
      `The cup on the left that is farthest from you is the first cup. ${capitalize(CUPS.left)} come toward you on the left; ${CUPS.right} on the right.`,
    ],
    do: [
      'Each pair touches the cups in order, 1 to 6, saying the numbers out loud.',
      `Put ${EGG_BOX_LETTERS[0].cups}. That is the letter ${EGG_BOX_LETTERS[0].letter}.`,
    ],
  },
  {
    minutes: '8 to 15 minutes',
    title: 'Make your first letter',
    say: [
      'Find the first letter of your name on the egg box sheet. It tells you which cups get a pebble.',
      'Make it in the egg box. Then let your partner feel it, or look at it, and say which letter it is.',
    ],
    do: [
      'Partners take turns: one makes a letter, the other reads it, by touch or by sight.',
      'Braille readers can check their letter against the braille sheet.',
    ],
  },
  {
    minutes: '15 to 20 minutes',
    title: 'Spell louis together',
    say: [
      'Five pairs, five egg boxes: let us spell louis, one letter each, lined up left to right.',
      `A capital L would need one more egg box in front, with ${CAPITAL_CUPS.cups}. That is the capital sign.`,
      'Happy birthday, Louis!',
    ],
    do: [
      'Each of five pairs makes one letter of louis. Line the egg boxes up in order on a table.',
      'Everyone reads the word, by touch or by sight. Take the sheet home and write your whole name.',
    ],
  },
];

/* ── Accuracy ────────────────────────────────────────────────────────────── */

export function brailleInventory(): InventoryItem[] {
  const words = [EGG_BOX_WORD, 'L', ...EGG_BOX_LETTERS.map((l) => l.letter), '1'];
  return [...SHEET.map((b) => b.print), ...words].map((print) => ({
    where: 'page:class-pack',
    print,
    table: 'g1' as const,
    cells: transcribeTokens(print).flatMap((t) => t.cells),
  }));
}
