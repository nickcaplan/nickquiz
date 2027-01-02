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
Nick's photo in a thin brass ring with "Made by Nick" under it, linking to
websitesbynick.co.uk exactly as the footer credit does, so the top right of the
page is his work rather than a letter. The face is 56px in the same corner the Q
sat in, with the name in the eyebrow's letterspaced caps, a step smaller, centred
on the face, so the pair reads as a signature rather than a badge. The mark sits
up in that corner, level with the first line of the title rather than centred on
the title's line: Nick wanted the face higher, more like it is in the corner. The
name carries a small outbound arrow, because the mark leaves the page for Nick's
site and a photograph on its own does not say so. Under 340px the name would
crowd the title, so the face carries the mark alone and the link keeps its label.
The Q stays as the favicon, the home-screen icon and the share card, where it is
the quiz's own identity rather than the maker's (1 January 2027).

**One title, not an eyebrow and a heading.** "NEW YEAR'S EVE 2026" over "The
quiz" said the same thing twice and read as two titles that did not belong
together, so the masthead carries a single h1: "New Year's Eve Quiz 2026", with
the year closing it in the brass the eyebrow was set in. The quiz's own name
lives in the data as `headline`, so a future year only changes the year. On a
phone the title wraps to two lines beside the mark; on a laptop it is one (1
January 2027).

**No next-round cards on the questions page.** Each round ended with a card
saying "Next: round 2, What will happen in 2027". On a page with no answers they
are just another thing between the rounds, so the questions view removes them
along with the reveal buttons and the sheet link. The ?show page keeps them,
where they still walk you through the answers; Nick has been shown both and can
say if they should go there too (1 January 2027).

**The contact line is italic, and ends in his address.** "Questions only." came
off the standfirst: the page is questions only and the tab title says so, so
saying it again over the questions read as a warning rather than a welcome. What
is left is one italic line, "Contact Nick for the answers:",
ending in hello@websitesbynick.co.uk as a mailto, so a team that wants the answers
taps the address instead of writing it down. Italic sets it apart from the
questions below without a box or a rule. The address is the business one from
Mythic Beasts, the same mailbox his site and his outreach use (1 January 2027).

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

**No round subheadings.** The title is enough to identify each round; remove the explanatory lines beneath round titles, including the tie-breaker and spare sections (1 January 2027).

**Players keep their own score, on their own phone (2 January 2027).** Nick asked
for the quiz to be playable, not just readable: answers entered, marked, and a
score kept. Marking happens in the browser, because the answers are on the page
already and a party does not need a referee. There is no leaderboard and no
account: a score is for the person holding the phone, and the page asks nothing of
anyone standing in a room with a drink. That also means no database, no Function
and no credential to look after, and the page still works with no signal.

**The answer is shown as soon as it is checked.** With no leaderboard there is
nothing to protect by hiding it, and the point of the round is to learn the answer.

**Round 2 waits for the year.** The 2027 predictions cannot be marked in December,
so their answers are saved with no mark and the score is out of 35. Marking them
wrong by default would have made the last round a formality.

**Marking forgives the writing, not the answer (2 January 2027).** Reading the
check page, Nick found the marking too literal: "crescent and star" for the
Turkish flag was turned away for a colour nobody asked for. The same is true of
"Bulgeria", "the blue whale", "bats", "6 min", a surname on its own, or a French
idiom answered as "it costs an arm and a leg". None of those is a different
answer, so the marking now ignores capitals, accents, punctuation and the little
words, treats singular and plural as the same word, takes one letter missing,
added or swapped from five letters up, takes a longer form of a word ("infected"
for "infect"), reads "didn't" as "did not", and takes an idiom in any wording of
its meaning, literal or figurative, where the wording carries the meaning ("cost
the eyes out of your head" does; "have a cockroach" does not). What it will not
do is accept a different name, number, place or meaning: every question names at
least two answers that must not count, and a `veto` list turns away answers that
are wrong however they are worded ("sperm whale", "six hours", "green crescent
and star"). Every accept, sample and reject in the data is run through the
marking in `tools/checks.js`, so the data cannot promise a case the code refuses,
and the check page shows what counts and what does not, question by question.

**Supersedes "Round 2 waits for the year".** Round 2 is marked like every other
round and the score is out of 40; there is no pending state anywhere. Its 2027
answers are scheduled facts (Australia, Brazil, France, Namibia, six minutes) and
were checked against sources before the round was marked.
