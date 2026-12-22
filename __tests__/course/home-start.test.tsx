/**
 * The home page's "Start the free course" opened the lesson list, one more page before any dots; half of those
 * who open a lesson never finish one (docs/reviews/2026-11-18-learner-dropoff.md), so the first steps count most.
 * It now opens lesson 1 for a newcomer and the right lesson for a returning learner, using the same rule as the
 * course page's button (lib/course-start.ts).
 */
import { act, render, screen } from '@testing-library/react';
import HubPage from '@/app/page';
import StartCourseLink from '@/components/course/StartCourseLink';
import { ALL_LESSONS } from '@/lib/course-curriculum';
import { courseStart } from '@/lib/course-start';
import { clearProgress, markLessonComplete, setLastLesson } from '@/lib/progress-storage';

const done =
  (...slugs: string[]) =>
  (s: string) =>
    slugs.includes(s);
const L = ALL_LESSONS;

describe('courseStart', () => {
  test('a newcomer starts at lesson 1', () => {
    expect(courseStart(L, '', done())).toMatchObject({ href: `/learn/${L[0].slug}`, kind: 'start' });
  });
  test('a learner part way resumes at the lesson they last opened', () => {
    expect(courseStart(L, L[3].slug, done(L[0].slug))).toMatchObject({ href: `/learn/${L[3].slug}`, kind: 'resume' });
  });
  test('after finishing the last lesson opened, it goes to the next unfinished one, wrapping round', () => {
    expect(courseStart(L, L[1].slug, done(L[0].slug, L[1].slug)).href).toBe(`/learn/${L[2].slug}`);
    const last = L[L.length - 1].slug;
    expect(courseStart(L, last, done(L[0].slug, last)).href).toBe(`/learn/${L[1].slug}`);
  });
  test('an unknown last lesson (renamed since) starts at lesson 1', () => {
    expect(courseStart(L, 'no-such-lesson', done()).kind).toBe('start');
  });
  test('with every lesson done, it reviews from lesson 1', () => {
    const all = L.map((l) => l.slug);
    expect(courseStart(L, all[5], done(...all))).toMatchObject({ href: `/learn/${L[0].slug}`, kind: 'review' });
  });
});

describe('the home page button', () => {
  beforeEach(() => clearProgress());
  const lessons = L.map(({ slug, title }) => ({ slug, title }));

  test('opens lesson 1 for a newcomer, from the home page hero', () => {
    render(<HubPage />);
    const link = screen.getByRole('link', { name: 'Start the free course' });
    expect(link.getAttribute('href')).toBe(`/learn/${L[0].slug}`);
    expect(link.closest('.hub-hero-actions')).not.toBeNull();
  });

  test('opens the lesson a returning learner is on, and says Resume', async () => {
    markLessonComplete(L[0].slug, 100);
    setLastLesson(L[2].slug);
    await act(async () => {
      render(<StartCourseLink lessons={lessons} />);
    });
    const link = screen.getByRole('link', { name: 'Resume the free course' });
    expect(link.getAttribute('href')).toBe(`/learn/${L[2].slug}`);
  });

  test('says Start, not Resume, once the whole course is done', async () => {
    for (const l of L) markLessonComplete(l.slug, 100);
    setLastLesson(L[4].slug);
    await act(async () => {
      render(<StartCourseLink lessons={lessons} />);
    });
    expect(screen.getByRole('link', { name: 'Start the free course' }).getAttribute('href')).toBe(
      `/learn/${L[0].slug}`,
    );
  });
});
