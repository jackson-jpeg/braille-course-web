import type { Metadata } from 'next';
import { PackNav } from '@/components/ClassPack';
import {
  ANSWERS,
  DATE_READ,
  EXPERT,
  NEVER,
  PRINTED_SOURCES,
  SOURCES,
  SUB_INTRO,
  SUB_STEPS,
  type SourceId,
} from '@/lib/substitute-lesson';

/*
 * The class pack's substitute lesson: thirty minutes a teacher with ten minutes' notice and no braille
 * knowledge can give on World Braille Day (the lead's brief, 2026-12-25). Two pages in large print.
 * Everything on it is in lib/substitute-lesson.ts. Branch only until Jackson's tap; credited to Delaney.
 */

export const metadata: Metadata = {
  title: 'World Braille Day: a Lesson for a Substitute Teacher',
  description:
    'A free thirty minute World Braille Day lesson any teacher can give with no braille knowledge: what to say, minute by minute, true answers to the questions children ask, and what never to do.',
  alternates: { canonical: 'https://teachbraille.org/world-braille-day/class-pack/substitute' },
};

function Cite({ ids }: { ids: readonly SourceId[] }) {
  if (ids.length === 0) return null;
  return (
    <span className="cp-cite cp-noprint">
      {' ('}
      {ids.map((id, i) => (
        <span key={id}>
          {i > 0 ? '; ' : ''}
          <a href={`#src-${id}`}>{SOURCES[id].who.split(',')[0]}</a>
        </span>
      ))}
      {')'}
    </span>
  );
}

export default function SubstituteLessonPage() {
  const cited = [
    ...new Set<SourceId>([
      'musee',
      'afb-braille',
      ...ANSWERS.flatMap((a) => a.sources),
      ...NEVER.flatMap((n) => n.sources),
    ]),
  ];
  return (
    <div className="cp-page cp-page--sub">
      <PackNav here="substitute" />
      <article className="cp-sheet cp-sub" aria-labelledby="sub-title">
        <h1 id="sub-title" className="cp-print">
          World Braille Day: a lesson for a substitute teacher
        </h1>
        <p className="cp-text">{SUB_INTRO}</p>
        <p className="wbd-byline">From Delaney Costello, Teacher of the Visually Impaired</p>

        <h2 className="cp-print">{EXPERT.heading}</h2>
        {EXPERT.lines.map((l) => (
          <p key={l} className="cp-text">
            {l}
          </p>
        ))}

        <h2 className="cp-print">The lesson</h2>
        {SUB_STEPS.map((s, i) => (
          <section key={s.title} className="cp-step" aria-labelledby={`sub-step-${i + 1}`}>
            <h3 id={`sub-step-${i + 1}`}>
              {s.minutes}: {s.title}
            </h3>
            <ul className="cp-list">
              {s.say.map((line) => (
                <li key={line} className="cp-say">
                  <strong>Say:</strong> {line}
                </li>
              ))}
              {s.do.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}

        <h2 className="cp-print">Questions children ask</h2>
        <dl className="cp-qa">
          {ANSWERS.map((a) => (
            <div key={a.question}>
              <dt>{a.question}</dt>
              <dd>
                {a.answer}
                <Cite ids={a.sources} />
              </dd>
            </div>
          ))}
        </dl>

        <h2 className="cp-print">Never</h2>
        {NEVER.map((n) => (
          <p key={n.rule} className="cp-text">
            <strong>{n.rule}</strong>
            {n.why ? ` ${n.why}` : ''}
            <Cite ids={n.sources} />
          </p>
        ))}

        <h2 className="cp-print">Sources, read {DATE_READ}</h2>
        <p className="cp-text">
          <span className="cp-printonly">{PRINTED_SOURCES}</span>
          <span className="cp-noprint">
            Every answer is in our own words, from what blind writers and these organisations say.
          </span>
        </p>
        <ul className="cp-list cp-sources cp-noprint">
          {cited.map((id) => {
            const s = SOURCES[id];
            return (
              <li key={id} id={`src-${id}`}>
                {s.who}, “{s.title}”{s.dated ? `, ${s.dated}` : ''}: <a href={s.url}>{s.url}</a>
              </li>
            );
          })}
        </ul>
      </article>
    </div>
  );
}
