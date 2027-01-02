'use client';

import { useEffect, useRef, useState } from 'react';
import BrailleCell from '@/components/BrailleCell';
import { CELL_ROUNDS } from '@/lib/be-a-cell';

/**
 * The caller's phone screen for "Be a braille cell": the seats to call out, then the letter the class said.
 * Nothing is stored or sent.
 */
export default function BeACell() {
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [moved, setMoved] = useState(false);
  const callRef = useRef<HTMLParagraphElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const r = CELL_ROUNDS[round];
  const right = picked === r.letter;
  const last = round === CELL_ROUNDS.length - 1;
  const wrong = picked && !right ? r.choices.find((c) => c.letter === picked) : undefined;
  const found = CELL_ROUNDS.slice(0, round + (right ? 1 : 0)).map((x) => x.letter);

  // The answer buttons go away on the right answer and come back for the next letter: keep focus with them.
  useEffect(() => {
    if (right) nextRef.current?.focus();
  }, [right]);
  useEffect(() => {
    if (moved) callRef.current?.focus();
  }, [round, moved]);

  function go(to: number) {
    setPicked(null);
    setMoved(true);
    setRound(to);
  }

  return (
    <section className="bc-play cp-noprint" aria-labelledby="bc-play-title">
      <h2 id="bc-play-title" className="bc-play-title">
        For the caller
      </h2>
      <p className="bc-count">
        Letter {round + 1} of {CELL_ROUNDS.length}
      </p>
      <BrailleCell
        cell={r.cell}
        className="bc-cell"
        dotClassName="bc-seat"
        showNumbers
        label={`Hands up for letter ${round + 1}`}
      />
      <p className="bc-call" ref={callRef} tabIndex={-1}>
        Call out: {r.seats}
      </p>
      {right ? (
        <button type="button" ref={nextRef} className="bc-next" onClick={() => go(last ? 0 : round + 1)}>
          {last ? 'Play again' : 'Next letter'}
        </button>
      ) : (
        <div role="group" aria-label="Which letter did the class say?" className="bc-choices">
          <p className="bc-ask" aria-hidden="true">
            Which letter did the class say?
          </p>
          {r.choices.map((c) => (
            <button key={c.letter} type="button" className="bc-choice" onClick={() => setPicked(c.letter)}>
              {c.letter}
            </button>
          ))}
        </div>
      )}
      <p className="bc-found">
        <span className="sr-only">{found.length ? `Letters so far: ${found.join(', ')}` : 'No letters yet'}</span>
        {CELL_ROUNDS.map((x, i) => (
          <span key={x.letter} aria-hidden="true" className="bc-slot">
            {i < found.length ? x.letter : ''}
          </span>
        ))}
      </p>
      <p className="bc-status" role="status">
        {right && !last && `Yes, ${r.letter}.`}
        {right && last && 'Yes, s. The letters spell louis. Happy birthday, Louis Braille!'}
        {wrong && `The letter ${wrong.letter} is ${wrong.seats}. Try again.`}
      </p>
    </section>
  );
}
