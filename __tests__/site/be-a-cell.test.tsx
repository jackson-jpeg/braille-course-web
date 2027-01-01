import fs from 'fs';
import path from 'path';
import { fireEvent, render, screen, within } from '@testing-library/react';
import FiveMinutesPage from '@/app/world-braille-day/five-minutes/page';
import sitemap from '@/app/sitemap';
import { BY_EAR, CELL_ROUNDS, CELL_STEPS, CELL_WORD, SEATS, brailleInventory, seatsInWords } from '@/lib/be-a-cell';
import { siteInventory } from '@/lib/braille/site-inventory';
import { ALPHABET, LETTER_CELLS } from '@/lib/braille/ueb';
import { isWorldBrailleWeek } from '@/lib/world-braille-day';
import { checkAllCells } from '../helpers/cells';

describe('the letters', () => {
  test('the five rounds spell louis, each with its own cell and seat numbers', () => {
    expect(CELL_ROUNDS.map((r) => r.letter).join('')).toBe(CELL_WORD);
    for (const r of CELL_ROUNDS) {
      expect(r.cell).toEqual(LETTER_CELLS[r.letter]);
      expect((r.seats.match(/\d/g) ?? []).map(Number)).toEqual([...r.cell]);
    }
  });

  test('every round has three different answers, exactly one of them right, each with its true seats', () => {
    for (const r of CELL_ROUNDS) {
      expect(new Set(r.choices.map((c) => c.letter)).size).toBe(3);
      expect(r.choices.filter((c) => c.letter === r.letter)).toHaveLength(1);
      for (const c of r.choices) expect(c.seats).toBe(seatsInWords(LETTER_CELLS[c.letter]));
    }
  });

  test('seat wording is right for every letter', () => {
    for (const l of ALPHABET) {
      const n = LETTER_CELLS[l].length;
      expect(seatsInWords(LETTER_CELLS[l])).toMatch(n === 1 ? /^seat \d$/ : /^seats \d(, \d)* and \d$/);
    }
    expect(SEATS.left).toMatch(/^seats 1/);
    expect(SEATS.right).toMatch(/^seats 4/);
  });

  test('the word is in the site inventory, so liblouis checks it', () => {
    const [item] = brailleInventory();
    expect(siteInventory()).toEqual(
      expect.arrayContaining([expect.objectContaining({ print: item.print, table: 'g1' })]),
    );
  });
});

describe('the page', () => {
  test('draws every cell correctly, is credited to Delaney, and has no em dash or studio name', () => {
    const { container } = render(<FiveMinutesPage />);
    checkAllCells(container);
    const text = container.textContent ?? '';
    expect(text).toContain('From Delaney Costello, Teacher of the Visually Impaired');
    expect(text).not.toContain('—');
    expect(text).not.toMatch(/unpossible|studio/i);
    for (const s of [...CELL_STEPS, BY_EAR]) expect(text).toContain(s);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  test('the caller can play all five letters, a wrong answer teaches, and focus follows', () => {
    const { container } = render(<FiveMinutesPage />);
    const play = container.querySelector('.bc-play') as HTMLElement;
    const status = within(play).getByRole('status');
    // Real hidden text, not an aria-label: a label on a plain paragraph is not read (axe, 2027-01-01).
    const found = play.querySelector('.bc-found') as HTMLElement;
    expect(found.hasAttribute('aria-label')).toBe(false);
    expect(found.querySelector('.sr-only')?.textContent).toBe('No letters yet');
    CELL_ROUNDS.forEach((r, i) => {
      expect(play.textContent).toContain(`Letter ${i + 1} of 5`);
      expect(play.textContent).toContain(`Call out: ${r.seats}`);
      const cell = play.querySelector('[data-braille-cell]') as HTMLElement;
      expect(cell.getAttribute('aria-label')).not.toMatch(new RegExp(`letter ${r.letter}\\b`));
      const wrong = r.choices.find((c) => c.letter !== r.letter)!;
      fireEvent.click(within(play).getByRole('button', { name: wrong.letter }));
      expect(status.textContent).toBe(`The letter ${wrong.letter} is ${wrong.seats}. Try again.`);
      fireEvent.click(within(play).getByRole('button', { name: r.letter }));
      const next = within(play).getByRole('button', { name: i === 4 ? 'Play again' : 'Next letter' });
      expect(document.activeElement).toBe(next);
      const soFar = CELL_ROUNDS.slice(0, i + 1).map((x) => x.letter);
      expect(found.querySelector('.sr-only')?.textContent).toBe(`Letters so far: ${soFar.join(', ')}`);
      if (i === 4) expect(status.textContent).toContain('Happy birthday, Louis Braille!');
      fireEvent.click(next);
      expect(document.activeElement).toBe(play.querySelector('.bc-call'));
    });
    expect(play.textContent).toContain('Letter 1 of 5');
  });

  test('the printed page leaves out the caller screen and the answer, and the print button prints', () => {
    const { container } = render(<FiveMinutesPage />);
    const sheet = (container.querySelector('.cp-sheet') as HTMLElement).cloneNode(true) as HTMLElement;
    sheet.querySelectorAll('.cp-noprint').forEach((n) => n.remove());
    expect(sheet.querySelectorAll('.bc-rounds li')).toHaveLength(5);
    expect(sheet.querySelectorAll('.cp-alphabet li')).toHaveLength(26);
    expect(sheet.textContent).not.toMatch(/louis/i);
    const print = jest.spyOn(window, 'print').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: 'Print the page' }));
    expect(print).toHaveBeenCalledTimes(1);
    print.mockRestore();
  });

  test('nothing is stored or sent', () => {
    const src = fs.readFileSync(path.resolve(__dirname, '../../components/BeACell.tsx'), 'utf8');
    expect(src).not.toMatch(/fetch|localStorage|sendBeacon|track/);
  });
});

test('the World Braille Day face runs January 4 to 10 in the United States, every year', () => {
  for (const y of [2027, 2028, 2031]) {
    expect(isWorldBrailleWeek(new Date(Date.UTC(y, 0, 4, 4, 59)))).toBe(false);
    expect(isWorldBrailleWeek(new Date(Date.UTC(y, 0, 4, 5)))).toBe(true);
    expect(isWorldBrailleWeek(new Date(Date.UTC(y, 0, 11, 9, 59)))).toBe(true);
    expect(isWorldBrailleWeek(new Date(Date.UTC(y, 0, 11, 10)))).toBe(false);
    expect(isWorldBrailleWeek(new Date(Date.UTC(y, 6, 4)))).toBe(false);
  }
});

test('the page is in the sitemap', () => {
  expect(sitemap().map((e) => e.url)).toContain('https://teachbraille.org/world-braille-day/five-minutes');
});
