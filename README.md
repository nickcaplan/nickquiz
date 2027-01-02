# New Year's Eve quiz

A one-page quiz for the room. Eight rounds of five. Players answer on their own
phone and are marked as they go, with a running score and a leaderboard for the
room; the quizmaster's `?show` view still has every answer behind a tap. The
printable answer sheet stays a Google Doc.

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
| `assets/play.js` | The player's side: answer, get marked, keep the score, see the room's scores. Only runs on the questions view. |
| `answers.html` | Built page for Nick: every question beside the answers that count, with a box that marks what you type. Unlisted. |
| `mark.html` | Built for Nick: settles the round that cannot be marked on the night. Needs the mark key. |
| `functions/api/scores.js` | Room scores: `GET` the leaderboard, `POST` this player's answers and score. |
| `functions/api/mark.js` | Marks the pending round. Needs the mark key. |
| `migrations/0001_scores.sql` | The `scores` table. |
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
score and the answers are kept on that phone, and posted to `/api/scores` so the
room has one leaderboard. A player is given a made-up name ("Quick Otter") and
never types one.

Round 2 asks what will happen in 2027, so it cannot be marked on the night. Its
answers are saved with no mark, the live score is out of 35, and the round is
settled later on `mark.html`.

Marking rules live with the question:

| Field | Meaning |
| --- | --- |
| `accept` | Answers that count, matched ignoring case, accents and punctuation. |
| `keyword` | `true` means the answer may appear anywhere in what the player typed. |
| `kind: 'number'`, `number`, `tolerance` or `percent` | A number question: counts within the tolerance. Words count too ("six thousand"). |
| `all` | Every group needs one hit, for answers that are a phrase rather than a name. |
| `pending` | Not marked on the night; settled later. |

`answers.html` lists all of it, question by question, with a box that marks what
you type, so the rules can be read and tested before the quiz goes out.

### Setting up the scores database (once)

The site runs on Cloudflare Pages. Scores need a D1 database and two settings:

1. Create a D1 database (free plan is fine) and apply `migrations/0001_scores.sql`.
2. On the Pages project, bind it to the Functions as `DB`.
3. Add a `MARK_KEY` variable (any long random string). Without it, `mark.html`
   refuses every request; without `DB`, the page says scores are not being kept
   and everything else still works.

Nothing in the repository holds either value.

## Checks

Run before pushing, and on every pull request:

```sh
node build.js && git diff --exit-code -- index.html   # the page matches its data
node tools/checks.js                                  # content, markup, assets, wording
sh tools/selftest.sh                                  # reveal, jump offset, contrast at 390 and 1280
sh tools/playtest.sh                                  # answering, marking, score, the pending round
node tools/apitest.js                                 # the score and mark functions, against a stub database
```

`.github/workflows/checks.yml` runs all three. `.github/workflows/verdict-gate.yml`
turns the QA and code review verdict comments into the `QA + code review` status
that `main` requires. `main` is protected: changes arrive by pull request only.

## Deploy

Cloudflare Pages, connected to this repository, branch `main`, no build command,
output directory `/`. The page is plain static files, so there is nothing to
compile on the host. Custom domain: `nickquiz.websitesbynick.co.uk`.

The page is `noindex` on purpose: it is unlisted, and the answers are on it.
