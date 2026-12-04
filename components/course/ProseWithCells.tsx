import { Fragment } from 'react';
import BrailleCell from '@/components/BrailleCell';
import { proseParts } from '@/lib/braille/prose';

/**
 * Lesson text with each dot pattern drawn beside the words that name it, so a rule reads as a
 * picture of the cell, not only a list of numbers (UX pass item 5, 2026-12-04). The words stay: they are what a
 * screen reader reads, so the drawn cells are decorative.
 */
export default function ProseWithCells({ text }: { text: string }) {
  return (
    <>
      {proseParts(text).map((p, i) =>
        p.cells ? (
          <Fragment key={i}>
            {p.text}
            <span className="prose-cells" aria-hidden="true">
              {p.cells.map((cell, j) => (
                <BrailleCell key={j} as="span" cell={cell} className="prose-cell" dotClassName="prose-cell-dot" />
              ))}
            </span>
          </Fragment>
        ) : (
          <Fragment key={i}>{p.text}</Fragment>
        ),
      )}
    </>
  );
}
