# Rules for anyone (or any agent) working here

- Content and shell stay apart. A quiz is a data file in `quizzes/`; the page is
  `templates/shell.html` plus `build.js`. Do not hand-edit `index.html`.
- Never change an answer without checking it against a source first, and say in
  the commit what the source was. Anything about the current year needs a live
  source, not recall.
- Keep questions and answers exactly as verified. Fixing a typo is fine; rewording
  an answer is a content change and needs the source re-checked.
- The answer sheet is the Google Doc linked in the data file's `sheet.url`. It is
  the print copy. The site is the phone copy.
- Design rules for this site: dark by default, one accent colour, two font
  families at most, no decorative script, 44px minimum tap targets, no huge
  display type, the first screen carries the facts and the first questions.
  Whitespace is kept tight on purpose.
- Never ship placeholder or "coming soon" wording. If it is not ready, leave it out.
- British audience: miles, feet, pounds, stones. Never metric - no kilometres,
  metres, kilograms, litres or Celsius in a question, an answer or the copy.
- Ordinals are numerals with their suffix: 1st, 2nd, 3rd, 21st. Never "first" or
  "second" spelled out, and never a bare "one" or "two" where an ordinal is meant.
  Dates and positions carry the suffix too: 1st January 2026, not 1 January; the
  21st member, not the 21 member.
- `node tools/checks.js` fails the build on metric units or ordinal words, so both
  rules hold for every future quiz, not just this one.
- Every page needs a favicon, a home-screen icon and a share card with the
  occasion and the year on it.
- Before it goes live: the design and UX pass, screenshots at 320, 390, 1280 and
  1440, contrast checked, and a click-through of every reveal on the live page.
  See `qa/README.md`.
- Keep the page `noindex` while it is unlisted.
- A marking rule is content. Changing an `accept` list, a `veto`, a `rejects`
  entry or a tolerance changes what counts as right, so check it against the answer the same way,
  and say so in the commit. `answers.html` is built from the same data: never edit
  it by hand.
- The score stays on the player's own device. There is no account, no server and
  no leaderboard: do not add one without Nick asking for it.

## Deploy key

The repository has one deploy key, `quiz site deploy`, added 30 December 2026 with
write access to `nickquiz` only. Nick approved keeping it on 31 December 2026: this
is a very low risk website. `main` is protected by a branch rule, so changes go
through a pull request.

## Changes go through a pull request

`main` is protected. Nothing lands on it without a pull request and green checks.

- Branch, commit, push the branch, open a pull request against `main`.
- `Checks` must pass: the page rebuilds from its data and matches what is
  committed, `node tools/checks.js` passes, and the headless Chrome self-test
  passes at 390 and 1280 (`sh tools/selftest.sh`).
- Merging also needs two verdicts on the pull request, each a comment whose first
  two lines are exactly:

  ```
  Verdict: QA PASS
  Head: <full 40-character commit SHA>
  ```

  and the same for `Verdict: Code review PASS`. Only the repository owner's
  comments count, only the newest verdict per role counts, and it must name the
  current head commit. A new commit means both verdicts again. The `Verdict gate`
  workflow reports the required status `QA + code review`.
- A content swap for a future quiz follows the same path: data file, rebuild,
  pull request, checks, verdicts, merge. Do not push content straight to `main`.
- Delete the branch after merging.
