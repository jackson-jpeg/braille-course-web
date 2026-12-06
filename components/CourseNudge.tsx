'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { loadProgress, PROGRESS_EVENT } from '@/lib/progress-storage';
import { LESSON_ONE, shouldShowCourseNudge } from '@/lib/course-nudge';

/** One line under the /games header, after a few rounds, pointing to lesson 1 of the free course. */
export default function CourseNudge() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const check = () => setShow(shouldShowCourseNudge(loadProgress()));
    check();
    window.addEventListener(PROGRESS_EVENT, check);
    return () => window.removeEventListener(PROGRESS_EVENT, check);
  }, []);

  return (
    <div role="status" className="course-nudge-wrap">
      {show && (
        <p className="course-nudge">
          Enjoying the games? Learn the letters step by step in the free course.{' '}
          <Link href={`/learn/${LESSON_ONE.slug}`}>Start lesson 1: {LESSON_ONE.title}</Link>
        </p>
      )}
    </div>
  );
}
