/**
 * The practice path: Meet the Six, then worlds of stops (lead, 2026-12-17: "Match the iOS app's content and
 * order"). A port of the iPhone app's `CoursePath.build()` (teachbraille-ios, BrailleKit/Path.swift), built from
 * the same source: the letter lessons of lib/course-curriculum.ts and the cells of lib/braille/. Nothing is
 * invented here. Stop ids are saved progress: never renumber them.
 *
 * The Six are the six dot positions of the cell, named One to Six. A letter "wakes" the positions it uses that no
 * earlier letter used; that letter starts a stop. The next letter with no one new rides along with it; the rest go
 * two at a time. Speed Match follows every two lesson stops, and closes the world.
 */
import { ALL_LESSONS, type Lesson } from '@/lib/course-curriculum';
import { LETTER_CELLS, dotPosition, type Cell, type Dot } from '@/lib/braille';
import type { InventoryItem } from '@/lib/braille/inventory';

export type SixPosition = Dot;

const NAMES = ['One', 'Two', 'Three', 'Four', 'Five', 'Six'] as const;
const TRAITS = ['confident', 'always laughing', 'relaxed', 'curious', 'cheeky', 'shy'] as const;
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'] as const;

export const SIX_ALL: readonly SixPosition[] = [1, 2, 3, 4, 5, 6];

