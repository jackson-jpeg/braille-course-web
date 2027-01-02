'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CharItem } from '@/lib/course-curriculum';
import { type Cell, type Dot, sameCell } from '@/lib/braille/ueb';
import { describeCell } from '@/lib/braille/prose';
import { SIX_KEY_TO_DOT } from '@/lib/braille/perkins';
import BrailleCell from '@/components/BrailleCell';
import BrailleDotPad, { toggleDot } from '@/components/BrailleDotPad';

/**
 * Perkins-style six-key cell writer, the course's signature mechanic.
 *
 * The learner writes each cell of the target by raising its dots, then checks it. Targets can be
 * several cells long (a capital letter, a number, a two-cell sign); the writer goes cell by cell.
 * Input is checked against the canonical cells from lib/braille. Fully keyboard-operable:
 *   • the six-key Perkins layout from lib/braille/perkins.ts (S D F, J K L)
 *   • Number keys 1–6 also toggle their dot
 *   • Enter / Space checks · Backspace / C clears
 *   • On one of the six dots, Enter / Space raises that dot, as on any button
 *   • Or tap the six dots directly
 *
 * When the target changes ("Next character") the writer takes the focus, so the next dots can be typed at once.
 *
 * Lessons after lesson 1 test recall, so the dots stay hidden; "Show me" reveals the current cell's dots on
 * request (new-learner walk, 2026-12-20: on a phone the examples sit about a phone and a half above the pad). Being shown counts
 * the character as not first try.
 */

