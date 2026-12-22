import { act, fireEvent, render, screen } from '@testing-library/react';
import BrailleText from '@/components/BrailleText';
import NameInBraille from '@/components/NameInBraille';
import {
  CARD_FILE_NAME,
  type CardColors,
  drawCard,
  readBraille,
  shareOrSave,
  wrapLines,
} from '@/components/wbd-card-image';
import { transcribeTokens } from '@/lib/braille/transcribe';

const COLORS: CardColors = {
  paper: '#fff',
  ink: '#000',
  muted: '#555',
  accent: '#a80',
  flat: '#ccc',
  font: 'sans-serif',
  serif: 'serif',
};

/**
 * jsdom does no layout, so each drawn dot is given a box from where BrailleCell placed it: its
 * cell's index along the row, and the grid column and row BrailleCell set on the dot itself.
 */
function layOut(root: HTMLElement) {
  const cells = Array.from(root.querySelectorAll<HTMLElement>('[data-braille-cell]'));
  cells.forEach((cell, i) => {
    cell.querySelectorAll<HTMLElement>('[data-dot]').forEach((dot) => {
      const left = i * 30 + (Number(dot.style.gridColumn) - 1) * 12;
      const top = (Number(dot.style.gridRow) - 1) * 12;
      dot.getBoundingClientRect = () =>
        ({ left, top, right: left + 10, bottom: top + 10, width: 10, height: 10 }) as DOMRect;
    });
  });
  root.querySelectorAll<HTMLElement>('.braille-text-caption').forEach((c, i) => {
    c.getBoundingClientRect = () =>
      ({ left: i * 30, top: 40, right: i * 30 + 20, bottom: 52, width: 20, height: 12 }) as DOMRect;
  });
}

function fakeCanvas() {
  const calls: { op: string; args: unknown[]; fill?: string; stroke?: string }[] = [];
  const ctx: Record<string, unknown> = {
    font: '',
    fillStyle: '',
    strokeStyle: '',
    measureText: (s: string) => ({ width: s.length * 7 }),
  };
  for (const op of ['setTransform', 'fillRect', 'strokeRect', 'fillText', 'beginPath', 'arc', 'fill', 'stroke'])
    ctx[op] = (...args: unknown[]) =>
      calls.push({ op, args, fill: ctx.fillStyle as string, stroke: ctx.strokeStyle as string });
  const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
  return { canvas, calls };
}

describe('card picture: the braille is copied from the drawn cells', () => {
  const text = 'Jo, 3b!';
  const tokens = transcribeTokens(text);
  const cells = tokens.flatMap((t) => t.cells);

  test('every dot BrailleCell drew is read, raised exactly where its cell says', () => {
    const { container } = render(<BrailleText tokens={tokens} showLabels className="wbd-card-braille" />);
    const block = container.querySelector<HTMLElement>('.wbd-card-braille')!;
    layOut(block);
    const braille = readBraille(block);
    expect(braille.dots).toHaveLength(cells.length * 6);
    expect(braille.dots.filter((d) => d.raised)).toHaveLength(cells.reduce((n, c) => n + c.length, 0));
    // each cell's raised dots, read back from where they were placed, are the cell's dots
    const dotAt = (x: number, y: number) => 1 + (y > 12 ? (y > 24 ? 2 : 1) : 0) + (x % 30 > 10 ? 3 : 0);
    const readBack = cells.map((_, i) =>
      braille.dots
        .filter((d) => d.raised && Math.floor(d.x / 30) === i)
        .map((d) => dotAt(d.x, d.y))
        .sort((a, b) => a - b),
    );
    expect(readBack).toEqual(cells.map((c) => [...c].sort((a, b) => a - b)));
    expect(braille.captions.map((c) => c.text)).toEqual(
      Array.from(block.querySelectorAll('.braille-text-caption')).map((c) => c.textContent),
    );
  });

  test('the picture fills each raised dot and outlines each flat one, and prints the line and note', () => {
    const { container } = render(<BrailleText tokens={tokens} showLabels className="wbd-card-braille" />);
    const block = container.querySelector<HTMLElement>('.wbd-card-braille')!;
    layOut(block);
    const braille = readBraille(block);
    const { canvas, calls } = fakeCanvas();
    drawCard(
      canvas,
      braille,
      { kicker: 'World Braille Day, January 4', print: text, note: 'From teachbraille.org.' },
      COLORS,
    );
    const raised = braille.dots.filter((d) => d.raised).length;
    expect(calls.filter((c) => c.op === 'fill' && c.fill === COLORS.ink)).toHaveLength(raised);
    expect(calls.filter((c) => c.op === 'stroke' && c.stroke === COLORS.flat)).toHaveLength(
      braille.dots.length - raised,
    );
    const texts = calls.filter((c) => c.op === 'fillText').map((c) => c.args[0]);
    expect(texts).toContain(text);
    expect(texts).toContain('WORLD BRAILLE DAY, JANUARY 4');
    expect(texts).toContain('From teachbraille.org.');
    expect(canvas.width).toBeGreaterThanOrEqual(340 * 3);
  });

  test('long lines wrap between words only', () => {
    const measure = (s: string) => s.length;
    expect(wrapLines('Happy birthday, Louis!', 10, measure)).toEqual(['Happy', 'birthday,', 'Louis!']);
    expect(wrapLines('Jo', 10, measure)).toEqual(['Jo']);
    expect(wrapLines('Supercalifragilistic', 5, measure)).toEqual(['Supercalifragilistic']);
  });
});

