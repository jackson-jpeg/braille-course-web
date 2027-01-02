import type { Metadata } from 'next';
import Link from 'next/link';
import BeACell from '@/components/BeACell';
import BrailleCell from '@/components/BrailleCell';
import { AlphabetGrid } from '@/components/ClassPack';
import Footer from '@/components/Footer';
import PrintPageButton from '@/components/PrintPageButton';
import { BY_EAR, CELL_ROUNDS, CELL_STEPS } from '@/lib/be-a-cell';

/*
 * "Be a braille cell": five minutes for a class, from one phone or one printed page (the lead's brief, 2026-12-31).
 * The home page points here from January 4 to 10. Printed, the caller's screen is left out and the rest is one sheet.
 * Branch only until Delaney says yes.
 */

export const metadata: Metadata = {
  title: 'Be a Braille Cell: a Five Minute World Braille Day Activity',
  description:
    'A free five minute World Braille Day activity for a class: six children become the six dots of a braille cell and spell a name. Use one phone or print one page. No account needed.',
  alternates: { canonical: 'https://teachbraille.org/world-braille-day/five-minutes' },
};

export default function FiveMinutesPage() {
  return (
    <>
      <div className="cp-page bc-page">
        <nav className="cp-nav cp-noprint" aria-label="World Braille Day">
          <ul>
            <li>
              <Link href="/world-braille-day">World Braille Day</Link>
            </li>
            <li>
              <span aria-current="page">Five minutes</span>
            </li>
            <li>
              <Link href="/world-braille-day/class-pack">Class pack</Link>
            </li>
          </ul>
        </nav>
        <article className="cp-sheet" aria-labelledby="bc-title">
          <h1 id="bc-title" className="cp-print">
            Be a braille cell
          </h1>
          <p className="cp-subtitle">World Braille Day, January 4. Five minutes, six chairs.</p>
          <p className="wbd-byline">From Delaney Costello, Teacher of the Visually Impaired</p>

          <div className="bc-how">
            <figure className="bc-map">
              <figcaption>Front: the board</figcaption>
              <BrailleCell
                cell={[]}
                className="bc-cell bc-cell--map"
                dotClassName="bc-seat"
                showNumbers
                label="The six seats, two columns of three, numbered like the dots of a braille cell"
              />
              <p>The class sits here</p>
            </figure>
            <ol className="cp-list">
              {CELL_STEPS.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
          <p className="cp-text">{BY_EAR}</p>

          <BeACell />

          <div className="cp-noprint">
            <h2 className="cp-print">On paper</h2>
            <p className="cp-text">
              No phone? Print this page: one sheet, with the steps, the five letters and the alphabet. One copy is
              enough for the caller. Braille readers can use the alphabet on the{' '}
              <Link href="/world-braille-day/class-pack">class pack’s braille sheet</Link>.
            </p>
            <PrintPageButton>Print the page</PrintPageButton>
          </div>

          <h2 className="cp-print bc-h2">The five letters</h2>
          <ol className="bc-rounds">
            {CELL_ROUNDS.map((r, i) => (
              <li key={r.letter}>
                <BrailleCell
                  cell={r.cell}
                  className="bc-cell bc-cell--small"
                  dotClassName="bc-seat"
                  showNumbers
                  label={`Letter ${i + 1}, hands up`}
                />
                <span className="bc-round-seats">{r.seats}</span>
                <span className="bc-line" aria-hidden="true" />
              </li>
            ))}
          </ol>

          <h2 className="cp-print bc-h2">The braille alphabet</h2>
          <AlphabetGrid />
          <p className="cp-sheet-foot">
            Uncontracted braille, every letter spelled out. TeachBraille.org/world-braille-day/five-minutes
          </p>
        </article>
      </div>
      <Footer />
    </>
  );
}
