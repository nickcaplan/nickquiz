# Checks before this goes live

Automated:

```sh
node build.js && git diff --exit-code -- index.html   # the page matches its data
node tools/checks.js                                  # content, markup, assets, wording
sh tools/selftest.sh                                  # needs Chrome; reveal, jump offset, contrast
```

All three run on every pull request (`.github/workflows/checks.yml`), and `main`
requires them plus the `QA + code review` status from
`.github/workflows/verdict-gate.yml`. Nothing is pushed to `main` directly.

The self-test opens and closes every reveal-all, toggles a single question, checks
that scrolling to round 4 marks chip 4, and measures contrast for question text,
answer text, the blurb, the facts, the round number and the current chip.

By hand, on the live page:

1. Phone, 390 wide: first screen shows the title, the facts and the first
   question. Chips scroll sideways and mark the current round.
2. Tap a question near the bottom of the screen. The answer opens and the
   question stays in view, not hidden under the sticky chip row.
3. Reveal all on one round, then hide all. The label follows the state.
4. Tie-breakers and spares: three and seven, each labelled.
5. The footer link opens the answer sheet Doc, and "Made by Nick" goes to
   websitesbynick.co.uk.
6. Turn JavaScript off and reload: every question still opens.
7. 320, 390, 1280 and 1440 widths: no sideways scrolling, no clipped headings,
   chips either fit or scroll.
8. Share the URL in a chat and look at the preview card at thumbnail size.
9. Add to home screen on a phone and check the icon.

Screenshots from the last pass are in this folder.

## How a change ships

1. Branch from `main`, make the change, run the three checks above.
2. Push the branch and open a pull request. `Checks` must pass.
3. QA and code review post their verdicts on the pull request, each as a comment
   starting `Verdict: QA PASS` and `Verdict: Code review PASS`, with
   `Head: <full commit SHA>` on the second line. The gate reports
   `QA + code review` once both name the current head.
4. Merge, delete the branch, and check the live page.

A content swap for a future quiz takes the same path: edit the data file, rebuild,
pull request.
