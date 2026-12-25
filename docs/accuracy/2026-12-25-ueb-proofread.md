# UEB proofread, 2026-12-25 (for the lead)

Asked by the lead, 2026-12-25 17:00Z: read every lesson, game and printed line against The Rules of Unified English
Braille (ICEB, Third Edition 2024, which carries its published updates), rule number by rule number, with two
readers who do not see each other's list, and every example transcribed twice by two routes. Nothing below has
been changed on the site. Each item waits for the lead's word.

## How it was read

- **Route 1, the site:** the cells the site draws, for all 15,068 print strings it shows in braille (7,621
  uncontracted, 7,447 contracted), taken from `siteInventory()`.
- **Route 2, liblouis 3.29:** a forward translation of each print string, plus a back-translation of the site's own
  cells to print.
- **Reader A and reader B:** two separate proofreading passes, each working from the rulebook text and the
  site's sources. Neither saw the other's list.
  - Reader A: `/root/scratch/claude-braille-course-web-1/reader-a/findings.md`.
  - Reader B: `/root/scratch/claude-braille-course-web-1/reader-b/findings.md`.
- **Check:** I checked every item below against the rule text myself.

## The headline

**No wrong cell found.** Both readers, working apart, found no braille cell on the site that breaks a rule.

- **Contracted words:** reader B broke 3,660 contracted words into their signs and checked each one against
  10.6 to 10.11. The checks covered first syllables, bridging, preference, compounds and shortforms.
- **liblouis disagreements:** going forward, the two routes disagree on 32 strings. In every one the site matches
  the rulebook's own printed example (`lib/braille/discrepancies.ts`) and liblouis does not. Reader B checked
  each against the rule text word for word. The groups:
  - spelled-out words, 5.9.1;
  - the six initialisms, 10.12.2;
  - words split at a line end, 10.13;
  - quotes and apostrophes, 7.6;
  - numbers with spaces inside, 6.6.
- **Read-back differences:** reading the site's cells back gives a different word in about 80 strings. All of
  them are liblouis turning curly quotes straight, capitals, or ellipses. None is a wrong cell.

What the readers did find is **wording in the lessons that teaches a rule wrongly or only partly**. A learner
following the words would write a wrong cell, even though the site's own braille is right.

## Both readers found these on their own (agreed)

1. **Lower Wordsigns lesson: "enough" and "in" are limited too.**
   - Where: `lib/course-curriculum.ts:2361-2374`, and the enough and in cards at `lib/braille/ueb.ts:794-803`.
   - What it says: only be, were, his and was are limited next to lower punctuation, and "in" is fine whenever it
     stands alone.
   - Rule 10.5.4: "Use the lower wordsigns for "enough" and "in" with any number of lower punctuation signs
     provided the sequence includes a sign with an upper dot... If there is not a sign with upper dots in the
     sequence, do not use the final lower wordsign."
   - The rulebook's example: "Take enough." ⠠⠞⠁⠅⠑ ⠢⠳⠣⠲. A learner following the lesson writes ⠢⠲.
   - Severity: a wrong rule statement. Both readers are highly sure. The site's own braille is right (reader B
     checked every lower sign the site shows).
2. **Lower Groupsigns lesson: be, con and dis must be the first syllable.**
   - Where: `lib/course-curriculum.ts:2317`, and the cards at `lib/braille/ueb.ts:811-818`.
   - What it says: "Only at the beginning of a word, followed by more letters."
   - Rule 10.6.1: "when the letters it represents form the first syllable of a word".
   - Following the lesson as written, a learner writes best as ⠆⠌ (it is ⠃⠑⠌), bed as ⠆⠙ (it is ⠃⠫), and
     cone as ⠒⠑ (it is ⠉⠐⠕).
   - The site's own words are right. The later Choosing Contractions lesson covers part of this.
   - Severity: a wrong rule statement. Both readers are sure.
3. **Spelling It Out tip: counting the letters is not the rule.**
   - Where: `lib/course-curriculum.ts:2605`.
   - What it says: one or two lone letters get a grade 1 indicator each; more get the grade 1 word indicator and a
     terminator.
   - Rule 5.9.1: "minimise the number of switches between grades, the number of indicators required and the
     number of cells used".
   - Its own example goes against the tip: d-d-d-dictionary is ⠰⠙-⠰⠙-⠰⠙-⠙⠊⠉⠰⠝⠜⠽, "rather than"
     ⠰⠰⠙-⠙-⠙-⠰⠄⠙⠊⠉⠰⠝⠜⠽. So is p-p-please, ⠰⠏⠤⠰⠏⠤⠏⠇⠂⠎⠑.
   - The site's own spelled words all match the rulebook's examples, including d-d-d-don't ⠰⠰⠙⠤⠙⠤⠙⠤⠙⠕⠝⠄⠞.
   - Severity: a wrong rule statement. Both readers are fairly sure.
4. **Greek Letters lesson: five Greek letters are different, not three.**
   - Where: `lib/course-curriculum.ts:2845-2848`.
   - What it says: "Three are different" (eta, theta, chi).
   - The 4.5 table: psi ⠨⠽ and omega ⠨⠺ also do not use the English letter for the same sound.
   - The cells are right. Severity: a wrong fact. The impact is small.
