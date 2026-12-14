# Handoff · golden-section

Updated 14 Dec 2026: the Platonic Solids page moved to the Forms repo (`platonic/` is now a redirect there). Before that, the page went live (owner's ask in the project thread), and before that the pentagon page's circles about O and the spiral audit work (12 Dec).

## State
One repo for every new golden-ratio page. `index.html` is the hub (a card per page from `data/pages.json`). Four pages:
- `triangle/`: Odom's midline and Dettmer's figure, 13 steps, 19 golden cuts, 14 powers of Φ; export row.
- `spiral/`: the Fibonacci spiral against the golden spiral, both starting at O, 21 steps, three comparison tables, switches for the inner turns, the same-first-square spiral, "Counter-clockwise" and the true logarithmic spiral (`log`, pitch ≈ 17.03°).
- `pentagon/`: pentagon, pentagram, inner pentagon, larger star, axes; four stages (three ways to place the corners; five steps; the spiral's points V to Z; circles about O); 39 listed cuts; Spirals tab (twelve) and Circles tab (11 pairs).
- `platonic/`: a redirect to https://sacred-geometry.github.io/forms/platonic-solids/ (it keeps the hash). The page, its data (`data/platonic-solids.json`) and its checks (`tools/check-solids.py`, `tools/check-nets.mjs`) live in the Forms repo; the folder here keeps only the hub card's image, the share card and the icon.

## This session (14 Dec 2026)
- `tools/check-solids.py` gained the page's later claims: the tetrahedron on an icosahedron face (tip 0.0607 edges past the center; twenty squat ones fill it), dihedral angles, cube stacks, star-tetrahedron counts (T, O) by lattice enumeration, the dodecahedra (13 touch, 132 more positions, 60 overlap by 85.08%, 72 do not; floating point to 1e-9). It runs for a few minutes, so it is not in CI yet.
- The `stage2` branch (Platonic Solids work, PRs 40 to 47) is retired: everything on it moved to the Forms repo.

## Known problems
- Triangle page: `tools/find-cuts.mjs triangle` finds one cut it does not list (E on JH, Φ²).
- Spiral labels crowd near the eye. Pages are blank without JavaScript apart from the hub's links; no browser test runs in CI (`node tools/smoke-steps.mjs` by hand).
- Pages that use a 3D viewer belong in the Forms repo, not here.
- `mathworld.wolfram.com`, `www.cut-the-knot.org` and `integrate.api.nvidia.com` are blocked here.

## Next
Submission path (port golden-angle's, with spirals) is a future step: see `docs/BUILD-PLAN.md`, Proposed. S7 stays ongoing (next cut-the-knot construction); S3: audits at the next milestone.
