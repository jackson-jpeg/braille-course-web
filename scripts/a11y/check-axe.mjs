#!/usr/bin/env node
/**
 * Automated accessibility check (axe-core in Chromium) of every lesson and game page.
 *
 * Loads the home page, the intro, the lesson index, every lesson (/learn/<slug>) and the games page,
 * scrolls so every lazily loaded game mounts, and runs axe with the WCAG 2.0/2.1/2.2 A and AA rules.
 * Every violation fails the run. Pages are checked at 1280px and 390px wide.
 * Usage: node scripts/a11y/check-axe.mjs http://localhost:3000
 */
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import fs from 'fs';

const base = process.argv[2] ?? 'http://localhost:3000';
const curriculum = fs.readFileSync(new URL('../../lib/course-curriculum.ts', import.meta.url), 'utf8');
const slugs = [...curriculum.matchAll(/slug: '([a-z0-9-]+)'/g)].map((m) => m[1]);
const catalog = fs.readFileSync(new URL('../../lib/games/catalog.ts', import.meta.url), 'utf8');
const games = [...catalog.matchAll(/\bid: '([a-z-]+)'/g)].map((m) => `/games/${m[1]}`);
const pages = [
  '/',
  '/intro',
  '/learn',
  '/games',
  ...games,
  '/practice',
  '/summer',
  '/support',
  '/world-braille-day',
  '/world-braille-day/five-minutes',
  '/world-braille-day/class-pack',
  '/world-braille-day/class-pack/sheet',
  '/world-braille-day/class-pack/egg-carton',
  '/world-braille-day/class-pack/substitute',
  ...slugs.map((s) => `/learn/${s}`),
];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const browser = await chromium.launch({ headless: true });
let violations = 0;

