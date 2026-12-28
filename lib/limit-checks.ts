/**
 * One check per lesson that teaches a limit (the lead, 2026-12-25): a word in print, its braille, and the
 * braille a learner would write if they believed the limit was not there (or believed the lesson's old
 * wording, before the 2026-12-25 proofread). The learner picks one; the wrong pick is the case that used to
 * trip people. Every right answer is a rulebook example where the rulebook prints one, and is checked
 * against liblouis through brailleInventory() like every other word (or recorded in
 * lib/braille/discrepancies.ts where the rulebook and liblouis differ).
 *
 * The wrong answers are wrong on purpose. They are shown only as the choice to avoid, never as the braille
 * for the word, so they are not in the inventory.
 */
import { type ContractedWord, contractedPhrase } from '@/lib/braille/contracted';
import type { InventoryItem } from '@/lib/braille/inventory';

export interface LimitCheck {
  /** The braille the rule asks for. */
  right: ContractedWord;
  /** What a learner who missed the limit writes. */
  wrong: ContractedWord;
  /** ICEB rule. */
  rule: string;
  /** Said after the pick, right or wrong. */
  why: string;
}

const check = (print: string, right: string[], wrong: string[], rule: string, why: string): LimitCheck => ({
  right: contractedPhrase(print, right),
  wrong: contractedPhrase(print, wrong),
  rule,
  why,
});

/** Lesson slug to its check. */
export const LIMIT_CHECKS: Readonly<Record<string, LimitCheck>> = {
  'strong-groupsigns': check(
    'ingot',
    ['in/lower-groupsign', 'g', 'o', 't'],
    ['ing', 'o', 't'],
    '10.4.3',
    'The sign for “ing” is never used at the very beginning of a word, so “ingot” is the sign for “in,” then g, o, t (rule 10.4.3).',
  ),
  'lower-groupsigns': check(
    'best',
    ['b', 'e', 'st'],
    ['be/lower-groupsign', 'st'],
    '10.6.1',
    '“be” is used only when it is the first syllable of the word. In “best” it is not, so it is b, e, then “st” (rule 10.6.1).',
  ),
  'middle-groupsigns': check(
    'ebb',
    ['e', 'b', 'b'],
    ['e', 'bb'],
    '10.6.5',
    '“bb” needs a letter after it as well as before it. At the end of “ebb” the letters are spelled out (rule 10.6.5).',
  ),
  'lower-wordsigns': check(
    'Take enough.',
    ['=Take ', 'en/lower-groupsign', 'ou', 'gh', '|period'],
    ['=Take ', 'enough/lower-wordsign', '|period'],
    '10.5.4',
    'Next to a period and nothing with a top dot, the sign for “enough” is not used, so it is spelled with the groupsigns en, ou and gh (rule 10.5.4).',
  ),
  'final-groupsigns': check(
    'lesson',
    ['l', 'e', 's', 's', 'o', 'n'],
    ['less/final-groupsign', 'o', 'n'],
    '10.8.1',
    'An ending sign comes only after a letter or another sign. At the start of “lesson” the letters are spelled out (rule 10.8.1).',
  ),
  shortforms: check(
    'Goodacre',
    ['^g', 'o', 'o', 'd', 'a', 'c', 'r', 'e'],
    ['^good/shortform', 'a', 'c', 'r', 'e'],
    '10.9.3',
    '“good” goes inside a longer word only at its start and only when no vowel or y comes after it. In “Goodacre” an a comes next, so the letters are spelled out (rule 10.9.3).',
  ),
  'letters-on-their-own': check(
    '3b',
    ['=3b'],
    ['|numeric', '#3', '|letter-b'],
    '6.5.2',
    'Straight after a number, a letter from a to j needs the grade 1 indicator, or “3b” reads as 32 (rule 6.5.2).',
  ),
  'spelling-it-out': check(
    'd-d-d-dictionary',
    ['|g1', '=d-', '|g1', '=d-', '|g1', '=d-', 'd', 'i', 'c', 'tion/final-groupsign', 'ar', 'y'],
    ['|grade1Word', '=d-d-d-', '|grade1Terminator', 'd', 'i', 'c', 'tion/final-groupsign', 'ar', 'y'],
    '5.9.1',
    'Use the fewest indicators and cells. Here one indicator before each d is shorter than a word indicator and a terminator (rule 5.9.1).',
  ),
  'words-split-across-lines': check(
    'pea-',
    ['=pea-'],
    ['p', 'ea', '|hyphen'],
    '10.13.10',
    'The sign for “ea” is not used just before the hyphen of a word split between lines: “peanut” ends the line with p, e, a, hyphen (rule 10.13.10).',
  ),
};

export function brailleInventory(): InventoryItem[] {
  return Object.entries(LIMIT_CHECKS).map(([slug, c]) => ({
    where: `lesson:${slug}`,
    print: c.right.word,
    table: 'g2' as const,
    cells: c.right.cells,
  }));
}
