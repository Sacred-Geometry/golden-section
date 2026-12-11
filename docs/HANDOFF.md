# Handoff · golden-section

Updated 11 Dec 2026, after S14 (American spelling pass across the three Sacred Geometry repos).

## State
Hub for the golden-ratio pages (`index.html`: a card per page from `data/pages.json`, the sibling sites, the Φ and φ box). Two pages:
- `triangle/`: Odom's midline and Dettmer's figure, 13 steps, 19 golden cuts, 14 other ratios, each checked exactly; export row (print, Copy SVG, GeoGebra commands).
- `spiral/`: the Fibonacci spiral against the golden spiral, 8 steps, comparison tables and charts, a "Counter-clockwise" switch.

## Changed in S14 (PR 18, merged)
- American spelling in page text, data, docs and comments (center, labeled, colored, gray, millimeter).
- Shared engine (`css/style.css`, `js/geometry.js`, `js/figure.js`, `js/calipers.js`) re-copied from golden-angle, so comments match. Only comments changed.
- golden-angle (PR 50) and nine-square (PR 27) got the same pass; their validators/smoke tests pass.

## Known problems
- Outside audit of the triangle page has not run: NVIDIA host is blocked by the network policy; OpenRouter free tier gave no usable report (reasoning used the token budget; the second model hit the daily free limit).
- Spiral page: labels near the eye crowd when zoomed out, and from about turn 5 the golden arcs lie on the Fibonacci ones, so the blue reads olive.
- The triangle page uses G and P as point labels (house style says avoid G); left as is.
- `oneMillimetreAt` (a result field in golden-angle's engine) keeps its British spelling: it is an API name used across files.

## Next
Run the triangle-page audit once the OpenRouter daily limit resets (or with credits), or allow the NVIDIA host; then S7 or the next cut-the-knot page.
