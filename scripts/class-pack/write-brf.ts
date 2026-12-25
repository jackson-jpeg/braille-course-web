/**
 * Write the class pack's BRF file from lib/class-pack.ts into public/class-pack/.
 * Usage: npx tsx scripts/class-pack/write-brf.ts
 * __tests__/site/class-pack.test.ts fails if the committed file differs from brfFile().
 */
import fs from 'node:fs';
import path from 'node:path';
import { BRF_FILENAME, brfFile } from '../../lib/class-pack';

const out = path.join(__dirname, '..', '..', 'public', 'class-pack', BRF_FILENAME);
fs.writeFileSync(out, brfFile(), 'latin1');
process.stdout.write(`wrote ${out}\n`);
