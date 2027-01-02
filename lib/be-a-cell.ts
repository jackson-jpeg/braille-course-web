/**
 * "Be a braille cell" (/world-braille-day/five-minutes): the World Braille Day thing a class can do in five
 * minutes. Six children sit as the six dots, everyone facing the same way so left is left for all. A raised dot is a
 * raised hand AND a number said aloud, so the letter can be read by ear or by eye. Five letters spell "louis".
 *
 * Every cell comes from lib/braille; the seat numbers are the dot numbers and are worded from the cell.
 */
import { g1Item, type InventoryItem } from '@/lib/braille/inventory';
import { renderProse } from '@/lib/braille/prose';
import { type Cell, LETTER_CELLS } from '@/lib/braille/ueb';

export const CELL_WORD = 'louis';

/** "seat 1", "seats 1 and 3", "seats 1, 2 and 3". */
export function seatsInWords(cell: Cell): string {
  if (cell.length === 1) return `seat ${cell[0]}`;
  return `seats ${cell.slice(0, -1).join(', ')} and ${cell[cell.length - 1]}`;
}

/** The two columns of seats, front to back, worded from the cell's own numbering. */
export const SEATS = {
  left: renderProse('{fact:leftColumn}').replace(/^dots/, 'seats'),
  right: renderProse('{fact:rightColumn}').replace(/^dots/, 'seats'),
};

/** Three answers for each letter of the word, in the order shown; the wrong ones are near in shape. */
const CHOICES: Readonly<Record<string, readonly string[]>> = {
  l: ['k', 'l', 'p'],
  o: ['o', 'e', 'n'],
  u: ['x', 'k', 'u'],
  i: ['e', 'i', 'j'],
  s: ['s', 't', 'j'],
};

export interface CellRound {
  letter: string;
  cell: Cell;
  seats: string;
  choices: { letter: string; seats: string }[];
}

export const CELL_ROUNDS: readonly CellRound[] = [...CELL_WORD].map((letter) => ({
  letter,
  cell: LETTER_CELLS[letter],
  seats: seatsInWords(LETTER_CELLS[letter]),
  choices: CHOICES[letter].map((c) => ({ letter: c, seats: seatsInWords(LETTER_CELLS[c]) })),
}));

export const CELL_STEPS: readonly string[] = [
  'Set six chairs in two columns of three, facing the board. The class sits behind them, facing the same way.',
  `Six children sit down. Each one is a dot. Front to back, the left column is ${SEATS.left} and the right column is ${SEATS.right}.`,
  'A caller reads out the seats for one letter. Those children raise a hand and say their number, one at a time.',
  'The class finds the letter and says it. Six new children sit down for the next one.',
  'Five letters spell a name. Whose birthday is it?',
];

export const BY_EAR =
  'Saying the numbers aloud lets everyone play, by ear or by eye. A voice counts as much as a hand.';

export function brailleInventory(): InventoryItem[] {
  return [g1Item('page:be-a-cell', CELL_WORD)];
}
