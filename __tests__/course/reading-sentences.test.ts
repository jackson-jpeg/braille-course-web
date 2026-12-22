/**
 * Reading Contracted Sentences kept 30% of its learners (docs/reviews/2026-11-18-learner-dropoff.md), the lowest
 * after the lessons already reworked. It had no sentences in it: three cells to write, then a locked game. It now
 * shows six sentences to read first, each a Sentence Decoder sentence (checked against liblouis there and here).
 */
import { ALL_LESSONS, READING_SENTENCES, brailleInventory } from '@/lib/course-curriculum';
import { sentencesFor } from '@/lib/games/sentence-decoder';

const lesson = ALL_LESSONS.find((l) => l.slug === 'reading-sentences')!;
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

test('the lesson shows sentences to read, each exactly as the Sentence Decoder writes it', () => {
  expect(lesson.readingWords).toEqual(READING_SENTENCES.map((r) => r.sentence));
  expect(lesson.readingWords!.length).toBeGreaterThanOrEqual(5);
  const decoder = sentencesFor('advanced');
  for (const w of lesson.readingWords!) {
    const d = decoder.find((s) => s.print === w.word);
    expect(d).toBeDefined();
    expect(w.cells).toEqual(d!.cells);
    expect(w.word.split(' ').length).toBeGreaterThan(3); // a sentence, not a word
  }
});

test('each sentence notes the contractions it uses, and together they span the families taught', () => {
  expect(lesson.readingNotes).toHaveLength(READING_SENTENCES.length);
  READING_SENTENCES.forEach((r, i) => {
    expect(r.contractions.length).toBeGreaterThan(0);
    expect(lesson.readingNotes![i]).toBe(`contractions: ${r.contractions.join(', ')}`);
  });
  const used = new Set(READING_SENTENCES.flatMap((r) => r.contractions));
  // an alphabet wordsign, a strong contraction, a strong groupsign, a lower wordsign and a lower groupsign
  for (const c of ['can', 'and', 'ar', 'was', 'be']) expect(used).toContain(c);
});

test('every sentence is in the inventory for the liblouis check', () => {
  const inv = brailleInventory().filter((i) => i.where === 'lesson:reading-sentences');
  for (const w of lesson.readingWords!) expect(inv.find((i) => i.print === w.word)?.table).toBe('g2');
});

test('the intro counts the sentences, names the cells to write, and reads cleanly', () => {
  const intro = lesson.intro.join(' ');
  expect(intro).toContain(`Read the ${NUMBER_WORDS[READING_SENTENCES.length]} sentences below`);
  for (const c of lesson.chars) expect(intro).toContain(`“${c.print},”`);
  expect(intro.match(/\bbelow\b/g)).toHaveLength(1);
  expect(lesson.readingHeading).toBe('Read These Sentences');
  expect(lesson.readingItemName).toBe('sentence');
  for (const text of [intro, lesson.readingIntro!, lesson.tip!]) expect(text).not.toContain('\u2014');
  expect(lesson.tip).not.toContain('Keep going');
});
