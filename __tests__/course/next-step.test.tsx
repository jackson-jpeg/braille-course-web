/**
 * The next step at the end of a lesson (learner drop-off review, docs/reviews/2026-11-18-learner-dropoff.md,
 * idea 2: 80 of 129 finishers stopped within lessons 1 to 3). Every finished lesson but the last names the
 * next lesson, says how much it asks, and offers one button to start it. No em dash in the copy.
 */
import { render, screen } from '@testing-library/react';
import LessonRunner, { nextLessonSize } from '@/components/course/LessonRunner';
import { ALL_LESSONS, getAdjacentLessons } from '@/lib/course-curriculum';
import { clearProgress, markLessonComplete } from '@/lib/progress-storage';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

function renderLesson(index: number) {
  const lesson = ALL_LESSONS[index];
  const { prev, next } = getAdjacentLessons(lesson.slug);
  return { next, ...render(<LessonRunner lesson={lesson} prev={prev} next={next} />) };
}

beforeEach(() => clearProgress());

test('the size line counts what the next lesson asks the learner to write', () => {
  const withChars = ALL_LESSONS.find((l) => l.chars.length > 1)!;
  expect(nextLessonSize(withChars)).toBe(`${withChars.chars.length} things to write.`);
  expect(nextLessonSize({ ...withChars, chars: withChars.chars.slice(0, 1) })).toBe('1 thing to write.');
  expect(nextLessonSize({ ...withChars, chars: [] })).toBe('A short read, nothing to write.');
});

test('every finished lesson but the last names the next lesson and offers a button to start it', () => {
  for (let i = 0; i < ALL_LESSONS.length - 1; i++) {
    markLessonComplete(ALL_LESSONS[i].slug, 100);
    const { container, next, unmount } = renderLesson(i);
    expect(next).not.toBeNull();

    const status = container.querySelector('.lesson-complete')!;
    const line = status.querySelector('.lesson-next-line')!;
    expect(line.textContent!.replace(/\s+/g, ' ').trim()).toBe(`Next: ${next!.title}. ${nextLessonSize(next!)}`);

    const button = status.querySelector('a.lesson-next-button')!;
    expect(button.textContent).toBe('Start the next lesson\u00a0→');
    expect(button.getAttribute('href')).toBe(`/learn/${next!.slug}`);
    expect(status.textContent).not.toMatch(/—/);
    unmount();
  }
});

test('a drill lesson shows no next-lesson button before its drill is done', () => {
  const i = ALL_LESSONS.findIndex((l) => l.chars.length > 0);
  const { container } = renderLesson(i);
  expect(container.querySelector('.lesson-next-button')).toBeNull();
});
test('the last lesson has no next-lesson button', () => {
  const last = ALL_LESSONS.length - 1;
  markLessonComplete(ALL_LESSONS[last].slug, 100);
  const { container } = renderLesson(last);
  expect(screen.getByText('Lesson complete.')).toBeTruthy();
  expect(container.querySelector('.lesson-next-button')).toBeNull();
});
