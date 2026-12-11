# Handoff · golden-section

Updated 11 Dec 2026, after S5 (owner review of the triangle page; PR 10, merged).

## State
One repo for every new golden-ratio page. `index.html` is the hub (a card per page from `data/pages.json`, each drawn from that page's own `figure.json`, plus the sibling sites and the Φ and φ box). Two pages:
- `triangle/`: Odom's midline and Dettmer's figure, 12 steps, ten golden cuts and six powers of Φ, each checked exactly.
- `spiral/`: the Fibonacci spiral against the golden spiral, 8 steps, comparison tables and charts, a "Counter-clockwise" switch.

## Changed in S5
- Triangle lede, hub summary and meta description: both midpoints cut the midline in the golden ratio, one on each side; "eight more golden cuts".
- Heading "The figure and its coordinates" on both pages; the `unit` sentence no longer starts with "Coordinates:".
- American spelling "center" in page text, data, docs and validator (AGENTS.md house style).
- New "Triangular grid" switch `#tri-grid` on both pages (golden-angle's `Figure.setTriangular`; it turns the grid on).
- Checks text: compass or round plate for the circle and arc; EPKM is a rectangle but not golden (sides ratio √3·Φ ≈ 2.80); OEP is not golden (Φ²/√3 ≈ 1.51); arcs have no Φ relation, the chords do (Ptolemy); triangles with golden sides at 60° and 120°. New validated lengths CJ, MK, OE.

## Known problems
- Point labels near the spiral's eye crowd once the figure zooms out; zoom separates them.
- On the spiral page the golden arcs lie on the Fibonacci ones from about turn 5, so the blue reads olive.
- P (play) is ignored while focus is on a player button (same on every page).
- No export row yet (S6). The copied engine files still say "centre" in comments until golden-angle changes them.
- Seven crossing points on the triangle figure carry more golden cuts than the page lists (see the proposed steps in `docs/BUILD-PLAN.md`).

## Next
S6 export row on every figure page (port golden-angle's `js/export.js`). Proposed, not yet in the ledger: spelling pass on golden-angle and nine-square, submission path, more golden cuts at the crossings.
