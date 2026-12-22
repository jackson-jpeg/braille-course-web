import type { GameId } from '@/lib/progress-types';

/**
 * The visible "about this game" text under each game page (search, 2026-12-17). Each game is drawn in the
 * browser, so before this a game page gave search engines one hidden heading and nothing else. Every line here
 * was checked against the game's own code (components/ and lib/games/). Keep it true when a game changes.
 * No dot numbers here: braille prose comes from lib/braille/ only.
 */
export interface GameAbout {
  /** How a round goes, in two or three plain sentences. */
  howToPlay: string;
  /** How to answer: mouse, touch, keyboard. */
  controls: string;
  /** What changes from Beginner to Advanced, when the game has levels. Every level is open from the start. */
  levels?: { beginner: string; intermediate: string; advanced: string };
  /** The lesson that teaches what the game practises. */
  lesson: string;
}

export const GAME_ABOUT: Record<GameId, GameAbout> = {
  wordgame: {
    howToPlay:
      'A four-letter word is hidden. You have six tries to guess it, and every letter you type appears as a braille cell. After each guess the cells show which letters are in the right place, which are in the word but somewhere else, and which are not in the word.',
    controls: 'Type on your keyboard, with Enter to guess and Backspace to fix, or tap the keys on screen.',
    lesson: 'reading-words',
  },
  explorer: {
    howToPlay:
      'There is no score here: it is a place to look around. Turn dots on and off in one cell and the explorer lists everything that cell can mean: a letter, a number after the numeric indicator, a punctuation mark, an indicator, and in contracted mode every contraction written with it.',
    controls: 'Click or tap the dots, or press the number keys 1 to 6. C clears the cell.',
    lesson: 'the-braille-cell',
  },
  hangman: {
    howToPlay:
      'Guess the hidden word one letter at a time. The letters you find are shown in braille, and six wrong guesses end the round.',
    controls: 'Type letters on your keyboard or tap them on screen.',
    lesson: 'reading-words',
  },
  speedmatch: {
    howToPlay:
      'In read mode a braille cell appears and you pick its letter from four choices. In write mode a letter appears and you pick its cell. The wrong choices are cells that look alike, and every right answer in a row adds to your streak.',
    controls: 'Click or tap a choice, or press 1 to 4.',
    lesson: 'letters-a-j',
  },
  memorymatch: {
    howToPlay:
      'Twelve cards lie face down: six braille cells and their six print letters. Turn two at a time to find each cell and its letter. The fewer moves you take, the higher your score.',
    controls: 'Click or tap the cards.',
    lesson: 'letters-a-j',
  },
  'contraction-sprint': {
    howToPlay:
      'Answer as many questions about contractions as you can before the timer runs out. Some show a cell and ask what it stands for, some name a contraction and ask for its cell, and some show a word and ask which contraction its braille uses.',
    controls: 'Click or tap a choice, or press 1 to 4.',
    levels: {
      beginner: 'Alphabetic wordsigns, with 60 seconds on the clock.',
      intermediate: 'Adds strong wordsigns, strong contractions and strong groupsigns, with 45 seconds.',
      advanced: 'Adds lower wordsigns and lower groupsigns, with 30 seconds.',
    },
    lesson: 'alphabet-wordsigns',
  },
  'number-sense': {
    howToPlay:
      'Ten sums are written in braille, with the print below. Pick the answer, also written in braille, from four choices. Five right or better is a win.',
    controls: 'Click or tap a choice, or press 1 to 4.',
    levels: {
      beginner: 'Numbers up to 10, adding only.',
      intermediate: 'Numbers up to 20, adding and taking away.',
      advanced: 'Numbers up to 50, with times tables up to 12.',
    },
    lesson: 'numbers',
  },
  'capital-quest': {
    howToPlay:
      'Read braille and pick the print with the right capitals, or read print and pick the braille. The choices differ only in their capitals, and a short note after each answer explains the rule.',
    controls: 'Click or tap a choice, or press 1 to 4. Enter moves on.',
    levels: {
      beginner: 'Single capital letters and words in all capitals.',
      intermediate: 'Capitals inside a word, capitals broken by an apostrophe or hyphen, and the capitals terminator.',
      advanced: 'Three or more capitalized words in a row (the capitals passage) and full sentences.',
    },
    lesson: 'capitals',
  },
  'number-lock': {
    howToPlay:
      'Each lock has a code. Read the braille and pick the print, or read the print and pick the braille. A short note after each answer explains the rule.',
    controls: 'Click or tap a choice, or press 1 to 4. Enter moves on.',
    levels: {
      beginner: 'Plain numbers, and letters that look like digits.',
      intermediate: 'Commas and decimal points inside numbers, and the marks that end a number.',
      advanced: 'Letters right after a number, and ordinals like 3rd.',
    },
    lesson: 'numbers-in-text',
  },
  'punctuation-detective': {
    howToPlay: 'A braille sentence has one mark picked out. Work out which punctuation mark it is from four choices.',
    controls: 'Click or tap a choice, or press 1 to 4. Enter moves on.',
    levels: {
      beginner: 'Period, comma, question mark and exclamation mark.',
      intermediate: 'Adds the apostrophe, hyphen, colon and semicolon.',
      advanced: 'Quotation marks, parentheses, the dash and the slash.',
    },
    lesson: 'punctuation',
  },
  'brailler-challenge': {
    howToPlay:
      'Write five words or sentences in braille, one cell at a time, the way you would on a brailler. A wrong cell counts as a miss, and a tip after each one shows what went wrong.',
    controls:
      'On a keyboard, press S, D and F with J, K and L together, like the six keys of a brailler, and let go to write the cell. Space writes a blank cell. On a touch screen, tap the dots and then Write cell.',
    levels: {
      beginner: 'Short words, a few names with capitals, and two-word phrases.',
      intermediate: 'Capitals, numbers, simple punctuation and the apostrophe.',
      advanced: 'Times with a colon, capitals passages, quotation marks, parentheses and numbers with commas.',
    },
    lesson: 'the-braille-cell',
  },
  'reflex-dots': {
    howToPlay:
      'A letter flashes in braille for a moment and then disappears. Raise the same dots from memory and check your answer.',
    controls: 'Click or tap the dots, or press the number keys 1 to 6. Enter checks.',
    levels: {
      beginner: 'Ten rounds, each cell shown for two seconds.',
      intermediate: 'Fifteen rounds, a little over one second each.',
      advanced: 'Twenty rounds, under one second each.',
    },
    lesson: 'the-braille-cell',
  },
  sequence: {
    howToPlay:
      'Braille cells for different letters arrive in a jumble. Put them in alphabetical order and press Check. There are five rounds.',
    controls: 'Click or tap one cell, then another, to swap them.',
    levels: {
      beginner: 'Four cells a round.',
      intermediate: 'Six cells a round.',
      advanced: 'Eight cells a round, chosen to look alike.',
    },
    lesson: 'letters-a-j',
  },
  'sentence-decoder': {
    howToPlay:
      'Read a sentence in braille and type it in print. Capitals, punctuation and extra spaces do not count against you. There are five sentences a game.',
    controls: 'Type your answer and press Enter.',
    levels: {
      beginner: 'Short sentences in uncontracted braille.',
      intermediate: 'Longer uncontracted sentences with numbers, quotation marks and parentheses.',
      advanced: 'Sentences in contracted braille, using only the contractions the course teaches.',
    },
    lesson: 'reading-sentences',
  },
  bingo: {
    howToPlay:
      'Your card has 24 letters in braille and a free square in the middle. Letters are called on a timer: find each one and mark it. The fewer calls you need, the higher your score.',
    controls: 'Click or tap the squares.',
    levels: {
      beginner: 'Fill one line. A new letter every three and a half seconds.',
      intermediate: 'Fill two lines. A new letter a little under every three seconds.',
      advanced: 'Fill the whole card. A new letter a little over every two seconds.',
    },
    lesson: 'letters-k-t',
  },
  rain: {
    howToPlay:
      'Braille letters fall down the screen. Type each letter before its cell lands. You have three lives, and each cell that lands costs one.',
    controls: 'Type the letters on your keyboard.',
    levels: {
      beginner: 'Slow drops, far apart.',
      intermediate: 'Faster drops, closer together.',
      advanced: 'Fast drops, with letters that look alike.',
    },
    lesson: 'letters-u-z',
  },
};
