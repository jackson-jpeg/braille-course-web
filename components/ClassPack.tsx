import Link from 'next/link';
import BrailleCell from '@/components/BrailleCell';
import { type CaptionedCell, EGG_CARTON_LETTERS, captionedWords } from '@/lib/class-pack';
import type { Cell } from '@/lib/braille/ueb';

/**
 * Pieces of the World Braille Day class pack pages (app/world-braille-day/class-pack/).
 * Braille is drawn only with BrailleText and BrailleCell; every picture has a description.
 */

/** One braille cell with what it stands for printed under it: a letter, or "capital". */
export function CaptionedCellView({ c, big = false }: { c: CaptionedCell; big?: boolean }) {
  return (
    <li className={`cp-cap${big ? ' cp-cap--big' : ''}`}>
      <BrailleCell cell={c.cell} className="cp-cell" dotClassName="cp-dot" label={c.name} />
      <span className="cp-cap-text" aria-hidden="true">
        {c.caption}
      </span>
    </li>
  );
}

/** The front of the sheet: the whole alphabet, each letter under its cell, big enough to copy. */
export function AlphabetGrid() {
  return (
    <ul className="cp-alphabet" aria-label="The braille alphabet, a to z">
      {EGG_CARTON_LETTERS.map((l) => (
        <CaptionedCellView key={l.letter} big c={{ cell: l.cell, caption: l.letter, name: `letter ${l.letter}` }} />
      ))}
    </ul>
  );
}

/** A few words of braille, cell by cell, each with its letter (or "capital") under it. No shading, no space boxes. */
export function CaptionedWords({ print }: { print: string }) {
  return (
    <div className="cp-words" role="group" aria-label={`${print} in braille, cell by cell`}>
      {captionedWords(print).map((w, i) => (
        <ul key={i} className="cp-word">
          {w.map((c, j) => (
            <CaptionedCellView key={j} c={c} />
          ))}
        </ul>
      ))}
    </div>
  );
}

/** Empty cells to write in: six circles each, two across and three down. */
export function EmptyCells({ count }: { count: number }) {
  return (
    <div
      className="cp-write"
      role="img"
      aria-label={`${count} empty braille cells, each six circles two across and three down, to fill in`}
    >
      {Array.from({ length: count }, (_, i) => (
        <BrailleCell key={i} cell={[]} className="cp-cell cp-write-cell" dotClassName="cp-dot" />
      ))}
    </div>
  );
}

/** One egg carton as a braille cell: cups are the six dots, numbered; a pebble is a raised dot. */
export function EggCarton({ cell, label, big = false }: { cell: Cell; label: string; big?: boolean }) {
  return (
    <BrailleCell
      cell={cell}
      className={`cp-eggcarton${big ? ' cp-eggcarton--big' : ''}`}
      dotClassName="cp-cup"
      raisedClassName="cp-pebble filled"
      flatClassName="cp-empty empty"
      showNumbers
      label={label}
    />
  );
}

export function PackNav({ here }: { here: 'teacher' | 'sheet' | 'egg-carton' | 'substitute' }) {
  const links = [
    { id: 'teacher', href: '/world-braille-day/class-pack', label: 'Teacher page' },
    { id: 'sheet', href: '/world-braille-day/class-pack/sheet', label: 'Class sheet, large print' },
    { id: 'egg-carton', href: '/world-braille-day/class-pack/egg-carton', label: 'Egg carton sheet' },
    { id: 'substitute', href: '/world-braille-day/class-pack/substitute', label: 'Substitute lesson' },
  ] as const;
  return (
    <nav className="cp-nav cp-noprint" aria-label="Class pack">
      <ul>
        {links.map((l) => (
          <li key={l.id}>
            {l.id === here ? <span aria-current="page">{l.label}</span> : <Link href={l.href}>{l.label}</Link>}
          </li>
        ))}
      </ul>
    </nav>
  );
}
