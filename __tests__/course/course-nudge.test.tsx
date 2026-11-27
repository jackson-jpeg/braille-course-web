/**
 * The one line on /games pointing to lesson 1 (drop-off review 2026-11-18, idea 3): it shows after
 * NUDGE_ROUNDS rounds, only to visitors who have not opened a lesson, and appears within the same
 * visit when a round is saved. No em dash in the copy.
 */
import { act, render } from '@testing-library/react';
import CourseNudge from '@/components/CourseNudge';
import { NUDGE_ROUNDS, LESSON_ONE, shouldShowCourseNudge } from '@/lib/course-nudge';
import { ALL_LESSONS } from '@/lib/course-curriculum';
import {
  clearProgress,
  loadProgress,
  markLessonComplete,
  recordGameResult,
  setLastLesson,
} from '@/lib/progress-storage';

function play(rounds: number) {
  for (let i = 0; i < rounds; i++) recordGameResult('wordgame', true, 10);
}

beforeEach(() => clearProgress());

test('lesson 1 is the first lesson of the course', () => {
  expect(ALL_LESSONS[0].slug).toBe(LESSON_ONE.slug);
  expect(ALL_LESSONS[0].title).toBe(LESSON_ONE.title);
});

test('the rule: a few rounds played and no lesson opened', () => {
  expect(shouldShowCourseNudge(loadProgress())).toBe(false);
  play(NUDGE_ROUNDS - 1);
  expect(shouldShowCourseNudge(loadProgress())).toBe(false);
  play(1);
  expect(shouldShowCourseNudge(loadProgress())).toBe(true);
  setLastLesson(LESSON_ONE.slug);
  expect(shouldShowCourseNudge(loadProgress())).toBe(false);
});

test('a learner who finished a lesson never sees it', () => {
  play(NUDGE_ROUNDS + 2);
  markLessonComplete('letters-a-j', 100);
  expect(shouldShowCourseNudge(loadProgress())).toBe(false);
});

test('the line appears in the same visit once the third round is saved, linked to lesson 1', () => {
  play(NUDGE_ROUNDS - 1);
  const { container } = render(<CourseNudge />);
  expect(container.querySelector('.course-nudge')).toBeNull();

  act(() => play(1));

  const line = container.querySelector('.course-nudge')!;
  expect(line.textContent!.replace(/\s+/g, ' ').trim()).toBe(
    'Enjoying the games? Learn the letters step by step in the free course. Start lesson 1: The Braille Cell',
  );
  expect(line.textContent).not.toMatch(/—/);
  expect(line.querySelector('a')!.getAttribute('href')).toBe('/learn/the-braille-cell');
  expect(line.closest('[role="status"]')).not.toBeNull();
});
