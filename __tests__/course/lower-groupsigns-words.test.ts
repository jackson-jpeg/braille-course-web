/**
 * Lower Groupsigns kept 21% of its learners (docs/reviews/2026-11-18-learner-dropoff.md) and showed no words.
 * It now says each rule once, with words that use it, and lists those words to read. Every word is checked
 * against liblouis through the inventory; these tests check that the words fit the rule the intro gives them.
 */
import {
  ALL_LESSONS,
  LOWER_GROUPSIGN_PUNCTUATION_TWINS,
  LOWER_GROUPSIGN_WORDS,
  brailleInventory,
} from '@/lib/course-curriculum';
import { PUNCTUATION } from '@/lib/braille/ueb';
import { describeCells } from '@/lib/braille/prose';

const lesson = ALL_LESSONS.find((l) => l.slug === 'lower-groupsigns')!;
const index = ALL_LESSONS.indexOf(lesson);
const kinds = (w: (typeof LOWER_GROUPSIGN_WORDS.start)[number]) =>
  w.pieces.filter((p) => p.contraction).map((p) => `${p.contraction!.text}/${p.contraction!.kind}`);

test('be, con and dis begin each "start" word, and all three are shown', () => {
  const firsts = new Set<string>();
  for (const w of LOWER_GROUPSIGN_WORDS.start) {
    const first = w.pieces[0].contraction!;
    expect(first.kind).toBe('lower-groupsign');
    expect(['be', 'con', 'dis']).toContain(first.text);
    expect(w.pieces.length).toBeGreaterThan(1); // more letters after it
    firsts.add(first.text);
  }
  expect([...firsts].sort()).toEqual(['be', 'con', 'dis']);
});

test('en and in are shown at the start, in the middle and at the end of a word', () => {
  const at = new Set<string>();
  for (const w of LOWER_GROUPSIGN_WORDS.anywhere) {
    const i = w.pieces.findIndex((p) => p.contraction && ['en', 'in'].includes(p.contraction.text));
    expect(i).toBeGreaterThanOrEqual(0);
    at.add(i === 0 ? 'start' : i === w.pieces.length - 1 ? 'end' : 'middle');
  }
  expect([...at].sort()).toEqual(['end', 'middle', 'start']);
});

test('the spelled-out words hold be or con inside, and use no sign', () => {
  for (const w of LOWER_GROUPSIGN_WORDS.notAtStart) {
    expect(w.word.slice(1)).toMatch(/be|con/);
    expect(w.pieces.every((p) => !p.contraction)).toBe(true);
  }
});

test('the words use only signs taught by this lesson or earlier', () => {
  const taught = new Set(
    ALL_LESSONS.slice(0, index + 1).flatMap((l) =>
      l.chars.filter((c) => c.contractionKind).map((c) => `${c.print}/${c.contractionKind}`),
    ),
  );
  for (const w of Object.values(LOWER_GROUPSIGN_WORDS).flat()) for (const k of kinds(w)) expect(taught).toContain(k);
});

test('the intro names the words it shows, and every word is read and checked', () => {
  const intro = lesson.intro.join(' ');
  for (const w of [...LOWER_GROUPSIGN_WORDS.notAtStart, ...LOWER_GROUPSIGN_WORDS.anywhere])
    expect(intro).toContain(w.word);
  const all = Object.values(LOWER_GROUPSIGN_WORDS).flat();
  expect(lesson.readingWords).toEqual(all);
  expect(intro).toContain(`read ${all.length} words`);
  const inv = brailleInventory().filter((i) => i.where === 'lesson:lower-groupsigns');
  for (const w of all) expect(inv.find((i) => i.print === w.word)?.table).toBe('g2');
  expect(intro).not.toContain('\u2014');
});

test('the cards keep only the shape hint; the rule is in the intro once', () => {
  for (const c of lesson.chars) expect(c.note).toMatch(/^Same shape as “[a-j],” one row lower\.$/);
  // Rule 10.6.1 (Rules of UEB 2024): "be", "con" and "dis" are used only as the first syllable, not whenever a word
  // starts with those letters ("best"); the proofread of 2026-12-25 corrected "only at the beginning of a word".
  expect(lesson.intro.join(' ')).toContain('only when they are the first syllable of a word');
  expect(lesson.intro.join(' ')).not.toContain('only at the beginning of a word');
  expect(lesson.intro.join(' ')).toContain('anywhere in a word');
});

test('the tip names punctuation the learner already knows that shares a cell', () => {
  expect(LOWER_GROUPSIGN_PUNCTUATION_TWINS.length).toBeGreaterThan(0);
  const earlier = ALL_LESSONS.slice(0, index).flatMap((l) => l.chars.map((c) => c.print));
  const byName = Object.values(PUNCTUATION);
  for (const [g, name] of LOWER_GROUPSIGN_PUNCTUATION_TWINS) {
    expect(earlier).toContain(name);
    const p = byName.find((s) => s.name === name)!;
    const c = lesson.chars.find((ch) => ch.print === g)!;
    expect(describeCells(p.cells)).toBe(describeCells(c.cells));
    expect(lesson.tip).toContain(`“${g}” is also the ${name}`);
  }
  expect(LOWER_GROUPSIGN_PUNCTUATION_TWINS.map(([g]) => g)).toContain('dis');
});
