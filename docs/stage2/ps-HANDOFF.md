# Handoff · ps (Platonic Solids, Stage 2)

Updated 14 Dec 2026, after S5.

## State
`data/platonic.json` holds every claim as exact text; `tools/check-solids.py` reads it (`--data`, `--time`) and checks each against solids built from the data's `coordinates`. It runs in `.github/workflows/validate.yml` after the spiral and circle checks and takes about 10 seconds (it took about 5.5 minutes: the cost was `sp.simplify` on nested radicals; the checks now evaluate the exact expressions to 30 digits and compare at 1e-25, and the lattice and dodecahedra parts are unchanged).

## S5, what changed
- The checker's own constants (edges, sphere formulas, dihedral cosines, counts, series) moved into the data; new blocks: `coordinates`, `counts`, `dihedral`, `tetrahedronInIcosahedron`, `cubeStacks`, `starTetrahedra`, `dodecahedra`, `duals`, `fiveCubes`, `fiveTetrahedra`, `goldenRectangles`, `shortcutSpike`.
- New claims: the three dual pairs (shared midpoints on one middle sphere, right-angle crossings, corners along the partner's face normals); exactly five cubes of edge Φ in the dodecahedron (each corner in two, each cube edge a pentagon diagonal, one edge per pentagon, the five a 72° turn about a five-fold axis); their five tetrahedra (a partition of the 20 corners, the mirror set another, ten with two per corner); three golden rectangles (corners = the icosahedron's, φ and 1, short sides icosahedron edges, two dodecahedron edges parallel to each long side).
- Stronger than before: the spheres touching the edges and faces and the dihedral cosines are now measured on the coordinates (before, only the corner sphere was).
- 20 one-at-a-time changes to the data were each caught (failed build).
- Format documented at the end of `CONTRIBUTING.md`.

## Known problems
- A wrong claim sometimes stops the checker with a Python traceback instead of a `FAIL` line (still exit 1).
- `docs/stage2/AGENTS-3D.md` was not in the repo, so it was not read.
- `stage2` does not hold the live page (`platonic/`); `main` does.

## Next
Port the page to read its numbers from `data/platonic.json` (they are typed in the page's script today), or the next ps step in the ledger.
