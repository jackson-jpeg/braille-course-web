/**
 * Write the class pack's two BRF files (grade 1 and grade 2) from lib/class-pack.ts into public/class-pack/.
 * Usage: npx tsx scripts/class-pack/write-brf.ts
 * __tests__/site/class-pack.test.tsx fails if a committed file differs from brfFile().
 */
import fs from 'node:fs';
import path from 'node:path';
import { BRF_FILES, type BrailleGrade, brfFile } from '../../lib/class-pack';

for (const grade of ['uncontracted', 'contracted'] as BrailleGrade[]) {
  const out = path.join(__dirname, '..', '..', 'public', 'class-pack', BRF_FILES[grade].filename);
  fs.writeFileSync(out, brfFile(grade), 'latin1');
  process.stdout.write(`wrote ${out}\n`);
}
