# Handoff · golden-section

Updated 7 Dec 2026, after the first build (S2, built in the project thread).

## State
One repo for every new golden-ratio page. `index.html` is the hub: a card per page from `data/pages.json`, each drawn from that page's own `figure.json`, plus the Golden Angle and Nine Square sibling sites and the collapsible Φ and φ box with calipers. `triangle/` is the first page: Odom's midline and Dettmer's figure (equilateral triangle in a circle), rebuilt with new letters in 12 steps ending in Completed, ten golden cuts (six from goldennumber.net's table, four found in the check) and six powers of Φ, each with exact lengths, the working and the ratio recomputed from the coordinates. "What was checked" records the correction to the source's arc row (the chords AJ ÷ JD are golden, the arcs are not) and that the figure needs only a straightedge after the midpoints. `node tools/validate.mjs` checks every page and runs in CI.

## Known problems
- Not live yet: GitHub Pages needs turning on after the PR merges (S4).
- Point labels can crowd where points sit close together (K and the cut ring, L near two lines); zoom separates them.
- No export row yet (print, SVG, GeoGebra): S6.
- The shared engine files are copies of golden-angle `main` after its PR 43 (re-copied 11 Dec 2026); re-copy all four together when golden-angle changes them.

## Next
S4 Merge the first build, then turn on Pages (owner). New constructions go through S7.
