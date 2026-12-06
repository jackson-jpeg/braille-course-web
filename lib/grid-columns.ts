/**
 * How many columns a grid of `count` cards should use so the last row is never one card on its own under a
 * fuller row (UX pass item 8, 2026-12-05). Full rows win if `max` or one fewer columns gives them; otherwise the
 * most columns (down to `min`) that leave at least two cards on the last row; otherwise the fewest columns above `max` that do.
 */
export function orphanFreeColumns(count: number, max: number, min = 2): number {
  if (count <= max) return Math.max(count, 1);
  for (const c of [max, max - 1]) if (c >= min && count % c === 0) return c;
  for (let c = max; c >= min; c--) if (count % c !== 1) return c;
  let c = max + 1;
  while (count % c === 1) c++;
  return c;
}

/** Column counts for a lesson's letter cards at the three widths the course page lays out. */
export function lessonCharColumns(count: number): { wide: number; mid: number; narrow: number } {
  return {
    wide: orphanFreeColumns(count, 5, 3),
    mid: orphanFreeColumns(count, 4),
    narrow: orphanFreeColumns(count, 3),
  };
}

/** True when `count` cards in `cols` columns leave one card alone on a last row under a fuller row. */
export function hasOrphan(count: number, cols: number): boolean {
  return count > cols && count % cols === 1;
}
