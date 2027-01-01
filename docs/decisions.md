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
letterspaced caps, a step smaller, centred on the face rather than flush with
its right edge, so the pair reads as a signature rather than a badge. The
masthead is a two-column grid: the eyebrow and the title run down the left, the
mark sits in the right column centred on the title's line, so the title and the
mark share a row instead of the mark floating above the title. The name carries
a small outbound arrow, because the mark leaves the page for Nick's site and a
photograph on its own does not say so. Under 340px the name would crowd the
eyebrow, so the face carries the mark alone and the link keeps its label. The Q stays as the favicon, the home-screen icon and the share card,
where it is the quiz's own identity rather than the maker's (1 January 2027).

**The counts line is gone.** "40 questions · 3 tie-breakers · 7 spares" sat
under the standfirst as a second line of small print. It was decoration dressed
as information: the chips row already shows every round, the tie-breakers and
the spares, and a room playing the quiz does not need the totals. Removed on
Nick's word (1 January 2027).

**The quiz homepage hides the answers; the URL puts them back.** A quiz page
that shows every answer is no use to a room playing it, so the answers are gone
by default: they are taken out of the page rather than hidden behind a tap, the
reveal-all buttons and the chevrons go, and so does the footer link to the
answer sheet, which would otherwise be the way round it. `?show` (and Nick's
shorthand `?=show`, plus `?show=1`, `?mode=show` and `?view=show`) brings the
tappable-answers page back, word for word what the site used to be. The
standfirst swaps between the two: the homepage says "Questions only. Contact
Nick for the answers." and the show view keeps the intro. The tab title adds
"- questions only", so a screen sharing the quiz cannot be mistaken for the
normal page. Nothing is a separate build: the view is set on `<html>` before the
first paint so answers never flash up, and it defaults to questions, so a
JavaScript-free browser gets the safe page rather than the answers (1 January
2027).
