/**
 * The practice path, held to the iPhone app's own PathTests (teachbraille-ios,
 * Packages/BrailleKit/Tests/BrailleKitTests/PathTests.swift). The same expectations, so the two stay in step.
 */
import { LETTER_CELLS, dotPosition } from '@/lib/braille';
import {
  LETTER_WORLDS,
  PRACTICE_WORLDS,
  READING_ORDER,
  Six,
  SIX_ALL,
  lessonSteps,
  stepPrompt,
  stepStart,
  worldRange,
} from '@/lib/games/path';

const worlds = LETTER_WORLDS;
const cell = (l: string) => LETTER_CELLS[l];
const sorted = (a: readonly number[]) => [...a].sort((x, y) => x - y);

describe('the practice path (matches the app)', () => {
  it('has three letter worlds; the website shows the first two', () => {
    expect(worlds.map((w) => w.lessonSlug)).toEqual(['letters-a-j', 'letters-k-t', 'letters-u-z']);
    expect(PRACTICE_WORLDS.map((w) => w.id)).toEqual([1, 2, 3]);
  });

  it('reads the Six down the left column, then the right', () => {
    expect(READING_ORDER).toEqual([1, 2, 3, 4, 5, 6]);
    expect(Six.place(1)).toBe('top left');
    expect(Six.place(6)).toBe('bottom right');
  });

  it('world one is the top four', () => {
    const world = worlds[0];
    const used = new Set(world.letters.flatMap((l) => cell(l)));
    expect(new Set(world.awake)).toEqual(used);
    expect(world.awake).toHaveLength(4);
    expect(world.title).toBe('The top four');
    for (const p of world.awake) expect(dotPosition(p).row).toBeLessThan(3);
    expect(worldRange(world)).toBe('a to j');
  });

  it('one character wakes for each later world', () => {
    expect(worlds[1].wakes).toHaveLength(1);
    expect(worlds[2].wakes).toHaveLength(1);
    expect(new Set(worlds[2].awake)).toEqual(new Set(SIX_ALL));
    expect(worlds[1].title).toBe(`${Six.name(worlds[1].wakes[0])} wakes up`);
    for (const w of worlds.slice(1)) expect(dotPosition(w.wakes[0]).row).toBe(3);
  });

  it('the first three stops are Meet, Join and Speed Match', () => {
    const stops = worlds[0].stops;
    const [la, lb] = worlds[0].letters;
    const a = cell(la);
    const b = cell(lb);
    expect(stops[0].teaches).toEqual([la]);
    expect(stops[0].kind).toEqual({ type: 'lesson', wakes: [...a] });
    expect(a).toHaveLength(1);
    expect(stops[0].title).toBe(`Meet ${Six.name(a[0])}`);
    expect(stops[1].teaches).toEqual([lb]);
    const joins = b.filter((d) => !a.includes(d));
    expect(stops[1].kind).toEqual({ type: 'lesson', wakes: joins });
    expect(stops[1].title).toBe(`${Six.name(joins[0])} joins`);
    expect(stops[2].kind).toEqual({ type: 'game', game: 'speedmatch' });
    expect(stops[2].knows).toEqual(worlds[0].letters.slice(0, 2));
    expect(stops[2].detail).toBe('a and b');
  });

  it('world two is k to t, with Three waking and three Speed Matches', () => {
    const world = worlds[1];
    expect(worldRange(world)).toBe('k to t');
    expect(world.letters).toEqual('klmnopqrst'.split(''));
    expect(world.wakes).toEqual([3]);
    expect(world.title).toBe('Three wakes up');
    expect(new Set(world.awake)).toEqual(new Set([1, 2, 3, 4, 5]));
    expect(world.stops.map((s) => s.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map((n) => `w2-s${n}`));
    expect(world.stops.map((s) => s.kind)).toEqual([
      { type: 'lesson', wakes: [3] },
      { type: 'lesson', wakes: [] },
      { type: 'game', game: 'speedmatch' },
      { type: 'lesson', wakes: [] },
      { type: 'lesson', wakes: [] },
      { type: 'game', game: 'speedmatch' },
      { type: 'lesson', wakes: [] },
      { type: 'game', game: 'speedmatch' },
    ]);
    expect(world.stops.map((s) => s.teaches)).toEqual([
      ['k', 'l'],
      ['m', 'n'],
      [],
      ['o', 'p'],
      ['q', 'r'],
      [],
      ['s', 't'],
      [],
    ]);
    expect(world.stops[0].title).toBe('Three joins');
    expect(world.stops[1].title).toBe('New teams');
    expect(sorted(cell('k'))).toEqual(sorted([...cell('a'), 3]));
    const first = worlds[0].letters;
    expect(world.stops[2].knows).toEqual([...first, 'k', 'l', 'm', 'n']);
    expect(world.stops[2].detail).toBe('a to n');
    expect(world.stops[5].knows).toEqual([...first, 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r']);
    expect(world.stops[7].knows).toEqual([...first, ...world.letters]);
    expect(world.stops.filter((s) => s.kind.type === 'game').every((s) => s.title === 'Speed Match')).toBe(true);
  });

  it('world three is u to w (w taught last), with Six waking', () => {
    const world = worlds[2];
    expect(worldRange(world)).toBe('u to w');
    expect(world.letters).toEqual(['u', 'v', 'x', 'y', 'z', 'w']);
    expect(world.wakes).toEqual([6]);
    expect(world.title).toBe('Six wakes up');
    expect(world.stops.map((s) => s.id)).toEqual([1, 2, 3, 4, 5].map((n) => `w3-s${n}`));
    expect(world.stops.map((s) => s.kind)).toEqual([
      { type: 'lesson', wakes: [6] },
      { type: 'lesson', wakes: [] },
      { type: 'game', game: 'speedmatch' },
      { type: 'lesson', wakes: [] },
      { type: 'game', game: 'speedmatch' },
    ]);
    expect(world.stops.map((s) => s.teaches)).toEqual([['u', 'v'], ['x', 'y'], [], ['z', 'w'], []]);
    expect(world.stops[0].title).toBe('Six joins');
    expect(world.stops[1].title).toBe('New teams');
    // u is k with Six.
    expect([...LETTER_CELLS.u].sort()).toEqual([...LETTER_CELLS.k, 6].sort());
    const before = [...worlds[0].letters, ...worlds[1].letters];
    expect(world.stops[2].knows).toEqual([...before, 'u', 'v', 'x', 'y']);
    expect(world.stops[2].detail).toBe('a to y');
    expect(world.stops[4].knows).toEqual([...before, ...world.letters]);
    expect([...world.stops[4].knows].sort()).toEqual('abcdefghijklmnopqrstuvwxyz'.split(''));
    expect(world.stops.filter((s) => s.kind.type === 'game').every((s) => s.title === 'Speed Match')).toBe(true);
  });

  it('every stop id is unique and stable in form', () => {
    const ids = worlds.flatMap((w) => w.stops.map((s) => s.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const w of worlds) w.stops.forEach((s, i) => expect(s.id).toBe(`w${w.id}-s${i + 1}`));
  });
});

describe('a lesson stop (matches the app)', () => {
  it('guides each new letter, recalls the last one learned, then asks each new letter from memory', () => {
    const stop = worlds[1].stops[0]; // Three joins: k and l
    expect(lessonSteps(stop)).toEqual([
      { letter: 'k', guided: true },
      { letter: 'l', guided: true },
      { letter: 'j', guided: false },
      { letter: 'k', guided: false },
      { letter: 'l', guided: false },
    ]);
  });

  it('the very first step introduces One by name and place', () => {
    const stop = worlds[0].stops[0];
    const step = lessonSteps(stop)[0];
    expect(stepStart(stop, step)).toEqual([]);
    expect(stepPrompt(step, [], false)).toBe('This is One. One lives top left. Wake One to make a.');
  });

  it('a guided step starts from the last letter when the new one is that team plus someone', () => {
    const stop = worlds[0].stops[1]; // b, after a
    const step = lessonSteps(stop)[0];
    expect(stepStart(stop, step)).toEqual([...cell('a')]);
    expect(stepPrompt(step, cell('a'), false)).toBe('Two lives middle left. Wake Two to join One and make b.');
  });

  it('from-memory and solved prompts', () => {
    expect(stepPrompt({ letter: 'k', guided: false }, [], false)).toBe('From memory: make k.');
    expect(stepPrompt({ letter: 'k', guided: false }, cell('k'), true)).toBe('That is k.');
  });
});
