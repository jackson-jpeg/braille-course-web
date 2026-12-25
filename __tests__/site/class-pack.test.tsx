import fs from 'fs';
import path from 'path';
import { render, screen, within } from '@testing-library/react';
import ClassPackPage from '@/app/world-braille-day/class-pack/page';
import ClassSheetPage from '@/app/world-braille-day/class-pack/sheet/page';
import EggBoxPage from '@/app/world-braille-day/class-pack/egg-box/page';
import { sheetPictureLabel } from '@/components/ClassPack';
import { describeCells } from '@/lib/braille/prose';
import { transcribe } from '@/lib/braille/transcribe';
import { INDICATORS, LETTER_CELLS, PUNCTUATION } from '@/lib/braille/ueb';
import {
  BRF_CELLS_PER_LINE,
  BRF_FILES,
  BRF_LINES_PER_PAGE,
  CAPITAL_CUPS,
  CONTRACTED_SPECS,
  EGG_BOX_LETTERS,
  EGG_BOX_WORD,
  SHEET,
  TEACHER_STEPS,
  WHICH_FILE,
  blockCells,
  brailleInventory,
  brfBodyLines,
  brfFile,
  cellToBrailleAscii,
  cellsToBrailleAscii,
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

describe('the egg box sheet', () => {
  test('the cups are the dot numbers of each letter', () => {
    expect(EGG_BOX_LETTERS).toHaveLength(26);
    for (const l of EGG_BOX_LETTERS) expect(l.cell).toEqual(LETTER_CELLS[l.letter]);
    expect(cupsInWords([1])).toBe('a pebble in cup 1');
    expect(cupsInWords([1, 2, 5])).toBe('pebbles in cups 1, 2 and 5');
    expect(CAPITAL_CUPS.cell).toEqual(INDICATORS.capitalLetter.cells[0]);
    expect(CAPITAL_CUPS.cups).toBe('a pebble in cup 6');
  });

  test('every egg box is a braille cell with numbered cups and a description', () => {
    const { container } = render(<EggBoxPage />);
    const boxes = readCells(container);
    expect(boxes).toHaveLength(1 + 26 + 1 + EGG_BOX_WORD.length);
    expect(checkAllCells(container)).toEqual([]);
    for (const { el } of boxes) {
      expect(el.getAttribute('role')).toBe('img');
      expect(el.getAttribute('aria-label')).toBeTruthy();
      expect(el.textContent).toBe('142536');
    }
    expect(screen.getByRole('img', { name: /egg box for the letter g, dots 1, 2, 4, 5$/i })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Braille in an egg box');
  });
});

describe('the large print sheet', () => {
  test('every line is a heading or paragraph with its braille under it, described', () => {
    const { container } = render(<ClassSheetPage />);
    expect(checkAllCells(container)).toEqual([]);
    const pictures = within(container.querySelector('.cp-sheet') as HTMLElement).getAllByRole('img');
    expect(pictures).toHaveLength(SHEET.length);
    SHEET.forEach((b, i) => expect(pictures[i].getAttribute('aria-label')).toBe(sheetPictureLabel(b)));
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'The alphabet',
      'Louis Braille',
      'Your turn',
    ]);
    expect(screen.getByRole('link', { name: 'grade 1 file' }).getAttribute('href')).toBe(
      `/class-pack/${BRF_FILES.uncontracted.filename}`,
    );
    expect(screen.getByRole('link', { name: 'grade 2 file' }).getAttribute('href')).toBe(
      `/class-pack/${BRF_FILES.contracted.filename}`,
    );
  });

  test('the letter rows are described dot by dot', () => {
    const row = SHEET.find((b) => b.kind === 'letters')!;
    expect(sheetPictureLabel(row)).toBe(
      `${row.print} in braille: ` +
        row.print
          .split(' ')
          .map((l) => `letter ${l}, ${describeCells([LETTER_CELLS[l]])}`)
          .join('; '),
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
    expect(screen.getByText(WHICH_FILE)).toBeTruthy();
  });

  test('no studio name or link, Delaney is credited', () => {
    for (const Page of [ClassPackPage, ClassSheetPage, EggBoxPage]) {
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
