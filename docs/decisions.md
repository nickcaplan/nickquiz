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

**Reveal all never moves the page.** Tapping it swaps the question lines for the
answers in place, so the reader keeps their place and the page never scrolls
itself. Only tapping one question scrolls, to keep that question in view. The
first version scrolled the round to the top of the screen, and the per-question
handler fired once per card, so a reveal could pull the page 200-600px under the
reader's thumb (fixed 1 January 2027).

**Answers in the accent colour, question in white.** Once a card is open the
answer is the thing being read aloud, so it carries the colour and the heavier
weight.

**The answer sheet stays a Google Doc.** Teams write on paper, so the print copy
is a Doc, linked quietly in the footer. The site is the phone copy; neither
replaces the other.

**`noindex` while it is unlisted.** The answers are on the page, so it stays out
of search until Nick says otherwise.

**The quiz has a mark, and it carries the name.** The brass Q from the favicon
sits top right of the masthead, the same mark that opens the share card, so the
icon, the home-screen icon and the preview are one thing. The share card uses the
full 1200x630 width: the words on the left, the mark large on the right. It is
built to survive the 1.6:1 crop WhatsApp makes of it, and it carries no typed
address, so a change of address cannot leave it wrong (1 January 2027).

**The masthead carries the maker, not the quiz.** The brass Q said nothing the
eyebrow beside it did not already say, so it read as decoration. The mark is now
Nick's photo in a thin brass ring with "Made by Nick" beside it, linking to
websitesbynick.co.uk exactly as the footer credit does, so the top right of the
page is his work rather than a letter. It keeps the Q's size and place: the face
is 56px in the same corner, with the name set under it in the eyebrow's own
letterspaced caps, a step smaller, on one line and flush with the face's right
edge, so the pair reads as a signature rather than a badge. Under 340px the name
would crowd the eyebrow, so the face carries the mark alone and the link keeps
its label. The Q stays as the favicon, the home-screen icon and the share card,
where it is the quiz's own identity rather than the maker's (1 January 2027).

**A questions-only view, switched by the URL.** `?questions` (and Nick's
shorthand `?=questions`, plus `?mode=questions` and `?view=questions`) shows the
questions with no answers at all: the answers are taken out of the page rather
than hidden behind a tap, the reveal-all buttons and the chevrons go, and so does
the footer link to the answer sheet, which would otherwise be the way round it.
The standfirst says so and the tab title adds "- questions only", so a screen
sharing the quiz cannot be mistaken for the normal page. Nothing is a separate
build: the switch is read before the first paint so answers never flash up, and
the normal page is untouched. Without JavaScript the view falls back to the
normal page, which is the only thing it can do on a static host (1 January 2027).
