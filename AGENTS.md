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
- Every page needs a favicon, a home-screen icon and a share card with the
  occasion and the year on it.
- Before it goes live: the design and UX pass, screenshots at 320, 390, 1280 and
  1440, contrast checked, and a click-through of every reveal on the live page.
  See `qa/README.md`.
- Keep the page `noindex` while it is unlisted.

## Deploy key

The repository has one deploy key, `quiz site deploy`, added 30 December 2026 with
write access to `nickquiz` only. Nick approved keeping it on 31 December 2026: this
is a very low risk website. It can push branches, not `main`, so changes still go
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
