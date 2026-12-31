# Decisions

**30 December 2026: a static site, not an app.** One page, no framework, no build
server. Cloudflare Pages serves the files. The page has to work on a phone in a
room with poor signal, and it has to still work next year without anyone
maintaining it.

**Content is separate from the shell.** The quiz lives in `quizzes/<slug>.js`;
`build.js` renders it through `templates/shell.html`. Nick runs quizzes often, so
a new quiz should be a data swap, not a rebuild.

**Native `<details>` for revealing an answer.** No jump links, no separate answer
page, no JavaScript needed to read an answer. Opening a question does not move
you to a different page, and it works with a keyboard and with a screen reader.

**A sticky row of round chips.** The page is long. The chips mark the round you
are in as you scroll, so you always know where you are, and one tap takes you to
another round. On a phone the row scrolls sideways rather than wrapping.

**Reveal all, per round.** The quizmaster needs to scan a whole round of answers
without tapping five times, so each round has a reveal-all that also turns back
into hide-all. Answers stay hidden by default so a team cannot read ahead.

**Answers in the accent colour, question in white.** Once a card is open the
answer is the thing being read aloud, so it carries the colour and the heavier
weight.

**The answer sheet stays a Google Doc.** Teams write on paper, so the print copy
is a Doc, linked quietly in the footer. The site is the phone copy; neither
replaces the other.

**`noindex` while it is unlisted.** The answers are on the page, so it stays out
of search until Nick says otherwise.
