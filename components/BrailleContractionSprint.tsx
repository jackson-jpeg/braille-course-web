'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import BrailleCell from '@/components/BrailleCell';
import {
  type SprintDifficulty,
  type SprintFocus,
  type SprintQuestion,
  type SprintQuestionKind,
  type SprintSet,
  type SprintSpec,
  BRIDGE_WORDS,
  type BridgeSet,
  SET_LABELS,
  FOCUS_TIME_LIMIT,
  SPRINT_SETS,
  TIME_LIMITS,
  isCorrect as isCorrectChoice,
  nextSetQuestion,
  nextQuestion as pickQuestion,
  reviewSource,
} from '@/lib/games/contraction-sprint';
import type { Cell } from '@/lib/braille/ueb';
import { describeCells } from '@/lib/braille/prose';
import { useGameProgress } from '@/hooks/useGameProgress';
import DifficultySelector from '@/components/DifficultySelector';
import { pushAchievements } from '@/components/AchievementToast';
import { getRandomTip } from '@/lib/learning-tips';

/* ── Types ─────────────────────────────────────────────── */

type Phase = 'ready' | 'playing' | 'result';

/* ── Question labels ───────────────────────────────────── */

const KIND_LABELS: Record<SprintQuestionKind, string> = {
  recognition: 'What does this cell stand for in contracted braille?',
  recall: 'Find the cell for this contraction',
  application: 'Which contraction does this word use in contracted braille?',
};

const BEGINNER_RECOGNITION = 'Standing alone, this cell is the word…';

/** Question wording for the focus sets (lesson practice for lessons 16 to 20). */
const FOCUS_KIND_LABELS: Record<SprintFocus, Record<SprintQuestionKind, string>> = {
  'middle-groupsigns': {
    recognition: 'Between two letters, this cell stands for…',
    recall: 'Find the cell for these letters inside a word',
    application: 'Which inside-word sign does this word use in contracted braille?',
  },
  'lower-wordsigns': {
    recognition: BEGINNER_RECOGNITION,
    recall: 'Find the cell for this word',
    application: KIND_LABELS.application,
  },
  'final-groupsigns': {
    recognition: 'What ending do these two cells stand for?',
    recall: 'Find the cells for this ending',
    application: 'Which ending does this word use in contracted braille?',
  },
  'initial-letter': {
    recognition: 'What word do these two cells stand for?',
    recall: 'Find the cells for this word',
    application: 'Which two-cell sign does this word use in contracted braille?',
  },
  shortforms: {
    recognition: 'What word does this shortform stand for?',
    recall: 'Find the shortform for this word',
    application: 'Which shortform does this word use in contracted braille?',
  },
};

