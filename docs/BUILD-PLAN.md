# Build plan · golden-section

Mirrors the public steps in the owner's ledger. One step is one session and one PR. Status: `[ ]` to do, `[x]` done, `[~]` ongoing.

## Phase 0 · Research and first build
- [x] S1 Choose one hub repo and the first construction, in the project thread
- [x] S2 First build: hub, shared engine, triangle page and session kit, in the project thread
- [~] S3 Ongoing: outside audit calls (NVIDIA · OpenRouter free) (Sonnet · medium)

## Phase 1 · Repo, kit and Pages
- [ ] S4 Merge the first build, then turn on Pages (owner)

## Phase 2 · Triangle page polish
- [x] S5 Review the triangle page and send notes (owner)
- [x] S6 Export row on every figure page: print sheet, Copy SVG and GeoGebra commands (Sonnet · medium)
- [x] S13 Triangle page: more golden cuts at the crossing points (Sonnet · high)

## Phase 3 · More constructions
- [~] S7 Ongoing: add the next cut-the-knot construction as a page (Sonnet · medium). Done: pentagon and pentagram (11 Dec 2026); revised 12 Dec 2026 (clockwise letters, one step fewer, Stage 1 with three ways to place the corners).
- [x] S12 Page: the Φ spiral and the Fibonacci spiral from the same point (Opus · high)
- [x] Pentagon page: Stage 3 finds the golden spiral's points with the compass (V to Z) and draws it; a Spirals tab lists seven clockwise spirals by starting point, with five-at-once and nested-pentagram options; tools/check-spirals.py checks them in SymPy (owner's ask, 12 Dec 2026; the owner gives it a step number).
- [x] Outside spiral audit (Grok, 12 Dec 2026): true logarithmic spiral overlay on the spiral and pentagon pages, pitch per spiral, five more pentagon spirals (gnomon, 36° pentagram, nested outward); validator checks `curves`.
- [x] Platonic Solids page (3D, standalone `platonic/`): the golden nest of the five Platonic solids, a tetrahedron in an icosahedron, filling space (cubes, star tetrahedra, dodecahedra), exact numbers, STL download and screenshot (14 Dec 2026); `tools/check-solids.py` checks its claims.
- [ ] S8 Hub: group the pages by figure once there are six or more (Sonnet · medium)

## Phase 4 · Share and publish
- [ ] S9 README polish, social preview images and SEO pass (Haiku · low)
- [ ] S10 Release v1.0 on GitHub Pages (owner)

## Proposed (not yet in the ledger; the owner gives them step numbers)
Raised in the S5 review of the triangle page, 11 Dec 2026.
- [x] Spelling pass: "center" on every Sacred Geometry page. Done in S14 across golden-section, golden-angle and nine-square; the shared engine files are re-copied here. Also "labeled", "colored", "gray", "millimeter". (Haiku · low)
- [ ] Submission path for golden-section (owner confirmed it as a future step, 12 Dec 2026: port and update the path already on golden-angle): port golden-angle's "Submit a construction" issue form (`.github/ISSUE_TEMPLATE/construction.yml`, label `construction`) and its "adding" doc with the steps issue → data entry → validator, so a reader can send a figure or a new golden cut. The validator workflow here already runs `tools/validate.mjs`; add the form's fields (steps, claimed cuts, drawing, credit wanted), a section in `CONTRIBUTING.md`, a check that a submitted cut's ratio is exact, and a way to submit a spiral (its arcs, turn and growth, as in `spirals`). (Sonnet · medium)
