import type { Metadata } from 'next';
import { AlphabetGrid, CaptionedWords, EmptyCells, PackNav } from '@/components/ClassPack';
import { BRF_FILES, LARGE_PRINT } from '@/lib/class-pack';

/*
 * The sighted children's class sheet: one sheet of paper, printed on both sides (lib/class-pack.ts, LARGE_PRINT).
 * Front: the alphabet. Back: "Louis Braille" cell by cell, then ten empty cells for a name.
 */

export const metadata: Metadata = {
  title: 'World Braille Day Class Sheet, Large Print',
  description:
    'One sheet, two sides: the braille alphabet big enough to copy, and ten empty cells to write your name in braille.',
  alternates: { canonical: 'https://teachbraille.org/world-braille-day/class-pack/sheet' },
};

export default function ClassSheetPage() {
  return (
    <div className="cp-page cp-page--sheet">
      <PackNav here="sheet" />
      <p className="cp-noprint cp-howto">
        One sheet of paper: print both sides. Braille readers get their sheet from a BRF file instead: the{' '}
        <a href={`/class-pack/${BRF_FILES.uncontracted.filename}`}>grade 1 file</a> or the{' '}
        <a href={`/class-pack/${BRF_FILES.contracted.filename}`}>grade 2 file</a>.
      </p>
      <article className="cp-sheet cp-onesheet" aria-labelledby="cp-sheet-title">
        <section className="cp-side cp-side--front" aria-labelledby="cp-sheet-title">
          <h1 id="cp-sheet-title" className="cp-print">
            {LARGE_PRINT.title}
          </h1>
          <p className="cp-subtitle">{LARGE_PRINT.subtitle}</p>
          <AlphabetGrid />
        </section>
        <section className="cp-side cp-side--back" aria-labelledby="cp-back-title">
          <h2 id="cp-back-title" className="cp-print">
            {LARGE_PRINT.backTitle}
          </h2>
          <CaptionedWords print={LARGE_PRINT.backTitle} />
          <p className="cp-text">{LARGE_PRINT.capitalNote}</p>
          <h2 className="cp-print">{LARGE_PRINT.writeTitle}</h2>
          <p className="cp-text">{LARGE_PRINT.writeHowTo}</p>
          <EmptyCells count={LARGE_PRINT.writeCells} />
          <p className="cp-sheet-foot">Uncontracted braille, every letter spelled out. TeachBraille.org</p>
        </section>
      </article>
    </div>
  );
}
