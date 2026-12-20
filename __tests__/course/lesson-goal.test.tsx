/**
 * The line under each lesson title (drop-off review 2026-11-18, idea 1): it says what finishing takes,
 * in the drill's own words, and links to the writer. The wrap-up, with nothing to write, has no line.
 * No em dash in the copy.
 */
import { render } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { ALL_LESSONS, getAdjacentLessons } from '@/lib/course-curriculum';
import { lessonGoal, WRITER_ANCHOR } from '@/lib/lesson-goal';
import { clearProgress } from '@/lib/progress-storage';

jest.mock('next/dynamic', () => () => {
  const Stub = () => null;
  return Stub;
});

beforeEach(() => clearProgress());

test('lesson 1 asks for its three characters', () => {
  expect(ALL_LESSONS[0].chars).toHaveLength(3);
  expect(lessonGoal(ALL_LESSONS[0])).toBe('To finish this lesson, write 3 characters in the braille writer.');
});

test('every lesson with a drill has a goal line that counts its drill; the wrap-up has none', () => {
  for (const lesson of ALL_LESSONS) {
    const goal = lessonGoal(lesson);
    if (lesson.chars.length === 0) {
      expect(goal).toBeNull();
      continue;
    }
    expect(goal).toContain(`write ${lesson.chars.length} character`);
    expect(goal).not.toMatch(/—/);
  }
  expect(lessonGoal({ ...ALL_LESSONS[0], chars: ALL_LESSONS[0].chars.slice(0, 1) })).toBe(
    'To finish this lesson, write 1 character in the braille writer.',
  );
});

test('the writer the line links to carries the anchor id', () => {
  const lesson = ALL_LESSONS[0];
  const { prev, next } = getAdjacentLessons(lesson.slug);
  const { container } = render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
  const writer = container.querySelector(`#${WRITER_ANCHOR}`);
  expect(writer).not.toBeNull();
  expect(writer!.querySelector('#lesson-drill-heading')!.textContent).toBe('Write It Yourself');
});

test('lesson 1, and only lesson 1, points brand-new learners to the practice path', async () => {
  const { default: LessonPage } = await import('@/app/learn/[lesson]/page');
  const lineIn = async (slug: string) => {
    const { container, unmount } = render(await LessonPage({ params: Promise.resolve({ lesson: slug }) }));
    const link = container.querySelector('.lesson-hero-goal a[href="/practice"]');
    const text = link?.parentElement?.textContent ?? null;
    unmount();
    return text;
  };
  expect(await lineIn(ALL_LESSONS[0].slug)).toBe(
    'New to the six dots? Warm up with Meet the Six, a guided letter practice.',
  );
  expect(await lineIn(ALL_LESSONS[1].slug)).toBeNull();
});
