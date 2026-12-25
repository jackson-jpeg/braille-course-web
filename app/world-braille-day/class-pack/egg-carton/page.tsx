import type { Metadata } from 'next';
import { EggCarton, PackNav } from '@/components/ClassPack';
import { CAPITAL_CUPS, CUPS, EGG_CARTON_LETTERS, EGG_CARTON_WORD } from '@/lib/class-pack';

/* Braille with six pebbles in a six-cup egg carton, for a room with no embosser (lib/class-pack.ts). */

export const metadata: Metadata = {
  title: 'World Braille Day Egg Carton Braille Sheet',
  description:
    'Make every letter of the braille alphabet with six pebbles in an egg carton. A World Braille Day sheet for a class with no embosser.',
  alternates: { canonical: 'https://teachbraille.org/world-braille-day/class-pack/egg-carton' },
};

export default function EggCartonPage() {
  const word = EGG_CARTON_WORD.split('').map((l) => EGG_CARTON_LETTERS.find((e) => e.letter === l)!);
  return (
    <div className="cp-page cp-page--egg">
      <PackNav here="egg-carton" />
      <article className="cp-sheet" aria-labelledby="cp-egg-title">
        <h1 id="cp-egg-title" className="cp-print">
          Braille in an egg carton
        </h1>
        <p className="cp-text">
          A six-cup egg carton is a giant braille cell. Turn it so a short end faces you. The cups are numbered like the
          dots of a braille cell: {CUPS.left} come toward you down the left side, and {CUPS.right} down the right side.
          The first cup is on the left, farthest from you. A pebble in a cup is a raised dot.
        </p>
        <p className="cp-text">
          Tip for braille readers: put a sticker or a small piece of tape on the edge by the first cup, so it can be
          found by touch.
        </p>
        <div className="cp-egg-key">
          <EggCarton
            cell={[]}
            big
            label={`An empty egg carton seen from above, the first cup at the top left: ${CUPS.left} down the left, ${CUPS.right} down the right`}
          />
        </div>

        <h2 className="cp-print">Spell {EGG_CARTON_WORD} together</h2>
        <p className="cp-text">
          Five egg cartons in a row, left to right, one letter each. A capital L needs one more egg carton in front,
          with {CAPITAL_CUPS.cups}: that is the capital sign.
        </p>
        <ul className="cp-egg-word">
          <li className="cp-egg-item">
            <EggCarton cell={CAPITAL_CUPS.cell} label="Egg carton for the capital sign, in front of the L" />
            <span className="cp-egg-letter">capital sign</span>
            <span className="cp-egg-cups">{CAPITAL_CUPS.cups}</span>
          </li>
          {word.map((l, i) => (
            <li key={i} className="cp-egg-item">
              <EggCarton cell={l.cell} label={`Egg carton ${i + 1} of ${word.length}, the letter ${l.letter}`} />
              <span className="cp-egg-letter">{l.letter}</span>
              <span className="cp-egg-cups">{l.cups}</span>
            </li>
          ))}
        </ul>
        <section className="cp-egg-alphabet" aria-labelledby="cp-egg-abc">
          <h2 id="cp-egg-abc" className="cp-print">
            The alphabet
          </h2>
          <ul className="cp-egg-grid">
            {EGG_CARTON_LETTERS.map((l) => (
              <li key={l.letter} className="cp-egg-item">
                <EggCarton cell={l.cell} label={`Egg carton for the letter ${l.letter}`} />
                <span className="cp-egg-letter">{l.letter}</span>
                <span className="cp-egg-cups">{l.cups}</span>
              </li>
            ))}
          </ul>
        </section>
        <p className="cp-sheet-foot">TeachBraille.org</p>
      </article>
    </div>
  );
}
