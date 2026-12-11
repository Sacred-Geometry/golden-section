# Handoff · golden-section

Updated 11 Dec 2026, after S6 (export row; PR 12, follow-up PR 13, both merged).

## State
One repo for every new golden-ratio page. `index.html` is the hub (a card per page from `data/pages.json`, each drawn from that page's own `figure.json`, plus the sibling sites and the Φ and φ box). Two pages:
- `triangle/`: Odom's midline and Dettmer's figure, 12 steps, ten golden cuts and six powers of Φ, each checked exactly.
- `spiral/`: the Fibonacci spiral against the golden spiral, 8 steps, comparison tables and charts, a "Counter-clockwise" switch.

## Changed in S6
- `js/export.js` (ported from golden-angle, same function names): `svgDocument`, `geogebraCommands`, `geogebraScript`. No angle on these pages, so no wedge and no angle command; styles named in the data are covered.
- Export row (`#export-print`, `#export-svg`, `#export-ggb`, `#export-status`) and `#print-sheet` in both shells; wiring in `js/figure-page.js` (follows the mirror switch and layers). The print sheet lists the steps and the golden cuts.
- `tools/ggb-replay.mjs` + `tools/validate.mjs`: SVG sanity, the Execute line unpacks to its commands, and a replay puts every point where the page puts it (also for the mirrored spiral). Duke confirmed the commands work in GeoGebra.
- PR 13: export row padding matches the switches; both shells load `figure-page.js?v=s6b` (a cached old script left the buttons without handlers). Bump the `?v=` when `figure-page.js` changes.

## Known problems
- Narrow layout (≤ 820 px): the figure is sticky and the side panel, export row included, scrolls under it, so the row is reachable only in a short band below the figure.
- Spiral page: labels near the eye crowd when zoomed out; from about turn 5 the golden arcs lie on the Fibonacci ones.
- P (play) is ignored while focus is on a player button (same on every page).
- The copied engine files still say "centre" in comments until golden-angle changes them.

## Next
S13 more golden cuts at the triangle's crossing points (Sonnet · high). Then S14 spelling pass, S15 submission path, S7 next construction (D1 chose Hofstetter's five-step construction).
