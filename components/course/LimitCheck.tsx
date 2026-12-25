'use client';

import { useId, useState } from 'react';
import BrailleCell from '@/components/BrailleCell';
import { describeCells } from '@/lib/braille/prose';
import type { LimitCheck as LimitCheckData } from '@/lib/limit-checks';

/**
 * One question at the end of a lesson that teaches a limit: which braille is right for this print? One
 * choice is the rule's own answer, the other is what a learner who missed the limit writes
 * (lib/limit-checks.ts). The order is fixed per lesson so it does not move under a screen reader.
 */
export default function LimitCheck({ check, rightFirst }: { check: LimitCheckData; rightFirst: boolean }) {
  const [picked, setPicked] = useState<'right' | 'wrong' | null>(null);
  const headingId = useId();
  const choices = rightFirst ? (['right', 'wrong'] as const) : (['wrong', 'right'] as const);
  return (
    <section className="lesson-examples lesson-limit-check" aria-labelledby={headingId}>
      <h3 className="lesson-examples-heading" id={headingId}>
        Check the limit
      </h3>
      <p className="lesson-text lesson-examples-intro">Which is “{check.right.word}” in contracted braille?</p>
      <div className="lesson-limit-choices" role="group" aria-labelledby={headingId}>
        {choices.map((which, i) => {
          const word = check[which];
          const letter = i === 0 ? 'A' : 'B';
          return (
            <button
              key={which}
              type="button"
              className={`lesson-limit-choice${picked === which ? ` lesson-limit-choice--${which}` : ''}`}
              aria-pressed={picked === which}
              aria-label={`Choice ${letter}: ${describeCells(word.cells)}`}
              onClick={() => setPicked(which)}
            >
              <span className="lesson-limit-letter" aria-hidden="true">
                {letter}
              </span>
              <span className="lesson-char-cells" aria-hidden="true">
                {word.cells.map((cell, j) => (
                  <BrailleCell key={j} cell={cell} className="lesson-char-cell" dotClassName="lesson-char-dot" />
                ))}
              </span>
            </button>
          );
        })}
      </div>
      <p className="lesson-text lesson-limit-result" role="status">
        {picked === 'right' && `Right. ${check.why}`}
        {picked === 'wrong' && `Not this one: it is what you would write without the limit. ${check.why}`}
      </p>
    </section>
  );
}
