/**
 * Wrap-up is the one lesson with nothing to write. It kept 25% of those who opened it
 * (docs/reviews/2026-11-18-learner-dropoff.md): its practice told them to "finish writing the characters
 * above" (there are none) and stayed locked, with the finish button below the lock. Now the button comes
 * first and practice is open, and the intro names what the course now teaches.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import LessonRunner from '@/components/course/LessonRunner';
import { ALL_LESSONS, getAdjacentLessons, getLessonBySlug } from '@/lib/course-curriculum';
import { clearProgress } from '@/lib/progress-storage';

jest.mock('next/dynamic', () => () => {
  const Stub = () => <div data-testid="practice-game" />;
  return Stub;
});

function renderLesson(slug: string) {
  const lesson = getLessonBySlug(slug)!;
  const { prev, next } = getAdjacentLessons(slug);
  return render(<LessonRunner lesson={lesson} prev={prev} next={next} />);
}

beforeEach(() => clearProgress());

test('only the wrap-up has nothing to write', () => {
  expect(ALL_LESSONS.filter((l) => l.chars.length === 0).map((l) => l.slug)).toEqual(['wrap-up']);
});

test('the wrap-up never asks for a drill it does not have, and its practice is open', () => {
  const { container } = renderLesson('wrap-up');
  const text = container.textContent!;
  expect(text).not.toMatch(/Finish writing the characters|unlock practice/);
  expect(container.querySelector('.lesson-practice-locked')).toBeNull();
  expect(screen.getByTestId('practice-game')).toBeTruthy();
});

test('the finish button comes before practice, and finishing it still records the lesson', () => {
  const { container } = renderLesson('wrap-up');
  const button = screen.getByRole('button', { name: 'Mark this lesson complete' });
  const practice = container.querySelector('.lesson-practice')!;
  expect(button.compareDocumentPosition(practice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  fireEvent.click(button);
  expect(screen.getByRole('status').textContent).toContain('Lesson complete.');
});

test('a lesson with a drill still keeps practice locked until the drill is done', () => {
  const { container } = renderLesson('lower-groupsigns');
  expect(container.querySelector('.lesson-practice-locked')).not.toBeNull();
  expect(screen.queryByTestId('practice-game')).toBeNull();
});

test('the wrap-up intro names lessons the course has, and no em dash', () => {
  const intro = getLessonBySlug('wrap-up')!.intro.join(' ');
  expect(intro).not.toContain('most common contractions');
  const slugs = ALL_LESSONS.map((l) => l.slug);
  const named: Record<string, string> = {
    shortforms: 'shortforms',
    'compound words': 'compound-words',
    prefixes: 'prefixes-and-suffixes',
    'spelled words': 'spelling-it-out',
    abbreviations: 'abbreviations',
    'bold and italic': 'italic-bold-underline',
    symbols: 'symbols',
    'accented letters': 'accented-letters',
    capitals: 'capitals',
    numbers: 'numbers',
    punctuation: 'punctuation',
  };
  for (const [words, slug] of Object.entries(named)) {
    expect(intro).toContain(words);
    expect(slugs).toContain(slug);
  }
  expect(intro).toContain(getLessonBySlug('wrap-up')!.practiceGameLabel!);
  expect(intro).not.toContain('\u2014');
});
