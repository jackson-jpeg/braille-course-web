/**
 * The World Braille Day name card as a picture (PNG), drawn in the browser for sharing or saving.
 *
 * The braille in the picture is copied from the card on screen: every dot is read from the
 * elements BrailleCell drew (their position, and whether they are raised), so the picture can
 * never place a dot differently from the page. Nothing here works out dot positions itself.
 * The picture is made on this device and handed to the phone's share sheet or saved as a file:
 * the name is never sent to a server or put in a link.
 */

export interface CardDot {
  /** Centre and radius, in CSS pixels relative to the braille block's top left corner. */
  x: number;
  y: number;
  r: number;
  raised: boolean;
}

export interface CardCaption {
  x: number;
  y: number;
  text: string;
}

export interface CardBraille {
  width: number;
  height: number;
  dots: CardDot[];
  captions: CardCaption[];
}

/** Reads the drawn dots and captions of a BrailleText block, relative to the block itself. */
export function readBraille(block: HTMLElement): CardBraille {
  const dotEls = Array.from(block.querySelectorAll<HTMLElement>('[data-braille-cell] [data-dot]'));
  const capEls = Array.from(block.querySelectorAll<HTMLElement>('.braille-text-caption'));
  const rects = [...dotEls, ...capEls].map((el) => el.getBoundingClientRect());
  const left = Math.min(...rects.map((r) => r.left));
  const top = Math.min(...rects.map((r) => r.top));
  const right = Math.max(...rects.map((r) => r.right));
  const bottom = Math.max(...rects.map((r) => r.bottom));
  const dots = dotEls.map((el) => {
    const r = el.getBoundingClientRect();
    const cell = el.closest<HTMLElement>('[data-braille-cell]');
    const dot = el.dataset.dot ?? '';
    return {
      x: r.left - left + r.width / 2,
      y: r.top - top + r.height / 2,
      r: Math.min(r.width, r.height) / 2,
      raised: (cell?.dataset.dots ?? '').includes(dot),
    };
  });
  const captions = capEls.map((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left - left + r.width / 2, y: r.top - top + r.height / 2, text: el.textContent ?? '' };
  });
  return { width: right - left, height: bottom - top, dots, captions };
}

export interface CardText {
  kicker: string;
  print: string;
  note: string;
}

export interface CardColors {
  paper: string;
  ink: string;
  muted: string;
  accent: string;
  flat: string;
  font: string;
  serif: string;
}

/** Pixels per CSS pixel in the picture: large enough to read the dots on a phone screen. */
const SCALE = 3;
const PAD = 28;
const MIN_WIDTH = 340;

/** Splits text into lines no wider than `max`, breaking only between words. */
export function wrapLines(text: string, max: number, measure: (s: string) => number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next) > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Draws the card onto a new canvas. Exported for the tests, which check what is drawn. */
export function drawCard(
  canvas: HTMLCanvasElement,
  braille: CardBraille,
  text: CardText,
  colors: CardColors,
): HTMLCanvasElement {
  const width = Math.max(MIN_WIDTH, Math.ceil(braille.width) + PAD * 2);
  const inner = width - PAD * 2;
  const probe = canvas.getContext('2d');
  if (!probe) throw new Error('no 2d canvas');
  const fonts = {
    kicker: `600 11px ${colors.font}`,
    print: `600 26px ${colors.serif}`,
    note: `12px ${colors.font}`,
    caption: `11px ${colors.font}`,
  };
  const measureWith = (font: string) => (s: string) => {
    probe.font = font;
    return probe.measureText(s).width;
  };
  const printLines = wrapLines(text.print, inner, measureWith(fonts.print));
  const noteLines = wrapLines(text.note, inner, measureWith(fonts.note));

  const kickerY = PAD + 11;
  const printTop = kickerY + 18;
  const brailleTop = printTop + printLines.length * 32 + 14;
  const noteTop = brailleTop + braille.height + 22;
  const height = Math.ceil(noteTop + noteLines.length * 17 + PAD);

  canvas.width = width * SCALE;
  canvas.height = height * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no 2d canvas');
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);

  ctx.fillStyle = colors.paper;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';
  ctx.fillStyle = colors.accent;
  ctx.font = fonts.kicker;
  ctx.fillText(text.kicker.toUpperCase(), width / 2, kickerY);

  ctx.fillStyle = colors.ink;
  ctx.font = fonts.print;
  printLines.forEach((l, i) => ctx.fillText(l, width / 2, printTop + 26 + i * 32));

  const bx = (width - braille.width) / 2;
  for (const d of braille.dots) {
    ctx.beginPath();
    if (d.raised) {
      ctx.arc(bx + d.x, brailleTop + d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = colors.ink;
      ctx.fill();
    } else {
      // A flat dot is an outline, as on the card: present, but not raised.
      ctx.arc(bx + d.x, brailleTop + d.y, Math.max(d.r - 0.75, 0.5), 0, Math.PI * 2);
      ctx.strokeStyle = colors.flat;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.fillStyle = colors.muted;
  ctx.font = fonts.caption;
  ctx.textBaseline = 'middle';
  for (const c of braille.captions) ctx.fillText(c.text, bx + c.x, brailleTop + c.y);

  ctx.textBaseline = 'alphabetic';
  ctx.font = fonts.note;
  noteLines.forEach((l, i) => ctx.fillText(l, width / 2, noteTop + 12 + i * 17));
  return canvas;
}

function cssVar(el: Element, name: string, fallback: string): string {
  return getComputedStyle(el).getPropertyValue(name).trim() || fallback;
}

/** Builds the PNG of the card on screen. */
export async function cardImage(card: HTMLElement, text: CardText): Promise<Blob> {
  const block = card.querySelector<HTMLElement>('.wbd-card-braille');
  if (!block) throw new Error('card has no braille');
  const colors: CardColors = {
    paper: '#ffffff',
    ink: cssVar(card, '--navy', '#1b2a4a'),
    muted: cssVar(card, '--text-secondary', '#4a5568'),
    accent: cssVar(card, '--gold-text', '#8a6a1f'),
    // The card's own outline for a flat dot (app/globals.css, .wbd-card-dot.empty).
    flat: 'rgba(27, 42, 74, 0.25)',
    font: getComputedStyle(document.body).fontFamily || 'sans-serif',
    serif: getComputedStyle(card.querySelector('.wbd-card-print') ?? card).fontFamily || 'serif',
  };
  if (document.fonts?.ready) await document.fonts.ready;
  const canvas = drawCard(document.createElement('canvas'), readBraille(block), text, colors);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('could not make the picture'))), 'image/png'),
  );
}

export const CARD_FILE_NAME = 'braille-name-card.png';

export type ShareOutcome = 'shared' | 'saved' | 'cancelled';

/** Hands the picture to the share sheet where the browser can share files, else saves it. */
export async function shareOrSave(blob: Blob): Promise<ShareOutcome> {
  const file = new File([blob], CARD_FILE_NAME, { type: 'image/png' });
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  if (nav?.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: 'A name in braille' });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      // Any other refusal (permissions, an unsupported target): save the file instead.
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = CARD_FILE_NAME;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'saved';
}

/** Whether this browser can hand a picture to the share sheet (decides the button's words). */
export function canShareFiles(): boolean {
  if (typeof navigator === 'undefined' || !navigator.canShare || typeof File === 'undefined') return false;
  try {
    return navigator.canShare({ files: [new File([''], CARD_FILE_NAME, { type: 'image/png' })] });
  } catch {
    return false;
  }
}
