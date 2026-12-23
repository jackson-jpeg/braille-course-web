/**
 * Documented disagreements between independent sources.
 *
 * When liblouis and the ICEB rulebook disagree, the site follows the rulebook (ICEB writes the
 * code; liblouis is software that implements it), and records the case here with the rule and a
 * verbatim rulebook example. The liblouis-oracle test then requires, for each entry:
 *   - liblouis still produces exactly `liblouis` (so a liblouis change is noticed), and
 *   - the site produces exactly `site`.
 * Never add an entry to make a test pass without a rulebook citation.
 */
export interface Discrepancy {
  table: 'g1' | 'g2';
  print: string;
  /** What liblouis 3.29 en-ueb produces. */
  liblouis: string;
  /**
   * What the site produces (and what the rulebook requires): for g1, transcribe.ts's output; for g2, the cells of
   * the site's contracted braille for this print (lib/braille/site-inventory.ts), which must be exactly this.
   */
  site: string;
  rule: string;
  /** A verbatim example from the rulebook showing the required form. */
  rulebookExample: { print: string; braille: string; page: number };
  /**
   * The braille that decides the case. It must appear in both the rulebook example and the site's
   * output (spaces compared as spaces), and must not appear in liblouis's output.
   */
  essential: string;
  explanation: string;
}

