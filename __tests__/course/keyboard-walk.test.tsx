/**
 * The newcomer walk of 2027-01-02 (docs/reviews): a learner who uses only the keyboard, or hears the page, is never
 * thrown out of the writer, can raise a dot with Enter or Space, and hears each result of the practice games in words.
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import BrailleWordGame from '@/components/BrailleWordGame';
import BrailleMemoryMatch from '@/components/BrailleMemoryMatch';
import { ALL_LESSONS, getAdjacentLessons } from '@/lib/course-curriculum';
import { GAME_ABOUT } from '@/lib/games/about';
import { describeGuess, pickAnswer, scoreGuess, scoreWords } from '@/lib/games/wordgame';
import { PAIR_COUNT } from '@/lib/games/memorymatch';

jest.mock('@/lib/games/wordgame', () => {
  const real = jest.requireActual('@/lib/games/wordgame');
  return { ...real, pickAnswer: jest.fn(real.pickAnswer) };
});

const writer = () => screen.getByRole('group', { name: /^Braille writer/ });
const firstFive = ALL_LESSONS.slice(0, 5);

describe('the lesson writer by keyboard', () => {
  beforeEach(() => localStorage.clear());

  test.each(firstFive.map((l) => [l.slug, l] as const))('%s: the focus never leaves the drill', (_slug, lesson) => {
    const { prev, next } = getAdjacentLessons(lesson.slug);
    render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
    // Arriving does not take the focus: the visitor starts at the top of the page.
    expect(document.activeElement).toBe(document.body);
    writer().focus();
    lesson.chars.forEach((c, i) => {
      expect(document.activeElement).toBe(writer());
      for (const cell of c.cells) {
        for (const d of cell) fireEvent.keyDown(document.activeElement!, { key: String(d) });
        fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
      }
      if (i === lesson.chars.length - 1) return;
      expect(document.activeElement).toBe(screen.getByRole('button', { name: /^Next character/ }));
      fireEvent.click(document.activeElement!);
    });
    expect(document.activeElement!.textContent).toMatch(/^Nicely done/);
  });

  test('the next step is brought fully into view, not only focused', () => {
    const seen: string[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      seen.push(this.textContent!);
    };
    render(
      <LessonRunner lesson={{ ...firstFive[0], chars: firstFive[0].chars.slice(0, 2) }} prev={null} next={null} />,
    );
    expect(seen).toEqual([]);
    firstFive[0].chars.slice(0, 2).forEach((c, i) => {
      for (const d of c.cells[0]) fireEvent.keyDown(writer(), { key: String(d) });
      fireEvent.keyDown(writer(), { key: 'Enter' });
      if (i === 0) fireEvent.click(document.activeElement!);
    });
    expect(seen).toEqual([expect.stringMatching(/^Next character/), expect.stringMatching(/^Nicely done/)]);
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
  });

  test.each(['Enter', ' '])('on a dot, %j is left to the button and checks nothing', (key) => {
    const lesson = firstFive[0];
    render(<LessonRunner lesson={lesson} prev={null} next={null} />);
    const dot = within(writer()).getByRole('button', { name: 'Dot 1' });
    dot.focus();
    expect(fireEvent.keyDown(dot, { key })).toBe(true); // not prevented, so the browser presses the button
    expect(screen.queryByText(/Not quite/)).toBeNull();
    fireEvent.click(dot);
    expect(dot.getAttribute('aria-pressed')).toBe('true');
    // The letter and number keys still work from a dot, and Enter on the writer itself still checks.
    fireEvent.keyDown(dot, { key: '2' });
    expect(within(writer()).getByRole('button', { name: 'Dot 2' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.keyDown(writer(), { key: 'Enter' });
    expect(screen.getByText(/^Not quite\. You wrote dots 1, 2\./)).toBeTruthy();
  });

  test('a held Enter neither checks again nor skips to the next character', () => {
    render(<LessonRunner lesson={firstFive[0]} prev={null} next={null} />);
    fireEvent.keyDown(writer(), { key: 'Enter', repeat: true });
    expect(screen.queryByText(/Not quite/)).toBeNull();
    fireEvent.keyDown(writer(), { key: '1' });
    fireEvent.keyDown(writer(), { key: 'Enter' });
    expect(fireEvent.keyDown(document.activeElement!, { key: 'Enter', repeat: true })).toBe(false);
  });
});

describe('the Word Game in words', () => {
  const type = (word: string) => [...word].forEach((key) => act(() => void fireEvent.keyDown(window, { key })));
  const said = () => document.querySelector('.wordgame-said')!;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(pickAnswer).mockReturnValue('bake');
  });
  afterEach(() => jest.useRealTimers());

  test('lesson 5 shows the rules with the game, once the practice is open', () => {
    const lesson = { ...firstFive[4], slug: 'not-finished-yet' }; // progress is kept between tests
    const { rerender, unmount } = render(<LessonRunner lesson={lesson} prev={null} next={null} />);
    expect(document.body.textContent).not.toContain(GAME_ABOUT.wordgame.howToPlay);
    rerender(<LessonRunner lesson={{ ...lesson, chars: [] }} prev={null} next={null} />);
    expect(document.body.textContent).toContain(GAME_ABOUT.wordgame.howToPlay);
    expect(document.body.textContent).toContain(GAME_ABOUT.wordgame.controls);
    unmount();
  });

  test('a guess is said letter by letter, and the tiles and keys carry the same words', () => {
    render(<BrailleWordGame />);
    expect(said().getAttribute('role')).toBe('status'); // on the page before anything is said
    expect(said().textContent).toBe('');
    type('bean');
    act(() => void fireEvent.keyDown(window, { key: 'Enter' }));
    act(() => void jest.advanceTimersByTime(3000));
    expect(said().textContent).toBe(
      'Guess 1 of 6, bean. b: right place. e: in the word, another place. a: in the word, another place. n: not in the word.',
    );
    const tiles = [...document.querySelectorAll('.wordgame-tile')].slice(0, 4).map((t) => t.textContent);
    expect(tiles).toEqual([
      'b: right place.',
      'e: in the word, another place.',
      'a: in the word, another place.',
      'n: not in the word.',
    ]);
    expect(screen.getByRole('button', { name: /^letter b, .*, right place$/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^letter n, .*, not in the word$/ })).toBeTruthy();
  });

  test('a word that is not in the list is said, and the end is said', () => {
    render(<BrailleWordGame />);
    type('zzzz');
    act(() => void fireEvent.keyDown(window, { key: 'Enter' }));
    expect(said().textContent).toMatch(/^zzzz is not in the word list/);
    for (let i = 0; i < 4; i++) act(() => void fireEvent.keyDown(window, { key: 'Backspace' }));
    type('bake');
    act(() => void fireEvent.keyDown(window, { key: 'Enter' }));
    act(() => void jest.advanceTimersByTime(3000));
    expect(said().textContent).toMatch(/Great job! You found the word!$/);
  });

  test('Enter on an on-screen key presses that key; with four letters it enters the guess', () => {
    render(<BrailleWordGame />);
    const b = screen.getByRole('button', { name: /^letter b,/ });
    const press = (el: HTMLElement) => {
      let go = true;
      act(() => void (go = fireEvent.keyDown(el, { key: 'Enter' })));
      if (go) act(() => void fireEvent.click(el));
    };
    press(b);
    expect(document.querySelectorAll('.tile-letter')).toHaveLength(1);
    press(screen.getByRole('button', { name: 'Backspace' }));
    expect(document.querySelectorAll('.tile-letter')).toHaveLength(0);
    type('bean');
    press(b);
    act(() => void jest.advanceTimersByTime(3000));
    expect(said().textContent).toMatch(/^Guess 1 of 6, bean\./);
  });

  test('a repeated letter is never called absent while another copy is in the word', () => {
    expect(scoreWords('ease', scoreGuess('ease', 'bake'))).toEqual([
      'no more of this letter',
      'right place',
      'not in the word',
      'right place',
    ]);
    expect(describeGuess('ease', scoreGuess('ease', 'bake'), 2)).not.toMatch(/e: not in the word/);
  });
});

describe('Memory Match by ear', () => {
  test('cards are numbered, a turned card is said, and the focus stays on it', () => {
    jest.useFakeTimers();
    render(<BrailleMemoryMatch />);
    const cards = screen.getAllByRole('button', { name: /^Card \d+ of 12, face down$/ });
    expect(cards).toHaveLength(PAIR_COUNT * 2);
    expect(new Set(cards.map((c) => c.getAttribute('aria-label'))).size).toBe(PAIR_COUNT * 2);
    const face = (c: Element) => c.getAttribute('aria-label')!.replace(/^Card \d+ of 12, /, '');

    cards[0].focus();
    fireEvent.click(cards[0]);
    expect(document.activeElement).toBe(cards[0]);
    expect(face(cards[0])).toMatch(/^(letter [a-z]|braille cell, dots? [\d, ]+)$/);
    expect(screen.getByRole('status').textContent).toBe(`Card 1: ${face(cards[0])}.`);
    fireEvent.click(cards[0]); // pressing it again does nothing
    expect(document.body.textContent).toContain('Moves: 0');

    cards[1].focus();
    fireEvent.click(cards[1]);
    expect(document.activeElement).toBe(cards[1]);
    expect(screen.getByRole('status').textContent).toMatch(
      /^Card 2: .+\. (A match|Not a match\. Both cards turn back)\.$/,
    );
    fireEvent.click(cards[2]); // no third card while two are open
    expect(face(cards[2])).toBe('face down');
    act(() => void jest.advanceTimersByTime(1500));
    jest.useRealTimers();
  });
});
