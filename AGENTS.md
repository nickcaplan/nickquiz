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
