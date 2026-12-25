import fs from 'fs';
import path from 'path';
import { render, screen, within } from '@testing-library/react';
import ClassPackPage from '@/app/world-braille-day/class-pack/page';
import ClassSheetPage from '@/app/world-braille-day/class-pack/sheet/page';
import EggCartonPage from '@/app/world-braille-day/class-pack/egg-carton/page';
import { transcribe } from '@/lib/braille/transcribe';
import { INDICATORS, LETTER_CELLS, PUNCTUATION } from '@/lib/braille/ueb';
import {
  BRF_CELLS_PER_LINE,
  BRF_FILES,
  BRF_LINES_PER_PAGE,
  CAPITAL_CUPS,
  CONTRACTED_SPECS,
  EGG_CARTON_LETTERS,
  EGG_CARTON_WORD,
  LARGE_PRINT,
  PRINT_LIST,
  SHEET,
  TEACHER_STEPS,
  WHICH_FILE,
  blockCells,
  brailleInventory,
  brfBodyLines,
  brfFile,
  cellToBrailleAscii,
  cellsToBrailleAscii,
  captionedWords,
  cupsInWords,
} from '@/lib/class-pack';
import { siteInventory } from '@/lib/braille/site-inventory';
import { checkAllCells, readCells } from '../helpers/cells';

const ROOT = path.resolve(__dirname, '..', '..');

