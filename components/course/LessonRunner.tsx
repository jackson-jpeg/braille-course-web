'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
} from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import BrailleCell from '@/components/BrailleCell';
import GameErrorBoundary from '@/components/GameErrorBoundary';
import BraillerInput from '@/components/course/BraillerInput';
import LessonNav from '@/components/course/LessonNav';
import { useCourseProgress } from '@/hooks/useCourseProgress';
import { type Lesson } from '@/lib/course-curriculum';
import { describeCells } from '@/lib/braille/prose';
import type { Cell } from '@/lib/braille/ueb';
import type { Emphasis } from '@/lib/braille/inventory';
import BrailleText from '@/components/BrailleText';
import ProseWithCells from '@/components/course/ProseWithCells';
import LimitCheck from '@/components/course/LimitCheck';
import { LIMIT_CHECKS } from '@/lib/limit-checks';
import { GAME_ABOUT } from '@/lib/games/about';
import { hasLongName, lessonCharColumns } from '@/lib/grid-columns';
import { transcribe as transcribeCells } from '@/lib/braille/transcribe';
import { track } from '@/lib/analytics-track';
import { APP_STORE_URL } from '@/lib/app-store';
import { WRITER_ANCHOR } from '@/lib/lesson-goal';
import type { GameId } from '@/lib/progress-types';

function GameSkeleton() {
  return (
    <div className="game-skeleton" aria-label="Loading practice game…" role="status">
      <div className="game-skeleton-shimmer" />
    </div>
  );
}

/** Column counts per width, so a lesson's letter cards never end on one card alone (UX pass item 8). */
function charColumnsStyle(count: number, long: boolean): CSSProperties {
  const c = lessonCharColumns(count, long);
  return { '--cols-wide': c.wide, '--cols-mid': c.mid, '--cols-narrow': c.narrow } as CSSProperties;
}

// Reuse the existing games whole as each lesson's deeper-practice step.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const GAME_COMPONENTS: Record<GameId, ComponentType<any>> = {
  wordgame: dynamic(() => import('@/components/BrailleWordGame'), { loading: GameSkeleton }),
  explorer: dynamic(() => import('@/components/BrailleDotExplorer'), { loading: GameSkeleton }),
  hangman: dynamic(() => import('@/components/BrailleHangman'), { loading: GameSkeleton }),
  speedmatch: dynamic(() => import('@/components/BrailleSpeedMatch'), { loading: GameSkeleton }),
  memorymatch: dynamic(() => import('@/components/BrailleMemoryMatch'), { loading: GameSkeleton }),
  'contraction-sprint': dynamic(() => import('@/components/BrailleContractionSprint'), { loading: GameSkeleton }),
  'number-sense': dynamic(() => import('@/components/BrailleNumberSense'), { loading: GameSkeleton }),
  'reflex-dots': dynamic(() => import('@/components/BrailleReflexDots'), { loading: GameSkeleton }),
  sequence: dynamic(() => import('@/components/BrailleSequence'), { loading: GameSkeleton }),
  'sentence-decoder': dynamic(() => import('@/components/BrailleSentenceDecoder'), { loading: GameSkeleton }),
  bingo: dynamic(() => import('@/components/BrailleBingo'), { loading: GameSkeleton }),
  rain: dynamic(() => import('@/components/BrailleRain'), { loading: GameSkeleton }),
  'capital-quest': dynamic(() => import('@/components/BrailleCapitalQuest'), { loading: GameSkeleton }),
  'number-lock': dynamic(() => import('@/components/BrailleNumberLock'), { loading: GameSkeleton }),
  'punctuation-detective': dynamic(() => import('@/components/BraillePunctuationDetective'), { loading: GameSkeleton }),
  'brailler-challenge': dynamic(() => import('@/components/BraillerChallenge'), { loading: GameSkeleton }),
};