export const Six = {
  name: (p: SixPosition): string => NAMES[p - 1],
  trait: (p: SixPosition): string => TRAITS[p - 1],
  /** Where a position lives, in words: "top left". */
  place(p: SixPosition): string {
    const { row, column } = dotPosition(p);
    return `${['top', 'middle', 'bottom'][row - 1]} ${column === 1 ? 'left' : 'right'}`;
  },
  /** "One", "One and Two", "One, Three, Four and Five" (in number order). */
  list(positions: readonly SixPosition[]): string {
    const n = [...positions].sort((a, b) => a - b).map((p) => NAMES[p - 1]);
    if (n.length === 0) return 'No one';
    if (n.length === 1) return n[0];
    return `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
  },
  /** Who is standing in a cell: "One and Two are standing". */
  team(cell: Cell): string {
    if (cell.length === 0) return 'Everyone is asleep';
    return `${Six.list(cell)} ${cell.length === 1 ? 'is' : 'are'} standing`;
  },
};

/** The positions in reading order: down the left column, then down the right. */
export const READING_ORDER: readonly SixPosition[] = [...SIX_ALL].sort((a, b) => {
  const pa = dotPosition(a);
  const pb = dotPosition(b);
  return pa.column - pb.column || pa.row - pb.row;
});

export type StopKind = { type: 'lesson'; wakes: SixPosition[] } | { type: 'game'; game: 'speedmatch' };

export interface Stop {
  id: string;
  kind: StopKind;
  title: string;
  detail: string;
  /** The letters this stop teaches, in lesson order. */
  teaches: string[];
  /** Every letter learned once this stop is reached, in lesson order. */
  knows: string[];
}

export interface World {
  id: number;
  title: string;
  lessonSlug: string;
  letters: string[];
  /** Positions awake in this world, in reading order. */
  awake: SixPosition[];
  /** Positions that wake up for this world, in reading order. */
  wakes: SixPosition[];
  stops: Stop[];
}

/** How often a game stop follows the lessons. */
const LESSONS_PER_GAME = 2;

export function spread(letters: readonly string[]): string {
  if (letters.length === 0) return '';
  if (letters.length === 1) return letters[0];
  if (letters.length === 2) return `${letters[0]} and ${letters[1]}`;
  return `${letters[0]} to ${letters[letters.length - 1]}`;
}

/** "a to j": the first and last letter of a world. */
export function worldRange(world: World): string {
  const l = world.letters;
  return l.length > 1 ? `${l[0]} to ${l[l.length - 1]}` : (l[0] ?? '');
}

export function isLetterLesson(lesson: Lesson): boolean {
  const prints = lesson.chars.map((c) => c.print);
  return (
    lesson.chars.length > 0 &&
    lesson.chars.every((c) => c.source === 'letter' && c.cells.length === 1) &&
    new Set(prints).size === prints.length &&
    lesson.slug.startsWith('letters-')
  );
}

function letterCell(l: string): Cell {
  const cell = LETTER_CELLS[l];
  if (!cell) throw new Error(`path: unknown letter "${l}"`);
  return cell;
}

function build(): World[] {
  const seen = new Set<SixPosition>();
  const known: string[] = [];
  const worlds: World[] = [];
  ALL_LESSONS.filter(isLetterLesson).forEach((lesson, index) => {
    const number = index + 1;
    const before = new Set(seen);
    const stops: Stop[] = [];
    let lessonsSinceGame = 0;

    const groups: { letters: string[]; wakes: SixPosition[] }[] = [];
    for (const item of lesson.chars) {
      const fresh = item.cells[0].filter((d) => !seen.has(d));
      fresh.forEach((d) => seen.add(d));
      const last = groups[groups.length - 1];
      if (fresh.length > 0) groups.push({ letters: [item.print], wakes: [...fresh] });
      else if (last && last.letters.length < 2) last.letters.push(item.print);
      else groups.push({ letters: [item.print], wakes: [] });
    }

    const addGame = () =>
      stops.push({
        id: `w${number}-s${stops.length + 1}`,
        kind: { type: 'game', game: 'speedmatch' },
        title: 'Speed Match',
        detail: spread(known),
        teaches: [],
        knows: [...known],
      });

    for (const group of groups) {
      known.push(...group.letters);
      let title: string;
      const first = group.wakes[0];
      if (first !== undefined) {
        title =
          worlds.length === 0 && stops.length === 0
            ? `Meet ${Six.list(group.wakes)}`
            : group.wakes.length === 1
              ? `${Six.name(first)} joins`
              : `${Six.list(group.wakes)} join`;
      } else {
        title = group.letters.length === 1 ? 'A new team' : 'New teams';
      }
      stops.push({
        id: `w${number}-s${stops.length + 1}`,
        kind: { type: 'lesson', wakes: group.wakes },
        title,
        detail: group.letters.join(', '),
        teaches: group.letters,
        knows: [...known],
      });
      lessonsSinceGame += 1;
      if (lessonsSinceGame === LESSONS_PER_GAME) {
        addGame();
        lessonsSinceGame = 0;
      }
    }
    if (lessonsSinceGame > 0) addGame();

    const awake = READING_ORDER.filter((p) => seen.has(p));
    const woke = READING_ORDER.filter((p) => seen.has(p) && !before.has(p));
    const title =
      worlds.length === 0
        ? `The top ${NUMBER_WORDS[awake.length]}`
        : `${Six.list(woke)} ${woke.length === 1 ? 'wakes' : 'wake'} up`;
    worlds.push({
      id: number,
      title,
      lessonSlug: lesson.slug,
      letters: lesson.chars.map((c) => c.print),
      awake,
      wakes: woke,
      stops,
    });
  });
  return worlds;
}

/** Every letter world, as the app has them. */
export const LETTER_WORLDS: readonly World[] = build();

/** The worlds on the website: all three letter worlds, a to z (World 3 reads "u to w", as in the app). */
export const PRACTICE_WORLDS: readonly World[] = LETTER_WORLDS;

export function findStop(id: string): { world: World; stop: Stop; index: number } | undefined {
  for (const world of PRACTICE_WORLDS) {
    const index = world.stops.findIndex((s) => s.id === id);
    if (index >= 0) return { world, stop: world.stops[index], index };
  }
  return undefined;
}

/** The steps of a lesson stop: each new letter guided, the last letter learned before it from memory, then each
 * new letter from memory (the app's LessonStop). */
export interface LessonStep {
  letter: string;
  guided: boolean;
}

export function lessonSteps(stop: Stop): LessonStep[] {
  const before = stop.knows.filter((l) => !stop.teaches.includes(l));
  const last = before[before.length - 1];
  return [
    ...stop.teaches.map((letter) => ({ letter, guided: true })),
    ...(last ? [{ letter: last, guided: false }] : []),
    ...stop.teaches.map((letter) => ({ letter, guided: false })),
  ];
}

/** The prompt for a step, given what is raised so far (the app's LessonStop.prompt). */
export function stepPrompt(step: LessonStep, raised: Cell, solved: boolean): string {
  if (solved) return `That is ${step.letter}.`;
  if (!step.guided) return `From memory: make ${step.letter}.`;
  const target = letterCell(step.letter);
  const missing = target.filter((d) => !raised.includes(d));
  if (missing.length === 1 && raised.length === 0 && target.length === 1) {
    const p = missing[0];
    return `This is ${Six.name(p)}. ${Six.name(p)} lives ${Six.place(p)}. Wake ${Six.name(p)} to make ${step.letter}.`;
  }
  if (raised.length > 0 && missing.length > 0) {
    const who = missing.length === 1 ? `lives ${Six.place(missing[0])}` : 'wake up too';
    return `${Six.list(missing)} ${who}. Wake ${Six.list(missing)} to join ${Six.list(raised)} and make ${step.letter}.`;
  }
  return `Wake ${Six.list(target)} to make ${step.letter}.`;
}

export { letterCell };

/** Where a step starts: a guided step begins with the last letter learned still standing when the new letter is
 * that team plus someone, so the newcomer is seen to join (the app's LessonStop.begin). */
export function stepStart(stop: Stop, step: LessonStep): Cell {
  const before = stop.knows.filter((l) => !stop.teaches.includes(l));
  const last = before[before.length - 1];
  if (!step.guided || !last) return [];
  const prev = letterCell(last);
  const target = letterCell(step.letter);
  const inside = prev.every((d) => target.includes(d));
  const same = prev.length === target.length && inside;
  return inside && !same ? [...prev] : [];
}

/** What a wrong tap says: the position is not in this letter and goes back to sleep. */
export function wrongTapNote(p: SixPosition, letter: string): string {
  return `${Six.name(p)} is not in ${letter}. ${Six.name(p)} goes back to sleep.`;
}

/** The cells the practice path draws (every letter in the open worlds), so liblouis checks the real render path. */
export function brailleInventory(): InventoryItem[] {
  const letters = [...new Set(PRACTICE_WORLDS.flatMap((w) => w.stops.flatMap((s) => s.knows)))];
  return letters.map((l) => ({
    where: 'practice:path',
    print: l,
    table: 'g1' as const,
    cells: [letterCell(l)],
  }));
}
