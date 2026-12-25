// The class pack's four pages as tagged PDFs (headings, reading order and picture descriptions kept), for
// teachers who print from a file. Chromium prints them from a running copy of the site.
//   node scripts/class-pack/make-pdfs.mjs http://localhost:3190 [out-dir]
// Check them with: pdfinfo -struct-text <file> (the structure a PDF screen reader reads).
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const base = process.argv[2] ?? 'http://localhost:3000';
const outDir = process.argv[3] ?? path.join(process.cwd(), 'public', 'class-pack');
const PAGES = [
  ['/world-braille-day/class-pack', 'world-braille-day-teacher-page.pdf', 'World Braille Day class pack: teacher page'],
  [
    '/world-braille-day/class-pack/sheet',
    'world-braille-day-class-sheet-large-print.pdf',
    'World Braille Day class sheet, large print',
  ],
  [
    '/world-braille-day/class-pack/egg-carton',
    'world-braille-day-egg-carton-sheet.pdf',
    'World Braille Day egg carton braille sheet',
  ],
  [
    '/world-braille-day/class-pack/substitute',
    'world-braille-day-substitute-lesson.pdf',
    'World Braille Day: a lesson for a substitute teacher',
    '12mm',
  ],
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [route, file, title, edge = '15mm'] of PAGES) {
  await page.goto(base + route, { waitUntil: 'networkidle' });
  await page.evaluate((t) => (document.title = t), title);
  await page.emulateMedia({ media: 'print' });
  await page.pdf({
    path: path.join(outDir, file),
    format: 'Letter',
    margin: { top: edge, bottom: edge, left: edge, right: edge },
    printBackground: true,
    tagged: true,
    outline: true,
  });
  console.log(`wrote ${file}`);
}
await browser.close();