export const DISCREPANCIES: readonly Discrepancy[] = [
  {
    table: 'g1',
    print: 'He shouted “I WILL NOT!”',
    liblouis: '⠠⠓⠑⠀⠎⠓⠕⠥⠞⠑⠙⠀⠦⠠⠠⠠⠊⠀⠺⠊⠇⠇⠀⠝⠕⠞⠖⠴⠠⠄',
    site: '⠠⠓⠑⠀⠎⠓⠕⠥⠞⠑⠙⠀⠦⠠⠠⠠⠊⠀⠺⠊⠇⠇⠀⠝⠕⠞⠖⠠⠄⠴',
    rule: '8.6.2',
    rulebookExample: { print: 'He shouted "I WILL NOT!"', braille: '⠠⠓⠑ ⠩⠳⠞⠫ ⠦⠠⠠⠠⠊ ⠺ ⠝⠖⠠⠄⠴', page: 96 },
    essential: '⠖⠠⠄⠴',
    explanation:
      'Rule 8.6.2: indicators and paired marks such as quotes should be nested, closing in reverse order of opening. The passage opened inside the quotation, so the capitals terminator ⠠⠄ comes before the closing quotation mark ⠴. liblouis places the terminator after the quote. (The rulebook example is contracted; the placement of ⠠⠄ before ⠴ is the same in uncontracted braille.)',
  },
  {
    table: 'g1',
    print: 'rock ’n’ roll',
    liblouis: '⠗⠕⠉⠅⠀⠠⠴⠝⠠⠴⠀⠗⠕⠇⠇',
    site: '⠗⠕⠉⠅⠀⠄⠝⠄⠀⠗⠕⠇⠇',
    rule: '7.6.6',
    rulebookExample: { print: 'rock ’n’ roll', braille: '⠗⠕⠉⠅ ⠄⠰⠝⠄ ⠗⠕⠇⠇', page: 84 },
    essential: '⠗⠕⠉⠅ ⠄',
    explanation:
      'Rule 7.6.6: use ⠄ for the apostrophe; the rulebook example writes both marks in ’n’ as apostrophes. liblouis treats the first as a closing single quotation mark (⠠⠴). (The rulebook example is contracted, so the n there carries a grade 1 indicator; uncontracted braille does not need it, ICEB 5.11.1.)',
  },
  {
    table: 'g1',
    print: '’90s',
    liblouis: '⠠⠴⠼⠊⠚⠎',
    site: '⠄⠼⠊⠚⠎',
    rule: '7.6.6',
    rulebookExample: { print: "the '90s", braille: '⠮ ⠄⠼⠊⠚⠎', page: 84 },
    essential: '⠄⠼⠊⠚⠎',
    explanation:
      'Rule 7.6.6: the apostrophe marking the omitted digits in ’90s is ⠄, as in the rulebook example. liblouis writes a closing single quotation mark (⠠⠴).',
  },
  {
    table: 'g1',
    print: '“’Tis late.”',
    liblouis: '⠦⠠⠴⠠⠞⠊⠎⠀⠇⠁⠞⠑⠲⠴',
    site: '⠦⠄⠠⠞⠊⠎⠀⠇⠁⠞⠑⠲⠴',
    rule: '7.6.6',
    rulebookExample: { print: '“’Tis late.”', braille: '⠦⠄⠠⠞⠊⠎ ⠇⠁⠞⠑⠲⠴', page: 84 },
    essential: '⠦⠄⠠⠞',
    explanation:
      'Rule 7.6.6: the mark in ’Tis stands for the missing i of “it,” so it is the apostrophe ⠄, as in the rulebook example (no word in it is contracted, so it is the same in uncontracted braille). liblouis writes a closing single quotation mark (⠠⠴).',
  },
  // Spelled words (ICEB 5.3 to 5.5, 5.9.1, 10.12.15), the Spelling It Out lesson: liblouis puts a grade 1 symbol
  // indicator before each lone letter where the rulebook uses one word or passage indicator.
  {
    table: 'g2',
    print: 's-p-e-l-l-i-n-g',
    liblouis: '⠰⠎⠤⠰⠏⠤⠰⠑⠤⠰⠇⠤⠰⠇⠤⠊⠤⠰⠝⠤⠰⠛',
    site: '⠰⠰⠎⠤⠏⠤⠑⠤⠇⠤⠇⠤⠊⠤⠝⠤⠛',
    rule: '5.7.1',
    rulebookExample: { print: 's-p-e-l-l-i-n-g', braille: '⠰⠰⠎⠤⠏⠤⠑⠤⠇⠤⠇⠤⠊⠤⠝⠤⠛', page: 61 },
    essential: '⠰⠰⠎',
    explanation:
      'Rule 5.7.1 and its example: a spelled word takes one grade 1 word indicator ⠰⠰ before its first letter (rule 5.3), not a grade 1 symbol indicator ⠰ before each lone letter, which is what liblouis writes.',
  },
  {
    table: 'g2',
    print: 'c-h-e-e-s-e',
    liblouis: '⠰⠉⠤⠰⠓⠤⠰⠑⠤⠰⠑⠤⠰⠎⠤⠰⠑',
    site: '⠰⠰⠉⠤⠓⠤⠑⠤⠑⠤⠎⠤⠑',
    rule: '5.9.1',
    rulebookExample: { print: 'c-h-e-e-s-e', braille: '⠰⠰⠉⠤⠓⠤⠑⠤⠑⠤⠎⠤⠑', page: 62 },
    essential: '⠰⠰⠉',
    explanation:
      'Rule 5.9.1: use the fewest indicators and cells. The rulebook writes one grade 1 word indicator ⠰⠰ before c-h-e-e-s-e; liblouis writes a symbol indicator ⠰ before every letter.',
  },
  {
    table: 'g2',
    print: 'w-i-n-d-o-w',
    liblouis: '⠰⠺⠤⠊⠤⠰⠝⠤⠰⠙⠤⠕⠤⠰⠺',
    site: '⠰⠰⠺⠤⠊⠤⠝⠤⠙⠤⠕⠤⠺',
    rule: '10.12.15',
    rulebookExample: { print: 'w-i-n-d-o-w', braille: '⠰⠰⠺⠤⠊⠤⠝⠤⠙⠤⠕⠤⠺', page: 172 },
    essential: '⠰⠰⠺',
    explanation:
      'Rule 10.12.15: a spelled word follows Section 5, and the rulebook example uses one grade 1 word indicator ⠰⠰. liblouis puts ⠰ before each lone letter except i and o.',
  },
  {
    table: 'g2',
    print: 'Take the dog for a w-a-l-k.',
    liblouis: '⠠⠞⠁⠅⠑⠀⠮⠀⠙⠕⠛⠀⠿⠀⠁⠀⠰⠺⠤⠁⠤⠰⠇⠤⠰⠅⠲',
    site: '⠠⠞⠁⠅⠑⠀⠮⠀⠙⠕⠛⠀⠿⠀⠁⠀⠰⠰⠺⠤⠁⠤⠇⠤⠅⠲',
    rule: '10.12.15',
    rulebookExample: { print: 'Take the dog for a w-a-l-k.', braille: '⠠⠞⠁⠅⠑ ⠮ ⠙⠕⠛ ⠿ ⠁ ⠰⠰⠺⠤⠁⠤⠇⠤⠅⠲', page: 172 },
    essential: '⠰⠰⠺',
    explanation:
      'Rule 10.12.15: the spelled word w-a-l-k takes one grade 1 word indicator ⠰⠰, as the rulebook prints it. liblouis puts ⠰ before w, l and k.',
  },
  {
    table: 'g2',
    print: 'I spell it u-n-t-i-d-y.',
    liblouis: '⠠⠊⠀⠎⠏⠑⠇⠇⠀⠭⠀⠰⠥⠤⠰⠝⠤⠰⠞⠤⠊⠤⠰⠙⠤⠰⠽⠲',
    site: '⠠⠊⠀⠎⠏⠑⠇⠇⠀⠭⠀⠰⠰⠥⠤⠝⠤⠞⠤⠊⠤⠙⠤⠽⠲',
    rule: '5.3.2',
    rulebookExample: { print: 'I spell it u-n-t-i-d-y.', braille: '⠠⠊ ⠎⠏⠑⠇⠇ ⠭ ⠰⠰⠥⠤⠝⠤⠞⠤⠊⠤⠙⠤⠽⠲', page: 58 },
    essential: '⠰⠰⠥',
    explanation:
      'Rule 5.3 (example under 5.3.2): the grade 1 word indicator ⠰⠰ sets grade 1 for the whole spelled word u-n-t-i-d-y. liblouis puts ⠰ before each lone letter except i.',
  },
  {
    table: 'g2',
    print: 'M-a-c-L-e-a-n',
    liblouis: '⠰⠠⠍⠤⠁⠤⠰⠉⠤⠰⠠⠇⠤⠰⠑⠤⠁⠤⠰⠝',
    site: '⠰⠰⠠⠍⠤⠁⠤⠉⠤⠠⠇⠤⠑⠤⠁⠤⠝',
    rule: '10.12.15',
    rulebookExample: { print: 'M-a-c-L-e-a-n', braille: '⠰⠰⠠⠍⠤⠁⠤⠉⠤⠠⠇⠤⠑⠤⠁⠤⠝', page: 172 },
    essential: '⠰⠰⠠⠍',
    explanation:
      'Rule 10.12.15: the rulebook writes one grade 1 word indicator ⠰⠰ before the first capital (rule 5.8.1). liblouis puts ⠰ before most of the letters.',
  },
  {
    table: 'g2',
    print: 'U-N-I-T-E-D',
    liblouis: '⠰⠠⠥⠤⠰⠠⠝⠤⠠⠊⠤⠰⠠⠞⠤⠰⠠⠑⠤⠰⠠⠙',
    site: '⠰⠰⠠⠥⠤⠠⠝⠤⠠⠊⠤⠠⠞⠤⠠⠑⠤⠠⠙',
    rule: '10.12.15',
    rulebookExample: { print: 'U-N-I-T-E-D', braille: '⠰⠰⠠⠥⠤⠠⠝⠤⠠⠊⠤⠠⠞⠤⠠⠑⠤⠠⠙', page: 172 },
    essential: '⠰⠰⠠⠥',
    explanation:
      'Rule 10.12.15: the rulebook writes one grade 1 word indicator ⠰⠰, then each capital letter with its own capital indicator. liblouis puts ⠰ before each lone letter except I.',
  },
  {
    table: 'g2',
    print: 'd-d-d-don’t',
    liblouis: '⠰⠙⠤⠰⠙⠤⠰⠙⠤⠙⠕⠝⠄⠞',
    site: '⠰⠰⠙⠤⠙⠤⠙⠤⠙⠕⠝⠄⠞',
    rule: '5.9.1',
    rulebookExample: { print: 'd-d-d-don’t', braille: '⠰⠰⠙⠤⠙⠤⠙⠤⠙⠕⠝⠄⠞', page: 62 },
    essential: '⠰⠰⠙',
    explanation:
      'Rule 5.9.1: with three lone letters, one grade 1 word indicator ⠰⠰ uses fewer cells than a symbol indicator before each. The rulebook prints ⠰⠰ here; liblouis writes ⠰ three times.',
  },
  {
    table: 'g2',
    print: 'about-f-f-f-face',
    liblouis: '⠁⠃⠤⠰⠋⠤⠰⠋⠤⠰⠋⠤⠋⠁⠉⠑',
    site: '⠁⠃⠤⠰⠰⠋⠤⠋⠤⠋⠤⠋⠁⠉⠑',
    rule: '5.9.1',
    rulebookExample: { print: 'about-f-f-f-face', braille: '⠁⠃⠤⠰⠰⠋⠤⠋⠤⠋⠤⠋⠁⠉⠑', page: 62 },
    essential: '⠤⠰⠰⠋',
    explanation:
      'Rule 5.9.1: the rulebook keeps the shortform for about and puts one grade 1 word indicator ⠰⠰ where the spelled letters start. liblouis writes ⠰ before each f.',
  },
  {
    table: 'g2',
    print: 'p-p-p-p-p-p-p-perishing',
    liblouis: '⠰⠏⠤⠰⠏⠤⠰⠏⠤⠰⠏⠤⠰⠏⠤⠰⠏⠤⠰⠏⠤⠏⠻⠊⠩⠬',
    site: '⠰⠰⠏⠤⠏⠤⠏⠤⠏⠤⠏⠤⠏⠤⠏⠤⠰⠄⠏⠻⠊⠩⠬',
    rule: '5.5.2',
    rulebookExample: { print: 'p-p-p-p-p-p-p-perishing', braille: '⠰⠰⠏⠤⠏⠤⠏⠤⠏⠤⠏⠤⠏⠤⠏⠤⠰⠄⠏⠻⠊⠩⠬', page: 59 },
    essential: '⠤⠰⠄⠏⠻',
    explanation:
      "Rule 5.5.2: the grade 1 terminator ⠰⠄ ends grade 1 partway through the word, after a grade 1 word indicator ⠰⠰ at the start. liblouis writes ⠰ before each of the seven p's and no terminator.",
  },
  {
    table: 'g2',
    print: 'He spelt H-o C-h-i M-i-n-h City.',
    liblouis: '⠠⠓⠑⠀⠎⠏⠑⠇⠞⠀⠰⠠⠓⠤⠕⠀⠰⠠⠉⠤⠰⠓⠤⠊⠀⠰⠠⠍⠤⠊⠤⠰⠝⠤⠰⠓⠀⠠⠉⠰⠽⠲',
    site: '⠠⠓⠑⠀⠎⠏⠑⠇⠞⠀⠰⠰⠰⠠⠓⠤⠕⠀⠠⠉⠤⠓⠤⠊⠀⠠⠍⠤⠊⠤⠝⠤⠓⠰⠄⠀⠠⠉⠰⠽⠲',
    rule: '5.4.2',
    rulebookExample: {
      print: 'He spelt H-o C-h-i M-i-n-h City.',
      braille: '⠠⠓⠑ ⠎⠏⠑⠇⠞ ⠰⠰⠰⠠⠓⠤⠕ ⠠⠉⠤⠓⠤⠊ ⠠⠍⠤⠊⠤⠝⠤⠓⠰⠄ ⠠⠉⠰⠽⠲',
      page: 58,
    },
    essential: '⠰⠰⠰⠠⠓',
    explanation:
      'Rule 5.4: three spelled words in a row take the grade 1 passage indicator ⠰⠰⠰, closed by the grade 1 terminator ⠰⠄ (rule 5.4.2). liblouis writes ⠰ before lone letters in each word instead.',
  },
  // Words Split Across Lines (ICEB 10.13): the oracle checks each braille line of a divided word as the print that
  // line shows ("which-", "ever"). liblouis reads a lone first line as a whole word and gives it the word's wordsign
  // or shortform; the rule forbids that for part of a word.
  {
    table: 'g2',
    print: 'which-',
    liblouis: '⠱⠤',
    site: '⠱⠊⠡⠤',
    rule: '10.13.3',
    rulebookExample: { print: 'whichever', braille: '⠱⠊⠡⠤ ⠐⠑', page: 176 },
    essential: '⠱⠊⠡',
    explanation:
      'Rule 10.13.3: do not use a strong wordsign as part of a word divided between braille lines, even when the part looks like a word standing alone. The example divides whichever as ⠱⠊⠡⠤ then ⠐⠑. liblouis writes the line "which-" as the wordsign ⠱ and a hyphen.',
  },
  {
    table: 'g2',
    print: 'out-',
    liblouis: '⠳⠤',
    site: '⠳⠞⠤',
    rule: '10.13.3',
    rulebookExample: { print: 'outcome', braille: '⠳⠞⠤ ⠉⠕⠍⠑', page: 176 },
    essential: '⠳⠞',
    explanation:
      'Rule 10.13.3: do not use a strong wordsign as part of a divided word. The example divides outcome as ⠳⠞⠤ then ⠉⠕⠍⠑, with the ou groupsign and t. liblouis writes the line "out-" as the wordsign ⠳ and a hyphen.',
  },
  {
    table: 'g2',
    print: 'disin-',
    liblouis: '⠲⠔⠤',
    site: '⠲⠊⠝⠤',
    rule: '10.13.5',
    rulebookExample: { print: 'disinherit', braille: '⠲⠊⠝⠤ ⠓⠻⠊⠞', page: 176 },
    essential: '⠲⠊⠝',
    explanation:
      'Rule 10.13.5 (lower sign rule): before the end of the line, dis, in and the hyphen would be only lower signs, so the final lower groupsign is not used. The example writes ⠲⠊⠝⠤ then ⠓⠻⠊⠞. liblouis keeps the in groupsign ⠔.',
  },
  {
    table: 'g2',
    print: 'after-',
    liblouis: '⠁⠋⠤',
    site: '⠁⠋⠞⠻⠤',
    rule: '10.13.12',
    rulebookExample: { print: 'afterimage', braille: '⠁⠋⠞⠻⠤ ⠊⠍⠁⠛⠑', page: 179 },
    essential: '⠁⠋⠞',
    explanation:
      'Rule 10.13.12: a divided word keeps its usual braille form as to the use of a shortform, and afterimage does not use the shortform for after. The example writes ⠁⠋⠞⠻⠤ then ⠊⠍⠁⠛⠑. liblouis writes the line "after-" as the shortform ⠁⠋ and a hyphen.',
  },
  // Numbers with spaces inside them (ICEB 6.6.1), the Dates, Times and Fractions lesson: liblouis starts a new number
  // after each space where the rulebook writes one number with the numeric space.
  {
    table: 'g2',
    print: 'population: 3 245 000',
    liblouis: '⠏⠕⠏⠥⠇⠁⠰⠝⠒⠀⠼⠉⠀⠼⠃⠙⠑⠀⠼⠚⠚⠚',
    site: '⠏⠕⠏⠥⠇⠁⠰⠝⠒⠀⠼⠉⠐⠃⠙⠑⠐⠚⠚⠚',
    rule: '6.6.1',
    rulebookExample: { print: 'population: 3 245 000', braille: '⠏⠕⠏⠥⠇⠁⠰⠝⠒ ⠼⠉⠐⠃⠙⠑⠐⠚⠚⠚', page: 70 },
    essential: '⠼⠉⠐⠃⠙⠑',
    explanation:
      'Rule 6.6.1: when spaces separate the parts of a single number, the numeric space (dot 5) takes the place of each space and its following digit, and numeric mode continues, as in the rulebook example 3 245 000. liblouis treats each part as a new number with its own numeric indicator.',
  },
  {
    table: 'g2',
    print: 'phone: (61) 3 1234 5678',
    liblouis: '⠏⠓⠐⠕⠒⠀⠐⠣⠼⠋⠁⠐⠜⠀⠼⠉⠀⠼⠁⠃⠉⠙⠀⠼⠑⠋⠛⠓',
    site: '⠏⠓⠐⠕⠒⠀⠐⠣⠼⠋⠁⠐⠜⠀⠼⠉⠐⠁⠃⠉⠙⠐⠑⠋⠛⠓',
    rule: '6.6.1',
    rulebookExample: { print: 'phone: (61) 3 1234 5678', braille: '⠏⠓⠐⠕⠒ ⠐⠣⠼⠋⠁⠐⠜ ⠼⠉⠐⠁⠃⠉⠙⠐⠑⠋⠛⠓', page: 70 },
    essential: '⠼⠉⠐⠁⠃⠉⠙',
    explanation:
      'Rule 6.6.1: when spaces separate the parts of a single number, the numeric space (dot 5) takes the place of each space and its following digit, and numeric mode continues, as in the rulebook example 3 1234 5678. liblouis treats each part as a new number with its own numeric indicator.',
  },
  {
    table: 'g2',
    print: 'date: 1947 08 31',
    liblouis: '⠙⠁⠞⠑⠒⠀⠼⠁⠊⠙⠛⠀⠼⠚⠓⠀⠼⠉⠁',
    site: '⠙⠁⠞⠑⠒⠀⠼⠁⠊⠙⠛⠐⠚⠓⠐⠉⠁',
    rule: '6.6.1',
    rulebookExample: { print: 'date: 1947 08 31', braille: '⠙⠁⠞⠑⠒ ⠼⠁⠊⠙⠛⠐⠚⠓⠐⠉⠁', page: 70 },
    essential: '⠙⠛⠐⠚⠓',
    explanation:
      'Rule 6.6.1: when spaces separate the parts of a single number, the numeric space (dot 5) takes the place of each space and its following digit, and numeric mode continues, as in the rulebook example 1947 08 31. liblouis treats each part as a new number with its own numeric indicator.',
  },
  {
    table: 'g2',
    print: 'time: 16 00',
    liblouis: '⠐⠞⠒⠀⠼⠁⠋⠀⠼⠚⠚',
    site: '⠐⠞⠒⠀⠼⠁⠋⠐⠚⠚',
    rule: '6.6.1',
    rulebookExample: { print: 'time: 16 00', braille: '⠐⠞⠒ ⠼⠁⠋⠐⠚⠚', page: 70 },
    essential: '⠋⠐⠚⠚',
    explanation:
      'Rule 6.6.1: when spaces separate the parts of a single number, the numeric space (dot 5) takes the place of each space and its following digit, and numeric mode continues, as in the rulebook example 16 00. liblouis treats each part as a new number with its own numeric indicator.',
  },
  // Quotes and apostrophes (ICEB 7.6.2 and 7.6.6), the Quotes and Apostrophes lesson: liblouis guesses between an
  // apostrophe and a single quotation mark from the print mark alone, and the rulebook decides by what the mark does.
  {
    table: 'g2',
    print: "the play 'Hamlet'",
    liblouis: '⠮⠀⠏⠇⠁⠽⠀⠄⠠⠓⠁⠍⠇⠑⠞⠄',
    site: '⠮⠀⠏⠇⠁⠽⠀⠠⠦⠠⠓⠁⠍⠇⠑⠞⠠⠴',
    rule: '7.6.2',
    rulebookExample: { print: "the play 'Hamlet'", braille: '⠮ ⠏⠇⠁⠽ ⠠⠦⠠⠓⠁⠍⠇⠑⠞⠠⠴', page: 82 },
    essential: '⠠⠦⠠⠓',
    explanation:
      "Rule 7.6.2: single quotation marks in print are the two-cell single quotes ⠠⠦ and ⠠⠴ in braille, and the rule's example puts straight single marks around the title. liblouis writes both straight marks as apostrophes (⠄).",
  },
  {
    table: 'g2',
    print: 'rock ’n’ roll',
    liblouis: '⠗⠕⠉⠅⠀⠠⠴⠝⠠⠴⠀⠗⠕⠇⠇',
    site: '⠗⠕⠉⠅⠀⠄⠰⠝⠄⠀⠗⠕⠇⠇',
    rule: '7.6.6',
    rulebookExample: { print: 'rock ’n’ roll', braille: '⠗⠕⠉⠅ ⠄⠰⠝⠄ ⠗⠕⠇⠇', page: 84 },
    essential: '⠄⠰⠝⠄',
    explanation:
      'Rule 7.6.6: use ⠄ for the apostrophe; both marks in ’n’ stand for left-out letters, and the lone n takes the grade 1 symbol indicator ⠰ in contracted braille. liblouis writes each mark as a closing single quotation mark (⠠⠴) and gives the n no indicator.',
  },
  {
    table: 'g2',
    print: '“’Tis late.”',
    liblouis: '⠦⠠⠴⠠⠞⠊⠎⠀⠇⠁⠞⠑⠲⠴',
    site: '⠦⠄⠠⠞⠊⠎⠀⠇⠁⠞⠑⠲⠴',
    rule: '7.6.6',
    rulebookExample: { print: '“’Tis late.”', braille: '⠦⠄⠠⠞⠊⠎ ⠇⠁⠞⠑⠲⠴', page: 84 },
    essential: '⠦⠄⠠⠞',
    explanation:
      'Rule 7.6.6: the mark in ’Tis stands for the missing i of “it,” so it is the apostrophe ⠄, as in the rulebook example. liblouis writes a closing single quotation mark (⠠⠴) straight after the opening double quote.',
  },
  // Abbreviations said letter by letter (ICEB 10.12.1), the Abbreviations lesson: liblouis contracts them.
  {
    table: 'g2',
    print: 'WHO',
    liblouis: '⠠⠠⠱⠕',
    site: '⠠⠠⠺⠓⠕',
    rule: '10.12.1',
    rulebookExample: { print: 'WHO', braille: '⠠⠠⠺⠓⠕', page: 164 },
    essential: '⠠⠠⠺⠓',
    explanation:
      'Rule 10.12.1: when the letters of an abbreviation are said one by one, do not use a contraction for them. The rulebook writes WHO letter by letter; liblouis, which cannot know how an abbreviation is said, uses the wh groupsign ⠱.',
  },
  {
    table: 'g2',
    print: 'US',
    liblouis: '⠠⠠⠥',
    site: '⠠⠠⠥⠎',
    rule: '10.12.1',
    rulebookExample: { print: 'US', braille: '⠠⠠⠥⠎', page: 164 },
    essential: '⠠⠠⠥⠎',
    explanation:
      'Rule 10.12.1: when the letters of an abbreviation are said one by one, do not use a contraction for them. The rulebook writes US letter by letter; liblouis, which cannot know how an abbreviation is said, uses the wordsign for us, ⠥.',
  },
  {
    table: 'g2',
    print: 'OED',
    liblouis: '⠠⠠⠕⠫',
    site: '⠠⠠⠕⠑⠙',
    rule: '10.12.1',
    rulebookExample: { print: 'OED', braille: '⠠⠠⠕⠑⠙', page: 164 },
    essential: '⠑⠙',
    explanation:
      'Rule 10.12.1: when the letters of an abbreviation are said one by one, do not use a contraction for them. The rulebook writes OED letter by letter; liblouis, which cannot know how an abbreviation is said, uses the ed groupsign ⠫.',
  },
  {
    table: 'g2',
    print: 'POW',
    liblouis: '⠠⠠⠏⠪',
    site: '⠠⠠⠏⠕⠺',
    rule: '10.12.1',
    rulebookExample: { print: 'POW', braille: '⠠⠠⠏⠕⠺', page: 164 },
    essential: '⠕⠺',
    explanation:
      'Rule 10.12.1: when the letters of an abbreviation are said one by one, do not use a contraction for them. The rulebook writes POW letter by letter; liblouis, which cannot know how an abbreviation is said, uses the ow groupsign ⠪.',
  },
  {
    table: 'g2',
    print: 'EST',
    liblouis: '⠠⠠⠑⠌',
    site: '⠠⠠⠑⠎⠞',
    rule: '10.12.1',
    rulebookExample: { print: 'EST', braille: '⠠⠠⠑⠎⠞', page: 164 },
    essential: '⠎⠞',
    explanation:
      'Rule 10.12.1: when the letters of an abbreviation are said one by one, do not use a contraction for them. The rulebook writes EST letter by letter; liblouis, which cannot know how an abbreviation is said, uses the st groupsign ⠌.',
  },
  {
    table: 'g2',
    print: 'DAR',
    liblouis: '⠠⠠⠙⠜',
    site: '⠠⠠⠙⠁⠗',
    rule: '10.12.1',
    rulebookExample: { print: 'DAR', braille: '⠠⠠⠙⠁⠗', page: 164 },
    essential: '⠁⠗',
    explanation:
      'Rule 10.12.1: when the letters of an abbreviation are said one by one, do not use a contraction for them. The rulebook writes DAR letter by letter; liblouis, which cannot know how an abbreviation is said, uses the ar groupsign ⠜.',
  },
];