5. **The opening line overstates where UEB is used.**
   - Where: `lib/course-curriculum.ts:1945`.
   - What it says: UEB is used in the United States "and every other English-speaking country".
   - The facts: UEB is the code of the ICEB member countries. Not every English-speaking country has adopted
     it.
   - Severity: wording. Proposed: "used in the United States, the United Kingdom, Canada, Australia and the
     other countries of the International Council on English Braille".

## Only one reader raised these (both readings given)

6. **The name box writes a straight opening ' as an apostrophe.** Reader A raised this. Reader B passed it.
   - Typing `the play 'Hamlet'` in the World Braille Day box gives ⠄⠠⠓⠁⠍⠇⠑⠞⠄ in
     `lib/braille/transcribe.ts`.
   - **Reader A's reading:** ⠠⠦⠠⠓⠁⠍⠇⠑⠞⠠⠴, from rule 7.6.2 (its example is exactly this) and rule 7.6.15. Rule
     7.6.15 says software "may" treat a mark at the start of a word as an opening single quote.
   - **Reader B's reading, and the site's:** an apostrophe. 7.6.15 only says "may", and a straight ' at the start
     of a word is often an apostrophe ('90s, 'n', 'tis). The rulebook writes ’90s as ⠄⠼⠊⠚⠎.
   - My view: this is open. The name box is meant for names, and in a name the apostrophe reading is the right
     one (D'Angelo, O'Brien). The contracted lessons already show 'Hamlet' with quotes.
   - Proposed: no change.
7. **Words Split Across Lines: the list of signs that cannot start the new line is incomplete.** Reader B raised
   this.
   - Where: `lib/course-curriculum.ts:2648`.
   - What it says: it names ing, con and the final-letter groupsigns.
   - Rule 10.13.9 also covers be and dis, both before the hyphen and at the start of the new line. Rule 10.13.10
     covers ea, bb, cc, ff and gg: peanut is ⠏⠑⠁⠤ / ⠝⠥⠞.
   - Nothing the lesson says is false, only partial. Proposed: add one sentence that names them.
8. **Letters on Their Own: the "touching a number" wording.** Reader A raised this.
   - Where: `lib/course-curriculum.ts:2536`.
   - What it says: "touching a number, a letter is not standing alone and needs nothing: p7".
   - That is true of a letter before a number. But a lowercase a to j after a number needs ⠰ (3b is ⠼⠉⠰⠃,
     rule 6.5.2). The Number Lock game teaches 3b correctly.
   - Proposed: "A letter right before a number needs nothing: p7."
9. **Strong Groupsigns tip: "those six cells" points at the wrong six.** Reader B raised this.
   - Where: `lib/course-curriculum.ts:2308`.
   - The problem: the lesson drills ch, sh, th, wh, er and ing, but the tip means the six strong wordsigns (ch,
     sh, th, wh, ou, st, rule 10.2). er and ing standing alone are not wordsigns.
   - Proposed: name the six.
10. **Strong groupsign cards say "Used anywhere in a word".** Reader A raised this.
    - The bridging limits in rule 10.10 are left out. The Choosing Contractions lesson teaches them later.
    - Style. Proposed: "Used anywhere in a word, unless it would bridge two parts of the word (see Choosing
      Contractions)."
11. **Final-letter groupsigns tip: "the last two cells of a word".** Reader A raised this.
    - They also occur in the middle of a word (rule 10.8.1: blessing ⠃⠨⠎⠬, country ⠉⠨⠞⠗⠽). Style.
12. **Two grammar slips.** Reader B raised these.
    - Where: `lib/braille/ueb.ts:323` and `:361`.
    - "a italic" and "a underlined" should be "an italic" and "an underlined".
13. **Numbers with spaces inside.** Reader A raised this; it is open.
    - The case: "3 245 000" in a test-only verification string, which learners never see.
    - Rule 6.6 lets a space be read as an ordinary space when it is not clear it separates the parts of one
      number. Proposed: no change.

**Could not settle (reader B):**

- **toner ⠞⠕⠝⠻:** probably right. Rule 10.7.6 ties the "one" contraction to how the word is said, and the
  rulebook prints no example.
- **5' typed in the name box:** it gives an apostrophe, not a prime for feet. The box is for names, so no change.

## What I propose

Items 1 to 5 and 7 to 12 are wording changes only, with no cell changing. Done on a branch and checked, they would
add a test that holds each corrected sentence to its rule.

These are learner-facing lesson text, so nothing goes live without Jackson's tap. Items 6 and 13: no change.

## The lead's rulings (2026-12-25 17:34Z) and what changed on the branch

**Fixed, each with the rulebook's own example next to it.**

