# Handoff · golden-section

Updated 11 Dec 2026, after S7 (pentagon and pentagram, PR 21).

## State
One repo for every new golden-ratio page. `index.html` is the hub (a card per page from `data/pages.json`). Three pages:
- `triangle/`: Odom's midline and Dettmer's figure, 13 steps, 19 golden cuts, 14 powers of Φ; export row.
- `spiral/`: the Fibonacci spiral against the golden spiral, 8 steps, comparison tables, a "Counter-clockwise" switch.
- `pentagon/`: a regular pentagon in a circle of radius 1 with its pentagram, inner pentagon (F to K), a larger star (tips L, M, N, P, Q) and five axes; 8 steps, 16 points, 34 listed cuts.

## Changed in S7 (PR 21)
- New `pentagon/` page (figure.json, shell copy, share card), hub entry, README, CONTRIBUTING and AGENTS notes.
- The lettered cuts are the right-hand half of the figure (symmetric about the axis through A); each has an unlisted mirror image, said on the page. `tools/find-cuts.mjs <page>` finds every collinear golden-power cut among a page's points (pentagon: 55 = 29 listed + 26 mirrors; Φ 45, Φ² 10, none at Φ³ or Φ⁴).
- cut-the-knot.org was blocked, so the source page was not read (title and address came from a web search); the page says so and credits no person. Euclid XIII.8 is cited "as usually cited".
- The ↻ Replay button shows on the pentagon hero (it comes from the shell). Page loaded without console errors at 1440 and 375 px, light and dark. No outside audit run (not a milestone).

## Changed after S7
- Pentagon figure flipped vertically so the larger star points up (tip P at the top, A at the bottom, B to E counterclockwise). Hero, main sheet, hub card and share card all come from the same data. Letters keep their sides: the listed cuts are still the right-hand half. The points table's positions and the step text were updated to match; the cut list is unchanged (validate and find-cuts pass).
- Pentagon share card (`pentagon/og-image.png`) redrawn to match.

## Known problems
- Triangle page: `tools/find-cuts.mjs triangle` finds one cut it does not list (E on JH, Φ²).
- The pentagon's 10 chord cuts: only 5 are listed (the other 5 are mirror images).
- The spiral labels crowd near the eye; the triangle page uses G and P as labels.
- Pages are blank without JavaScript apart from the hub's links; no browser test runs in CI.
- `mathworld.wolfram.com`, `www.cut-the-knot.org` and `integrate.api.nvidia.com` are blocked by the network policy here.
- No symbolic script is in the repo; exact values are checked numerically to 1e-12.

## Next
S7 stays ongoing: the next cut-the-knot construction (ask for D1). Or I-items: the triangle's missing cut, a no-JS fallback, a symbolic script.
