import type { Metadata } from 'next';
import { PackNav, SheetLine } from '@/components/ClassPack';
import { BRF_FILES, SHEET } from '@/lib/class-pack';

/* The class sheet in large print. The same lines, in the same order, are the BRF file (lib/class-pack.ts). */

export const metadata: Metadata = {
  title: 'World Braille Day Class Sheet, Large Print',
  description: 'The World Braille Day class sheet in large print with the braille alphabet, to print for a class.',
  alternates: { canonical: 'https://teachbraille.org/world-braille-day/class-pack/sheet' },
};

export default function ClassSheetPage() {
  return (
    <div className="cp-page cp-page--sheet">
      <PackNav here="sheet" />
      <p className="cp-noprint cp-howto">
        Print this page in color or black and white; it fits on two sheets of letter paper. Braille readers get the same
        sheet from a BRF file: the <a href={`/class-pack/${BRF_FILES.uncontracted.filename}`}>grade 1 file</a> or the{' '}
        <a href={`/class-pack/${BRF_FILES.contracted.filename}`}>grade 2 file</a>.
      </p>
      <article className="cp-sheet" aria-label="Class sheet">
        {SHEET.map((block, i) => (
          <SheetLine key={i} block={block} />
        ))}
        <p className="cp-sheet-foot">Uncontracted braille, every letter spelled out. TeachBraille.org</p>
      </article>
    </div>
  );
}
