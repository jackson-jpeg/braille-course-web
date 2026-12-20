/**
 * The practice page: Meet the Six, then a lesson stop, then the path (lead, 2026-12-17).
 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'fs';
import PracticePath, { CARDS_PER_ROUND, CARDS_TO_PASS } from '@/components/practice/PracticePath';
import { PRACTICE_WORLDS } from '@/lib/games/path';
import { trackCount } from '@/lib/analytics-track';

// The sender is opt-in and tested in __tests__/lib/learn-analytics.test.ts; here only what the path reports.
jest.mock('@/lib/analytics-track', () => ({ trackCount: jest.fn() }));
const tracked = () => (trackCount as jest.Mock).mock.calls;

beforeEach(() => {
  localStorage.clear();
  (trackCount as jest.Mock).mockClear();
});

const dot = (n: number) => screen.getByRole('button', { name: `Dot ${n}` });

test('a first visit opens on Meet the Six', () => {
  render(<PracticePath />);
  expect(screen.getByRole('heading', { name: 'Meet the Six' })).toBeTruthy();
  fireEvent.click(dot(4));
  expect(screen.getByText('Four lives top right. Four is curious.')).toBeTruthy();
});

test('the first stop teaches a by waking One, and finishing it saves progress', () => {
  render(<PracticePath />);
  fireEvent.click(screen.getByRole('button', { name: 'Start with One' }));
  expect(screen.getByRole('heading', { name: 'Meet One' })).toBeTruthy();
  expect(screen.getByText('This is One. One lives top left. Wake One to make a.')).toBeTruthy();

  // A wrong position says so and goes back to sleep.
  fireEvent.click(dot(5));
  expect(screen.getByText('Five is not in a. Five goes back to sleep.')).toBeTruthy();

  fireEvent.click(dot(1));
  expect(screen.getByText('That is a.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByText('From memory: make a.')).toBeTruthy();
  fireEvent.click(dot(1));
  fireEvent.click(screen.getByRole('button', { name: 'Done' }));
  expect(JSON.parse(localStorage.getItem('teachbraille_practice_path') ?? '{}').done).toEqual(['w1-s1']);
  expect(screen.getByRole('button', { name: /Keep going: One joins|Keep going: Two joins/ })).toBeTruthy();
  expect(tracked()).toEqual([
    ['practice_start', 'w1-s1'],
    ['practice_complete', 'w1-s1'],
  ]);
});

test('with progress saved, the path shows all three worlds, every stop open', () => {
  localStorage.setItem('teachbraille_practice_path', JSON.stringify({ done: ['w1-s1'] }));
  render(<PracticePath />);
  expect(screen.getByRole('heading', { name: 'World 1: The top four' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'World 2: Three wakes up' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'World 3: Six wakes up' })).toBeTruthy();
  const stops = PRACTICE_WORLDS.flatMap((w) => w.stops);
  const buttons = screen.getAllByRole('button').filter((b) => b.className.includes('practice-stop'));
  expect(buttons).toHaveLength(stops.length);
  for (const b of buttons) expect((b as HTMLButtonElement).disabled).toBe(false);
  expect(buttons[1].getAttribute('aria-current')).toBe('step');
});

test('a Speed Match stop deals only letters learned so far, and passes at seven of ten', () => {
  jest.useFakeTimers();
  localStorage.setItem('teachbraille_practice_path', JSON.stringify({ done: ['w1-s1', 'w1-s2'] }));
  render(<PracticePath />);
  fireEvent.click(screen.getByRole('button', { name: /^Speed Match a and b/ }));
  expect(CARDS_PER_ROUND).toBe(10);
  expect(CARDS_TO_PASS).toBe(7);
  for (let i = 0; i < CARDS_PER_ROUND; i++) {
    const choices = screen.getAllByRole('button').filter((b) => b.className.startsWith('practice-choice'));
    const letters = choices.map((c) => c.textContent);
    for (const l of letters) expect(['a', 'b']).toContain(l);
    // Answer correctly by reading the drawn cell's label.
    const label = document.querySelector('.practice-card')?.getAttribute('aria-label') ?? '';
    const answer = label.endsWith('dot 1') ? 'a' : 'b';
    fireEvent.click(choices.find((c) => c.textContent === answer)!);
    act(() => void jest.advanceTimersByTime(800));
  }
  expect(screen.getByText(/10 of 10 right/)).toBeTruthy();
  expect(JSON.parse(localStorage.getItem('teachbraille_practice_path') ?? '{}').done).toContain('w1-s3');
  // One start and one complete, even though the finished round re-renders.
  expect(tracked()).toEqual([
    ['practice_start', 'w1-s3'],
    ['practice_complete', 'w1-s3'],
  ]);
  jest.useRealTimers();
});

test('the practice code draws braille only through the shared components', () => {
  const src = readFileSync('components/practice/PracticePath.tsx', 'utf8');
  expect(src).not.toMatch(/[\u2800-\u28ff]/);
  expect(src).not.toContain('\u2014');
});

test('the Games page links to the practice path, once', () => {
  const src = readFileSync('app/games/page.tsx', 'utf8');
  expect(src.match(/href="\/practice"/g)).toHaveLength(1);
});

test('the privacy page names the practice storage key and the practice activity', () => {
  const policies = readFileSync('app/policies/page.tsx', 'utf8').replace(/\s+/g, ' ');
  expect(policies).toContain('<code>teachbraille_practice_path</code>');
  expect(policies).toContain('Letter practice is only counted');
  expect(policies).toContain('with no ID, no cookie and no IP address');
});
