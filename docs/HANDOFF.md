# Handoff · golden-section

Updated 22 Dec 2026, after a full audit of the pages.

## State
One repo for every new golden-ratio page. `index.html` is the hub (a card per page from `data/pages.json`). Four pages:
- `triangle/`: Odom's midline and Dettmer's figure, 13 steps, 19 golden cuts, 15 powers of Φ; export row.
- `spiral/`: the Fibonacci spiral against the golden spiral, both starting at O, 21 steps, three comparison tables, switches for the inner turns, the same-first-square spiral, "Counter-clockwise" and the true logarithmic spiral (`log`, pitch ≈ 17.03°).
- `pentagon/`: pentagon, pentagram, inner pentagon, larger star, axes; four stages (three ways to place the corners; five steps; the spiral's points V to Z; circles about O); 39 listed cuts; Spirals tab (twelve) and Circles tab (11 pairs).
- `platonic/`: a redirect to https://sacred-geometry.github.io/forms/platonic-solids/ (it keeps the hash). The page, its data (`data/platonic-solids.json`) and its checks (`tools/check-solids.py`, `tools/check-nets.mjs`) live in the Forms repo; the folder here keeps only the hub card's image, the share card and the icon.

## This session (22 Dec 2026)
- Triangle page: added the cut `tools/find-cuts.mjs` had found, E on JH (Φ²).
- New `tools/check-cuts.py` (SymPy), run in CI for the three pages.
- "What was checked" folds into titled parts; previous and next links at the end of each page; the hub shows all seven sibling sites with card images (`cards/`).
- Fixed sideways scrolling on the spiral page at phone width; `tools/smoke-steps.mjs` skips standalone pages.
- Shared engine re-copied from golden-angle after its PR 57: the phone header now scrolls sideways and keeps every link.

## Known problems
- Pentagon page at 320 px: two layer check boxes are under the 24 px target size (their labels are 28 px tall).
- Spiral labels crowd near the eye. Pages are blank without JavaScript apart from the hub's links; no browser test runs in CI (`node tools/smoke-steps.mjs` by hand).
- Pages that use a 3D viewer belong in the Forms repo, not here.
- `mathworld.wolfram.com`, `www.cut-the-knot.org` and `integrate.api.nvidia.com` are blocked here.

## Next
Submission path (port golden-angle's, with spirals) is a future step: see `docs/BUILD-PLAN.md`, Proposed. S7 stays ongoing (next cut-the-knot construction); S3: audits at the next milestone.