const DIGIT_TO_DOT: Record<string, Dot> = { '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6 };

/** Keyboard key → dot (Perkins six-key layout, plus number keys). Exported for tests. */
export function dotForKey(key: string): Dot | undefined {
  const k = key.toLowerCase();
  return SIX_KEY_TO_DOT[k] ?? DIGIT_TO_DOT[k];
}

interface BraillerInputProps {
  target: CharItem;
  /** Called once when the learner writes every cell of the target. `firstTry` is true if no check was wrong. */
  onSolved: (firstTry: boolean) => void;
  solved: boolean;
  /** Always say the current cell's dots beside the target, from lib/braille/prose. Lesson 1 only; others offer Show me. */
  showDots?: boolean;
}

/**
 * How a message names one cell of a multi-cell target. A sign's cell names repeat the position ("capitalized word
 * indicator, cell 1"), so say "Cell 1 of the capitalized word indicator", not "Cell 1 (the ..., cell 1)"; a word's
 * cells have their own names ("the b", "the th").
 */
export function cellPhrase(name: string, index: number): string {
  const m = name.match(/^(.*), cell \d+$/);
  return m ? `Cell ${index + 1} of the ${m[1]}` : `Cell ${index + 1} (the ${name})`;
}

export function rightPhrase(name: string, index: number): string {
  const m = name.match(/^(.*), cell \d+$/);
  return m ? `Cell ${index + 1} of the ${m[1]} is right.` : `Cell ${index + 1} is right: the ${name}.`;
}

export default function BraillerInput({ target, onSolved, solved, showDots = false }: BraillerInputProps) {
  const [dots, setDots] = useState<Cell>([]);
  const [cellIndex, setCellIndex] = useState(0);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [message, setMessage] = useState('');
  const [revealed, setRevealed] = useState(false);
  const missedRef = useRef(false);
  const padRef = useRef<HTMLDivElement>(null);
  const shownTarget = useRef(target);
  const total = target.cells.length;
  const multi = total > 1;

  useEffect(() => {
    setDots([]);
    setCellIndex(0);
    setStatus('idle');
    setMessage('');
    setRevealed(false);
    missedRef.current = false;
    // Not on arrival: only when one character gives way to the next.
    if (shownTarget.current !== target) {
      shownTarget.current = target;
      padRef.current?.focus();
    }
  }, [target]);

  const toggle = useCallback(
    (dot: Dot) => {
      if (solved) return;
      setStatus('idle');
      setMessage('');
      setDots((prev) => toggleDot(prev, dot));
    },
    [solved],
  );

  const clear = useCallback(() => {
    if (solved) return;
    setDots([]);
    setStatus('idle');
    setMessage('');
  }, [solved]);

  const showMe = useCallback(() => {
    if (solved) return;
    const want = target.cells[cellIndex];
    missedRef.current = true;
    setRevealed(true);
    setStatus('idle');
    setMessage(
      `${multi ? cellPhrase(target.cellNames[cellIndex], cellIndex) : `“${target.print}”`} is ${describeCell(want)}. Raise those dots, then check.`,
    );
  }, [solved, target, cellIndex, multi]);

  const check = useCallback(() => {
    if (solved) return;
    const want = target.cells[cellIndex];
    const name = target.cellNames[cellIndex];
    if (sameCell(dots, want)) {
      setStatus('correct');
      setDots([]);
      if (cellIndex === total - 1) {
        setMessage(
          multi
            ? `Correct! “${target.print}” is ${total} cells: ${target.cells.map(describeCell).join(', then ')}.`
            : `Correct! “${target.print}” is ${describeCell(want)}.`,
        );
        onSolved(!missedRef.current);
      } else {
        setMessage(`${rightPhrase(name, cellIndex)} Now write cell ${cellIndex + 2} of ${total}.`);
        setCellIndex(cellIndex + 1);
        setRevealed(false);
      }
    } else {
      missedRef.current = true;
      setStatus('wrong');
      setMessage(
        `Not quite. You wrote ${describeCell(dots)}. ${multi ? cellPhrase(name, cellIndex) : `“${target.print}”`} is ${describeCell(want)}. Adjust the dots and check again.`,
      );
    }
  }, [dots, target, cellIndex, total, multi, onSolved, solved]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (solved || e.ctrlKey || e.metaKey || e.altKey) return;
      const dot = dotForKey(e.key);
      if (dot) {
        e.preventDefault();
        toggle(dot);
      } else if (e.key === 'Enter' || e.key === ' ') {
        // On a dot, leave the key to the button: it raises the dot. A held key never checks twice.
        if ((e.target as HTMLElement).closest('[data-dot]')) return;
        e.preventDefault();
        if (!e.repeat) check();
      } else if (e.key === 'Backspace' || e.key.toLowerCase() === 'c') {
        e.preventDefault();
        clear();
      }
    },
    [toggle, check, clear, solved],
  );

  const writtenCells = target.cells.slice(0, solved ? total : cellIndex);

  return (
    <div className={`brailler${solved ? ' brailler--solved' : ''} brailler--${status}`}>
      <div className="brailler-prompt">
        <span className="brailler-prompt-label">Write:</span>
        {/* One inline run, so after a long name ("capital letter indicator") the dots wrap as text, not as a column. */}
        <span className="brailler-prompt-target">
          <span className="brailler-prompt-char">{target.print}</span>
          {(showDots || (revealed && !solved)) && (
            <span className="brailler-prompt-dots">
              ,{' '}
              <span className="brailler-prompt-dots-cell">
                {describeCell(target.cells[Math.min(cellIndex, total - 1)])}
              </span>
            </span>
          )}
        </span>
        {multi && (
          <span className="brailler-prompt-progress">
            {solved ? `${total} cells` : `cell ${cellIndex + 1} of ${total}`}
          </span>
        )}
      </div>

      {multi && (
        <div
          className="brailler-written"
          role="img"
          aria-label={`Cells written so far: ${writtenCells.length} of ${total}`}
        >
          {target.cells.map((c, i) => (
            <span key={i} className={`brailler-written-slot${i === cellIndex && !solved ? ' current' : ''}`}>
              {i < writtenCells.length ? (
                <BrailleCell cell={c} className="lesson-char-cell" dotClassName="lesson-char-dot" />
              ) : (
                <span className="brailler-written-empty" aria-hidden="true" />
              )}
            </span>
          ))}
        </div>
      )}

      <BrailleDotPad
        groupRef={padRef}
        cell={dots}
        onToggle={toggle}
        className="brailler-cell"
        dotClassName="brailler-dot"
        raisedClassName="raised"
        disabled={solved}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        label={`Braille writer for ${target.print}${multi ? `, cell ${cellIndex + 1} of ${total}` : ''}. Use keys F D S and J K L, number keys 1 to 6, or tap the dots to raise them, then press Enter to check.`}
      />

      <div className="brailler-actions">
        <button type="button" className="brailler-btn brailler-btn--check" onClick={check} disabled={solved}>
          {multi && cellIndex < total - 1 ? 'Check cell' : 'Check'}
        </button>
        <button type="button" className="brailler-btn brailler-btn--clear" onClick={clear} disabled={solved}>
          Clear
        </button>
        {!showDots && !solved && (
          <button type="button" className="brailler-btn brailler-btn--clear" onClick={showMe} disabled={revealed}>
            Show me
          </button>
        )}
      </div>

      <p className="brailler-hint">
        Keys <kbd>F</kbd> <kbd>D</kbd> <kbd>S</kbd> and <kbd>J</kbd> <kbd>K</kbd> <kbd>L</kbd> (or <kbd>1</kbd>–
        <kbd>6</kbd>) raise dots · <kbd>Enter</kbd> checks
      </p>

      <p className={`brailler-status brailler-status--${status}`} role="status" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