describe.each(['uncontracted', 'contracted'] as const)('the %s BRF file', (grade) => {
  const brf = brfFile(grade);
  const lines = brf.slice(0, -1).split('\r\n').slice(0, -1);

  test('the committed file is the one lib/class-pack.ts writes (run scripts/class-pack/write-brf.ts)', () => {
    const committed = fs.readFileSync(path.join(ROOT, 'public', 'class-pack', BRF_FILES[grade].filename), 'latin1');
    expect(committed).toBe(brf);
  });

  test('one page: 25 lines of at most 40 cells, CR LF, a form feed at the end, nothing else', () => {
    expect(brf.endsWith('\r\n\f')).toBe(true);
    expect(brf.indexOf('\f')).toBe(brf.length - 1);
    expect(lines).toHaveLength(BRF_LINES_PER_PAGE);
    for (const l of lines) {
      expect(l.length).toBeLessThanOrEqual(BRF_CELLS_PER_LINE);
      expect(l).toMatch(/^[ A-Z0-9!"#$%&'()*+,\-./:;<=>?@[\\\]^_]*$/);
      expect(l).not.toMatch(/ $/);
    }
    expect(brf.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
  });

  test('the braille page number #a sits at the right margin of line 25, three blank cells before it', () => {
    expect(lines[24]).toBe(' '.repeat(38) + '#A');
    expect(lines.slice(brfBodyLines(grade).length, 24).every((l) => l === '')).toBe(true);
  });

  test('every sheet line is in the BRF, cell for cell, in order', () => {
    const body = brfBodyLines(grade)
      .map((l) => l.trim())
      .filter(Boolean)
      .join(' ');
    const expected = SHEET.map((_, i) => cellsToBrailleAscii(blockCells(i, grade).filter((c) => c.length > 0))).join(
      '',
    );
    expect(body.replace(/ /g, '')).toBe(expected);
  });

  test('title and headings are centered, paragraphs start in cell 3', () => {
    const body = brfBodyLines(grade);
    const pad = body[0].length - body[0].trimStart().length;
    expect(Math.abs(pad - (BRF_CELLS_PER_LINE - body[0].length))).toBeLessThanOrEqual(1);
    expect(body[2].startsWith('  ,JANU')).toBe(true);
  });
});

describe('the two BRF files', () => {
  test('the uncontracted file is the braille drawn on the sheet', () => {
    SHEET.forEach((b, i) => expect(blockCells(i, 'uncontracted')).toEqual(transcribe(b.print)));
    expect(brfBodyLines('uncontracted')[0].trim()).toBe(',WORLD ,BRAILLE ,DAY');
  });

  test('the contracted file uses the contractions a braille reader expects', () => {
    expect(CONTRACTED_SPECS).toHaveLength(SHEET.length);
    const body = brfBodyLines('contracted');
    expect(body[0].trim()).toBe(',_W ,BRL ,"D');
    // a letter standing alone, other than a, i and o, takes the grade 1 indicator (ICEB 5.7.1)
    expect(body.find((l) => l.startsWith('A '))).toBe('A ;B ;C ;D ;E ;F ;G ;H I ;J');
  });

  test('names lead with the grade, so neither can be taken for the other', () => {
    const [g1, g2] = [BRF_FILES.uncontracted.filename, BRF_FILES.contracted.filename];
    expect(g1).toMatch(/grade-1-uncontracted\.brf$/);
    expect(g2).toMatch(/grade-2-contracted\.brf$/);
    expect(g1.includes('grade-2') || g2.includes('grade-1')).toBe(false);
  });
});

test('braille ASCII: the well-known characters for the cells the sheet uses', () => {
  expect(cellToBrailleAscii([])).toBe(' ');
  expect(cellToBrailleAscii(LETTER_CELLS.a)).toBe('A');
  expect(cellToBrailleAscii(LETTER_CELLS.z)).toBe('Z');
  expect(cellToBrailleAscii(INDICATORS.capitalLetter.cells[0])).toBe(',');
  expect(cellToBrailleAscii(INDICATORS.numeric.cells[0])).toBe('#');
  expect(cellToBrailleAscii(PUNCTUATION.period.cells[0])).toBe('4');
  expect(cellToBrailleAscii(PUNCTUATION.comma.cells[0])).toBe('1');
  expect(cellToBrailleAscii(PUNCTUATION.exclamation.cells[0])).toBe('6');
  expect(cellToBrailleAscii([1, 2, 3, 4, 5, 6])).toBe('=');
});

describe('the egg carton sheet', () => {
  test('the cups are the dot numbers of each letter', () => {
    expect(EGG_CARTON_LETTERS).toHaveLength(26);
    for (const l of EGG_CARTON_LETTERS) expect(l.cell).toEqual(LETTER_CELLS[l.letter]);
    expect(cupsInWords([1])).toBe('a pebble in cup 1');
    expect(cupsInWords([1, 2, 5])).toBe('pebbles in cups 1, 2 and 5');
    expect(CAPITAL_CUPS.cell).toEqual(INDICATORS.capitalLetter.cells[0]);
    expect(CAPITAL_CUPS.cups).toBe('a pebble in cup 6');
  });

  test('every egg carton is a braille cell with numbered cups and a description', () => {
    const { container } = render(<EggCartonPage />);
    const boxes = readCells(container);
    expect(boxes).toHaveLength(1 + 26 + 1 + EGG_CARTON_WORD.length);
    expect(checkAllCells(container)).toEqual([]);
    for (const { el } of boxes) {
      expect(el.getAttribute('role')).toBe('img');
      expect(el.getAttribute('aria-label')).toBeTruthy();
      expect(el.textContent).toBe('142536');
    }
    expect(screen.getByRole('img', { name: /egg carton for the letter g, dots 1, 2, 4, 5$/i })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Braille in an egg carton');
  });
});

describe('the large print sheet: one sheet, two sides', () => {
  test('front: the whole alphabet, each cell with its letter under it', () => {
    const { container } = render(<ClassSheetPage />);
    expect(checkAllCells(container)).toEqual([]);
    const front = container.querySelector('.cp-side--front') as HTMLElement;
    const letters = within(front).getAllByRole('img');
    expect(letters).toHaveLength(26);
    letters.forEach((el, i) => {
      const l = 'abcdefghijklmnopqrstuvwxyz'[i];
      expect(el.getAttribute('data-dots')).toBe(LETTER_CELLS[l].join(''));
      expect(el.getAttribute('aria-label')).toMatch(new RegExp(`^letter ${l}, `));
      expect(el.parentElement?.textContent).toBe(l);
    });
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([LARGE_PRINT.title]);
  });

  test('back: Louis Braille cell by cell, the capital cells explained, ten empty cells, no reading sentences', () => {
    const { container } = render(<ClassSheetPage />);
    const back = container.querySelector('.cp-side--back') as HTMLElement;
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      LARGE_PRINT.backTitle,
      LARGE_PRINT.writeTitle,
    ]);
    const words = captionedWords(LARGE_PRINT.backTitle);
    expect(words.map((w) => w.map((c) => c.caption).join(' '))).toEqual(['capital l o u i s', 'capital b r a i l l e']);
    expect(back.querySelectorAll('.cp-words [data-braille-cell]')).toHaveLength(words.flat().length);
    expect(back.textContent).toContain(LARGE_PRINT.capitalNote);
    // no shaded indicator and no "space" box, as on the old sheet
    expect(back.querySelector('.braille-text-token--indicator, .braille-text-token--space')).toBeNull();
    expect(back.textContent).not.toMatch(/space/);
    const empty = back.querySelectorAll('.cp-write [data-braille-cell]');
    expect(empty).toHaveLength(10);
    empty.forEach((el) => expect(el.getAttribute('data-dots')).toBe(''));
    expect(within(back).getByRole('img', { name: /10 empty braille cells/ })).toBeTruthy();
    for (const b of SHEET.filter((x) => x.kind === 'paragraph')) expect(container.textContent).not.toContain(b.print);
    expect(screen.getByRole('link', { name: 'grade 1 file' }).getAttribute('href')).toBe(
      `/class-pack/${BRF_FILES.uncontracted.filename}`,
    );
    expect(screen.getByRole('link', { name: 'grade 2 file' }).getAttribute('href')).toBe(
      `/class-pack/${BRF_FILES.contracted.filename}`,
    );
  });
});

describe('the teacher page', () => {
  test('twenty minutes in four steps, each with what to say and what the children do', () => {
    render(<ClassPackPage />);
    const steps = screen.getAllByRole('heading', { level: 3 });
    expect(steps.map((h) => h.textContent)).toEqual(TEACHER_STEPS.map((s) => `${s.minutes}: ${s.title}`));
    expect(TEACHER_STEPS[TEACHER_STEPS.length - 1].minutes).toMatch(/to 20 minutes$/);
    for (const s of TEACHER_STEPS) expect(s.say.length && s.do.length).toBeTruthy();
    for (const grade of ['uncontracted', 'contracted'] as const) {
      const link = screen.getByRole('link', { name: new RegExp(BRF_FILES[grade].label.replace(/[()]/g, '\\$&')) });
      expect(link.getAttribute('href')).toBe(`/class-pack/${BRF_FILES[grade].filename}`);
      expect(link.getAttribute('download')).not.toBeNull();
    }
    expect(document.body.textContent).toContain(WHICH_FILE);
  });

  test('says how many to print for a class of 25, and the pack is eight sides of paper', () => {
    render(<ClassPackPage />);
    expect(screen.getByRole('heading', { level: 2, name: 'Print for a class of 25' })).toBeTruthy();
    expect(PRINT_LIST.reduce((n, p) => n + p.sides, 0)).toBe(8);
    expect(document.body.textContent).toContain('1 for each pair: 13');
    expect(document.body.textContent).toContain('up to 25');
  });

  test('United States wording: egg carton, never egg box', () => {
    for (const Page of [ClassPackPage, ClassSheetPage, EggCartonPage]) {
      const { container, unmount } = render(<Page />);
      expect(container.innerHTML).not.toMatch(/egg.?box/i);
      unmount();
    }
    expect(JSON.stringify(TEACHER_STEPS)).not.toMatch(/egg.?box|long going away/i);
  });

  test('no studio name or link, Delaney is credited', () => {
    for (const Page of [ClassPackPage, ClassSheetPage, EggCartonPage]) {
      const { container, unmount } = render(<Page />);
      expect(container.textContent).not.toMatch(/unpossible|studio/i);
      expect(container.innerHTML).not.toMatch(/unpossible/i);
      unmount();
    }
    render(<ClassPackPage />);
    expect(screen.getByText('From Delaney Costello, Teacher of the Visually Impaired')).toBeTruthy();
  });
});

test('the pack is in the site inventory, so liblouis checks every line', () => {
  const keys = new Set(siteInventory().map((i) => `${i.table}\t${i.print}`));
  for (const item of brailleInventory()) expect(keys.has(`${item.table}\t${item.print}`)).toBe(true);
  expect(brailleInventory().filter((i) => i.table === 'g2')).toHaveLength(SHEET.length);
});
