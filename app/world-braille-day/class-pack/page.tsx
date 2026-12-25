import type { Metadata } from 'next';
import Link from 'next/link';
import { PackNav } from '@/components/ClassPack';
import {
  BRF_CELLS_PER_LINE,
  BRF_FILES,
  BRF_LINES_PER_PAGE,
  CLASS_SIZE,
  MATERIALS,
  PRINT_LIST,
  TEACHER_STEPS,
  WHICH_FILE,
} from '@/lib/class-pack';

/*
 * The class pack's teacher page: one twenty minute World Braille Day lesson for sighted and blind
 * children in the same room (the lead's brief, 2026-12-25). Everything it names is built in lib/class-pack.ts.
 * Branch only until Jackson's tap; credited to Delaney like the World Braille Day page.
 */

export const metadata: Metadata = {
  title: 'World Braille Day Class Pack: a Twenty Minute Lesson',
  description:
    'A free twenty minute World Braille Day lesson for sighted and blind children together: a one-sheet large print alphabet, grade 1 and grade 2 BRF files to emboss, an egg carton braille sheet and what to say.',
  alternates: { canonical: 'https://teachbraille.org/world-braille-day/class-pack' },
};

export default function ClassPackPage() {
  return (
    <div className="cp-page cp-page--teacher">
      <PackNav here="teacher" />
      <article className="cp-sheet" aria-labelledby="cp-title">
        <h1 id="cp-title" className="cp-print">
          World Braille Day class pack
        </h1>
        <p className="cp-text">
          A twenty minute lesson for January 4, for sighted children and braille readers together. Every child makes
          braille with their own hands, and every child reads it.
        </p>
        <p className="wbd-byline">From Delaney Costello, Teacher of the Visually Impaired</p>

        <h2 className="cp-print">Print for a class of {CLASS_SIZE}</h2>
        <ul className="cp-list">
          {PRINT_LIST.map((p) => (
            <li key={p.what}>
              {p.what} ({p.sides} sides): {p.copies}.
            </li>
          ))}
          <li>
            Braille readers: emboss one page each from a BRF file ({BRF_CELLS_PER_LINE} cells by {BRF_LINES_PER_PAGE}{' '}
            lines). {WHICH_FILE}
          </li>
        </ul>
        <h2 className="cp-print">You also need</h2>
        <ul className="cp-list">
          {MATERIALS.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>

        <h2 className="cp-print">The lesson</h2>
        {TEACHER_STEPS.map((s, i) => (
          <section key={s.title} className="cp-step" aria-labelledby={`cp-step-${i + 1}`}>
            <h3 id={`cp-step-${i + 1}`}>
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

        <h2 className="cp-print">No embosser?</h2>
        <p className="cp-text">
          Use the egg carton sheet for everyone: the egg carton is the braille sheet, and each child feels the letters
          they make.
        </p>

        <h2 className="cp-print cp-noprint">The pack</h2>
        <ul className="cp-list cp-noprint">
          <li>
            <Link href="/world-braille-day/class-pack/sheet">The class sheet in large print</Link>, to print
          </li>
          <li>
            <a href={`/class-pack/${BRF_FILES.uncontracted.filename}`} download>
              The class sheet in braille, {BRF_FILES.uncontracted.label} for an embosser
            </a>
          </li>
          <li>
            <a href={`/class-pack/${BRF_FILES.contracted.filename}`} download>
              The class sheet in braille, {BRF_FILES.contracted.label} for an embosser
            </a>
          </li>
          <li>
            <Link href="/world-braille-day/class-pack/egg-carton">The egg carton sheet</Link>, to print
          </li>
          <li>
            <Link href="/world-braille-day/class-pack/substitute">A thirty minute lesson for a substitute teacher</Link>
            , no braille needed
          </li>
          <li>
            <Link href="/world-braille-day">Write your names in braille</Link> on the World Braille Day page
          </li>
        </ul>
      </article>
    </div>
  );
}
