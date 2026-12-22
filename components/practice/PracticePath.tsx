'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import BrailleCell from '@/components/BrailleCell';
import BrailleDotPad, { toggleDot } from '@/components/BrailleDotPad';
import { describeCell, sameCell, type Cell, type Dot } from '@/lib/braille';
import {
  PRACTICE_WORLDS,
  READING_ORDER,
  SIX_ALL,
  Six,
  letterCell,
  lessonSteps,
  stepPrompt,
  stepStart,
  worldRange,
  wrongTapNote,
  type Stop,
  type World,
} from '@/lib/games/path';
import { makeRound, isCorrect } from '@/lib/games/speedmatch';
import { trackCount } from '@/lib/analytics-track';
import type { QuestionSpec } from '@/lib/games/quiz';

/** A Speed Match stop is ten cards and passes at seven right (the app's CoursePath.cardsPerRound, cardsToPass). */
export const CARDS_PER_ROUND = 10;
export const CARDS_TO_PASS = 7;

const STORAGE_KEY = 'teachbraille_practice_path';

type View = { screen: 'meet' } | { screen: 'path' } | { screen: 'stop'; id: string };

function loadDone(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed?.done) ? parsed.done.filter((x: unknown) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveDone(done: string[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ done }));
  } catch {
    // Private mode or full storage: progress just is not kept.
  }
}

const ALL_STOPS: { world: World; stop: Stop }[] = PRACTICE_WORLDS.flatMap((world) =>
  world.stops.map((stop) => ({ world, stop })),
);

export default function PracticePath() {
  const [view, setView] = useState<View>({ screen: 'meet' });
  const [done, setDone] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const saved = loadDone();
    setDone(saved);
    if (saved.length > 0) setView({ screen: 'path' });
    setLoaded(true);
  }, []);

  // One practice_complete per visit to a stop: Speed Match's effect can call onDone again on a re-render.
  const reported = useRef<string | null>(null);

  const finish = useCallback((id: string) => {
    if (reported.current !== id) {
      reported.current = id;
      trackCount('practice_complete', id);
    }
    setDone((d) => {
      if (d.includes(id)) return d;
      const next = [...d, id];
      saveDone(next);
      return next;
    });
  }, []);

  const nextStop = ALL_STOPS.find(({ stop }) => !done.includes(stop.id))?.stop;
  const open = (id: string) => {
    reported.current = null;
    trackCount('practice_start', id);
    setView({ screen: 'stop', id });
  };

  if (!loaded) return <div className="practice-path" aria-busy="true" />;

  if (view.screen === 'meet') {
    return <MeetTheSix onStart={() => open(ALL_STOPS[0].stop.id)} onPath={() => setView({ screen: 'path' })} />;
  }

  if (view.screen === 'stop') {
    const found = ALL_STOPS.find(({ stop }) => stop.id === view.id);
    if (found) {
      const after = ALL_STOPS[ALL_STOPS.indexOf(found) + 1]?.stop;
      const leave = () => setView({ screen: 'path' });
      const props = {
        stop: found.stop,
        onLeave: leave,
        onDone: () => finish(found.stop.id),
        onNext: after ? () => open(after.id) : undefined,
        nextTitle: after?.title,
      };
      return found.stop.kind.type === 'lesson' ? (
        <LessonStop key={found.stop.id} {...props} />
      ) : (
        <SpeedMatchStop key={found.stop.id} {...props} />
      );
    }
  }

  return <PathMap done={done} nextId={nextStop?.id} onOpen={open} onMeet={() => setView({ screen: 'meet' })} />;
}

/* ── Meet the Six ─────────────────────────────────────────────────────────── */

function MeetTheSix({ onStart, onPath }: { onStart: () => void; onPath: () => void }) {
  const [spoken, setSpoken] = useState<Dot | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => titleRef.current?.focus(), []);
  const first = READING_ORDER[0];
  const caption = spoken
    ? `${Six.name(spoken)} lives ${Six.place(spoken)}. ${Six.name(spoken)} is ${Six.trait(spoken)}.`
    : 'When one stands up, it is part of the letter. When it naps, it is not.';

  return (
    <div className="practice-path practice-meet">
      <h2 ref={titleRef} tabIndex={-1}>
        Meet the Six
      </h2>
      <p className="practice-lead">
        Every braille letter is built by these six. Learn who stands where and you can read anything.
      </p>
      <BrailleDotPad
        cell={SIX_ALL}
        onToggle={(d) => setSpoken(d)}
        className="reflex-grid reflex-grid-input practice-pad"
        dotClassName="reflex-dot-btn"
        raisedClassName="active"
        label="The Six: choose one to meet them"
        renderDot={(d) => <span aria-hidden="true">{Six.name(d)}</span>}
      />
      <p className="practice-caption" aria-live="polite">
        {caption}
      </p>
      <div className="practice-actions">
        <button type="button" className="practice-btn practice-btn-primary" onClick={onStart}>
          Start with {Six.name(first)}
        </button>
        <button type="button" className="practice-btn" onClick={onPath}>
          See the path
        </button>
      </div>
    </div>
  );
}