- **Items 1 to 5** (agreed by both readers): all yes.
  1. **10.5.4:** the Lower Wordsigns lesson now also names "enough" and "in", with "Take enough." and
     "stay in.". The enough and in cards say the same.
  2. **10.6.1:** the Lower Groupsigns lesson and the be, con and dis cards now say "first syllable", with
     "best".
  3. **5.9.1:** the Spelling It Out tip now says "the fewest indicators and cells", with c-h-e-e-s-e and
     d-d-d-dictionary.
  4. **4.5:** the Greek Letters lesson now says five letters are different and adds psi and omega.
  5. **The opening line** now says only what ICEB says: "By 2016 every member country of the International
     Council on English Braille, the United States among them, had adopted UEB as its national code."
     - Source: _Rules of Unified English Braille_, Third Edition 2024, Foreword to the Third Edition, page xv:
       "By 2016, all member countries had adopted and implemented UEB as the code of their land."
     - The member countries the Foreword lists on the Code Maintenance Committee are Australia, Canada,
       Ireland, New Zealand, South Africa, the United Kingdom and the United States.
- **Fixed on the lead's word:**
  - **Item 7:** the Words Split Across Lines lesson now names be, con, dis and ea, bb, cc, ff, gg (rules
    10.13.9 and 10.13.10), with peanut.
  - **Item 12:** "an italic" and "an underlined".

**A third cold reader for the other single-reader items.** The third reader was given only the rule numbers and
our sentence, and two of three decides. Silence from a reader counts as "correct as written".

- The lead counted three such items. There are four (items 8 to 11), so all four went to the third reader.

| Item                                                   | Reader A | Reader B | Third reader               | Decision                                                                           |
| ------------------------------------------------------ | -------- | -------- | -------------------------- | ---------------------------------------------------------------------------------- |
| 8. "touching a number" (Letters on Their Own)          | change   | correct  | change (6.5.2: 3b needs ⠰) | **changed**: "just before a number ... needs nothing: p7", then 3b with rule 6.5.2 |
| 9. "those six cells" (Strong Groupsigns tip)           | correct  | change   | correct (10.2.1)           | no change                                                                          |
| 10. "Used anywhere in a word" (strong groupsign cards) | change   | correct  | correct (10.4.1)           | no change                                                                          |
| 11. "the last two cells of a word" (Final-Letter tip)  | change   | correct  | change (10.8.1)            | **changed**: "In the middle or at the end of a word ..."                           |

**The name box keeps the apostrophe.**

- A straight ' typed at the start of a word is written as an apostrophe ⠄, never as an opening quote. Rule 7.6.15
  only says software "may" read it as a quote. A name box meets D'Angelo and O'Brien, and "'90s", but almost
  never a quotation, and the rulebook itself writes ’90s with the apostrophe.

**One check per lesson that teaches a limit** (`lib/limit-checks.ts`, shown at the end of the lesson as "Check the
limit").

- Each check is a word in print and two braille choices: the rule's answer, and what a learner who missed the
  limit (or believed the old wording) writes.
- After the pick, the lesson says why, with the rule.
- Every right answer agrees with liblouis and is in the inventory. Each is the rulebook's example where the
  rulebook prints one.

| Lesson                   | Print            | Right            | The missed limit gives | Rule     |
| ------------------------ | ---------------- | ---------------- | ---------------------- | -------- |
| Strong Groupsigns        | ingot            | ⠔⠛⠕⠞             | ⠬⠕⠞                    | 10.4.3   |
| Lower Groupsigns         | best             | ⠃⠑⠌              | ⠆⠌                     | 10.6.1   |
| Middle Groupsigns        | ebb              | ⠑⠃⠃              | ⠑⠆                     | 10.6.5   |
| Lower Wordsigns          | Take enough.     | ⠠⠞⠁⠅⠑ ⠢⠳⠣⠲       | ⠠⠞⠁⠅⠑ ⠢⠲               | 10.5.4   |
| Final-Letter Groupsigns  | lesson           | ⠇⠑⠎⠎⠕⠝           | ⠨⠎⠕⠝                   | 10.8.1   |
| Shortforms               | Goodacre         | ⠠⠛⠕⠕⠙⠁⠉⠗⠑        | ⠠⠛⠙⠁⠉⠗⠑                | 10.9.3   |
| Letters on Their Own     | 3b               | ⠼⠉⠰⠃             | ⠼⠉⠃ (reads 32)         | 6.5.2    |
| Spelling It Out          | d-d-d-dictionary | ⠰⠙⠤⠰⠙⠤⠰⠙⠤⠙⠊⠉⠰⠝⠜⠽ | ⠰⠰⠙⠤⠙⠤⠙⠤⠰⠄⠙⠊⠉⠰⠝⠜⠽      | 5.9.1    |
| Words Split Across Lines | pea- (of peanut) | ⠏⠑⠁⠤             | ⠏⠂⠤                    | 10.13.10 |

Some lessons already practise their limit with a tempting wrong choice in Contraction Sprint: Compound Words,
Prefixes and Suffixes, Choosing Contractions ("which sign won?"), Abbreviations and the other rulebook sets.
They get no new check.

Alphabetic Wordsigns' limit ("standing alone") has no wrong spelling a learner could pick. That lesson is left as
it is, so I'm raising it here.

`__tests__/lib/limit-checks.test.tsx` holds each corrected sentence to its rule and each check to its missed
limit.
