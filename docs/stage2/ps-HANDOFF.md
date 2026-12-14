# Handoff · ps (Platonic Solids, Stage 2)

Updated 14 Dec 2026, after S7 (nets check, page reads data/platonic.json).

## State
`platonic/index.html` is the live standalone 3D page; `data/platonic.json` holds every claim as exact text and `tools/check-solids.py` checks it (in CI, about 10 seconds). `stage2` was rebased on `main` at the start of S6 (D11), so it now holds the live page.

## S6, what changed
- Make it tab: the five nets (`netList`) are drawn at true size in the chosen unit and size. `netPairs` folds each net in 3D (each face turned by the solid's dihedral angle) and matches boundary edges whose ends land together; the count is E − F + 1 for all five. `netTabs` puts a numbered trapezoid glue tab on one edge of each pair, steepening the tab (55°, 40°, 30°, 20°) or switching to the mate edge so no tab lies over a face or another tab (the dodecahedron's 36° corner gaps need it). The tab's edge is dashed (a fold); the mate edge carries the same number inside the net.
- Print sheet (`#print-sheet`, `buildNetSheet`, also on Ctrl+P): the five nets one block each at true size, with a 5 cm / 2 in scale line. A note says whether the widest net fits a portrait page (about 190 mm).
- Copy SVG and Download SVG for each net and for all five in one SVG (`sheetSvg`, packed rows up to 190 mm or the widest net, with the scale line). Downloads use a normal link on Pages; the viewer's save service is still used inside the artifact.
- Tested with Playwright (no console errors, downloads, print to PDF) and `node tools/validate.mjs`.

## Icosahedra fill (owner's ask after S6)
- New nest `fill-icosa` under Filling space (`icosaFill`, `icosaMore`, `buildIcosaFill`; chips One, Twenty around it, Where two overlap, Two at an edge, More places). The 20 face-mirrored neighbors never overlap the first, but the two across the faces at each edge overlap each other (30 pairs, 13.8% of an icosahedron each): 3 × 138.190° = 414.569°, 54.569° over; two leave 83.621° open. Mirroring the twenty again gives 380 new face-sharing places: 300 overlap (120 by 14.0%, 60 by 36.2%, 120 by 54.4%), 80 overlap none.
- Claims in `data/platonic.json` (`icosahedra`) and `tools/check-solids.py` (floating point to 1e-9; the script now takes about 20 seconds); Numbers tab has a sentence on it.

## S7, what changed
- `tools/check-nets.mjs` (in CI, no dependencies) reads `nets`, `netPairs`, `netTabs`, `convexClear`, `DIH` and their helpers out of `platonic/index.html` and runs them. For all five nets: glued pairs = E − F + 1 (3, 7, 5, 19, 11), F − 1 folds and every face joined to the first, every boundary edge in exactly one pair, one tab per pair and no tab over a face or another tab. E and V come from `data/platonic.json` `counts` (F = E − V + 2). Broken on purpose (the dodecahedron's cosine changed to −1/2 in a copy of the data) it fails with 0 pairs; it takes optional `page.html data.json` arguments.
- The page fetches `../data/platonic.json` at load (top-level await; `DATA`, `dv(path)`). `DIH` (used by the nets and the Filling space table) comes from the exact cosines (`exactNum` reads "−1/√5" and the like); `solidCounts` gives corners, edges and faces (F by Euler); the cube and star-tetrahedron lists and series, the cycle line, the dodecahedra and icosahedra counts (13, 21, 12 faces, 30 edges, 120°) come from the data. Overlaps, gaps and the counts of further places stay computed from the faces.
- If the fetch fails a red line under the title says so; the dihedral angles are then measured from the faces and the lists fall back to built-in defaults. Tested with Playwright (page.route serving the repo, with and without the data file): no console errors apart from the expected 404.

## Known problems
- Numbers still typed in the page: text such as "Twelve around it", chip labels, the Kepler table and nest sub-lines ("8 · 64 · 216 …"), the `tetraFacts` and `cubeFacts` counts (computed, not read), the hard-coded fallback lists used only when the data fails. The data's cube stacks run n = 1 to 7; the Numbers table showed 8 before, now 7 (the n = 8 row is not claimed in the data).
- At the default size the cube's wide net is about 237 mm across (landscape only); the page says so.
- Print pagination puts one net per block, so the tetrahedron can drop to a second page.
- A wrong claim sometimes stops `check-solids.py` with a traceback instead of a `FAIL` line (still exit 1).
- `docs/stage2/AGENTS-3D.md` was not in the repo, so it was not read.

## Next
Port the page to read its numbers from `data/platonic.json` (typed in the page's script today), or the next ps step in the ledger.