/** How big the next lesson is, in plain words, for the next step shown when a lesson is finished. */
export function nextLessonSize(next: Lesson): string {
  const n = next.chars.length;
  if (n === 0) return 'A short read, nothing to write.';
  return n === 1 ? '1 thing to write.' : `${n} things to write.`;
}

interface LessonRunnerProps {
  lesson: Lesson;
  prev: Lesson | null;
  next: Lesson | null;
}

/**
 * Split cells into words at each blank cell (a space). The space is drawn as the gap between words, not as a
 * blank cell, so a word at the end of a line is no wider than its own cells.
 */
function wordRuns(cells: readonly Cell[]): Cell[][] {
  const runs: Cell[][] = [[]];
  for (const c of cells) {
    if (c.length === 0) runs.push([]);
    else runs[runs.length - 1].push(c);
  }
  return runs.filter((r) => r.length > 0);
}

const capitalize = (t: string) => t[0].toUpperCase() + t.slice(1);

const EMPHASIS_TAG = { italic: 'em', bold: 'strong', underline: 'u' } as const;

/** Print with its italic, bold and underlined parts marked up (Italic, Bold and Underline lesson). */
function emphasized(print: string, emphasis: readonly Emphasis[] | undefined): ReactNode {
  if (!emphasis?.length) return print;
  const parts: ReactNode[] = [];
  let at = 0;
  [...emphasis]
    .sort((a, b) => a.start - b.start)
    .forEach((e, k) => {
      if (e.start > at) parts.push(print.slice(at, e.start));
      const Tag = EMPHASIS_TAG[e.typeform];
      parts.push(
        <Tag key={k} className={`lesson-emphasis-${e.typeform}`}>
          {print.slice(e.start, e.end)}
        </Tag>,
      );
      at = e.end;
    });
  if (at < print.length) parts.push(print.slice(at));
  return parts;
}

/**
 * A single reading word of 7 to 10 cells gets smaller dots on a phone, so it stays on one line (up to 9 at 375 and 390px,
 * 10 at 430px). A longer word wraps anyway, so it keeps the usual size.
 */
const LONG_READING_WORD = [7, 10] as const;
const isLongReadingWord = (n: number) => n >= LONG_READING_WORD[0] && n <= LONG_READING_WORD[1];