/* ── The path ─────────────────────────────────────────────────────────────── */

function PathMap({
  done,
  nextId,
  onOpen,
  onMeet,
}: {
  done: string[];
  nextId?: string;
  onOpen: (id: string) => void;
  onMeet: () => void;
}) {
  return (
    <div className="practice-path practice-map">
      {PRACTICE_WORLDS.map((world) => {
        const finished = world.stops.filter((s) => done.includes(s.id)).length;
        return (
          <section key={world.id} className="practice-world" aria-labelledby={`practice-world-${world.id}`}>
            <h2 id={`practice-world-${world.id}`}>
              World {world.id}: {world.title}
            </h2>
            <p className="practice-world-sub">
              Letters {worldRange(world)}. {finished} of {world.stops.length} stops done.
            </p>
            <ol className="practice-stops">
              {world.stops.map((stop) => {
                const isDone = done.includes(stop.id);
                const isNext = stop.id === nextId;
                return (
                  <li key={stop.id}>
                    <button
                      type="button"
                      className={`practice-stop${isDone ? ' done' : ''}${isNext ? ' next' : ''}`}
                      onClick={() => onOpen(stop.id)}
                      aria-current={isNext ? 'step' : undefined}
                    >
                      <span className="practice-stop-title">{stop.title}</span>
                      <span className="practice-stop-detail">{stop.detail}</span>
                      <span className="practice-stop-state">{isDone ? 'Done' : isNext ? 'Next' : ''}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
      <button type="button" className="practice-btn" onClick={onMeet}>
        Meet the Six again
      </button>
    </div>
  );
}

/* ── A lesson stop ────────────────────────────────────────────────────────── */

interface StopProps {
  stop: Stop;
  onLeave: () => void;
  onDone: () => void;
  onNext?: () => void;
  nextTitle?: string;
}

function StopHeader({ stop, onLeave }: { stop: Stop; onLeave: () => void }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div className="practice-stop-head">
      <button type="button" className="practice-back" onClick={onLeave}>
        ← Path
      </button>
      <h2 ref={ref} tabIndex={-1}>
        {stop.title}
      </h2>
    </div>
  );
}

function FinishedActions({ stop, onLeave, onNext, nextTitle }: StopProps) {
  return (
    <div className="practice-actions">
      <button type="button" className="practice-btn" onClick={onLeave}>
        Back to the path
      </button>
      {onNext ? (
        <button type="button" className="practice-btn practice-btn-primary" onClick={onNext}>
          Keep going: {nextTitle ?? stop.title}
        </button>
      ) : (
        // The last stop: every letter a to z is learned, so the next step is the course.
        <Link href="/learn" className="practice-btn practice-btn-primary">
          Keep going: the full course
        </Link>
      )}
    </div>
  );
}

function LessonStop(props: StopProps) {
  const { stop, onLeave, onDone } = props;
  const steps = useMemo(() => lessonSteps(stop), [stop]);
  const [index, setIndex] = useState(0);
  const step = steps[Math.min(index, steps.length - 1)];
  const target = letterCell(step.letter);
  const [cell, setCell] = useState<Cell>(() => stepStart(stop, steps[0]));
  const [note, setNote] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const solved = sameCell(cell, target);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const tap = (d: Dot) => {
    if (solved || finished) return;
    if (!target.includes(d)) {
      // Not in this letter: it pops up, sees it is wrong, and goes back to sleep.
      setCell((c) => toggleDot(c, d));
      setNote(wrongTapNote(d, step.letter));
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCell((c) => (c.includes(d) ? c.filter((x) => x !== d) : c)), 520);
      return;
    }
    // A right tap: any wrong position still on its way back to sleep goes now.
    if (timer.current) clearTimeout(timer.current);
    setNote(null);
    setCell((c) =>
      toggleDot(
        c.filter((x) => target.includes(x)),
        d,
      ),
    );
  };

  const advance = () => {
    if (index + 1 < steps.length) {
      const next = index + 1;
      setIndex(next);
      setCell(stepStart(stop, steps[next]));
      setNote(null);
    } else {
      onDone();
      setFinished(true);
    }
  };

  const prompt = finished ? `${stop.title}: done.` : stepPrompt(step, cell, solved);

  return (
    <div className="practice-path practice-lesson">
      <StopHeader stop={stop} onLeave={onLeave} />
      <p className="practice-progress">
        Step {Math.min(index + 1, steps.length)} of {steps.length}
      </p>
      <p className="practice-prompt" aria-live="polite">
        {prompt}
      </p>
      <BrailleDotPad
        cell={cell}
        onToggle={tap}
        className="reflex-grid reflex-grid-input practice-pad"
        dotClassName="reflex-dot-btn"
        raisedClassName="active"
        label={`The Six, for the letter ${step.letter}`}
        disabled={solved || finished}
        renderDot={(d) => <span aria-hidden="true">{Six.name(d)}</span>}
      />
      {(solved || finished) && (
        <p className="practice-solved">
          <span className="practice-letter">{step.letter}</span> {Six.team(cell)} ({describeCell(cell)}).
        </p>
      )}
      {!solved && !finished && note && <p className="practice-note">{note}</p>}
      {finished ? (
        <FinishedActions {...props} />
      ) : (
        solved && (
          <div className="practice-actions">
            <button type="button" className="practice-btn practice-btn-primary" onClick={advance}>
              {index + 1 < steps.length ? 'Next' : 'Done'}
            </button>
          </div>
        )
      )}
    </div>
  );
}

/* ── A Speed Match stop ───────────────────────────────────────────────────── */

function SpeedMatchStop(props: StopProps) {
  const { stop, onLeave, onDone } = props;
  const [asked, setAsked] = useState(0);
  const [right, setRight] = useState(0);
  const [round, setRound] = useState<{ spec: QuestionSpec<string, string>; choices: string[] } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const over = asked >= CARDS_PER_ROUND;
  const passed = right >= CARDS_TO_PASS;

  const deal = useCallback(() => {
    setRound(makeRound('read', Math.random, stop.knows));
    setPicked(null);
  }, [stop.knows]);
  useEffect(() => deal(), [deal]);

  useEffect(() => {
    if (over && passed) onDone();
  }, [over, passed, onDone]);

  const choose = useCallback(
    (choice: string) => {
      if (!round || picked !== null || over) return;
      setPicked(choice);
      if (isCorrect(round.spec, choice)) setRight((r) => r + 1);
      setTimeout(() => {
        setAsked((a) => a + 1);
        deal();
      }, 700);
    },
    [round, picked, over, deal],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || !round) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= round.choices.length) choose(round.choices[n - 1]);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [round, choose]);

  const restart = () => {
    setAsked(0);
    setRight(0);
    deal();
  };

  return (
    <div className="practice-path practice-speed">
      <StopHeader stop={stop} onLeave={onLeave} />
      <p className="practice-progress">Letters {stop.detail}.</p>
      {over ? (
        <>
          <p className="practice-prompt" aria-live="polite">
            {right} of {CARDS_PER_ROUND} right.{' '}
            {passed ? 'Stop passed.' : `${CARDS_TO_PASS} right passes this stop. Try again?`}
          </p>
          {passed ? (
            <FinishedActions {...props} />
          ) : (
            <div className="practice-actions">
              <button type="button" className="practice-btn" onClick={onLeave}>
                Back to the path
              </button>
              <button type="button" className="practice-btn practice-btn-primary" onClick={restart}>
                Try again
              </button>
            </div>
          )}
        </>
      ) : (
        round && (
          <>
            <p className="practice-prompt">
              Card {asked + 1} of {CARDS_PER_ROUND}. Which letter is this?
            </p>
            <BrailleCell
              cell={letterCell(round.spec.answer)}
              className="speedmatch-cell speedmatch-cell-large practice-card"
              dotClassName="speedmatch-dot"
              label={`A braille letter: ${describeCell(letterCell(round.spec.answer))}`}
            />
            <div className="practice-choices" role="group" aria-label="Choices">
              {round.choices.map((c, i) => {
                const state = picked === null ? '' : c === round.spec.answer ? ' right' : c === picked ? ' wrong' : '';
                return (
                  <button
                    key={c}
                    type="button"
                    className={`practice-choice${state}`}
                    onClick={() => choose(c)}
                    aria-label={`${i + 1}: ${c}`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
            <p className="practice-score" aria-live="polite">
              {picked === null
                ? `${right} right so far.`
                : isCorrect(round.spec, picked)
                  ? 'Right.'
                  : `It was ${round.spec.answer}.`}
            </p>
          </>
        )
      )}
    </div>
  );
}
