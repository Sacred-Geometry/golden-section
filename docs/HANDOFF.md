# Handoff · golden-section

Updated 14 Dec 2026, after the Platonic Solids page went live (owner's ask in the project thread), and before that the pentagon page's circles about O and the spiral audit work (12 Dec).

## State
One repo for every new golden-ratio page. `index.html` is the hub (a card per page from `data/pages.json`). Four pages:
- `triangle/`: Odom's midline and Dettmer's figure, 13 steps, 19 golden cuts, 14 powers of Φ; export row.
- `spiral/`: the Fibonacci spiral against the golden spiral, both starting at O, 21 steps, three comparison tables, switches for the inner turns, the same-first-square spiral, "Counter-clockwise" and the true logarithmic spiral (`log`, pitch ≈ 17.03°).
- `pentagon/`: pentagon, pentagram, inner pentagon, larger star, axes; four stages (three ways to place the corners; five steps; the spiral's points V to Z; circles about O); 39 listed cuts; Spirals tab (twelve) and Circles tab (11 pairs).
- `platonic/` (new, 14 Dec): a **standalone** 3D page, one `index.html` with three.js r170 from jsdelivr, its own script and data (no `figure.json`, no shared engine). Golden nest of the five Platonic solids in nine steps, a unit switch (inner icosahedron = 1 by default, dodecahedron edge, or the sphere unit), extra nests (tetrahedron in an icosahedron, two paths, duals, five cubes, five tetrahedra, golden rectangles, Kepler), Filling space (cubes into a cube, tetrahedra into star tetrahedra, dodecahedra round a dodecahedron), Numbers tab, Make it tab (nets, strut lengths, STL download and screenshot). `data/pages.json` marks it `"standalone": true` with `card.image`: the hub shows `platonic/card.png`, the validator checks the folder and skips `figure.json`, `tools/make-cards.mjs` skips it (its `og-image.png` and `favicon.svg` are made by hand).

## This session (14 Dec 2026)
- `tools/check-solids.py` gained the page's later claims: the tetrahedron on an icosahedron face (tip 0.0607 edges past the center; twenty squat ones fill it), dihedral angles, cube stacks, star-tetrahedron counts (T, O) by lattice enumeration, the dodecahedra (13 touch, 132 more positions, 60 overlap by 85.08%, 72 do not; floating point to 1e-9). It runs for a few minutes, so it is not in CI yet.
- The page's source also sits on the `stage2` branch as `drafts/platonic.html` for a later port into the shared page format.

## Known problems
- Triangle page: `tools/find-cuts.mjs triangle` finds one cut it does not list (E on JH, Φ²).
- Spiral labels crowd near the eye. Pages are blank without JavaScript apart from the hub's links; no browser test runs in CI (`node tools/smoke-steps.mjs` by hand).
- The Platonic page needs WebGL and loads three.js from a CDN; the STL and PNG save through a normal download link outside the Claude viewer.
- `mathworld.wolfram.com`, `www.cut-the-knot.org` and `integrate.api.nvidia.com` are blocked here.

## Next
Submission path (port golden-angle's, with spirals) is a future step: see `docs/BUILD-PLAN.md`, Proposed. S7 stays ongoing (next cut-the-knot construction); S3: audits at the next milestone. Open choice for the Platonic page: keep it standalone or port it to the shared shell.
