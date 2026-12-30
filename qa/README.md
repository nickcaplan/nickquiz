# Checks before this goes live

Automated:

```sh
node build.js          # builds cleanly
sh tools/selftest.sh   # needs Chrome; drives the reveal buttons at 390 and 1280
```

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
