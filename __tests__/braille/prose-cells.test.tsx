/**
 * UX pass item 5 (2026-12-04): lesson text draws each dot pattern as a cell beside its words, and example lines
 * space cells clearly wider than dots.
 */
import fs from 'fs';
import path from 'path';
import { render } from '@testing-library/react';
import ProseWithCells from '@/components/course/ProseWithCells';
import { ALL_LESSONS } from '@/lib/course-curriculum';
import { describeCell, describeCells, proseParts } from '@/lib/braille/prose';
import { LETTER_CELLS, toCell } from '@/lib/braille/ueb';

describe('proseParts', () => {
  test('every lesson paragraph splits without losing a character, and every drawn cell says what its words say', () => {
    let drawn = 0;
    for (const lesson of ALL_LESSONS) {
      for (const para of lesson.intro) {
        const parts = proseParts(para);
        expect(parts.map((p) => p.text).join('')).toBe(para);
        for (const p of parts) {
          if (!p.cells) continue;
          drawn++;
          expect(describeCells(p.cells)).toBe(p.text);
        }
      }
    }
    // 61 dot phrases across the lessons on 2026-12-04; fewer would mean the parser stopped seeing them.
    expect(drawn).toBeGreaterThanOrEqual(55);
  });

  test('a sequence of cells is drawn as that many cells, a blank cell included', () => {
    const cells = [LETTER_CELLS.a, toCell([]), LETTER_CELLS.b];
    const text = `Write ${describeCells(cells)} here.`;
    const parts = proseParts(text);
    const drawnPart = parts.find((p) => p.cells)!;
    expect(drawnPart.cells).toEqual(cells);
  });

  test('a phrase that goes on by hand names dots, not a cell, so nothing is drawn', () => {
    const one = describeCell(toCell([1, 2]));
    for (const tail of [' and 3', ' or 3', '-3']) expect(proseParts(one + tail).some((p) => p.cells)).toBe(false);
  });
});

describe('ProseWithCells', () => {
  test('keeps the words for screen readers and draws decorative inline cells inside the paragraph', () => {
    const cell = LETTER_CELLS.d;
    const text = `D is ${describeCell(cell)}.`;
    const { container } = render(
      <p>
        <ProseWithCells text={text} />
      </p>,
    );
    expect(container.querySelector('p')!.textContent).toBe(text);
    const wrap = container.querySelector('.prose-cells')!;
    expect(wrap.getAttribute('aria-hidden')).toBe('true');
    const drawnCell = wrap.querySelector('[data-braille-cell]')!;
    expect(drawnCell.tagName).toBe('SPAN');
    expect(drawnCell.getAttribute('data-dots')).toBe(cell.join(''));
  });
});

describe('example lines space cells wider than dots', () => {
  const css = fs.readFileSync(path.join(process.cwd(), 'app/globals.css'), 'utf8');
  const block = css.slice(css.indexOf('Lessons: cells read as cells'));
  const gap = (sel: string) => {
    const m = block.match(new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^{]*\\{\\s*gap: (\\d+)px`));
    return m ? Number(m[1]) : NaN;
  };
  test('at least three times the dot gap', () => {
    expect(gap('.lesson-char-cells')).toBeGreaterThanOrEqual(3 * 6);
    expect(gap('.lesson-reading-run')).toBeGreaterThanOrEqual(3 * 5);
  });
});
