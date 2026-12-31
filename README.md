# New Year's Eve quiz

A one-page quiz for the room. Seven rounds of six, tap a question to reveal its
answer. Built to be read on a phone by whoever is asking the questions, with the
printable answer sheet kept as a Google Doc.

Live: https://nickquiz.websitesbynick.co.uk/

## How it is put together

| Path | What it is |
| --- | --- |
| `index.html` | The built page. Do not edit by hand, edit the data or the shell and rebuild. |
| `quizzes/<slug>.js` | The quiz content: rounds, questions, answers, predictions, tie-breakers, spares, and the link to the printable answer sheet. |
| `templates/shell.html` | The page shell with `{{placeholders}}`. Holds the head, masthead, round chips, footer and scripts. |
| `build.js` | Renders a data file into a page. |
| `assets/styles.css`, `assets/app.js` | Styling and behaviour. The page reads fine with JavaScript off. |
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

## Checks

Run before pushing, and on every pull request:

```sh
node build.js && git diff --exit-code -- index.html   # the page matches its data
node tools/checks.js                                  # content, markup, assets, wording
sh tools/selftest.sh                                  # reveal, jump offset, contrast at 390 and 1280
```

`.github/workflows/checks.yml` runs all three. `.github/workflows/verdict-gate.yml`
turns the QA and code review verdict comments into the `QA + code review` status
that `main` requires. `main` is protected: changes arrive by pull request only.

## Deploy

Cloudflare Pages, connected to this repository, branch `main`, no build command,
output directory `/`. The page is plain static files, so there is nothing to
compile on the host. Custom domain: `nickquiz.websitesbynick.co.uk`.

The page is `noindex` on purpose: it is unlisted, and the answers are on it.
