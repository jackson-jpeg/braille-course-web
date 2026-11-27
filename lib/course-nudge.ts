/**
 * The one line on /games that points to lesson 1 (learner drop-off review, 2026-11-18, idea 3).
 * Shown once a visitor has played a few rounds and has not opened a lesson yet.
 */
import type { ProgressData } from './progress-types';

/** Rounds played before the line shows. */
export const NUDGE_ROUNDS = 3;

/** Lesson 1 of the free course. */
export const LESSON_ONE = { slug: 'the-braille-cell', title: 'The Braille Cell' } as const;

export function shouldShowCourseNudge(progress: ProgressData): boolean {
  const played = Object.values(progress.games).reduce((sum, s) => sum + (s?.gamesPlayed || 0), 0);
  const course = progress.course;
  const startedCourse = Boolean(course?.lastLessonSlug) || (course?.completedLessons.length ?? 0) > 0;
  return played >= NUDGE_ROUNDS && !startedCourse;
}
