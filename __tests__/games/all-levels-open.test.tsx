/**
 * Every game level is open from the first visit: no wins needed for Intermediate or Advanced
 * (Jackson, 2026-12-14, at the request of Seedlings Braille Books).
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'fs';
import DifficultySelector from '@/components/DifficultySelector';

beforeEach(() => localStorage.clear());

test('with no progress saved, all three levels can be chosen', () => {
  const onChange = jest.fn();
  render(<DifficultySelector gameId="hangman" current="beginner" onChange={onChange} />);
  const radios = screen.getAllByRole('radio');
  expect(radios.map((r) => r.textContent)).toEqual(['Beginner', 'Intermediate', 'Advanced']);
  for (const r of radios) expect((r as HTMLButtonElement).disabled).toBe(false);
  fireEvent.click(screen.getByRole('radio', { name: 'Advanced' }));
  fireEvent.click(screen.getByRole('radio', { name: 'Intermediate' }));
  expect(onChange.mock.calls.map((c) => c[0])).toEqual(['advanced', 'intermediate']);
  expect(document.body.textContent).not.toMatch(/locked|unlock/i);
});

test('no unlock rule is left in the difficulty settings', () => {
  const src = readFileSync('lib/difficulty-settings.ts', 'utf8');
  expect(src).not.toMatch(/isDifficultyUnlocked|gamesWon >=/);
});