export default function LessonRunner({ lesson, prev, next }: LessonRunnerProps) {
  const itemName = lesson.readingItemName ?? 'word';
  const hasChars = lesson.chars.length > 0;
  const longNames = hasLongName(lesson.chars.map((c) => c.print));
  const { complete, markOpened, isComplete } = useCourseProgress();

  const [solved, setSolved] = useState<boolean[]>(() => lesson.chars.map(() => false));
  const [firstTry, setFirstTry] = useState<boolean[]>(() => lesson.chars.map(() => false));
  const [current, setCurrent] = useState(0);
  const [manualDone, setManualDone] = useState(false);
  const [alreadyDone, setAlreadyDone] = useState(false);
  const completedRef = useRef(false);
  const nextCharRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  // Record that this lesson was opened (for "Resume") and note prior completion.
  useEffect(() => {
    markOpened(lesson.slug);
    setAlreadyDone(isComplete(lesson.slug));
    track('lesson_start', lesson.slug);
  }, [lesson.slug, markOpened, isComplete]);

  const drillDone = hasChars && solved.every(Boolean);
  const PracticeGame = lesson.practiceGameId ? GAME_COMPONENTS[lesson.practiceGameId] : null;

  const handleSolved = useCallback((index: number, ft: boolean) => {
    setSolved((prev) => {
      const nextArr = [...prev];
      nextArr[index] = true;
      return nextArr;
    });
    setFirstTry((prev) => {
      const nextArr = [...prev];
      nextArr[index] = ft;
      return nextArr;
    });
  }, []);

  // Persist completion once the whole drill is solved.
  useEffect(() => {
    if (drillDone && !completedRef.current) {
      completedRef.current = true;
      const total = lesson.chars.length;
      const score = Math.round((firstTry.filter(Boolean).length / total) * 100);
      complete(lesson.slug, score);
      track('lesson_complete', lesson.slug, { score });
    }
  }, [drillDone, firstTry, lesson.chars.length, lesson.slug, complete]);

  // A right answer switches the writer off, which would leave the keyboard nowhere: go on to "Next character", or after
  // the last one to "Nicely done" (newcomer walk, 2027-01-02).
  const currentSolved = hasChars && solved[current];
  useEffect(() => {
    const go = drillDone ? doneRef.current : currentSolved ? nextCharRef.current : null;
    go?.focus();
    // A button that already shows in part is not scrolled by focus alone: on a short phone its lower edge stayed cut off.
    go?.scrollIntoView?.({ block: 'nearest' });
  }, [currentSolved, drillDone]);

  const finishWrapUp = useCallback(() => {
    setManualDone(true);
    complete(lesson.slug, 100);
    track('lesson_complete', lesson.slug, { score: 100 });
  }, [complete, lesson.slug]);

  const lessonFinished = drillDone || manualDone || alreadyDone;
  // Practice waits on the writing drill; a lesson with nothing to write (the wrap-up) has nothing to wait on.
  const practiceOpen = lessonFinished || !hasChars;

  return (
    <>
      {/* ===== TEACH ===== */}
      <section className="lesson-teach" aria-labelledby="lesson-teach-heading">
        <div className="lesson-inner">
          <h2 id="lesson-teach-heading" className="lesson-section-heading">
            Learn
          </h2>
          {lesson.intro.map((para, i) => (
            <p key={i} className="lesson-text">
              <ProseWithCells text={para} />
            </p>
          ))}

          {hasChars && (
            <ul
              className={`lesson-chars${longNames ? ' lesson-chars--long' : ''}`}
              role="list"
              style={charColumnsStyle(lesson.chars.length, longNames)}
            >
              {lesson.chars.map((c, i) => (
                <li key={i} className="lesson-char">
                  <span className="lesson-char-cells">
                    {c.cells.map((cell, j) => (
                      <BrailleCell key={j} cell={cell} className="lesson-char-cell" dotClassName="lesson-char-dot" />
                    ))}
                  </span>
                  <span className="lesson-char-print">{c.print}</span>
                  <span className="lesson-char-dots">{describeCells(c.cells)}</span>
                  {c.note && <span className="lesson-char-note">{c.note}</span>}
                </li>
              ))}
            </ul>
          )}

          {lesson.examples && lesson.examples.length > 0 && (
            <div className="lesson-examples">
              <h3 className="lesson-examples-heading">Examples</h3>
              <p className="lesson-text lesson-examples-intro">
                Each example is shown cell by cell, with what each cell stands for underneath.
              </p>
              <ul className="lesson-example-list" role="list">
                {lesson.examples.map((ex, i) => (
                  <li key={i} className="lesson-example">
                    <span className="lesson-example-print">{ex.print}</span>
                    <BrailleText
                      text={ex.print}
                      showLabels
                      className="lesson-example-braille"
                      cellClassName="lesson-char-cell"
                      dotClassName="lesson-char-dot"
                      label={`${ex.print} in braille: ${describeCells(transcribeCells(ex.print))}`}
                    />
                    {ex.note && <span className="lesson-example-note">{ex.note}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {lesson.readingWords && lesson.readingWords.length > 0 && (
            <div className="lesson-examples lesson-reading">
              <h3 className="lesson-examples-heading">{lesson.readingHeading ?? 'Read These Words'}</h3>
              <p className="lesson-text lesson-examples-intro">
                {lesson.readingIntro ??
                  'Each word is in contracted braille and ends with one of these signs. Read it, then check yourself.'}
              </p>
              <ol className="lesson-example-list" role="list">
                {lesson.readingWords.map((w, i) => {
                  const lines = lesson.readingLines?.[i];
                  return (
                    <li key={w.word} className="lesson-example lesson-reading-word">
                      <span
                        className={`lesson-char-cells lesson-example-braille lesson-reading-cells${!lines && !w.word.includes(' ') && isLongReadingWord(w.cells.length) ? ' lesson-reading-cells-long' : ''}`}
                        role="img"
                        aria-label={
                          lines
                            ? `${capitalize(itemName)} ${i + 1} in braille, on ${lines.length} lines: ${lines.map((l, k) => `line ${k + 1}, ${describeCells(l.cells)}`).join('; ')}`
                            : `${capitalize(itemName)} ${i + 1} in braille: ${describeCells(w.cells)}`
                        }
                      >
                        {lines
                          ? // A word divided between braille lines (ICEB 10.13): one row per line.
                            lines.map((line, k) => (
                              <span key={k} className="lesson-reading-line">
                                {line.cells.map((cell, j) => (
                                  <BrailleCell
                                    key={j}
                                    cell={cell}
                                    className="lesson-char-cell"
                                    dotClassName="lesson-char-dot"
                                  />
                                ))}
                              </span>
                            ))
                          : w.word.includes(' ')
                            ? // A phrase wraps between its words, never inside one.
                              wordRuns(w.cells).map((run, k) => (
                                <span key={k} className="lesson-reading-run">
                                  {run.map((cell, j) => (
                                    <BrailleCell
                                      key={j}
                                      cell={cell}
                                      className="lesson-char-cell"
                                      dotClassName="lesson-char-dot"
                                    />
                                  ))}
                                </span>
                              ))
                            : w.cells.map((cell, j) => (
                                <BrailleCell
                                  key={j}
                                  cell={cell}
                                  className="lesson-char-cell"
                                  dotClassName="lesson-char-dot"
                                />
                              ))}
                      </span>
                      <details className="lesson-reading-check">
                        <summary>
                          Show {itemName} {i + 1}
                        </summary>
                        <span className="lesson-reading-answer">
                          <span className="lesson-example-print">
                            {emphasized(w.word, lesson.readingEmphasis?.[i])}
                          </span>{' '}
                          <span className="lesson-example-note">
                            ({lesson.readingNotes?.[i] ?? w.pieces.map((p) => p.print).join(' + ')})
                          </span>
                        </span>
                      </details>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </div>
      </section>

      {/* ===== WRITE IT (signature drill) ===== */}
      {hasChars && (
        <section id={WRITER_ANCHOR} className="lesson-drill" aria-labelledby="lesson-drill-heading">
          <div className="lesson-inner">
            <div className="section-label">Your Turn</div>
            <h2 id="lesson-drill-heading" className="lesson-section-heading">
              Write It Yourself
            </h2>
            <p className="lesson-text">
              Braille is read by touch and written dot by dot. Recreate each character below in the writer. The best way
              to make it stick.
            </p>

            <ol className="lesson-drill-chips" aria-label="Drill progress">
              {lesson.chars.map((c, i) => (
                <li
                  key={i}
                  className={`lesson-drill-chip${solved[i] ? ' done' : ''}${i === current && !drillDone ? ' active' : ''}`}
                >
                  <span aria-hidden="true">{c.print}</span>
                  <span className="sr-only">
                    {c.print}
                    {solved[i] ? ' (done)' : i === current ? ' (current)' : ''}
                  </span>
                </li>
              ))}
            </ol>

            {!drillDone ? (
              <>
                <p className="lesson-drill-counter" aria-live="polite">
                  Character {current + 1} of {lesson.chars.length}
                </p>
                <BraillerInput
                  target={lesson.chars[current]}
                  solved={solved[current]}
                  showDots={lesson.drillShowsDots}
                  onSolved={(ft) => handleSolved(current, ft)}
                />
                {solved[current] && current < lesson.chars.length - 1 && (
                  <button
                    ref={nextCharRef}
                    type="button"
                    className="cta-button lesson-drill-next"
                    onKeyDown={(e) => {
                      // The Enter that checked the answer, still held down, must not skip ahead.
                      if (e.repeat) e.preventDefault();
                    }}
                    onClick={() => setCurrent((c) => Math.min(c + 1, lesson.chars.length - 1))}
                  >
                    Next character →
                  </button>
                )}
              </>
            ) : (
              <div ref={doneRef} className="lesson-done-banner" role="status" tabIndex={-1}>
                <strong>Nicely done, you wrote every character in this lesson.</strong>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ===== WRAP-UP LESSON (no chars): the finish button comes before practice, which has no drill to wait on ===== */}
      {!hasChars && !manualDone && !alreadyDone && (
        <section className="lesson-drill" aria-label="Complete lesson">
          <div className="lesson-inner">
            <button type="button" className="cta-button" onClick={finishWrapUp}>
              Mark this lesson complete
            </button>
          </div>
        </section>
      )}

      {/* ===== PRACTICE (embedded existing game) ===== */}
      {PracticeGame && (
        <section className="lesson-practice" aria-labelledby="lesson-practice-heading">
          <div className="lesson-inner">
            <div className="section-label">Practice</div>
            <h2 id="lesson-practice-heading" className="lesson-section-heading">
              Keep Practicing{lesson.practiceGameLabel ? `: ${lesson.practiceGameLabel}` : ''}
            </h2>
            <p className="lesson-text">
              {practiceOpen
                ? 'Reinforce what you just learned with a full practice activity.'
                : 'Finish writing the characters above, then this practice activity will help it stick.'}
            </p>
            {/* The Word Game cannot be guessed from its one-line heading: the rules from its own page, here too. */}
            {practiceOpen && lesson.practiceGameId === 'wordgame' && (
              <p className="lesson-text">
                {GAME_ABOUT.wordgame.howToPlay} {GAME_ABOUT.wordgame.controls}
              </p>
            )}
          </div>
          {practiceOpen ? (
            <div className="lesson-practice-game">
              <GameErrorBoundary gameName={lesson.practiceGameLabel ?? 'Practice'}>
                <PracticeGame {...(lesson.practiceGameProps ?? {})} />
              </GameErrorBoundary>
            </div>
          ) : (
            <div className="lesson-inner">
              <div className="lesson-practice-locked" aria-hidden="true">
                Complete the writing drill to unlock practice.
              </div>
            </div>
          )}
        </section>
      )}

      {/* ===== COMPLETION + TIP + NAV ===== */}
      <section className="lesson-foot">
        <div className="lesson-inner">
          {lessonFinished && (
            <div className="lesson-complete" role="status">
              <span className="lesson-complete-check" aria-hidden="true">
                ✓
              </span>
              <p>
                <strong>Lesson complete.</strong>{' '}
                {next ? (
                  <>
                    <span className="lesson-next-line">
                      Next: {next.title}. {nextLessonSize(next)}
                    </span>
                    <Link href={`/learn/${next.slug}`} className="cta-button lesson-next-button">
                      Start the next lesson&nbsp;→
                    </Link>
                  </>
                ) : (
                  <>
                    You&rsquo;ve reached the end of the course. Explore the <Link href="/games">practice games</Link>{' '}
                    any time.{' '}
                    <span className="lesson-app-line">
                      Or keep practicing on the go with{' '}
                      <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer">
                        Teach Braille, free for iPhone and iPad on the App Store
                      </a>
                      .
                    </span>
                  </>
                )}
              </p>
            </div>
          )}

          {LIMIT_CHECKS[lesson.slug] && (
            <LimitCheck check={LIMIT_CHECKS[lesson.slug]} rightFirst={lesson.slug.length % 2 === 0} />
          )}

          {lesson.tip && (
            <p className="lesson-tip">
              <span className="lesson-tip-label">Tip</span> {lesson.tip}
            </p>
          )}

          <LessonNav prev={prev} next={next} />
        </div>
      </section>
    </>
  );
}