for (const width of [1280, 390]) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  for (const path of pages) {
    await page.goto(base + path, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.title.length > 0 && document.body.innerText.length > 0);
    const close = page.locator('.onboarding-close');
    if (await close.count()) await close.first().click();
    const height = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < height; y += 700) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(60);
    }
    // Delayed content (e.g. the hero's hint fades in after 1.5 s) must be on screen when measured.
    await page.waitForTimeout(2500);
    // Let entrance animations finish so colours are measured at rest.
    await page.evaluate(() =>
      document.getAnimations().forEach((a) => {
        try {
          a.finish();
        } catch {
          // infinite (looping) animations cannot be finished; they are decorative
        }
      }),
    );
    // Measure from the top of the page: otherwise whatever happens to sit under the sticky nav at
    // the last scroll position is reported as an obscured target.
    await page.evaluate(() => window.scrollTo(0, 0));
    // Long enough for the scroll handler to run and React to apply the class that starts the fade
    // (200 ms was not always: the fade could start after the finish() below, 2026-12-05).
    await page.waitForTimeout(600);
    // Scrolling back starts transitions of its own (the home and /summer floating "Reserve Your Spot"
    // button fades out once the hero is back in view, 0.4 s): finish those too, or axe measures the
    // button half faded into the page (2026-11-18: 1.06 contrast on /summer at 390 px, intermittent).
    await page.evaluate(() =>
      document.getAnimations().forEach((a) => {
        try {
          a.finish();
        } catch {
          // infinite (looping) animations cannot be finished; they are decorative
        }
      }),
    );
    await analyze(page, width, path);
  }

  // A finished lesson: the wrap-up after "Mark this lesson complete" shows what a learner sees at the end
  // of the course (the app line, the games), which no page above reaches (2026-11-19: found while checking
  // the app line). Measured from the top, like every page above: a target merely scrolled under the pinned
  // nav is a scroll position, not a defect (html's scroll-padding-top keeps anchor and focus scrolls clear).
  const finished = '/learn/wrap-up';
  await page.goto(base + finished, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Mark this lesson complete' }).click();
  await page.waitForTimeout(1500);
  await finishAnimations(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  await analyze(page, width, `${finished} (finished)`);

  // A finished lesson with a next one: the next step (line and "Start the next lesson" button, added
  // 2026-11-26 for the lesson 1 to 3 drop-off) shows only then. Mark lesson 2 done in the progress the
  // wrap-up click just saved, then open lesson 2.
  const withNext = '/learn/letters-a-j';
  await page.evaluate(() => {
    const key = 'brailleGames_progress';
    const data = JSON.parse(localStorage.getItem(key));
    data.course.completedLessons.push('letters-a-j');
    localStorage.setItem(key, JSON.stringify(data));
  });
  await page.goto(base + withNext, { waitUntil: 'load' });
  await page.locator('.lesson-next-button').waitFor();
  await finishAnimations(page);
  await analyze(page, width, `${withNext} (finished)`);

  // /games after a few rounds by a visitor who has not opened a lesson: the line pointing to lesson 1
  // (added 2026-11-27, drop-off idea 3) shows only then.
  await page.evaluate(() => {
    const key = 'brailleGames_progress';
    const data = JSON.parse(localStorage.getItem(key));
    data.course.completedLessons = [];
    data.course.lastLessonSlug = '';
    const zero = { played: 0, won: 0 };
    data.games.wordgame = {
      gamesPlayed: 3,
      gamesWon: 3,
      bestScore: 10,
      totalScore: 30,
      lastPlayed: new Date().toISOString(),
      difficultyStats: { beginner: { played: 3, won: 3 }, intermediate: zero, advanced: zero },
    };
    localStorage.setItem(key, JSON.stringify(data));
  });
  await page.goto(base + '/games', { waitUntil: 'load' });
  await page.locator('.course-nudge').waitFor();
  await finishAnimations(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  await analyze(page, width, '/games (after 3 rounds)');

  // The practice path in play: Meet the Six, then the first lesson stop with its dot pad.
  await page.goto(base + '/practice', { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Start with One' }).click();
  await finishAnimations(page);
  await analyze(page, width, '/practice (first stop in play)');

  // Lessons with reading words and a two-cell practice set (Final-Letter Groupsigns and
  // Initial-Letter Contractions, added 2026-11-28).
  for (const slug of [
    'middle-groupsigns',
    'final-groupsigns',
    'initial-letter-contractions',
    'shortforms',
    'choosing-contractions',
    'letters-on-their-own',
    'italic-bold-underline',
    'symbols',
    'accented-letters',
    'greek-letters',
    'compound-words',
    'prefixes-and-suffixes',
    'spelling-it-out',
    'degrees-feet-and-inches',
    'dates-times-and-fractions',
    'quotes-and-apostrophes',
    'abbreviations',
    'words-split-across-lines',
  ]) {
    const reading = `/learn/${slug}`;
    // The reading words in Final-Letter Groupsigns (added 2026-11-28) hide each answer in <details>:
    // measure with every answer shown too.
    await page.goto(base + reading, { waitUntil: 'load' });
    await page.locator('.lesson-reading-check').first().waitFor();
    await page.evaluate(() => document.querySelectorAll('.lesson-reading-check').forEach((d) => (d.open = true)));
    await finishAnimations(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    await analyze(page, width, `${reading} (words shown)`);

    // Its practice (Contraction Sprint, word endings, added 2026-11-28) shows once the lesson is finished:
    // measure a round in play, where two-cell signs are drawn in the prompt or the choices.
    await page.evaluate((slug) => {
      const key = 'brailleGames_progress';
      const data = JSON.parse(localStorage.getItem(key));
      data.course.completedLessons.push(slug);
      localStorage.setItem(key, JSON.stringify(data));
    }, slug);
    await page.goto(base + reading, { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Start Sprint' }).click();
    await page.locator('.csprint-choice').first().waitFor();
    // Keep the game clear of the pinned nav, so nothing is "obscured" only by where the click scrolled.
    await page.evaluate(() => {
      const el = document.querySelector('.csprint-container');
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 80);
    });
    await page.waitForTimeout(200);
    await finishAnimations(page);
    await analyze(page, width, `${reading} (practice in play)`);
  }

  // The name box with a long name: at 390px its braille row is wider than the screen and scrolls,
  // which the default name never shows.
  await page.goto(`${base}/world-braille-day`, { waitUntil: 'networkidle' });
  await page.fill('.wbd-name-input', 'MacKenzie-Rose');
  await page.evaluate(() =>
    document.getAnimations().forEach((a) => {
      try {
        a.finish();
      } catch {
        // looping animations cannot be finished
      }
    }),
  );
  await page.waitForTimeout(300);
  const named = await new AxeBuilder({ page })
    .include('#write-your-name')
    .include('#name-card')
    .withTags(TAGS)
    .analyze();
  for (const v of named.violations) {
    violations++;
    console.log(`FAIL ${width}px /world-braille-day (long name): [${v.impact}] ${v.id} — ${v.help}`);
  }
  console.log(`${width}px /world-braille-day (long name): ${named.violations.length} violation(s)`);

  await context.close();
}

async function finishAnimations(page) {
  await page.evaluate(() =>
    document.getAnimations().forEach((a) => {
      try {
        a.finish();
      } catch {
        // infinite (looping) animations cannot be finished; they are decorative
      }
    }),
  );
}

async function analyze(page, width, label) {
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  for (const v of results.violations) {
    violations++;
    console.log(`FAIL ${width}px ${label}: [${v.impact}] ${v.id} — ${v.help} (${v.nodes.length} element(s))`);
    for (const n of v.nodes.slice(0, 5))
      console.log(`    ${n.target.join(' ')} :: ${n.failureSummary?.split('\n').slice(1).join(' ')}`);
  }
  console.log(`${width}px ${label}: ${results.violations.length} violation(s), ${results.passes.length} rules passed`);
}
await browser.close();
console.log(`${violations} accessibility violation(s)`);
process.exit(violations ? 1 : 0);
