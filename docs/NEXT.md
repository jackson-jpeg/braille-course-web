# Teach Braille: what is next

Kept by the working session. The Queue section is the work, top first, one line per item (the foreman's format);
Needs Jackson is what waits on him. The notes below are detail and history. Each item deploys when its checks pass
(merge to `master`). When the queue runs dry, propose the next five toward users and revenue and start the first.

Line rules (Jackson and the line lead, 2026-11-19): full speed. Finish the item in hand, post one FYI line
(`needs-you`, bucket later), release any lock, start the next. Do not ask before testing, merging or deploying this
project's own work; only money, Apple ID steps, credentials and Jackson's product rules go to him. Mac and simulators
only through the foreman's `mac-sim` lock, Xcode Cloud first. Save every mockup, proof or artifact under `Assets/`.

## Queue

- [ ] AFTER the six lessons ship (lead 15:58Z): home hero on desktop shows empty for ~5 s before Delaney's name and title fade in. Show the text at first paint, no fade on words; check first paint on a phone too (375/390/430). Own branch, shots, one Jackson item.
- [ ] AFTER that (lead 15:58Z), World Braille Day Jan 4: rebuild "Write your name in braille" as the shareable piece. Type a name, each letter's dots rise in turn with a soft tick (sound off by default or easy to mute; respect prefers-reduced-motion), the learner can press the six dot keys to make the next letter, end card: the name in braille that says whether it is contracted or uncontracted, print letters under it, one line on why braille matters. Print at real braille size with exact UEB cell spacing (and offer a BRF file for embossers: paper print is not embossing). Order: VoiceOver, NVDA and braille-display correctness first, beauty second; every translation through lib/braille and the oracle. Delaney's look and voice, no studio branding, nothing jokey. Own branch, one Jackson item with pictures before Jan 2, nothing live without his tap.
  - THE BAR (lead 16:15Z, Jackson: "really, really impress me"): read /var/lib/sanger/hub-messages/claude-braille-course-web-1-2026-12-23T16-15-16-372Z.md in full first (7 points; the lead plays it). Build fast: push the branch after every step (never main; pushing a branch makes only a Vercel preview, tell the lead that), docs/rocket.md on the branch (run command, path, what to press, 10 lines max), no full suite or picture runs in heavy while building, one targeted test file by hand. Pictures and rocket.json in /var/lib/sanger/rockets/teach-braille/ per /root/Sanger/docs/rockets.md. Then one lead note "ROCKET: Teach Braille, play it". Its fit with Delaney's site: beauty and fun, never jokey.

- [ ] IN PROGRESS (15:50Z): merging all six approved lessons into master, ONE push at the end (Jackson lifted the peak hold today). Committed locally, not pushed: word-division (9c9e705), greek-letters (7b97069), degrees-feet-inches (2294791), dates-times-fractions (926e607). NOW mid-merge: quotes-and-apostrophes (conflicts in 11 files: italic-bold-underline.test, symbols.test, both fixtures, bridging test, BrailleContractionSprint, contracted.ts, discrepancies.ts, course-curriculum.ts, contraction-sprint.ts, check-axe.mjs). Left: said-as-letters (97a336fc). Lesson order: Abbreviations, Words Split Across Lines, Italic Bold Underline, Quotes, Symbols, Dates, Accented, Greek, Degrees, Reading Sentences. Resolve every hunk by keeping both sides (helpers: /root/scratch/tb-quotes/resolve.py, merge-fixture.py); liblouis-oracle.json take ours, then `npm run braille:oracle`; rewrite iceb fixture \*\_about text to list all lessons. Then full check (/root/scratch/shots/full.sh on the main checkout), push, read back all six live at 375/390/430, tick the six WAITING items, remove their worktrees and branches.

- [x] LIVE 2026-12-22 19:44Z (Jackson approved Inbox 47c02d00, merge ac41d22, build 2780 tests): lessons 22 Compound Words and 23 Prefixes and Suffixes, two Sprint sets, long-word phone fix, Mixed review reveal fix. Read back live at 375/390/430 in WebKit and Chromium: right titles, Lesson 22/23 of 29, no cell past the screen edge.
- [x] LIVE 2026-12-22: Abbreviations, lesson 25 of 30 (ICEB 10.12.2), its Sprint set and prompt capitals fix (5332041, Jackson approved Inbox 96cb68cc). Read back at 375/390/430 in WebKit and Chromium, no overflow.
- [x] LIVE 2026-12-23: Spelling It Out, lesson 25 of 31 (ICEB 5.3 to 5.5), rulebook over liblouis with 11 cited g2 discrepancies, Sprint long answers wrap (5134d2a, Jackson approved Inbox 3199bfc7). Read back at 375/390/430 in WebKit and Chromium, no overflow.
- [ ] WAITING on Jackson (Inbox 97a336fc, the lead 00:27Z yes on 877f5314): rule 10.12.1 in Abbreviations, six rulebook examples (WHO, US, OED, POW, EST, DAR) with cited g2 discrepancies, plus Sprint six-cell answers one per row on desktop. Branch `said-as-letters` (worktree /root/scratch/bcw-letters, head fe54b01, all checks green, 2860 tests). On Approve: merge, heavy build, push, read back live at 375/390/430, tick, remove worktree, branch and /root/scratch/tb-spell.
  - BLOCKED: waits on Jackson 97a336fc
- [ ] WAITING on Jackson (Inbox 3cb79e95, the lead 05:15Z): Quotes and Apostrophes, lesson 28 of 32 (ICEB 7.6), 12 rulebook examples, 3 g2 and 1 g1 cited discrepancies, Sprint set. Branch `quotes-and-apostrophes` at 582d13b (worktree /root/scratch/bcw-quotes), all checks green. On Approve: merge, build, push, read back live at 375/390/430.
  - BLOCKED: waits on Jackson 3cb79e95
- [ ] WAITING on Jackson (Inbox 7da445c2): Dates, Times and Fractions (ICEB 6.6, 6.7, 11.3), 12 rulebook examples, 4 cited g2 discrepancies (numeric space), new signs numericSpace and fractionLine. Branch `dates-times-fractions` at 5799935 (worktree /root/scratch/bcw-dates), all checks green, shots looked at. Merging after the quotes branch: expect a small conflict in contracted.ts and the symbols lesson test.
  - BLOCKED: waits on Jackson 7da445c2
- [ ] WAITING: Degrees, Feet and Inches (ICEB 3.11.1, 3.15.1), branch `degrees-feet-inches` @ 6a8e1af (worktree /root/scratch/bcw-measure), pushed; full check green, shots viewed (0 problems, LESSON 30 OF 32). Merge on Approve per docs/sessions/2026-12-23.md.
  - BLOCKED: waits on Jackson b33bd457
- [x] DONE 2026-12-23: npm audit 4 high, 1 moderate to 0 (triage 699b46fd): domutils ^4.1.2 override (mailparser chain) and sharp's semver ^7.8.6; jest.config transforms the ESM-only domutils. Live a8a588f, Vercel READY, pages read back 200.
- [ ] WAITING: Greek Letters (ICEB 4.5.1), branch `greek-letters` @ 7abdf1a (worktree /root/scratch/bcw-greek), pushed; full check green (2882 tests, geometry 0, axe 0), shots viewed (0 problems). Merge on Approve per docs/sessions/2026-12-23.md.
  - BLOCKED: waits on Jackson e99d7e9a
- [ ] WAITING: Words Split Across Lines (ICEB 10.13), branch `word-division` @ 1534f3b (worktree /root/scratch/bcw-divide), pushed; full check green (2870 tests, geometry 0, axe 0 on rerun: one /intro target-size flake on the first run), shots viewed (0 problems). Merge on Approve per docs/sessions/2026-12-23.md.
  - BLOCKED: waits on Jackson febfcfdb
    Next five (queue ran dry 2026-12-20; the lead 21:05Z: work down the list, branches only, nothing live without the lead's OK):

- [x] LIVE 2026-12-20 (`b73e880`, the lead's yes on f28922fe): practice analytics as id-less counts. /practice sends opt-in `practice_start` / `practice_complete` with no visitor id (no IP, no cookie, no lasting id); /api/track refuses an id on them; admin Learners tab "Meet the Six Practice" shows started and completed per stop; the privacy page says so. Read back: /practice 200, privacy text live, /api/track 400 for an id or a made-up stop. Follow-up: read the table in mid-January with the Search Console check.
- [x] (LIVE 2026-12-21 c655ebe, Jackson approved Inbox 2ba89c4f; read back on teachbraille.org/learn/letters-a-j at 390) (was: Inbox 2ba89c4f with before/after (refiled from the lead lane: 0b1b8d65 lacked --tried); the lead 01:14Z: learner-facing goes live only by his tap) Writer "Show me" (biggest gap from a new-learner walk 2026-12-20: lessons 2 to 4 show only "Write: d", examples ~1,300 px above the pad on a phone): reveals the current cell's dots on request, counts as not first try. Branch `writer-show-me` at 8fe5f55 (adds: comma fix "a, dot 1", also lesson 1), full check passed at 7e335a2, rebuild 8fe5f55 2512 tests (2512 tests, geometry 0 in 6255 cells, axe 0).
- [x] (LIVE 2026-12-21 c655ebe, Jackson approved Inbox a08c15de; read back on /practice at 390, last stop shows Keep going: the full course) (was: Inbox a08c15de with before/after (refiled, was fc56bd1f)) Practice to course: after World 3's last stop the finish offers "Keep going: the full course" (/learn). Branch `practice-to-course` at bf79715 (adds: practice buttons use the site font), full check passed at 8a166c5, rebuild bf79715 2480 tests (2480 tests, geometry 0 in 6255 cells, axe 0).
- [x] LIVE 2026-12-20 (`e20e8b8`, the lead's yes): lesson 1 (The Braille Cell) says "New to the six dots? Warm up with Meet the Six, a guided letter practice." linking /practice. Read back on teachbraille.org; not on other lessons.

- [x] (MOVED to Needs Jackson 2026-12-17: waits on the lead) Game pages for search, branch `games-seo` at e3e51da, pushed, all checks green (2461 tests
- [x] (MOVED to Needs Jackson 2026-12-17: waits on the lead) website World 2 (letters k to t, Notes item (1))
- [x] (MOVED to Needs Jackson 2026-12-18: built, in the same Approve as Meet the Six) Website World 3 (u to w, as the app), branch `world-3` at 1f563a5.
- [x] Admin mail and backend fix list (lead, 2026-11-30) LIVE through `7b89710`; FYI with shots in For Jackson 2026-12-04.
- [x] UX pass items 1 to 11 (lead 05:37Z 2026-11-30): ALL LIVE 2026-12-05. 4 games index, 5 lesson cells, 6 serif course headings, 7 smaller braille headers and no hover hint on touch, 8 no lone last card, 9 Summer price in the facts row, 10 Request a session, 11 one FAQ icon. Shots in For Jackson ("2026-12-05 Teach Braille UX pass").
- [x] Follow-up to item 6 (lead 16:45Z 2026-12-05: yes): /support and /policies h3 subheads in the display face, LIVE 2026-12-05.
- [x] Next five 2/5 DROPPED 2026-12-05: FAQPage structured data. Google shows FAQ rich results only for well-known government and health sites since August 2023, so it would not change search results. Not built.
- [x] Next five 3/5 DONE 2026-12-05: lesson 1 read at 390 (findings in docs/reviews/2026-11-18-learner-dropoff.md). Keyboard keys line hidden on touch (shipped). The lesson 1 dot hint ("WRITE: a, dot 1") waits on the lead, Inbox 63387cb7; on yes, build from lib/braille/prose.ts and measure 4 weeks against 62%.
- [x] Next five 4/5 LIVE 2026-12-05: a share card per game (`app/games/[slug]/opengraph-image.tsx`, `lib/og-card.tsx`). Also fixed: the home share card had been an empty PNG (its Google Fonts URL returned an HTML 404); the font now ships in app/fonts.
- [x] New lesson Accented Letters (ICEB 4.2, modifiers), lesson 25 of 27, with Contraction Sprint set "Accents": 12 rule 4.2 examples (rulebook fixture + liblouis), LIVE 2026-11-30 02:44Z (`ed7dc25`). Detail: docs/sessions/2026-11-22.md.
- [x] New lesson Money, Percent and Other Symbols (ICEB section 3: & @ $ ¢ € £ # % and the math signs), lesson 24 of 26, with Contraction Sprint set "Symbols": 12 section 3 examples (rulebook fixture + liblouis), LIVE 2026-11-29 23:46Z (`593e949`). Detail: docs/sessions/2026-11-22.md. Next: propose the next five toward users and revenue.
- [x] New lesson Italic, Bold and Underline (ICEB 9.2 to 9.4, typeform indicators), lesson 23 of 25, with Contraction Sprint set "Italic, bold, underline": 12 section 9 examples (rulebook fixture + liblouis with typeforms; the oracle now passes print emphasis). Detail: docs/sessions/2026-11-22.md. Next: propose the next five toward users and revenue.
- [x] New lesson Letters on Their Own (ICEB 5.2.1, 5.7, 5.8.1: the grade 1 indicator before a lone letter in contracted braille), lesson 22 of 24, with Contraction Sprint set "Letters on their own": 12 rule 5 examples (rulebook fixture + liblouis). Detail: docs/sessions/2026-11-22.md. Next: propose the next five toward users and revenue.
- [x] New lesson Choosing Contractions (ICEB 10.10, Preference), lesson 21 of 23, the review of every family: 12 rule 10.10 example words (rulebook fixture + liblouis), Contraction Sprint set "Mixed review" (all families plus "which sign won?"). Detail: docs/sessions/2026-11-22.md. Next: propose the next five toward users and revenue.
- [x] New lesson Middle Groupsigns (ICEB 10.6.5 to 10.6.7: ea, bb, cc, ff, gg), lesson 16 of 22, after Lower Groupsigns, with its Contraction Sprint set "Inside-word signs". Detail: docs/sessions/2026-11-22.md. Next: propose the next five toward users and revenue (no contraction family is left untaught).
- [x] New lesson Shortforms (ICEB 10.9, 75 words), lesson 19 of 21, with its Contraction Sprint set "Shortforms"; the rulebook fixture now carries the 10.9 table. Detail: docs/sessions/2026-11-22.md. Next: propose the next five toward users and revenue.
- [x] New lesson Initial-Letter Contractions (ICEB 10.7, 33 two-cell words), lesson 18 of 20, with its Contraction Sprint set "Two-cell words", LIVE 2026-11-28 10:18Z (`1d52226`). Next gap: shortforms (ICEB 10.9); propose before starting.
- [x] Practice for lessons 16 and 17 (earlier notes said 17 and 18; Lower Wordsigns is 16) LIVE 2026-11-28 08:56Z (`1a584b6`): Contraction Sprint focus sets (Lower wordsigns, Word endings), in the lessons and on /games.
- [x] New lesson Final-Letter Groupsigns (ICEB 10.8), lesson 18 of 19, live 2026-11-28 (`d808c45`). Next candidates for more lessons: initial-letter contractions (ICEB 10.7, 33 words, in the rulebook fixture) and shortforms; propose before starting.
- [x] Next five 5/5 DROPPED 2026-11-27 (lead, Inbox 7f995b57): Meet the Six stays in the iOS app; web learners keep being pointed to the app.
- [x] Fonts self-hosted with next/font/local, live 2026-11-27 08:18Z (`18acb6c`); builds no longer fetch from Google.
- [x] Next five 3/5 LIVE 2026-11-27: goal line under each lesson title ("To finish this lesson, write N characters in the braille writer. Go to the writer"). Compare completion of opened with docs/reviews/2026-11-18-learner-dropoff.md after 2026-12-25.
- [x] Next five 4/5 DONE 2026-11-27: drill length is not the cause for lessons 11, 15, 16 (they are short); no split. Finding in docs/reviews/2026-11-18-learner-dropoff.md.
- [x] Next five 1/5 LIVE 2026-11-26 20:14Z (`584bec5`): next step and button at the end of each lesson. Detail: docs/sessions/2026-11-22.md.
- [x] Next five 2/5 LIVE 2026-11-27: one line on /games after 3 rounds pointing to lesson 1 (no lesson opened yet). Detail: docs/sessions/2026-11-22.md.
- [x] (DONE 2026-11-26 19:1xZ: `tsc --noEmit` through heavy exit 0; Inbox item already closed) teach-braille:typecheck hub re-check stale (Inbox, sanger, 2026-11-23 00:11Z): `tsc` through heavy, close the item if it passes.
- [x] (DONE 2026-11-21, Jackson yes via the lead 20:56Z: `6ac9a2d` on master, `npm audit --omit=dev` 0; rebased on master, format:check clean, production build through heavy 1827 tests; pushed once, LIVE 21:02Z, 5 pages 200, live geometry 0 problems in 2875 cells, axe 0) (was: CHECKED, NOT MERGED; the lead's hold at 84% context) npm audit: 3 high, 1 moderate in production deps (Jackson via the lead; foreman triage bed3f776). Worktree `/root/scratch/tb-audit`, branch `audit-fix-1120` (uncommitted): `next` ^15.5.29 and an override `@prisma/config` > `effect` ^3.22.5 (plain `npm audit fix` left effect at 3.21.0 and rewrote 11.8k lockfile lines, so not used); lockfile diff 86 lines; `npm audit --omit=dev` 0 vulnerabilities. Checks through heavy: lint, tsc, oracle (fixture unchanged), production build 1827 tests, geometry 0 problems in 2878 cells, axe 0, Word Game fit OK x4. ONLY failure: prettier on docs/sessions/2026-11-19.md and 2026-11-20.md (session notes, not the change). Next: `npx prettier --write` those two on master, commit; in the worktree commit package.json and package-lock.json, merge master in, rerun format:check, ff master, push once (deploys), read back teachbraille.org (geometry, axe), one fyi, remove the worktree
- [x] (DONE 2026-11-20 ~02:15Z: Jackson approved 80f8e2b4, "move it to the Mac-only list and run it on the Mac before each submit, off-peak". teachbraille-ios `3fbd094` on main: TeachBraille-CI also skips `SliceTests/testAuditEveryScreenFlat()`, docs/xcode-cloud.md's Mac release check now runs all three off-peak before each submit. No third cloud run: shared hours 21.4 of 25 (85.5%, hub item c590b655), over 85% tests go to the Mac, and his answer did not ask for one) - [x] (WAITS on the lead, item `teachbraille-cloud-contrast-flat` 80f8e2b4, filed 01:01Z: the Mac run PASSED, 0 failures in 178 s, 2026-11-20 01:00Z, so it is a cloud flake. On Approve: add the test to the TeachBraille-CI skip list beside the two from A, note it in docs/xcode-cloud.md's Mac release checks, push teachbraille-ios main, one more cloud Tests run off-peak) Cloud flake, third map audit: Tests run 2 failed only `SliceTests/testAuditEveryScreenFlat()` ("flat path: Contrast failed", label "a and b", frame 171,477 52x19), which PASSED in the cloud in run 1. Same class as the two Jackson made Mac-only (A, e7743a23). Step 1 (started 00:50Z): run it on the Mac (`ios test teachbraille --only TeachBrailleUITests/SliceTests/testAuditEveryScreenFlat --settle-load 10`, log scratchpad `flat-mac.log`). If it passes there: propose to the lead adding it to the Mac-only list in TeachBraille-CI (same rule as A; the audit itself is not loosened), then one more cloud run only once the lead agrees (19.86 of 25 used). If it fails on the Mac: a real contrast issue on the flat path map, fix the colour
- [x] (DONE 2026-11-20 00:47Z: Tests run 2 `3cd43637` FAILED, 55 of 56 passed, 93.0 min; hours logged: Teach Braille 3.20 h, all apps 19.86 of 25; follow-up above) (IN PROGRESS, not blocked: 2026-11-20 00:37Z Apple reports RUNNING since 23:17Z, about 80 of ~100 min; a poll in this session reads it every 10 min, then `hours` and one fyi) (STARTED 2026-11-19 23:08Z: Tests run 2 `3cd43637` on main `070aee4`, 17.63 h used before it; a background poll in this session watches it) (Jackson chose A, Inbox e7743a23; teachbraille-ios `070aee4` on main: TeachBraille-CI skips `AuditTests/testEveryWorldMap()` and `SliceTests/testAuditEveryScreen()`, run on the Mac before each release, docs/xcode-cloud.md) Xcode Cloud Tests run 2, off-peak, to prove it green: `python3 scripts/asc/xcode_cloud.py start tests` (about 1.6 h of the shared 25; 17.63 used), then `hours`, one fyi
- [x] (ANSWERED 2026-11-19 21:33Z: `testEveryWorldMap` PASSES on the Mac, 0 failures in 519 s (`ios test`, shared Pro Max); so the cloud renders the map differently, not a colour regression. Proposal with the lead, `teachbraille-cloud-contrast`: keep the two map/slice audits Mac-only in TeachBraille-CI, or keep them and accept a red cloud run; the audit itself is not loosened) (from Xcode Cloud Tests run 1, 2026-11-19 19:03Z to 20:42Z, 99 min, FAILED: 56 of 58 passed; the 2 failures are `AuditTests.testEveryWorldMap` and `SliceTests.testAuditEveryScreen`, every issue "Contrast failed" on secondary labels ("done", "0 of 6 lessons done", lesson and game names on the map, "New teams"). Both passed with 0 failures on the Mac at the 1.1 handoff, so first find what differs in the cloud (simulator device or runtime, appearance, the audit itself): download the run's result bundle and look at the flagged frames before touching any color. Do not loosen the audit) Xcode Cloud: why the contrast audit fails only in the cloud
  - 20:55Z findings (test log bundle, artifact `8f3bb044`; no test xcresult or screenshots were kept): 23 "Contrast
    failed" lines, all from 2 tests. Every other audit passed in the cloud on the same simulator (iPhone 17 Pro Max,
    iOS 27.2): testEveryScreen, testEveryGame, testLaterWorlds, World2/World3 audits, and the `-flat` (Increase
    Contrast) variants except two "flat path" map entries. So it is the world MAP (group colours, labels over the map
    art) plus one Slice screen ("New teams"), not the app at large. Next: run `AuditTests/testEveryWorldMap` on the
    Mac's Shared iPhone Pro Max A (same device and runtime) through `ios test --only`, off-peak, when `mac-sim` and
    swap allow. If it passes there, the cloud renders the map differently (pixel-based audit): propose to the lead
    whether those two stay Mac-only in `TeachBraille-CI`; never loosen the audit. If it fails there too, it is a
    real contrast regression since 1.1: fix the colours.
- [x] (DONE 2026-11-19 ~10:45Z: `ffbd2f3`, lead `e81e4852`) Bingo pill target-size: html `scroll-padding-top: 60px`, and `a11y:axe` also checks /learn/wrap-up after Mark this lesson complete. Checks through heavy: production build 1827, prettier, lint, geometry 0 in 2868 cells, axe 0 (the 1280px /learn/lower-wordsigns flag seen once on live did not recur), Word Game fit OK x4. The pill loop was dropped: axe passes a focus or anchor scroll on live WITHOUT the fix, so no check can hold the CSS; said so to the lead
- [x] (DONE 2026-11-19 ~08:55Z: `1f19795`, checks through heavy: jest 1827 in the production build, prettier, lint, tsc, oracle fixture unchanged, geometry 0 in 2875 cells, axe 0, Word Game fit OK x4; pushed once; live 404 read back for the Privacy link) Footer on the 404 page too (Jackson `f2e07040` "every page"): worktree `/root/braille-footer`, branch `footer-banner-deploy`, `app/not-found.tsx` renders Footer, the trust test now walks `not-found.tsx` too; UNCOMMITTED. Next: jest trust test, then the full "Before every merge" checks through heavy, ff `master`, push once, read back a 404 URL for the Privacy link, remove the worktree
- [x] (MOVED to Needs Jackson 2026-11-19 08:56Z: blocked on the Mac's swap, lead item `teachbraille-preview-swap`) Listing (d1) to (d4): preview turn
- [x] (MOVED to Needs Jackson 2026-11-19 ~14:30Z: held by peak hours until 19:00Z, lead item `teachbraille-preview-peak`; a timer in this session starts it at 19:01Z) Listing (d1) to (d4): preview turn, after 19:00Z

- [x] (2026-11-18 07:39Z GREEN: the 4 red tests rerun and passed on Shared iPhone Pro Max A (teachbraille-ios `966382c`), the other 6 passed at 05:58Z: World 2 and World 3 suites 10/10.) (2026-11-18: built, teachbraille-ios `c967ea2`, `23cfa46`: `PathTests` pin World 2's 8 stops and its cards, BrailleKit `swift test` 101/101 on the Mac; `World2Tests.swift` (audit, flat, largest text, map, eyes-free map to reward) and a `reward:<stop>` launch route. UI run 05:58Z: 6 of 10 passed; World 2 audit timed out (infra, rerun), World 3 eyes-free game player too weak for 4 choices (fix SliceRun.game, rerun); details docs/sessions/2026-11-17.md, last section (`ios test teachbraille --only TeachBrailleUITests/World2Tests --only TeachBrailleUITests/World3Tests`); tick when green. 2026-11-18 07:10Z: player fixed, teachbraille-ios `cdd9a0e` (reads the card through BrailleKit, learns from the miss panel); rerun of the 4 red tests next in the `mac-sim` queue since 06:21Z) World 2 (k to t) to World 1's test bar, in the app. Never change grouping or stop ids (saved progress). The website has no Meet the Six (only the unmerged `origin/redesign-oct-2026`): a web version is a new design, proposed to the lead, not built
- [x] (split 2026-11-18 09:55Z into the five items below; (b) and (c) done: promotional text on 1.1 and 1.1.1, support URL and the store name "Teach Braille" on 1.1.1, each read back; description and review notes on 1.1.1 aligned to "Teach Braille" 10:00Z, lead approved `3cd32b05`) App Store listing fixes
- [x] (moved to Needs Jackson with d1, blocked on the ios-toolkit split; MOVED to Needs Jackson 2026-11-19 ~04:00Z, blocked on ios-toolkit; d2 to d4 wait on it) Listing (d1): iPhone preview tour recording
- [x] (moved to Needs Jackson with d1, blocked on the ios-toolkit split; after d1; VPS: `scripts/preview-cut.sh`, then look at the frames) Listing (d2): cut the iPhone preview and review its frames
- [x] (moved to Needs Jackson with d1, blocked on the ios-toolkit split; after d2; same command with `ipad`, same load rule) Listing (d3): iPad preview turn, cut and review
- [x] (moved to Needs Jackson with d1, blocked on the ios-toolkit split; after d3; `asc-store.rb preview <file> IPHONE_67|IPAD_PRO_3GEN_129`, read back; nothing submitted) Listing (d4): upload both previews to 1.1.1
- [x] (DONE 2026-11-19 07:50Z: `ignoreCommand` dropped (`35215f4`), pushed `b0011d7..35215f4` 07:47Z, LIVE 07:50Z; /support 200, `apple-itunes-app` meta and footer Privacy link read back on 8 live pages. The ignoreCommand was the likely cause of the failed deploy.) (2026-11-19 03:47Z: PUSHED once, `4bbb3ad..4be4982`. Vercel deploy `dpl_FgNCeqaNBtpX2dzb2UE7s1mjA9XH` FAILED in the same second it was made ("Deployment has failed", not the rate-limit message). Live site unchanged: /support 404, no `apple-itunes-app` meta, no footer Privacy link, no app line. Logs not read: `npx vercel inspect --logs` was denied by the Claude Code permission check. Likely (unverified) cause: the new `ignoreCommand` in `vercel.json` (`eb5167f`) diffs against `VERCEL_GIT_PREVIOUS_SHA` (`0ac73c5`), which a shallow clone may not hold, so `git diff` exits 128 and Vercel fails the deploy. Proposed fix, waiting on the owner's okay for a second push: only diff when that commit is present, and build otherwise, e.g. `git cat-file -e \"$VERCEL_GIT_PREVIOUS_SHA^{commit}\" 2>/dev/null && git diff --quiet ...`, or drop the ignoreCommand. Read the logs first.) (Earlier: BLOCKED until about 2026-11-19 03:36 UTC, Vercel's 24 h build limit; the lead: no Vercel push tonight. `master` holds the support page `4bbb3ad`, `vercel.json` `ignoreCommand`, the site audit fixes and the Word Game fit `e926824`. 2026-11-18 ~23:55Z master moved: the course-end app line `76a788e` (Jackson `45cd71a2`) is merged and RE-CHECKED on it: production build (1825 tests), prettier, lint, tsc, oracle (fixture unchanged), geometry 0 problems in 2872 cells, axe 0, Word Game fit OK at all four sizes, all through heavy; on the push also read back the line on https://teachbraille.org/learn/wrap-up after Mark this lesson complete. Earlier PRE-CHECK 2026-11-18 ~14:20Z on local master `abb69f6`: production build (1822 tests), prettier, lint, tsc, oracle (fixture unchanged), geometry 0 problems in 2875 cells, axe 0, Word Game fit OK, all through heavy; if master has not moved, the night step is only the push and the read-back. Then: production build through heavy, push `master` ONCE, read back /support, the `apple-itunes-app` meta, the footer Privacy link, and `npm run a11y:wordgame-fit -- https://teachbraille.org`) Listing (a): push `master` once and read the site back
- [x] (LIVE 2026-11-19 07:50Z with `35215f4`) (merged with the support page, `4bbb3ad`; live with the same push) Site audit fixes: Smart App Banner (`itunes: { appId: '6833681749' }` in `app/layout.tsx`) and a visible Privacy link on the home page (today only "Policies" in the footer); can ride with the support page deploy. Goal: app installs from Safari visitors, and trust
  - (resolved, live with the item above) was BLOCKED 2026-11-18: same Vercel build limit as the item above; it goes live in the same single push after
    about 2026-11-19 03:36 UTC, then read back the `apple-itunes-app` meta and the footer Privacy link.
- [x] (MOVED to Needs Jackson 2026-11-19 08:58Z: `setup` denied by the Claude Code permission check, lead item `teachbraille-xcode-cloud-setup`) Xcode Cloud workflow for the iOS app
- [x] (GREEN 2026-11-18 07:39Z with World 2, see above) (2026-11-18: built with World 2, `23cfa46`: `PathTests` pin its 5 stops (the course teaches w last, so the range reads "u to w"); `World3Tests` subclasses `World2Tests`; UI run queued with World 2's) World 3 (u to z) to the same test bar
- [x] (MOVED to Needs Jackson 2026-11-19 09:00Z: waits for the afternoon, the lead's order not to message the studio session before then) unpossible.studio: send World 2 pictures
- [x] (MOVED to Needs Jackson 2026-11-19 09:01Z: 3 waits on the lead, 5 on the Mac swap) Next five
- [x] (MOVED to Needs Jackson 2026-11-19 09:01Z: proposal with the lead, `teachbraille-bingo-pill-target`) Bingo Beginner pill target-size

## Ready for Jackson's tap

Nothing waiting. Measure lessons 11, 15, 16 and wrap-up completed of opened with the dated reads.

- [x] LIVE 2026-12-21 16:04Z (`df31d73`, Jackson approved Inbox `581e0112`): seven course fixes in one push: phone fit for long sign names and Show me, lesson 11 notes, writer names a cell once, lower signs name their letter, Lower Wordsigns says its rule once, Lower Groupsigns shows 12 words, Wrap-up finish button first and Bingo open. Merged as checked (tree identical to the 11:25Z check apart from NEXT); Vercel build green. Read back on teachbraille.org at 375, 390 and 430: lesson 11 cards, lower cards, Lower Wordsigns, Lower Groupsigns with answers, wrap-up (not finished, to keep analytics clean); overflow measure 0 on every lesson. Seven worktrees and branches removed, local and remote.

Follow-up: at 375 the keyboard keys line still shows on touch in some writer states (live too).

- [x] LIVE 2026-12-22 00:36Z (`299e5bb`, Jackson approved Inbox `3e568457`): Reading Contracted Sentences shows six sentences to read (Show sentence, contractions, clearer intro, a tip that teaches); the home "Start the free course" opens lesson 1 ("Resume" for a returning learner). Merged as checked (tree identical to 341fa3e apart from NEXT); Vercel build green. Read back on teachbraille.org at 375, 390 and 430: lesson sentences, answers, tip, writer, wrong answer, locked practice, menu; home button lands on /learn/the-braille-cell at every size (no lesson finished). Both worktrees and branches removed, local and remote.

## Dated follow-ups (not before the date; moved out of the Queue 2026-12-20 so the foreman does not send them early)

- 2026-12-26 or later: goal-line completion (completed of opened) against docs/reviews/2026-11-18-learner-dropoff.md.
- 2027-01-05 or later: lesson 1 completed of opened against 62%; Search Console impressions for /games/\* and /practice; the admin "Meet the Six Practice" table (counts since 2026-12-20).

## Needs Jackson

- [x] LIVE 2026-12-17 13:30Z (`d684394`, lead's OK): game pages for search, a how-to-play section and LearningResource JSON-LD on all 16 game pages. Read back at 390 px on /games/bingo; all 16 pages carry both. Follow-up: check Search Console impressions for /games/\* in about four weeks (mid-January).
- [x] LIVE 2026-12-18 06:09Z (`195d284`, Jackson approved 965b1ede): Meet the Six letter practice a to z at /practice (3 worlds, 24 stops) and one link from the Games page. Read back at 390 px: first stop plays, all three worlds show, Games link present. Worktrees and branches removed. Follow-up: Search Console for /practice in mid-January; home-page link only if the lead asks.

- [x] Mark as spam (Inbox 4766f630): LIVE 2026-12-07, 38f6fbb. SQL run on Neon by the lead 17:48Z; admin Leads list not read back (needs the admin login).
- [x] LIVE 2026-12-22 16:11Z (`0885390`, Jackson approved Inbox 5202ddcc): World Braille Day name maker (digits and . , ! ?, share the card as a picture, Jan 4 home box, lesson 1 button). Pre-push build 2714 tests. Read back on teachbraille.org at 375/390/430: card, picture save, lesson link to /learn/the-braille-cell, home season link (Jan 4 box absent until Jan 4 05:00Z). Follow-up: on 2027-01-04 check the box shows on live.
- [x] Lesson 1 dot hint (Inbox 63387cb7): LIVE 2026-12-07, 38f6fbb. Measure lesson 1 completed of opened for 4 weeks against 62% (from 2026-12-08).
- [x] Private sessions (Inbox de443c75): LIVE 2026-12-07, 38f6fbb. 60 minutes, $75, plus the financial assistance line on /appointments.
- **DONE 2026-11-20 ~02:05Z: d1 to d4, both previews on 1.1.1 (COMPLETE), nothing submitted.** Was: **WAITS until 19:00Z UTC 2026-11-19 (peak hours, not a Jackson decision; lead item `teachbraille-preview-peak`)**: (UNBLOCKED 2026-11-19 14:21Z: Jackson restarted the Mac 14:17Z, swap 0 MB, `mac-sim` free. OFF-PEAK ONLY: start after 19:00Z. Check swap first (`ssh macbook "sysctl vm.swapusage"`, under 6144), then `cd /root/teachbraille-ios && git checkout preview-turn-split && TB_SKIP_STUDIO=1 hub-lock mac-sim --label "teachbraille preview turn iphone" -- bash scripts/preview-turn.sh iphone`, then d2 to d4 as in Needs Jackson. Do not push teachbraille-ios) Listing (d1) to (d4): preview turn, after 19:00Z
  - 2026-11-19 14:22Z: foreman sent it during peak (weekday 13:00 to 19:00 UTC); held, not started. Not a stop:
    it starts after 19:00Z.
  - (resolved 2026-11-20, done above) was BLOCKED until 19:00Z UTC today by the peak-hours rule (`/root/CLAUDE.md`: weekdays 13:00 to 19:00 UTC no
    simulator jobs unless Jackson himself asked; `heavy` holds new jobs until 19:00 too). Not a Jackson item and not
    filed: the block lifts by itself. Tried: 14:21Z swap 0 MB (`sysctl vm.swapusage`), `mac-sim` free, Mac awake.
    A timer in this session wakes it at 19:00Z to check swap and start. Nothing else in the Queue is open.
  - 2026-11-19 19:01Z to 19:34Z: three tries, NOT RUN, each refused by the script's own guards after it got
    `mac-sim` behind another project's test: load 26.5 (19:11Z), load 31.2 (19:24Z), swap 6649 MB (19:34Z). With the
    lock free the Mac sat at load ~25 (a VM, Spotlight, Mail). Guards not raised. Filed to the lead
    (`teachbraille-preview-contention`): needs a quiet Mac window. Next try: when the lead names one, or after 23:00Z.
  - 2026-11-19 23:08Z swap 8178 MB, not tried. 23:53Z STARTED: swap 5483 MB, load 6.6, `mac-sim` free; log in this
    session's scratchpad `preview-iphone.log`.
  - 2026-11-20 00:06Z d1 DONE: `testPreviewTour` passed (229 s), Mac
    `~/Downloads/TeachBraille-iOS/previews-1.1.1/recordings/preview-iphone.mov` (164 MB, 760 s: the recorder also ran
    through the 480 s load wait, so the tour is the last ~4 min). d2 (cut and frame review) in progress.
  - 2026-11-20 01:20Z d2 DONE: `Assets/app-previews-1.1.1/preview-iphone-886x1920.mp4` (28.0 s, 886x1920, H.264
    30 fps, stereo AAC, 11 MB) and its frame sheet `preview-iphone-frames.png`, both also on the Mac in
    `previews-1.1.1/`. Every frame is the app (no home screen). Poster frame candidate: the reward, about 21 s.
    LESSON: the simulator `.mov` has a variable frame rate, and seeking several times into it lands in the wrong
    place (the first cut put Speed Match where the reward should be and ended on the home screen). Cut from a
    constant-frame-rate copy: `ffmpeg -ss <start> -to <end> -i in.mov -vf fps=30,scale=886:-2 -g 30` first, then
    `preview-cut.sh` on that copy with times read from a 1 fps frame sheet of it.
    FOLLOW-UP (later round, not 1.1.1): the 30 fps copy lost the Speed Match flick (it shows only under some
    seeks into the raw file), so this preview has no game. Make `preview-turn.sh` write a constant-frame-rate
    recording, or transcode on the Mac, and add Speed Match for the second preview.
  - 01:30Z d3 NOT RUN: the queued job was stopped while still waiting for the lock (for the clear); rerun the
    same command next (`TB_SKIP_STUDIO=1 hub-lock mac-sim --label "teachbraille preview turn ipad" -- bash scripts/preview-turn.sh ipad`).
  - 2026-11-20 ~02:05Z d3 and d4 DONE. d3: the waiter started the turn 01:44Z (load 6.9, swap 5558 MB),
    `testPreviewTour` passed on Shared iPad (269 s). Cut from a constant-frame-rate copy (raw 786 to 1045 s):
    `Assets/app-previews-1.1.1/preview-ipad-1200x1600.mp4` (28.0 s, 1200x1600, H.264 30 fps, stereo AAC, 6 MB) and
    `preview-ipad-frames.png`, also on the Mac. Pieces `25-29,42-46,75-78,98-103,158-161,214-217,237-240,250-253`;
    every frame is the app, and this one has the Speed Match flick (~14.5 s). d4: `asc-store.rb preview` on 1.1.1,
    IPHONE_67 poster 00:00:21:00 and IPAD_PRO_3GEN_129 poster 00:00:23:00 (the reward), each polled to COMPLETE.
    Nothing submitted. The iPhone game follow-up below still stands.
  - 01:35Z d3 NOT RUN: got `mac-sim`, the memory gate shut the simulators (swap 6725 MB), then the script's own
    guard refused: Mac 1-minute load 31.1, not under 20 (exit 75). Guards not raised. A waiter in this session
    (scratchpad `wait-ipad.sh`, log `preview-ipad.log.wait`) checks every 5 min until 04:10Z and starts the same
    command once load is under 15 and swap under 6144 MB.
  - (was) 01:22Z d3 QUEUED for `mac-sim` behind sanger-phone's test (swap 5805 MB, load 15.5); log scratchpad
    `preview-ipad.log`. Cut it the same way (constant frame rate copy first, 1200x1600).

- **WAITS on the lead (09:01Z)**: of the Next five, 1, 2, 4 are done; 3 (website World 2 plan) waits on the lead; 5 (iPad audit for 1.1.1) needs the Mac, held by the same swap block as the preview turn. Return when the lead answers or swap reads under 6144. The item: (2026-11-18 08:55Z: every item above is blocked, so five next items went to the lead, Inbox `a2958c1b`:
  1 the iOS app offered at the end of the course, 2 Word Game fits 320 by 568, 3 website World 2 plan,
  4 learner drop-off review, 5 iPad audit for 1.1.1. Lead's answer: 2 now (DONE 2026-11-18 ~09:50Z: merged to `master` locally,
  `e926824`, axe 0 on the production build (the earlier single violation did not recur), fit OK at 320x568,
  375x667, 390x844, 430x932; NOT live: rides in the single push after the Vercel limit; worktree removed); 4 DONE 2026-11-18 ~14:15Z (Jackson approved `d4048fe3`; one read-only aggregate read, `docs/reviews/2026-11-18-learner-dropoff.md`, copied to the Mac: half who open a lesson never finish one, 80 of 129 finishers stop within lessons 1 to 3; four ideas proposed, nothing built); 5 when the Mac allows; 1 DONE 2026-11-18 ~23:55Z (Jackson approved `45cd71a2`): merged to local `master` `76a788e`, the approved sentence after "Explore the practice games any time." once the last lesson is finished, linked to the App Store (`lib/app-store.ts`), held by `__tests__/course/app-line.test.tsx`; NOT live: rides the single push; 3 waits) Next five

- **WAITS until the afternoon of 2026-11-19 (the lead, 2026-11-18 08:45Z: do not message the studio session before then)**: at 09:00Z `unpossible-studio-ac` is up and idle, not messaged. From 12:00Z UTC, return it to the Queue and send it the path of all four pictures (Mac `~/Downloads/TeachBraille-iOS/world2-studio/iphone/`). The item: (2026-11-18: the studio session `unpossible-studio-ac` owns it and built World 2 into https://unpossible.studio/play/teachbraille/ on its branch `tb-world2` (cells generated from our `lib/braille/ueb.ts` LETTER_CELLS on master; copy checked and approved here). Live when its light duty and Vercel limit lift; the "Teach Braille" rename there waits for 1.1.1's release. Left for us: send it the path of World 2 screenshots (taken 07:56Z, Mac `~/Downloads/TeachBraille-iOS/world2-studio/iphone`; the reward shot is being retaken in the queued preview turn, then check it and send the path). `/root/braille-unpossible` is a clean worktree of this repo on `unpossible-analytics`, already merged to `master`) unpossible.studio: a playable Teach Braille update that shows the new world
  - 2026-11-18 10:20Z: the reward retake is done and good (names s4, "New teams, o, p"); all four pictures are in
    the Mac's `~/Downloads/TeachBraille-iOS/world2-studio/iphone/`. Waits only on the studio session's return. Do not message the studio session: the lead, 08:45Z, says it is shut down until the afternoon of
    2026-11-19. Send it the path (all four pictures) then.

- **SETUP DONE 2026-11-19 ~14:45Z (Jackson yes, 86e57e61, closed by fyi 3f86b60f)**: TestFlight `4f7f6063` (scheme TeachBraille) and Tests `6ffc67f5` (TeachBraille-CI) created, manual only; Default disabled. Pushes to teachbraille-ios no longer start builds. Done 20:45Z: Tests run 1 FAILED (56 of 58, contrast audit only, Queue item), 1.65 h (17.63 of 25 shared), Mac clone deleted. Was: **BLOCKED, waits on the lead or Jackson to allow `xcode_cloud.py setup` (lead item `teachbraille-xcode-cloud-setup`, filed 08:58Z)**: the auto-mode permission check denied it ~00:55Z; not retried, not routed around (a foreman send is not approval). Return to the Queue once allowed: `setup`, then `start tests`, then delete the Mac clone `~/teachbraille-ios-cloud`. The item: (2026-11-18: no product exists; the API cannot make one. Tooling ported from Chirp, teachbraille-ios `b292ad4`: `ci_scripts/ci_post_clone.sh`, `scripts/asc/xcode_cloud.py` (status, setup, start, hours), `docs/xcode-cloud.md` with the click steps. Mac clone `~/teachbraille-ios-cloud` ready; the Create Workflow clicks (they need Jackson for the GitHub grant) are one step on sanger-1's noon item `fdfa8e51` (lead, 2026-11-18). CI test plan DONE 2026-11-18 ~14:35Z (teachbraille-ios `f142ca5`): scheme `TeachBraille-CI` in project.yml skips RecordingTests, StoreShotTests, WorldShotTests, PlainDotsShotTests, AuditProbeTests, and the "Tests" workflow runs it; unverified until the first cloud run. Then: `setup --dry-run`, `setup`; `start tests`; delete the Mac clone) Xcode Cloud workflow for the iOS app (4.47 of 25 shared hours used this month), then the iOS 27.2 build and tests green there; one Inbox line with the first green run
  - (resolved 2026-11-19, setup done above) was BLOCKED 2026-11-18: waits on the Create Workflow clicks (Jackson's GitHub grant), already in the Inbox as a
    step on the lead's noon item `fdfa8e51`; not filed again.
  - 2026-11-18 ~23:15Z: `status` and `setup --dry-run` both say no product. The API lists 6 products
    (ScreenReceipts, LeftSaid, Chirp, KegFold, PlotSlop, SimSunday) and 9 repositories, none for Teach Braille.
    Expected: the lead corrected at ~23:20Z that Jackson has NOT started the Create Workflow yet (the earlier
    "clicks are done" was a suggested prompt, not his message). Step `teachbraille` not confirmed. Waits for the
    lead to say he has done the clicks; then `status`, `setup --dry-run`.
  - 2026-11-19 ~00:55Z: the product EXISTS (TeachBraille `f51782f6`, repo `teachbraille-ios` `59b4ebec`, workflow
    Default `ECB65507`, enabled, AUTOMATIC START on any branch change, 0 runs). Step `teachbraille` CONFIRMED on
    /api/system/xcode-setup. `setup --dry-run` clean (would create TestFlight and Tests on `TeachBraille-CI`,
    disable Default). The real `setup` was DENIED by the Claude Code auto-mode permission check
    (Destructive or Unwanted Actions); not retried, not worked around; waits on Jackson or the lead to allow it.
    Until Default is disabled, DO NOT push teachbraille-ios: any push starts a Default build and spends shared
    hours. The yellow warning on the scheme: `TeachBraille.xcodeproj` is not in git (`ci_post_clone.sh` makes
    it with xcodegen), so Apple cannot read the scheme when it looks at the repo; expected, proven or not only
    by the first run (no other app has a green cloud run yet; ScreenReceipts' first three failed 00:20 to 00:36Z).

- **(resolved 2026-11-20: previews done, see d1 to d4 above) was BLOCKED 08:56Z, waits on a Mac restart (lead item `teachbraille-preview-swap`)**: swap 7214 MB at 08:56Z, guard 6144. A restart is not one of the Jackson-lane reasons, so it is filed to the lead, not his Inbox. Return it to the Queue when swap reads under 6144 (`ssh macbook "sysctl vm.swapusage"`). The item: (2026-11-19 08:51Z NOT RUN: `preview-turn.sh` refused at its own guard, "Mac swap in use 7270 MB is not under 6144 MB" (exit 75); retry off-peak when the Mac's swap has fallen, same command; 08:53Z still 7246 MB used, not retried; check `ssh macbook "sysctl vm.swapusage"` first, and the next off-peak window is after 19:00Z. BLOCKED 08:54Z: swap 7230 MB with NO simulator booted and `mac-sim` free, so it is held by something else on the Mac and rarely falls before a restart; the guard (`TB_MAX_SWAP_MB`, 6144) exists because two turns died at 6.6 GB on 2026-11-18, so not raised. Filed to the lead, ref `teachbraille-preview-swap`: recommend a Mac restart, then run off-peak. Do not resend until the lead answers or swap reads under 6144) (unblocked 2026-11-19 07:55Z: ios-toolkit `20b2237` pushed, `ios test --build-only / --without-building / --settle-load N`; teachbraille-ios `3a730f8`, since 11:08Z on its own branch `preview-turn-split` (local main reset to origin/main; NOT pushed until Jackson allows the Xcode Cloud setup, lead 86e57e61) makes `scripts/preview-turn.sh` build once, wait for the Mac's load under 10, then record and test without building) Listing (d1) to (d4): requeue the preview turn, off-peak only (not weekdays 13:00 to 19:00 UTC): `cd /root/teachbraille-ios && TB_SKIP_STUDIO=1 hub-lock mac-sim --label "teachbraille preview turn iphone" -- bash scripts/preview-turn.sh iphone`, then d2 to d4 as in Needs Jackson below

- **DONE 2026-11-19 07:50Z (the lead, 07:11Z: footer first, then the split): footer Privacy link and Smart App Banner LIVE on every page (`35215f4`); 404 page follow-up in the Queue.** Was: **Waits on the ios-toolkit split (Jackson's own order), moved out of the Queue 2026-11-19 05:30Z** so the
  foreman stops resending it. Start it the moment the lead says the split landed or that the deploy may go first
  (lead item `teachbraille-footer-banner-order`). The full item:
  - [x] (DONE 2026-11-19 07:50Z with the item above, `35215f4`; this was: BLOCKED, by Jackson's own order, until the lead's ios-toolkit split lands (`ios test --help` shows `--without-building`); rechecked 05:28Z and 05:29Z, not there; filed to the lead `teachbraille-footer-banner-order`. Tried: nothing else, on purpose: the foreman approves nothing and cannot override his order.) (Jackson, Inbox `f2e07040`, 2026-11-19 ~05:05Z: "After the ios-toolkit split, add a footer link to the privacy page on every teachbraille.org page, and the Smart App Banner meta tag ... on every page. ... Deploy, check one page at 390 wide, one fyi line. Off-peak only." Off-peak = not weekdays 13:00 to 19:00 UTC. ORDER: start after the ios-toolkit split lands (`ios test --help` shows `--without-building`; not there at 05:09Z). STATE: the banner (`itunes: { appId: '6833681749' }` in `app/layout.tsx`, so every page) and the footer Privacy link (`components/Footer.tsx`) are already on origin/master, NOT live because the 03:47Z Vercel deploy failed (item (a) below). Every page uses Footer except `app/admin/page.tsx` (private, leave it), `app/summer/checkout/page.tsx` and `app/summer/success/page.tsx` (add Footer there, worktree). PLAN: worktree; Footer on the two summer pages; a test that every public page renders the Privacy link and the layout has the itunes meta; fix the Vercel `ignoreCommand` (item (a)); full production build and the "Before every merge" checks through heavy; push once (this is Jackson's okay to deploy); read back the meta and the footer Privacy link on https://teachbraille.org at 390 wide (plus /support, the app line on /learn/wrap-up, Word Game fit); one `needs-you --lane fyi` line) Footer Privacy link and Smart App Banner on every page, deployed
    - WAITING 2026-11-19 05:28Z (foreman push 1): the ios-toolkit split has still not landed (`ios test --help` has
      no `--without-building`; ios-toolkit HEAD `3254d00`). Jackson's own order puts this after it, and the foreman
      approves nothing, so not started. The lead holds the split (`teachbraille-preview-split`). Every other Queue
      item is blocked too (see each).

- **Listing (d1) to (d4): UNBLOCKED 2026-11-19 07:55Z (split pushed, ios-toolkit `20b2237`); requeue item at the top of the Queue.** Was: BLOCKED on tooling, filed for the lead (`teachbraille-preview-split`,
  2026-11-19). Three Mac tries failed before any test ran (memory kill, abrt, then `Timed out waiting for AX loaded
notification`), the third because our own build-for-testing raises the Mac load and the test runner starts under it.
  `ios test` has no build-only / test-only split for the simulator (checked 2026-11-19 ~04:00Z, still none), so
  `preview-turn.sh` cannot wait for a quiet Mac between build and test. Needs: `ios test --without-building` (or
  build-for-testing, wait for load under 10, then test-without-building) in ios-toolkit. Then requeue:
  `cd /root/teachbraille-ios && TB_SKIP_STUDIO=1 hub-lock mac-sim --label "teachbraille preview turn iphone" -- bash scripts/preview-turn.sh iphone`.
  Full history of the tries: git history of this file (the d1 Queue line before 2026-11-19).

- Inbox `718cc276`: plug in his iPhone for the 1.1.1 review recording (app-review part 2).
- iOS 1.1.1 is set up in App Store Connect; `submit` only on his word, given in the session that runs it.
- World Braille Day stays as is until Delaney's answers (due December 5, through the lead); then copy in, checks, merge.

## Notes (detail for the queue; older items below)

1. [ ] **Practice world 2, letters k to t** (Jackson: build it now, same quality bar as a to j, same Meet the Six
       mechanic). Find how world 1 (a to j) is built and tested first and match it: every question enumerated and tested
       in `lib/games/`, `brailleInventory()` registered, `npm run braille:oracle` clean, geometry and axe through `heavy`,
       worktree, then merge to `master` (deploys) when green. Ship the site audit fixes (item 0b: app banner, home
       Privacy link) in the same deploy if ready. One Inbox item with screenshots once it is live.
2. [ ] **iOS on the 27.2 SDK, in Xcode Cloud** (lead via sanger-75, 2026-11-18: plain unit and simulator tests go to
       Xcode Cloud first; `mac-sim` is only for XCUITest recordings and hinge tests). The `ios test` run on the Mac was
       stopped 23 min in, before any test ran. No Xcode Cloud workflow is on record for Teach Braille (no `ci_scripts`;
       API not queried): set one up (item 000), run the tests there (POST /v1/ciBuildRuns), then one Inbox line with the
       first green run.
3. [ ] **Xcode Cloud workflow** for the iOS app, builds and simulator tests (item 000).
4. [ ] **Practice world 3, letters u to z**, the same way, after world 2 is live.
5. [ ] **unpossible.studio**: a playable Teach Braille update showing the new world (item 0a (3)).

Waiting, not to start: World Braille Day stays as is until Delaney's answers (due December 5, through the lead);
the iOS 1.1.1 `submit` needs Jackson's word in the session that runs it.

In order. The latest session handoff is `docs/sessions/2026-11-20.md` (before it, `docs/sessions/2026-11-19.md`).

0. **`/world-braille-day`: built, waiting on Delaney's copy** (Jackson approved the build, Inbox, 2026-11-17: "Build
   the /world-braille-day page as scoped. The outreach note waits for Delaney."). Branch `world-braille-day`, pushed,
   latest `6de8b71`. Review page: https://claude.ai/artifact/Qdmre6tGd3F4GooD5Bi3QA. Do not open a PR without asking.
   - [x] Page, name box, printable card, classroom paths, teachers and app sections.
   - [x] Long-name fit fix (`18ea5ad`); sitemap entry, December-January home link, scroll region and hint for long
         rows on phones, axe now also checks a long name (`6de8b71`). All checks green (handoff, "Third session").
   - [x] Review page with screenshots and the print card; worktree removed.
   - [ ] **Waiting on Jackson's Inbox `teachbraille-wbd-copy`** (due December 5): Delaney's paragraph, keep or drop
         the paid-lessons line, an alphabet sheet or not. Approve there means go live with the draft as is.
         Jackson's reply, 2026-11-17: the lead emailed Delaney the three questions from his Gmail and watches for her
         reply; the lead passes her answers to this session. Do not email her or chase. Keep the branch ready (no
         changes to it meanwhile unless `master` moves under it). When the answers come: new worktree on the branch, put the copy in, run the full "Before every merge" checklist in
         `docs/accuracy/HANDOFF.md` (oracle, build, geometry, axe), merge to `master` (that deploys), live by
         December 15. Then check the live page and the sitemap.
   - [ ] The outreach note waits for Delaney (Jackson, 2026-11-17). Nothing to do until she answers.
         **Mac released (Jackson, 2026-11-18):** macOS 27.2.1, Xcode 27, iOS 27.2 runtimes; four shared simulators
         (Shared iPhone Pro Max A/B, Shared iPad, Shared iPhone Duo). Use them through `mac-sim` with
         `IOS_SIM_DEVICE="Shared iPhone Pro Max A"` (the app's own setting is `auto`). Follow the Mac disk policy in CLAUDE.md.

1. **Xcode Cloud for Teach Braille iOS** (Jackson, 2026-11-17, Mac disk policy in `CLAUDE.md`; needs no Mac):
   set up or fix the Xcode Cloud workflow (App Store Connect API from the VPS; key path in the Mac's
   `~/.sanger-build/secrets.env`, so find the VPS-side copy or ask) and move the build and simulator tests there.
   Check first what exists (ciProducts / ciWorkflows for app 6833681749). Stay within the 25 free hours; never pay.

2. **When the Mac is back, first job:** rebuild Teach Braille iOS and rerun its tests on the new iOS 27 simulator
   (`ios build` / `ios test`, which take `mac-sim`). Details in `teachbraille-ios`'s own docs.
   0b. **Site audit fixes, in the next deploy** (Jackson, 2026-11-17; keep the World Braille Day branch separate: own
   worktree and branch off `master`, ship with (1) below or on its own when green):

- [x] (LIVE 2026-11-19, `35215f4`) Smart App Banner: `itunes: { appId: '6833681749' }` in the root `metadata` of `app/layout.tsx` (renders
      `<meta name="apple-itunes-app">`; none today). Test that it renders.
- [x] (LIVE 2026-11-19, `35215f4`) A visible Privacy link on the home page. Today the footer (`components/Footer.tsx`) links only "Policies"
      (`/policies`); check what `/policies` says about the studio tracker and analytics, link it as "Privacy"
      (an anchor if it has a privacy section), and make sure the home page shows it. Test it; no em dashes.
- [x] (LIVE 2026-11-19, `35215f4`) Checks through `heavy`: build, axe. Then merge to `master` (that deploys) and check live.
      0a. **Jackson, 2026-11-17 (Sessions message), next work, in this order:**
- [x] (LIVE 2026-12-18, `195d284`: all three worlds a to z at /practice) **(1) The second world of the free practice:** letters k to t with the same Meet the Six mechanic, then u
      to z. Same liblouis checks (`npm run braille:oracle`, inventory registration) and axe pass, all through
      `heavy`, in a worktree. **Deployed when green** (his words; merge to `master` deploys). When it is live, file
      **one** Inbox item with screenshots (`needs-you`, for the lead).
- [x] (READY 2026-11-18 07:58Z: master merged into the branch (`ec9b55b`, `5a46836`; one conflict: the axe
      page list, now both `/support` and `/world-braille-day`); `scripts/wbd-golive.sh`: `check` runs the
      whole merge list, `merge` merges and pushes master (deploys), `live` reads page, sitemap, geometry and
      axe back from teachbraille.org. First `check` all green: 1922 tests, oracle fixture unchanged, geometry
      0 problems in 2966 cells, axe 0. Branch pushed (`f587724`). When Delaney answers: copy in, commit,
      `check`, `merge`, `live`. If master moves first: `git merge master` on the branch, rerun `check`. 2026-11-18 ~13:40Z: master merged in again (`2c6f610`, pushed; a branch push costs 0 Vercel builds), `check` all green: geometry 0 problems in 2952 cells, axe 0, oracle fixture unchanged. On the way, fixed: `wbd-golive.sh` left next-server running and an orphan from a deleted worktree answered later checks (`43b4143`); master `d5d4ac3` (prettier on session notes), `575bd7c` (check-axe finishes the floating CTA's fade before measuring). The lead holds the merge to master until he has read what changes (the page goes live with the draft copy)) **(2) World Braille Day launch ready to go live the minute Delaney answers** (he emailed her; answers by
      December 5). Prepare everything short of her copy: a script or exact command list for copy in, checks,
      merge, live check of the page and `sitemap.xml`. Keep the branch merge-clean with `master` (rebase or merge
      `master` into it after (1) lands, then rerun checks).
- [x] (DROPPED 2026-12-20, the lead on 56a1c5fd: Jackson's rule, Teach Braille stays separate from the studio; unpossible.studio does not show it) **(3) A Teach Braille playable update on unpossible.studio that shows the new world.** Find where that
      lives first (a worktree `/root/braille-unpossible` on branch `unpossible-analytics` exists and may belong
      to another session: look, do not touch until known). Follow that project's own deploy rules.

1. **iOS 1.1.1: set up, not submitted** (1.1 approved, Jackson, 2026-11-17). Done in App Store Connect the same
   day: `newversion` (PREPARE_FOR_SUBMISSION), `build 202611170158`, `whatsnew` and `notes` (read back identical),
   `autorelease` (AFTER_APPROVAL), review recording attached (COMPLETE). **Left: `submit`, only on Jackson's word in
   the session that runs it.** Original steps, for reference: when Apple approves iOS 1.1, on the Mac (`source ~/.sanger-build/secrets.env && cd ~/Studio/Builds/teachbraille-ios`):
   `TB_VERSION=1.1.1 ruby scripts/asc/asc-store.rb newversion`, `build 202611170158`, `whatsnew`, `notes`,
   `autorelease`, `attach ~/Downloads/TeachBraille-iOS/review-recording/TeachBraille-App-Review-1.1.1.mp4`. Then
   `submit` only on Jackson's word, given in the session that runs it. Details: `teachbraille-ios/docs/1.1.1/HANDOFF.md`.
   **Apple outage, 2026-11-17** (Jackson, from ~16:45 UTC; App Store Connect and Xcode Cloud down around 19:20 UTC,
   recovery partial): check https://developer.apple.com/system-status/ first. Treat App Store Connect, TestFlight
   or altool 5xx and timeouts as Apple's: retry at 1, 5, 15, 30 min, for up to 3 hours, before calling anything
   broken. Never re-upload a build that already reached processing. No Inbox items for Apple 5xx alone.
2. **Optional**: iPad audit and layout checks for 1.1.1 on a temporary iPad simulator, when the Mac has room.
3. **Optional, needs a request first**: the website's Word Game is 50 px too tall to show board and keyboard together
   at 320 by 568 (fits at 375 by 667 and up). Not changed.
