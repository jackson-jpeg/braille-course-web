/**
 * The line under each lesson title that says what finishing the lesson takes (learner drop-off review,
 * 2026-11-18, idea 1: only 62% of those who open lesson 1 finish it, and the writer that finishes it sits
 * below the whole Learn section). The wording matches the drill's own counter ("Character 1 of 3").
 */
import type { Lesson } from './course-curriculum';

/** Id of the drill section the line links to. */
export const WRITER_ANCHOR = 'write-it';

/** The goal line for a lesson with a drill, or null for a lesson with nothing to write. */
export function lessonGoal(lesson: Lesson): string | null {
  const n = lesson.chars.length;
  if (n === 0) return null;
  return `To finish this lesson, write ${n === 1 ? '1 character' : `${n} characters`} in the braille writer.`;
}
