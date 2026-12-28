/** The class sheet as JSON for scripts/braille/check-class-pack-brf.py: each line in both grades, and both BRF files. */
import { BRF_FILES, SHEET, blockCells, brfFile, cellsToBrailleAscii } from '../../lib/class-pack';

const grades = ['uncontracted', 'contracted'] as const;
const out = Object.fromEntries(
  grades.map((grade) => [
    grade,
    {
      filename: BRF_FILES[grade].filename,
      blocks: SHEET.map((b, i) => ({ print: b.print, ascii: cellsToBrailleAscii(blockCells(i, grade)) })),
      brf: brfFile(grade),
    },
  ]),
);
process.stdout.write(JSON.stringify(out));
