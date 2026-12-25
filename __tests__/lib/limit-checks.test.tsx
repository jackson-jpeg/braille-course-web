/**
 * The 2026-12-25 proofread (docs/accuracy/2026-12-25-ueb-proofread.md): the corrected lesson sentences stay
 * corrected, and every lesson that teaches a limit has a check that a learner who missed the limit gets wrong.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import LimitCheck from '@/components/course/LimitCheck';
import { ALL_LESSONS } from '@/lib/course-curriculum';
import { LIMIT_CHECKS, brailleInventory } from '@/lib/limit-checks';
import { siteInventory } from '@/lib/braille/site-inventory';
import { CONTRACTIONS, INDICATORS, cellsKey } from '@/lib/braille/ueb';
import { describeCells } from '@/lib/braille/prose';

const lesson = (slug: string) => {
  const l = ALL_LESSONS.find((x) => x.slug === slug);
  if (!l) throw new Error(`no lesson ${slug}`);
  return l;
};
const text = (slug: string) => {
  const l = lesson(slug);
  return [...l.intro.map((p) => (typeof p === 'string' ? p : JSON.stringify(p))), l.tip ?? ''].join(' ');
};
const card = (t: string, kind: string) => CONTRACTIONS.find((c) => c.text === t && c.kind === kind)!.usage;

describe('every limit check', () => {
  test.each(Object.entries(LIMIT_CHECKS))(
    '%s: a real lesson, two different answers, the right one checked',
    (slug, c) => {
      expect(lesson(slug)).toBeTruthy();
      expect(cellsKey(c.right.cells)).not.toBe(cellsKey(c.wrong.cells));
      expect(c.right.word).toBe(c.wrong.word);
      expect(c.why).toContain(`rule ${c.rule}`);
      const keys = new Set(siteInventory().map((i) => `${i.table}\t${i.print}\t${cellsKey(i.cells)}`));
      expect(keys.has(`g2\t${c.right.word}\t${cellsKey(c.right.cells)}`)).toBe(true);
    },
  );

  test('the wrong answer is the one the missed limit gives', () => {
    const uses = (slug: string, t: string) => LIMIT_CHECKS[slug].wrong.pieces.some((p) => p.contraction?.text === t);
    expect(uses('lower-wordsigns', 'enough')).toBe(true);
    expect(uses('lower-groupsigns', 'be')).toBe(true);
    expect(uses('strong-groupsigns', 'ing')).toBe(true);
    expect(uses('middle-groupsigns', 'bb')).toBe(true);
    expect(uses('final-groupsigns', 'less')).toBe(true);
    expect(uses('shortforms', 'good')).toBe(true);
    expect(uses('words-split-across-lines', 'ea')).toBe(true);
    // The old Spelling It Out tip: three or more letters take the word indicator and a terminator.
    const sp = LIMIT_CHECKS['spelling-it-out'];
    expect(cellsKey(sp.wrong.cells.slice(0, 2))).toBe(cellsKey(INDICATORS.grade1Word.cells));
    expect(sp.right.cells.length).toBeLessThan(sp.wrong.cells.length);
    // 3b without the grade 1 indicator is the braille for 32.
    expect(LIMIT_CHECKS['letters-on-their-own'].wrong.cells.length).toBe(3);
    expect(brailleInventory()).toHaveLength(Object.keys(LIMIT_CHECKS).length);
  });

  test('picking shows why, and says so when the pick is the missed limit', () => {
    const c = LIMIT_CHECKS['lower-groupsigns'];
    render(<LimitCheck check={c} rightFirst={false} />);
    const [a, b] = screen.getAllByRole('button');
    expect(a.getAttribute('aria-label')).toBe(`Choice A: ${describeCells(c.wrong.cells)}`);
    expect(b.getAttribute('aria-label')).toBe(`Choice B: ${describeCells(c.right.cells)}`);
    fireEvent.click(a);
    expect(screen.getByRole('status').textContent).toMatch(/^Not this one/);
    expect(a.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(b);
    expect(screen.getByRole('status').textContent).toBe(`Right. ${c.why}`);
  });
});

describe('the corrected sentences', () => {
  test('10.5.4: enough and in are limited next to low marks, with the rulebook example', () => {
    expect(text('lower-wordsigns')).toMatch(/“enough” and “in” have a limit too.*“Take enough\.”.*rule 10\.5\.4/);
    expect(card('enough', 'lower-wordsign')).toContain('Take enough.');
    expect(card('in', 'lower-wordsign')).toContain('stay in.');
    expect(card('in', 'lower-wordsign')).not.toMatch(/or stands alone/);
  });
  test('10.6.1: be, con and dis only as the first syllable, with "best"', () => {
    expect(text('lower-groupsigns')).toMatch(/first syllable of a word.*“best”.*rule 10\.6\.1/);
    for (const t of ['be', 'con', 'dis']) expect(card(t, 'lower-groupsign')).toMatch(/first syllable/);
    expect(text('lower-groupsigns')).not.toMatch(/used only at the beginning of a word/);
  });
  test('5.9.1: the fewest indicators, not a count of letters, with d-d-d-dictionary', () => {
    expect(text('spelling-it-out')).toMatch(/fewest indicators and cells \(rule 5\.9\.1\).*d-d-d-dictionary/);
    expect(text('spelling-it-out')).not.toMatch(/Count the lone letters/);
  });
  test('4.5: five Greek letters are different, psi and omega among them', () => {
    expect(text('greek-letters')).toMatch(/Five are different.*psi.*omega/);
  });
  test('the opening line says only what ICEB says (Rules of UEB 2024, Foreword)', () => {
    const t = text('the-braille-cell');
    expect(t).toContain('By 2016 every member country of the International Council on English Braille');
    expect(t).not.toMatch(/every other English-speaking country/);
  });
  test('10.13.9 and 10.13.10: the full list of signs a split cannot use', () => {
    expect(text('words-split-across-lines')).toMatch(
      /“be,” “con” and “dis,” which are not used just before the hyphen.*“ea,” “bb,” “cc,” “ff” and “gg”.*10\.13\.9 and 10\.13\.10/,
    );
  });
  test('6.5.2 and 10.8.1: the two wordings the third reader decided', () => {
    expect(text('letters-on-their-own')).toMatch(/just before a number.*“3b” would read as 32 \(rule 6\.5\.2\)/);
    expect(text('final-groupsigns')).not.toMatch(/last two cells of a word/);
  });
  test('an italic, an underlined', () => {
    expect(INDICATORS.italicTerminator.usage).toMatch(/^Ends an italic/);
    expect(INDICATORS.underlineTerminator.usage).toMatch(/^Ends an underlined/);
  });
});