/** Mixed review: each question keeps the wording of the set it comes from. */
const PREFERENCE_LABEL = 'Two signs could fit. Which one does contracted braille use in this word?';
/** Letters on their own: what the cells say standing alone, or how to write a lone letter. */
const STANDALONE_LABELS: Readonly<Record<SprintQuestionKind, string>> = {
  recognition: 'Standing alone, what do these cells say?',
  recall: 'Find the cells for this',
  application: '',
};
/** Italic, bold, underline: the typeform indicators. */
const TYPEFORM_LABELS: Readonly<Record<SprintQuestionKind, string>> = {
  recognition: 'Which indicator is this?',
  recall: 'Find the cells for this indicator',
  application: '',
};
/** Symbols: the general symbols of ICEB section 3. */
const SYMBOL_LABELS: Readonly<Record<SprintQuestionKind, string>> = {
  recognition: 'Which symbol is this?',
  recall: 'Find the cells for this symbol',
  application: '',
};
/** Accents: the modifiers of ICEB 4.2. */
const ACCENT_LABELS: Readonly<Record<SprintQuestionKind, string>> = {
  recognition: 'Which accent is this?',
  recall: 'Find the cells for this accent',
  application: '',
};
/** Compound words, prefixes and suffixes: the ICEB 10.11 rulebook words. */
const BRIDGE_LABELS: Readonly<Record<SprintQuestionKind, string>> = {
  recognition: 'Which word is this?',
  recall: 'Which is the right braille for this word?',
  application: '',
};
const ABBREVIATION_LABELS: Readonly<Record<SprintQuestionKind, string>> = {
  recognition: 'Which abbreviation is this?',
  recall: 'Which is the right braille for this abbreviation?',
  application: '',
};
/** Greek Letters: the six rulebook examples from ICEB 4.5.1. */
const GREEK_LABELS: Readonly<Record<SprintQuestionKind, string>> = {
  recognition: 'Which example is this?',
  recall: 'Which is the right braille for this example?',
  application: '',
};
/** Spelling It Out: words and sentences from ICEB section 5 with a word spelled letter by letter. */
const SPELLING_LABELS: Readonly<Record<SprintQuestionKind, string>> = {
  recognition: 'Which spelling is this?',
  recall: 'Which is the right braille for this spelling?',
  application: '',
};
/** Quotes and Apostrophes: rulebook examples from ICEB 7.6, each a quote or an apostrophe to tell apart. */
const QUOTE_LABELS: Readonly<Record<SprintQuestionKind, string>> = {
  recognition: 'Which example is this?',
  recall: 'Which is the right braille for this example?',
  application: '',
};
/** Dates, Times and Fractions: rulebook examples from ICEB 6.6, 6.7 and 11.3. */
const NUMBER_LABELS: Readonly<Record<SprintQuestionKind, string>> = {
  recognition: 'Which example is this?',
  recall: 'Which is the right braille for this example?',
  application: '',
};
/** Degrees, Feet and Inches: rulebook examples from ICEB 3.11 and 3.15. */
const MEASURE_LABELS: Readonly<Record<SprintQuestionKind, string>> = {
  recognition: 'Which example is this?',
  recall: 'Which is the right braille for this example?',
  application: '',
};
/** The set's label in a sentence: lowercase, except that "Greek" is a proper adjective. */
const quizSubject = (set: SprintSet): string => (set === 'greek' ? SET_LABELS.greek : SET_LABELS[set].toLowerCase());
const isBridgeSet = (set: SprintSet | null): set is BridgeSet =>
  set === 'compounds' ||
  set === 'affixes' ||
  set === 'spelling' ||
  set === 'abbreviations' ||
  set === 'greek' ||
  set === 'measures' ||
  set === 'numbers' ||
  set === 'quotes';
function questionLabel(set: SprintSet, spec: SprintSpec): string {
  if (set === 'abbreviations') return ABBREVIATION_LABELS[spec.prompt.kind];
  if (set === 'spelling') return SPELLING_LABELS[spec.prompt.kind];
  if (set === 'greek') return GREEK_LABELS[spec.prompt.kind];
  if (set === 'measures') return MEASURE_LABELS[spec.prompt.kind];
  if (set === 'numbers') return NUMBER_LABELS[spec.prompt.kind];
  if (set === 'quotes') return QUOTE_LABELS[spec.prompt.kind];
  if (isBridgeSet(set)) return BRIDGE_LABELS[spec.prompt.kind];
  if (set === 'accents') return ACCENT_LABELS[spec.prompt.kind];
  if (set === 'symbols') return SYMBOL_LABELS[spec.prompt.kind];
  if (set === 'typeforms') return TYPEFORM_LABELS[spec.prompt.kind];
  if (set === 'standalone') return STANDALONE_LABELS[spec.prompt.kind];
  if (set !== 'review') return FOCUS_KIND_LABELS[set][spec.prompt.kind];
  const source = reviewSource(spec);
  if (source === 'preference') return PREFERENCE_LABEL;
  if (source === 'advanced') return KIND_LABELS[spec.prompt.kind];
  return FOCUS_KIND_LABELS[source][spec.prompt.kind];
}

/** Signs this many cells long (shortforms like "perceiving") get smaller cells and, on phones, one column. */
const LONG_SIGN = 4;
/** Whole words this many cells long (bridging words run to ten) get smaller cells still, to fit a phone. */
const WORD_CELLS = 7;
/** Two answers of this many cells do not fit side by side on a desktop card: one answer per row. */
const WIDE_CHOICE = 6;

const cellsOf = (x: { cell?: Cell; cells?: readonly Cell[] }): readonly Cell[] | null =>
  x.cells ?? (x.cell ? [x.cell] : null);

