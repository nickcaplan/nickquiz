# New Year's Eve quiz

A one-page quiz for the room. Eight rounds of five. Players answer on their own
phone, see straight away whether the answer counts and what the answer was, and
keep a score on that phone; the quizmaster's `?show` view still has every answer
behind a tap. The printable answer sheet stays a Google Doc.

Live: https://nickquiz.websitesbynick.co.uk/

## How it is put together

| Path | What it is |
| --- | --- |
| `index.html` | The built page. Do not edit by hand, edit the data or the shell and rebuild. |
| `quizzes/<slug>.js` | The quiz content: rounds, questions, answers, tie-breakers, spares, and the link to the printable answer sheet. |
| `templates/shell.html` | The page shell with `{{placeholders}}`. Holds the head, masthead, round chips, footer and scripts. |
| `build.js` | Renders a data file into a page. |
| `assets/styles.css`, `assets/app.js` | Styling and the quizmaster's behaviour. The page reads fine with JavaScript off. |
| `assets/marking.js` | Whether a typed answer counts. One copy, used by the page and by the answer-check page. |
| `assets/play.js` | The player's side: answer, get marked, keep the score on the phone. Only runs on the questions view. |
| `answers.html` | Built page for Nick: every question beside the answers that count, with a box that marks what you type. Unlisted. |
| `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `og.png` | Icon, home-screen icon and share card. |
| `tools/` | Generators for the icons and share card, plus the self-test. |
| `qa/` | Screenshots and the check list. |

## Build

```sh
node build.js                      # rebuilds index.html from quizzes/nye-2026.js
node build.js <slug> [outFile] [assetBase]
```

`outFile` defaults to `index.html` and `assetBase` to empty. A second quiz in its
own folder:

```sh
cp quizzes/nye-2026.js quizzes/halloween.js   # edit the copy
node build.js halloween halloween/index.html ../
```

## Add a quiz

1. Copy a data file in `quizzes/`, change `slug`, `title`, `year`, `eyebrow`, `site` and the content.
2. `node build.js <slug>`. Read the page at phone width before committing.
3. Check every answer against a source, especially anything from the current year.
4. Rebuild, run the checks, then open a pull request. The host deploys `main` when it merges.

## Scoring

Players answer on the questions view. Each answer is marked in the browser as soon
as it is checked, against the `accept` list on its question in the data file; the
answer and its mark are kept in this browser only, so the score survives a reload
and nothing is sent anywhere. There is no leaderboard and no account, on purpose.

Every round is marked, including round 2, whose 2027 answers are scheduled facts
rather than guesses. The score is out of 40 and there is no pending state.

Marking rules live with the question:

| Field | Meaning |
| --- | --- |
| `accept` | Answers that count, matched ignoring case, accents, punctuation, articles, plurals and one-letter slips. |
| `keyword` | `true` means the answer may appear anywhere in what the player typed. |
| `kind: 'number'`, `number`, `tolerance` or `percent` | A number question: counts within the tolerance. Words count too ("six thousand"). |
| `all` | Every group needs one hit, for answers that are a phrase rather than a name. |
| `veto` | Words that rule an answer out whatever else it says: "sperm whale" is not the blue whale. |
| `samples` | Answers that must count, where a list of them is clearer than an `accept` run: the phrases for an `all` question, the forms of a number. |
| `rejects` | Answers that must not count. Every question names at least two. |

How the matching forgives: capitals, accents, punctuation and the little words
(the, a, an) are ignored; singular and plural are the same word; a word with one
letter missing, added or swapped counts as that word from five letters up
("Anopholes", "Bulgeria"); a longer form of a word counts ("infected" for
"infect"); "didn't" is read as "did not". A different name, place, number or
meaning never counts, and `veto` words turn an answer away however it is worded.
`tools/checks.js` runs every `accept`, `sample` and `rejects` entry through the
marking, so the data cannot promise a case the code refuses.

`answers.html` lists all of it, question by question: what counts, what does not,
and a box that marks what you type, so the rules can be read and tested before the
quiz goes out.

## Checks

Run before pushing, and on every pull request:

```sh
node build.js && git diff --exit-code -- index.html   # the page matches its data
node tools/checks.js                                  # content, markup, assets, wording
sh tools/selftest.sh                                  # reveal, jump offset, contrast at 390 and 1280
sh tools/playtest.sh                                  # answering, marking, the score, the round subtotals
```

`.github/workflows/checks.yml` runs all three. `.github/workflows/verdict-gate.yml`
turns the QA and code review verdict comments into the `QA + code review` status
that `main` requires. `main` is protected: changes arrive by pull request only.

## Deploy

Cloudflare Pages, connected to this repository, branch `main`, no build command,
output directory `/`. The page is plain static files, so there is nothing to
compile on the host. Custom domain: `nickquiz.websitesbynick.co.uk`.

The page is `noindex` on purpose: it is unlisted, and the answers are on it.
