import Link from 'next/link';
import BrailleCell from '@/components/BrailleCell';
import BrailleText from '@/components/BrailleText';
import { type SheetBlock, sheetTokens } from '@/lib/class-pack';
import { describeCells } from '@/lib/braille/prose';
import type { Cell } from '@/lib/braille/ueb';

/**
 * Pieces of the World Braille Day class pack pages (app/world-braille-day/class-pack/).
 * Braille is drawn only with BrailleText and BrailleCell; every picture has a description.
 */

/** Each sign's name and its dots in words, for short lines a reader may want sign by sign. */
export function signBySign(block: SheetBlock): string {
  return sheetTokens(block)
    .filter((t) => t.kind !== 'space')
    .map((t) => `${t.name}, ${describeCells(t.cells)}`)
    .join('; ');
}

/** The picture's description: dot by dot for the title, headings and letter rows; the print for sentences. */
export function sheetPictureLabel(block: SheetBlock): string {
  if (block.kind === 'paragraph') return `"${block.print}" in braille`;
  return `${block.print} in braille: ${signBySign(block)}`;
}

export function SheetLine({ block }: { block: SheetBlock }) {
  const Print = block.kind === 'title' ? 'h1' : block.kind === 'heading' ? 'h2' : 'p';
  return (
    <div className={`cp-line cp-line--${block.kind}`}>
      <Print className="cp-print">{block.print}</Print>
      <BrailleText
        tokens={sheetTokens(block)}
        className="braille-text cp-braille"
        cellClassName="cp-cell"
        dotClassName="cp-dot"
        showLabels={block.kind === 'letters'}
        label={sheetPictureLabel(block)}
      />
    </div>
  );
}

/** One egg box as a braille cell: cups are the six dots, numbered; a pebble is a raised dot. */
export function EggBox({ cell, label, big = false }: { cell: Cell; label: string; big?: boolean }) {
  return (
    <BrailleCell
      cell={cell}
      className={`cp-eggbox${big ? ' cp-eggbox--big' : ''}`}
      dotClassName="cp-cup"
      raisedClassName="cp-pebble filled"
      flatClassName="cp-empty empty"
      showNumbers
      label={label}
    />
  );
}

export function PackNav({ here }: { here: 'teacher' | 'sheet' | 'egg-box' | 'substitute' }) {
  const links = [
    { id: 'teacher', href: '/world-braille-day/class-pack', label: 'Teacher page' },
    { id: 'sheet', href: '/world-braille-day/class-pack/sheet', label: 'Class sheet, large print' },
    { id: 'egg-box', href: '/world-braille-day/class-pack/egg-box', label: 'Egg box sheet' },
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
