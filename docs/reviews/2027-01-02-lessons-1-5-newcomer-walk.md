# Lessons 1 to 5, walked as a World Braille Day visitor who knows nothing

January 2, 2027, on the live site, for the lead. Keyboard only at 1280 wide (all 35 characters of the five lessons
written with keys), the text a screen reader is given (the page's roles, names and live regions), then the look of
lessons 1, 2 and 5 at 375 wide. The games were also tried on their own pages, where they are the same components.
No real screen reader was used (no VoiceOver, no NVDA). Visit counting was blocked. Nothing was changed.

## The three worst

1. **"Next character" throws the keyboard out of the writer. Lessons 1 to 5, 30 times in all.**
   After pressing it the focus is nowhere: typing dots does nothing, and the next Tab lands beyond the writer on
   "Course home", then "Next: Letters a-j". Getting back takes 9 Shift+Tabs in lesson 1 and 10 in the others.
   Why they stop: the page says "Character 2 of 3" but the keys are dead, and the natural way forward leaves the lesson.
   Fix (code only): put the focus on the writer when the next character appears, and on "Next character" after a right
   answer. Same after the last character: the focus is lost there too, move it to "Nicely done".
2. **Enter or Space on a dot marks the answer wrong instead of raising the dot. Lessons 1 to 5.**
   Tab to "Dot 1", a button that says it is not pressed, press Enter: the dot stays flat and the page says "Not quite.
   You wrote blank cell." Only the number and letter keys work. It happens on the first try, in lesson 1.
   Why they stop: they did the right thing and were told they were wrong.
   Fix (code only): on a dot, Enter and Space raise it; Enter checks only from the writer itself or the Check button.
3. **Lesson 5's Word Game gives no rules, and says nothing after a guess.**
   In the lesson the only instruction is "Guess the 4-letter word". The rules (six tries, what the colors mean) are only
   on the game's own page. After a guess, right and wrong letters are shown by color alone: no text, nothing announced.
   Why they stop: a beginner does not know what to do, and a blind visitor cannot play at all.
   Fix: show the existing rules in the lesson too; announce each guess ("q: not in the word") and name the state on
   each letter key.

## The rest, in lesson order

| Lesson | Where                                 | Why they would stop                                                                                                                                 | Suggestion                                                                                                          |
| ------ | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 1      | Third paragraph, before the first dot | UEB, the International Council and 2016, when they only want to try one                                                                             | Delaney's call: move it below the writer or to a later lesson                                                       |
| 1      | Key hint "Keys F D S and J K L"       | Never says which key is which dot (F is 1, D is 2, S is 3, J is 4, K is 5, L is 6)                                                                  | Name the numbers first: "Keys 1 to 6 raise dots 1 to 6"                                                             |
| 1, 2   | Dot Explorer                          | "Uncontracted / Contracted" and "digit 1, after the numeric indicator: in numeric mode (UEB rule 6.1)" for a single dot; none of it has been taught | In lessons 1 and 2 show only the letter                                                                             |
| 1 to 5 | "You wrote blank cell."               | Reads like an error code                                                                                                                            | "You have not raised any dots yet."                                                                                 |
| 1 to 5 | After the last character              | The praise and a practice game appear, and "Start the next lesson" sits below the game: 7 to 29 Tabs away                                           | Offer the next lesson right under "Nicely done"                                                                     |
| 2      | Ten letters, one after another        | The biggest jump: 3 characters, then 10. On a phone the writer starts more than three screens down, out of sight of the letters. "Show me" helps    | Delaney's call: a pause after e                                                                                     |
| 2 to 5 | "Grade 1", "contracted"               | Used before they are explained (lesson 5 explains contracted)                                                                                       | Delaney's call: one plain line in lesson 2                                                                          |
| 3      | Speed Match                           | Right or wrong is shown by color; only the streak number is in text. The focus is lost after each answer, and the next question comes by itself     | Say "Yes, e" or "No, that was e"; keep the focus                                                                    |
| 4      | Memory Match                          | Twelve buttons all named "Face-down card"; turning one over drops the focus, and the card is not announced                                          | "Card 1 of 12"; announce what was turned over; keep the focus                                                       |
| 5      | The writing                           | The title promises words, but the visitor writes six single letters and never reads a word without its answer beside it                             | Delaney's call: write "cat" as one word, and two or three words to read with the answer hidden, as later lessons do |

## What works well

- From the World Braille Day page, "Start lesson 1" leads straight in. No account.
- "Go to the writer" works by keyboard: one Tab after it and you are in the writer.
- A wrong answer says what was written and what the letter is. Every braille cell that was checked has its dots in words,
  Speed Match included.
- The phone pages are clear, with nothing cut off.

## If some of it is built

Numbers 1 and 2 are small, change no words, and help every lesson after 5 as well, since all lessons with writing use the
same writer. They would be one release, tested by keyboard, then Jackson's tap. Delaney's words are hers: everything
marked "Delaney's call" is only a suggestion.
