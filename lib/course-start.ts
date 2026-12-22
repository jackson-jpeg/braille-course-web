/**
 * The one place that decides where "start" or "resume" goes, shared by the course page and the home page.
 * It takes the lessons in order rather than importing the curriculum, so the home page can pass just slugs and
 * titles and keep the braille data out of its bundle.
 */
export interface StartLesson {
  slug: string;
  title: string;
}

export interface CourseStart {
  /** Where the next step in the course is. */
  href: string;
  /** The lesson that link opens. */
  lesson: StartLesson;
  /** 'start' for a newcomer, 'resume' for someone part way, 'review' once every lesson is done. */
  kind: 'start' | 'resume' | 'review';
}

/**
 * Resume at the last lesson opened, or, once that one is finished, at the first unfinished lesson after it
 * (wrapping to the start), so Resume never reopens a done lesson.
 */
export function courseStart(
  lessons: readonly StartLesson[],
  lastLessonSlug: string,
  isComplete: (slug: string) => boolean,
): CourseStart {
  const first = lessons[0];
  if (lessons.length > 0 && lessons.every((l) => isComplete(l.slug)))
    return { href: `/learn/${first.slug}`, lesson: first, kind: 'review' };
  const lastIndex = lastLessonSlug ? lessons.findIndex((l) => l.slug === lastLessonSlug) : -1;
  const resume =
    lastIndex === -1
      ? undefined
      : lessons.map((_, i) => lessons[(lastIndex + i) % lessons.length]).find((l) => !isComplete(l.slug));
  const lesson = resume ?? first;
  return { href: `/learn/${lesson.slug}`, lesson, kind: resume ? 'resume' : 'start' };
}
