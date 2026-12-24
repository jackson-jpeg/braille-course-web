'use client';

import Link from 'next/link';
import { type CSSProperties, type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import BrailleText from '@/components/BrailleText';
import { cardImage, canShareFiles, shareOrSave } from '@/components/wbd-card-image';
import { EXAMPLE_NAME, NAME_MAX_LENGTH, type DotRow, dotRows, nameToBraille } from '@/lib/world-braille-day';

/**
 * "Write your name in braille" and the printable name card, for /world-braille-day.
 *
 * What is typed stays in this component's state: it is never sent, stored or counted, and it is
 * never put in the address bar. The card picture is drawn on this device and handed to the share
 * sheet or saved as a file (components/wbd-card-image.ts). Characters the site cannot write are refused and marked; nothing
 * is guessed (lib/world-braille-day.ts).
 */
function DotList({ rows, className }: { rows: DotRow[]; className: string }) {
  return (
    <ol className={className}>
      {rows.map((r, i) => (
        <li key={i}>
          <span className="wbd-dot-name">{r.name}</span>
          <span className="wbd-dot-dots">{r.dots}</span>
        </li>
      ))}
    </ol>
  );
}

/**
 * Cells in the widest unbreakable run: braille words never wrap, so the dots are sized to fit it (CSS).
 * A word followed by a space carries the space cell on its line, so that cell counts too.
 */
export function longestWordCells(tokens: { kind: string; cells: readonly unknown[] }[]): number {
  let longest = 0;
  let current = 0;
  for (const t of tokens) {
    if (t.kind === 'space') {
      longest = Math.max(longest, current + 1);
      current = 0;
    } else {
      current += t.cells.length;
      longest = Math.max(longest, current);
    }
  }
  return Math.max(longest, 1);
}

/**
 * The braille row's box. Braille words never wrap, so on a narrow screen a long name can be wider than
 * the box even at the smallest dots. Then, and only then, the box says so in words and becomes a
 * labelled region that can take keyboard focus, so it can be scrolled without a mouse or touch.
 * `copy` marks the card's second copy of the braille, which screen readers do not get (the lead,
 * 2026-12-24): it still scrolls by touch and mouse but never takes focus; the name box above is the
 * keyboard's way to the same braille.
 */
function BrailleScroll({ watch, copy = false, children }: { watch: string; copy?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [overflowing, setOverflowing] = useState(false);
  const hintId = useId();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setOverflowing(el.scrollWidth > el.clientWidth + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [watch]);

  return (
    <>
      <div
        ref={ref}
        className="wbd-braille-scroll"
        {...(overflowing && !copy
          ? { tabIndex: 0, role: 'region', 'aria-label': 'The name in braille', 'aria-describedby': hintId }
          : {})}
      >
        {children}
      </div>
      {overflowing && (
        <p id={hintId} className="wbd-scroll-hint wbd-noprint">
          Scroll sideways to see the whole name.
        </p>
      )}
    </>
  );
}

function cellCount(n: number): string {
  return `${n} ${n === 1 ? 'cell' : 'cells'}`;
}

const CARD_KICKER = 'World Braille Day, January 4';
const CARD_NOTE =
  'Uncontracted braille. These dots are printed flat: this card is for sighted learners to study, not for reading by touch. From Delaney Costello at teachbraille.org.';

export default function NameInBraille() {
  const [value, setValue] = useState(EXAMPLE_NAME);
  const [canShare, setCanShare] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shareNote, setShareNote] = useState('');
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => setCanShare(canShareFiles()), []);
  useEffect(() => setShareNote(''), [value]);
  const inputId = useId();
  const hintId = useId();
  const result = nameToBraille(value);
  const rows = result.status === 'ok' ? dotRows(result.tokens) : [];
  const cells = result.status === 'ok' ? result.tokens.flatMap((t) => t.cells).length : 0;
  // --wbd-total (every cell, spaces included) lets print shrink the dots for a long message, so the card stays on one sheet.
  const fit = {
    '--wbd-cells': result.status === 'ok' ? longestWordCells(result.tokens) : 1,
    '--wbd-total': result.status === 'ok' ? result.tokens.reduce((n, t) => n + Math.max(t.cells.length, 1), 0) : 1,
  } as CSSProperties;
  const label =
    result.status === 'ok' ? `${result.print} in braille: ${rows.map((r) => `${r.name}, ${r.dots}`).join('; ')}` : '';

  let status: string;
  if (result.status === 'ok') status = `${result.print}: ${cellCount(cells)} of braille.`;
  else if (result.status === 'empty') status = 'Type a name to see it in braille.';
  else if (result.status === 'too-long')
    status = `That is too long for the card. Up to ${NAME_MAX_LENGTH} characters fit.`;
  else if (result.unsupported.length > 0)
    status = `Nothing is shown, because this box cannot write ${result.unsupported.map((c) => `“${c}”`).join(', ')} yet. It writes the letters a to z, the numbers 0 to 9, spaces, hyphens, apostrophes, periods, commas, exclamation marks and question marks, and it does not guess.`;
  else status = 'Nothing is shown, because this box cannot write that name correctly. It does not guess.';

  return (
    <>
      <section className="wbd-section wbd-name-section" id="write-your-name" aria-labelledby="wbd-name-heading">
        <div className="wbd-inner">
          <h2 id="wbd-name-heading">Write your name in braille</h2>
          <form className="wbd-name-form" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor={inputId} className="wbd-name-label">
              Your name, or a short message
            </label>
            <input
              id={inputId}
              className="wbd-name-input"
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              maxLength={NAME_MAX_LENGTH + 10}
              autoComplete="off"
              autoCapitalize="words"
              spellCheck={false}
              aria-describedby={hintId}
            />
            <p id={hintId} className="wbd-name-hint">
              Letters, numbers, spaces, hyphens, apostrophes and . , ! ? written in uncontracted braille (every letter
              spelled out). What you type stays on this device: it is not sent anywhere or counted.
            </p>
          </form>

          <p
            className={`wbd-name-status${result.status === 'ok' ? '' : ' wbd-name-status--problem'}`}
            aria-live="polite"
          >
            {status}
          </p>

          {result.status === 'refused' && (
            <p className="wbd-name-marked">
              {result.marks.map((m, i) =>
                m.writable ? (
                  <span key={i}>{m.ch}</span>
                ) : (
                  <mark key={i} className="wbd-name-unwritable">
                    {m.ch}
                    <span className="sr-only"> (cannot be written here)</span>
                  </mark>
                ),
              )}
            </p>
          )}

          {result.status === 'ok' && (
            <div className="wbd-name-output">
              <div className="wbd-fit" style={fit}>
                <BrailleScroll watch={result.print}>
                  <BrailleText
                    tokens={result.tokens}
                    showLabels
                    className="braille-text wbd-name-braille"
                    label={label}
                  />
                </BrailleScroll>
              </div>
              <h3 className="wbd-dot-heading">The dots, sign by sign</h3>
              <DotList rows={rows} className="wbd-dot-list" />
              {result.tokens.some((t) => t.signId.startsWith('capital')) && (
                <p className="wbd-name-hint">
                  A capital is shown by a sign written before the letter, so a capital letter takes two cells.
                </p>
              )}
              {result.tokens.some((t) => t.kind === 'digit') && (
                <p className="wbd-name-hint">
                  A number starts with the numeric indicator, then uses the letters a to j as the digits 1 to 0.
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="wbd-section wbd-card-section" id="name-card" aria-labelledby="wbd-card-heading">
        <div className="wbd-inner">
          <h2 id="wbd-card-heading" className="wbd-noprint">
            A printable name card
          </h2>
          <p className="wbd-text wbd-noprint">
            The name above, laid out on one sheet. The dots on a printed page are flat, so the card is for sighted
            learners to study the patterns and copy them, not for reading by touch.
          </p>
          {result.status === 'ok' ? (
            <>
              <div className="wbd-card-actions wbd-noprint">
                <button type="button" className="wbd-print-btn" onClick={() => window.print()}>
                  Print the name card
                </button>
                <button
                  type="button"
                  className="wbd-print-btn wbd-share-btn"
                  disabled={busy}
                  onClick={async () => {
                    if (!cardRef.current) return;
                    setBusy(true);
                    setShareNote('');
                    try {
                      const blob = await cardImage(cardRef.current, {
                        kicker: CARD_KICKER,
                        print: result.print,
                        note: CARD_NOTE,
                      });
                      const outcome = await shareOrSave(blob);
                      if (outcome === 'saved') setShareNote('The card picture is saved to your downloads.');
                      else if (outcome === 'shared') setShareNote('The card picture is shared.');
                    } catch {
                      setShareNote('The picture could not be made on this device. Printing still works.');
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {canShare ? 'Share the card as a picture' : 'Save the card as a picture'}
                </button>
              </div>
              <p className="wbd-name-hint wbd-noprint" aria-live="polite">
                {shareNote}
              </p>
              {/* The card repeats the braille above for print and the picture; screen readers skip it. */}
              <div className="wbd-card wbd-fit" style={fit} ref={cardRef} aria-hidden="true">
                <p className="wbd-card-kicker">{CARD_KICKER}</p>
                <p className="wbd-card-print">{result.print}</p>
                <BrailleScroll watch={result.print} copy>
                  <BrailleText
                    tokens={result.tokens}
                    showLabels
                    className="braille-text wbd-card-braille"
                    cellClassName="wbd-card-cell"
                    dotClassName="wbd-card-dot"
                    label={label}
                  />
                </BrailleScroll>
                <DotList rows={rows} className="wbd-dot-list wbd-card-dots" />
                <p className="wbd-card-note">{CARD_NOTE}</p>
              </div>
            </>
          ) : (
            <p className="wbd-text">The card appears here once the name above can be written.</p>
          )}
        </div>
      </section>

      <section
        className="wbd-section wbd-next-section wbd-noprint"
        id="learn-to-read-it"
        aria-labelledby="wbd-next-heading"
      >
        <div className="wbd-inner">
          <h2 id="wbd-next-heading">Read it yourself</h2>
          <p className="wbd-text">
            Every letter on the card is made from the same six dots. The free course starts with the cell itself and has
            you reading and writing your first letters in about ten minutes. No account, nothing to install.
          </p>
          <Link href="/learn/the-braille-cell" className="cta-button wbd-next-cta">
            Start lesson 1: The Braille Cell
          </Link>
        </div>
      </section>
    </>
  );
}