/* ── Main Component ────────────────────────────────────── */

interface ContractionSprintProps {
  /** Drill one family only (set by a lesson's practice section); hides the level picker. */
  focus?: SprintSet;
}

export default function BrailleContractionSprint({ focus: lessonFocus }: ContractionSprintProps = {}) {
  const { difficulty, setDifficulty, recordResult } = useGameProgress('contraction-sprint');
  const [chosenFocus, setChosenFocus] = useState<SprintSet | null>(null);
  const focus = lessonFocus ?? chosenFocus;

  const [phase, setPhase] = useState<Phase>('ready');
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [question, setQuestion] = useState<SprintQuestion | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [timeFlash, setTimeFlash] = useState<string | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [tip, setTip] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const visibleRef = useRef(true);
  const timerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const scoreRef = useRef(score);
  const recentIdsRef = useRef<string[]>([]);
  const level = difficulty as SprintDifficulty;

  scoreRef.current = score;

  // Visibility-scoped keyboard
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting;
      },
      { threshold: 0.3 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const nextQuestion = useCallback(() => {
    const q = focus ? nextSetQuestion(focus, recentIdsRef.current) : pickQuestion(level, recentIdsRef.current);

    // Track recent to prevent repeats
    recentIdsRef.current.push(q.spec.id);
    if (recentIdsRef.current.length > 3) recentIdsRef.current.shift();

    setQuestion(q);
    setFeedback(null);
    setSelectedIndex(null);
    setTimeFlash(null);
  }, [level, focus]);

  const startGame = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);

    const timeLimit = focus ? FOCUS_TIME_LIMIT : TIME_LIMITS[level];
    setPhase('playing');
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setTimeLeft(timeLimit);
    recentIdsRef.current = [];
    nextQuestion();

    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          setPhase('result');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }, [level, focus, nextQuestion]);

  // Cleanup timers
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  // Record result + clear feedback timeout on phase transition to result
  useEffect(() => {
    if (phase === 'result') {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      const s = scoreRef.current;
      const achievements = recordResult(s >= 5, s);
      pushAchievements(achievements);
      setTip(getRandomTip().fact);
    }
  }, [phase, recordResult]);

  const handleChoice = useCallback(
    (choiceIndex: number) => {
      if (phase !== 'playing' || !question || feedback) return;

      setSelectedIndex(choiceIndex);
      const isCorrect = isCorrectChoice(question.spec, question.choices[choiceIndex]);

      if (isCorrect) {
        setFeedback('correct');
        setScore((s) => s + 1);
        setStreak((s) => {
          const next = s + 1;
          setBestStreak((b) => Math.max(b, next));
          return next;
        });
        // +2s time bonus
        setTimeLeft((t) => t + 2);
        setTimeFlash('+2s');
        setFlashKey((k) => k + 1);
        flashTimerRef.current = setTimeout(() => setTimeFlash(null), 600);
        feedbackTimerRef.current = setTimeout(() => nextQuestion(), 300);
      } else {
        setFeedback('wrong');
        setStreak(0);
        // -3s time penalty
        setTimeLeft((t) => {
          const next = t - 3;
          if (next <= 0) {
            clearInterval(timerRef.current);
            // Delay phase transition slightly so user sees the wrong feedback
            setTimeout(() => setPhase('result'), 600);
            return 0;
          }
          return next;
        });
        setTimeFlash('-3s');
        setFlashKey((k) => k + 1);
        flashTimerRef.current = setTimeout(() => setTimeFlash(null), 800);
        feedbackTimerRef.current = setTimeout(() => nextQuestion(), 800);
      }
    },
    [phase, question, feedback, nextQuestion],
  );

  // Keyboard support (1-4)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!visibleRef.current) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const num = parseInt(e.key);
      if (num >= 1 && num <= 4) {
        handleChoice(num - 1);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleChoice]);

  // Timer bar percentage
  const timeLimit = focus ? FOCUS_TIME_LIMIT : TIME_LIMITS[level];
  const timerPct = Math.max(0, Math.min(100, (timeLeft / timeLimit) * 100));
  const timerLow = timeLeft <= 10;

  const promptCells = question ? cellsOf(question.spec.prompt) : null;

  function revealText(q: SprintQuestion): string {
    const answer = q.spec.answer;
    if (isBridgeSet(focus)) {
      // Say why: the word's rulebook note (the join, and the sign it stops or lets through).
      const word = q.spec.prompt.word?.word ?? answer.label;
      const b = BRIDGE_WORDS[focus].find((x) => x.word.word === word);
      // An abbreviation may end in its own period (“Inc.”): no second one.
      if (b) return `${word}${word.endsWith('.') ? '' : '.'} ${b.note}`;
    }
    if (q.spec.prompt.kind === 'recall') return `${q.spec.prompt.text} is ${answer.label}`;
    if (q.spec.prompt.kind === 'application') {
      const pieces = q.spec.prompt.word!.pieces.map((p) => p.print).join(' + ');
      return `${answer.label} (${pieces})`;
    }
    return answer.label;
  }

  function getChoiceClass(index: number): string {
    if (selectedIndex === null || !question) return '';
    if (index === question.correctIndex) return 'csprint-correct';
    if (index === selectedIndex && feedback === 'wrong') return 'csprint-wrong';
    return '';
  }

  return (
    <div className="csprint-container" ref={containerRef}>
      <div className={`csprint-header${chosenFocus ? ' csprint-set-on' : ''}`}>
        <span className="section-label">Grade 2</span>
        <h2>Contraction Sprint</h2>
        <p>{lessonFocus ? `Rapid-fire quiz: ${quizSubject(lessonFocus)}` : 'Rapid-fire contraction quiz'}</p>
        {!lessonFocus && (
          <>
            <DifficultySelector
              gameId="contraction-sprint"
              current={difficulty}
              onChange={(d) => {
                setChosenFocus(null);
                setDifficulty(d);
              }}
            />
            {phase !== 'playing' && (
              <div className="csprint-focus" role="group" aria-label="Or drill one set">
                <span className="csprint-focus-label">Or drill one set:</span>
                {SPRINT_SETS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    className={`difficulty-pill csprint-focus-btn${chosenFocus === f ? ' active' : ''}`}
                    aria-pressed={chosenFocus === f}
                    onClick={() => {
                      setChosenFocus(chosenFocus === f ? null : f);
                      setPhase('ready');
                    }}
                  >
                    {SET_LABELS[f]}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <div className="csprint-body">
        {phase === 'ready' && (
          <div className="csprint-ready">
            <p className="csprint-instructions">
              Identify braille contractions as fast as you can. Correct answers add time; wrong answers cost time. Keys
              1–4 to choose.
            </p>
            <button className="csprint-start-btn" onClick={startGame}>
              Start Sprint
            </button>
          </div>
        )}

        {phase === 'playing' && question && (
          <>
            {/* Timer bar */}
            <div className={`csprint-timer-bar${timerLow ? ' low' : ''}`}>
              <div
                className={`csprint-timer-fill${timerLow ? ' low' : ''}${timeFlash ? ' jumped' : ''}`}
                style={{ width: `${timerPct}%` }}
              />
            </div>

            {/* Status row: timer / score / streak */}
            <div className="csprint-status" aria-live="polite" aria-atomic="true">
              <span className={`csprint-timer${timerLow ? ' low' : ''}`}>{timeLeft}s</span>
              {timeFlash && (
                <span
                  key={flashKey}
                  className={`csprint-time-flash ${timeFlash.startsWith('+') ? 'bonus' : 'penalty'}`}
                >
                  {timeFlash}
                </span>
              )}
              <span className="csprint-score">Score: {score}</span>
              <span className="csprint-streak-inline">Streak: {streak}</span>
            </div>

            {/* Prompt */}
            <div className="csprint-prompt">
              <span className="csprint-question-label">
                {focus
                  ? questionLabel(focus, question.spec)
                  : question.spec.prompt.kind === 'recognition' && level === 'beginner'
                    ? BEGINNER_RECOGNITION
                    : KIND_LABELS[question.spec.prompt.kind]}
              </span>
              {question.spec.prompt.kind === 'recognition' && promptCells?.length === 1 ? (
                <BrailleCell
                  cell={promptCells[0]}
                  className="csprint-cell csprint-cell-large"
                  dotClassName="csprint-dot"
                  label="Contraction cell"
                />
              ) : question.spec.prompt.kind === 'recognition' && promptCells ? (
                <span
                  className={`csprint-cells${promptCells.length >= LONG_SIGN ? ' csprint-cells-long' : ''}${promptCells.length >= WORD_CELLS ? ' csprint-cells-word' : ''}`}
                  role="img"
                  aria-label={`${focus === 'typeforms' ? 'Indicator' : focus === 'symbols' ? 'Symbol' : focus === 'accents' ? 'Accent' : isBridgeSet(focus) ? 'Word' : 'Contraction'} cells, ${describeCells(promptCells)}`}
                >
                  {promptCells.map((c, j) => (
                    <BrailleCell
                      key={j}
                      cell={c}
                      className="csprint-cell csprint-cell-large"
                      dotClassName="csprint-dot"
                    />
                  ))}
                </span>
              ) : (
                <span className={`csprint-prompt-text${isBridgeSet(focus) ? ' csprint-prompt-text-as-printed' : ''}`}>
                  {question.spec.prompt.text}
                </span>
              )}
            </div>

            {/* 2×2 choices */}
            <div
              className={`csprint-choices${question.choices.some((c) => (cellsOf(c)?.length ?? 0) >= LONG_SIGN) ? ' csprint-choices-long' : ''}${question.choices.some((c) => (cellsOf(c)?.length ?? 0) >= WIDE_CHOICE) ? ' csprint-choices-wide' : ''}${question.choices.some((c) => (cellsOf(c)?.length ?? 0) >= WORD_CELLS) ? ' csprint-choices-word' : ''}`}
              role="group"
              aria-label="Answer choices"
            >
              {question.choices.map((choice, i) => (
                <button
                  key={`${choice.key}-${i}`}
                  className={`csprint-choice ${getChoiceClass(i)}`}
                  onClick={() => handleChoice(i)}
                  disabled={feedback !== null}
                  aria-label={`Choice ${i + 1}: ${choice.label}`}
                >
                  <span className="csprint-choice-number">{i + 1}</span>
                  {cellsOf(choice) ? (
                    <span className="csprint-cells">
                      {cellsOf(choice)!.map((c, j) => (
                        <BrailleCell
                          key={j}
                          cell={c}
                          className="csprint-cell csprint-cell-small"
                          dotClassName="csprint-dot"
                        />
                      ))}
                    </span>
                  ) : (
                    <span className="csprint-choice-label">{choice.label}</span>
                  )}
                </button>
              ))}
            </div>

            {/* Show correct answer on wrong */}
            {feedback === 'wrong' && question && (
              <div className="csprint-answer-reveal" aria-live="polite">
                Correct: <strong>{revealText(question)}</strong>
                {question.spec.prompt.word && (
                  <span
                    className="csprint-reveal-word"
                    role="img"
                    aria-label={`${question.spec.prompt.word.word} in contracted braille: ${describeCells(question.spec.prompt.word.cells)}`}
                  >
                    {' '}
                    {question.spec.prompt.word.cells.map((c, j) => (
                      <BrailleCell
                        key={j}
                        cell={c}
                        className="csprint-cell csprint-cell-small"
                        dotClassName="csprint-dot"
                      />
                    ))}
                  </span>
                )}
              </div>
            )}
          </>
        )}

        {phase === 'result' && (
          <div className="csprint-result" aria-live="polite">
            <div className="csprint-result-score">{score}</div>
            <div className="csprint-result-label">
              {score === 0 ? 'Keep practicing!' : score < 5 ? 'Good effort!' : score < 10 ? 'Great job!' : 'Amazing!'}
            </div>
            <div className="csprint-result-streaks">
              <div className="csprint-result-streak-item">
                <span className="csprint-result-streak-value">{bestStreak}</span>
                <span className="csprint-result-streak-label">Best Streak</span>
              </div>
            </div>
            {tip && <p className="csprint-tip">{tip}</p>}
            <button className="csprint-start-btn" onClick={startGame}>
              Play Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
