'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getCourseProgress } from '@/lib/progress-storage';
import { type StartLesson, courseStart } from '@/lib/course-start';

/**
 * The home page's course button. It opens the first lesson (or the lesson a returning learner is on) instead of
 * the lesson list, so a newcomer is one tap from the dots. Until saved progress is read it points at the first
 * lesson, which is right for every newcomer. It reads progress storage directly, not useCourseProgress, so the
 * curriculum's braille data stays out of the home page bundle.
 */
export default function StartCourseLink({ lessons, className }: { lessons: StartLesson[]; className?: string }) {
  const [progress, setProgress] = useState<{ last: string; done: string[] }>({ last: '', done: [] });
  useEffect(() => {
    const { lastLessonSlug, completedSlugs } = getCourseProgress();
    setProgress({ last: lastLessonSlug, done: completedSlugs });
  }, []);
  const next = courseStart(lessons, progress.last, (slug) => progress.done.includes(slug));
  return (
    <Link href={next.href} className={className}>
      {next.kind === 'resume' ? 'Resume the free course' : 'Start the free course'}
    </Link>
  );
}
