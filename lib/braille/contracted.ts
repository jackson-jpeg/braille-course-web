/**
 * Contracted (grade 2) words for the contraction lessons and games.
 *
 * A word is written as the list of pieces a reader sees: single letters, or contractions named by
 * their print text (optionally "text/kind" to pick one kind, e.g. "be/lower-groupsign"). The
 * cells are built from lib/braille/ueb.ts and every word is checked cell by cell against
 * liblouis en-ueb-g2.ctb (tests/fixtures/liblouis-oracle.json). A word whose real contracted form
 * uses a contraction this site does not teach fails that test, so it cannot slip in.
 */
import {
  ALL_SIGNS,
  type Cell,
  type Contraction,
  type ContractionKind,
  CONTRACTIONS,
  DIGIT_CELLS,
  INDICATORS,
  type IndicatorId,
  LETTER_CELLS,
  PUNCTUATION,
  type PunctuationId,
  getContraction,
  getFinalGroupsign,
  getInitialLetter,
  getShortform,
} from './ueb';
import { transcribeTokens } from './transcribe';

export interface ContractedPiece {
  /** Print letters this piece covers. */
  print: string;
  cells: readonly Cell[];
  /** The contraction used, or undefined for a plain letter. */
  contraction?: Contraction;
}

export function piece(spec: string): ContractedPiece {
  const [text, kind] = spec.split('/') as [string, ContractionKind | undefined];
  if (text.length === 1 && !kind && LETTER_CELLS[text]) return { print: text, cells: [LETTER_CELLS[text]] };
  const c =
    kind === 'final-groupsign'
      ? getFinalGroupsign(text)
      : kind === 'initial-letter'
        ? getInitialLetter(text)
        : kind === 'shortform'
          ? getShortform(text)
          : getContraction(text, kind);
  return { print: c.text, cells: c.cells, contraction: c };
}

export interface ContractedWord {
  word: string;
  pieces: ContractedPiece[];
  cells: Cell[];
}

/** Build a contracted word from piece specs; the pieces must spell the word. */
export function contractedWord(word: string, specs: string[]): ContractedWord {
  const pieces = specs.map(piece);
  const spelled = pieces.map((p) => p.print).join('');
  if (spelled !== word) throw new Error(`contracted: pieces spell "${spelled}", not "${word}"`);
  return { word, pieces, cells: pieces.flatMap((p) => [...p.cells]) };
}

export { CONTRACTIONS };

/**
 * A contracted phrase: words, spaces, capitals, punctuation and grade 1 indicators (ICEB section 5).
 * Specs are the same pieces as contractedWord, plus:
 *  - "|g1": the grade 1 symbol indicator (ICEB 5.2), which covers no print; "|<id>" any indicator by its
 *    id (e.g. "|boldWord", ICEB section 9), a punctuation mark by its id (e.g. "|question"), or any other
 *    sign by its id (e.g. "|greek-pi", "|degree");
 *    "|<id>:<print>" the same sign shown for other print: a straight mark ("|openSingleQuote:'", ICEB 7.6 note:
 *    the form of a print quote has no significance), or the sign a mistake puts there;
 *  - "^spec": a capital indicator, then the piece (e.g. "^wh" for the "Wh" of "What");
 *  - "=print": print written as uncontracted UEB by transcribe.ts (letters, capitals, digits,
 *    punctuation, spaces), for the parts of a phrase that use no contraction;
 *  - "#digits": digits already in numeric mode, with no numeric indicator (after a numeric space, ICEB 6.6, or a
 *    simple fraction line, 11.3.1); "#digits:print" shows them for other print (e.g. "#1:" inside "½");
 *  - "!spec": inside a capitalised word, after its indicator ("|capitalWord", ICEB 8.4): the piece printed in
 *    capitals, its cells unchanged (e.g. "!for" for the "FOR" of "FORTRAN", "!=tran" for its plain letters).
 * The pieces must spell the print. Like every word, the whole phrase is checked against liblouis.
 */
export function contractedPhrase(print: string, specs: string[]): ContractedWord {
  const pieces = specs.map(function toPiece(s): ContractedPiece {
    if (s.startsWith('!')) {
      const inner = s.slice(1);
      if (inner !== inner.toLowerCase()) throw new Error(`contracted: write "${s}" in lower case`);
      const p = toPiece(inner);
      return { ...p, print: p.print.toUpperCase() };
    }
    if (s === '|g1') return { print: '', cells: [...INDICATORS.grade1Symbol.cells] };
    if (s.startsWith('#')) {
      const [digits, shown = digits] = s.slice(1).split(':');
      if (!/^\d+$/.test(digits)) throw new Error(`contracted: "${s}" is not digits`);
      return { print: shown, cells: [...digits].map((d) => DIGIT_CELLS[d]) };
    }
    if (s.startsWith('|') && s.indexOf(':') > 1) {
      const colon = s.indexOf(':');
      const p = toPiece(s.slice(0, colon));
      return { ...p, print: s.slice(colon + 1) };
    }
    if (s.startsWith('|')) {
      const id = s.slice(1);
      if (id in INDICATORS) return { print: '', cells: [...INDICATORS[id as IndicatorId].cells] };
      if (id in PUNCTUATION) {
        const mark = PUNCTUATION[id as PunctuationId];
        return { print: mark.print, cells: [...mark.cells] };
      }
      // Any other sign by its ueb.ts id: a letter ("|letter-p"), a Greek letter ("|greek-pi"), a symbol.
      const sign = ALL_SIGNS.find((x) => x.id === id);
      if (sign) return { print: sign.print ?? '', cells: [...sign.cells] };
      throw new Error(`contracted: unknown sign "${id}"`);
    }
    if (s.startsWith('^')) {
      const p = piece(s.slice(1));
      return {
        ...p,
        print: p.print[0].toUpperCase() + p.print.slice(1),
        cells: [...INDICATORS.capitalLetter.cells, ...p.cells],
      };
    }
    if (s.startsWith('=')) {
      const text = s.slice(1);
      return { print: text, cells: transcribeTokens(text).flatMap((t) => [...t.cells]) };
    }
    return piece(s);
  });
  const spelled = pieces.map((p) => p.print).join('');
  if (spelled !== print) throw new Error(`contracted: pieces spell "${spelled}", not "${print}"`);
  return { word: print, pieces, cells: pieces.flatMap((p) => [...p.cells]) };
}
