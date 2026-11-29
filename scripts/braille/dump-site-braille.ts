/**
 * Print every {print, table} pair the site shows as braille, as JSON, for the liblouis oracle.
 * Usage: npx tsx scripts/braille/dump-site-braille.ts | python3 scripts/braille/liblouis-oracle.py
 */
import { siteInventory } from '../../lib/braille/site-inventory';
import { inventoryKey, type Emphasis } from '../../lib/braille/inventory';

const seen = new Set<string>();
const out: { print: string; table: string; emphasis?: readonly Emphasis[] }[] = [];
for (const item of siteInventory()) {
  const key = inventoryKey(item);
  if (seen.has(key)) continue;
  seen.add(key);
  out.push({ print: item.print, table: item.table, ...(item.emphasis ? { emphasis: item.emphasis } : {}) });
}
process.stdout.write(JSON.stringify(out));
