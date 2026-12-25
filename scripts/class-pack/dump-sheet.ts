/** Print the class sheet's lines and the BRF as JSON, for scripts/braille/check-class-pack-brf.py. */
import { SHEET, brfFile, cellsToBrailleAscii, sheetTokens } from '../../lib/class-pack';

const blocks = SHEET.map((b) => ({
  print: b.print,
  ascii: cellsToBrailleAscii(sheetTokens(b).flatMap((t) => (t.kind === 'space' ? [[]] : t.cells))),
}));
process.stdout.write(JSON.stringify({ blocks, brf: brfFile() }));
