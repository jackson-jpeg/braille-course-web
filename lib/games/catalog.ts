import type { GameId } from '@/lib/progress-types';

/**
 * The games, in the order the index shows them. Each has its own page at /games/<id> (UX pass item 4, 2026-12-04);
 * the id is also the old /games#<id> anchor, which the index forwards to the new page.
 */
export interface GameEntry {
  id: GameId;
  name: string;
  /** One plain sentence: what you do. */
  blurb: string;
  /** What it practises, for the card. */
  skill: string;
}

export const GAMES: GameEntry[] = [
  {
    id: 'wordgame',
    name: 'Word Game',
    skill: 'Letters',
    blurb: 'Guess the hidden word in braille, one row of letters at a time.',
  },
  {
    id: 'explorer',
    name: 'Dot Explorer',
    skill: 'The cell',
    blurb: 'Turn dots on and off to see which letter or sign each cell makes.',
  },
  {
    id: 'hangman',
    name: 'Hangman',
    skill: 'Letters',
    blurb: 'Guess letters to reveal the braille word before six wrong guesses.',
  },
  {
    id: 'speedmatch',
    name: 'Speed Match',
    skill: 'Letters',
    blurb: 'Match each braille cell to its letter, or each letter to its cell.',
  },
  {
    id: 'memorymatch',
    name: 'Memory Match',
    skill: 'Letters',
    blurb: 'Flip two cards at a time to pair braille cells with their letters.',
  },
  {
    id: 'contraction-sprint',
    name: 'Contraction Sprint',
    skill: 'Contractions',
    blurb: 'Name braille contractions against the clock from four answers.',
  },
  {
    id: 'number-sense',
    name: 'Number Sense',
    skill: 'Numbers',
    blurb: 'Solve math problems written in braille and pick the right answer.',
  },
  {
    id: 'capital-quest',
    name: 'Capital Quest',
    skill: 'Capitals',
    blurb: 'Choose the print or braille that matches each capitalized prompt.',
  },
  {
    id: 'number-lock',
    name: 'Number Lock',
    skill: 'Numbers',
    blurb: 'Read each lock’s braille code, or set the dial to match it.',
  },
  {
    id: 'punctuation-detective',
    name: 'Punctuation Detective',
    skill: 'Punctuation',
    blurb: 'Find which punctuation mark the highlighted braille cells stand for.',
  },
  {
    id: 'brailler-challenge',
    name: 'Brailler Challenge',
    skill: 'Writing',
    blurb: 'Write each phrase by pressing dot keys together, like a Perkins brailler.',
  },
  {
    id: 'reflex-dots',
    name: 'Reflex Dots',
    skill: 'The cell',
    blurb: 'See a braille cell for a moment, then rebuild it dot by dot.',
  },
  {
    id: 'sequence',
    name: 'Sequence',
    skill: 'Letters',
    blurb: 'Swap braille cards two at a time to put the letters in order.',
  },
  {
    id: 'sentence-decoder',
    name: 'Sentence Decoder',
    skill: 'Reading',
    blurb: 'Read a sentence in braille and type it out in print.',
  },
  {
    id: 'bingo',
    name: 'Braille Bingo',
    skill: 'Letters',
    blurb: 'Letters are called on a timer: mark their braille cells on your card.',
  },
  {
    id: 'rain',
    name: 'Braille Rain',
    skill: 'Letters',
    blurb: 'Type the letter for each falling braille cell before it lands.',
  },
];

export function gameById(id: string): GameEntry | undefined {
  return GAMES.find((g) => g.id === id);
}