describe('card picture: share or save, on this device only', () => {
  const blob = new Blob(['png'], { type: 'image/png' });
  const nav = navigator as Navigator & { share?: unknown; canShare?: unknown };
  afterEach(() => {
    delete nav.share;
    delete nav.canShare;
  });

  test('where files can be shared, the picture goes to the share sheet as a PNG file, with no link', async () => {
    const share = jest.fn().mockResolvedValue(undefined);
    Object.assign(nav, { share, canShare: () => true });
    expect(await shareOrSave(blob)).toBe('shared');
    const arg = share.mock.calls[0][0];
    expect(arg.files[0].name).toBe(CARD_FILE_NAME);
    expect(arg.files[0].type).toBe('image/png');
    expect(arg.url).toBeUndefined();
    expect(arg.text).toBeUndefined();
  });

  test('closing the share sheet is not an error and saves nothing', async () => {
    Object.assign(nav, {
      share: jest.fn().mockRejectedValue(new DOMException('cancelled', 'AbortError')),
      canShare: () => true,
    });
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    expect(await shareOrSave(blob)).toBe('cancelled');
    expect(click).not.toHaveBeenCalled();
    click.mockRestore();
  });

  test.each([
    ['cannot share files', {}],
    [
      'share refused',
      { share: jest.fn().mockRejectedValue(new DOMException('no', 'NotAllowedError')), canShare: () => true },
    ],
  ])('%s: the picture is saved as a file instead', async (_, api) => {
    Object.assign(nav, api);
    const created: string[] = [];
    URL.createObjectURL = jest.fn(() => {
      created.push('blob:local');
      return 'blob:local';
    });
    URL.revokeObjectURL = jest.fn();
    let anchor: HTMLAnchorElement | undefined;
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      anchor = this;
    });
    expect(await shareOrSave(blob)).toBe('saved');
    expect(anchor?.download).toBe(CARD_FILE_NAME);
    expect(anchor?.getAttribute('href')).toBe('blob:local');
    click.mockRestore();
  });

  test('the button says Share where the phone can share a picture, and Save elsewhere', () => {
    const plain = render(<NameInBraille />);
    expect(screen.getByRole('button', { name: 'Save the card as a picture' })).toBeTruthy();
    plain.unmount();
    Object.assign(nav, { share: jest.fn(), canShare: () => true });
    render(<NameInBraille />);
    expect(screen.getByRole('button', { name: 'Share the card as a picture' })).toBeTruthy();
  });

  test('if the picture cannot be made, it says so and printing still works', async () => {
    render(<NameInBraille />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save the card as a picture' }));
    });
    expect(screen.getByText('The picture could not be made on this device. Printing still works.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Print the name card' })).toBeTruthy();
  });
});
