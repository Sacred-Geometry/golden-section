# Handoff · ps (Platonic Solids, Stage 2)

Updated 14 Dec 2026, after S6.

## State
`platonic/index.html` is the live standalone 3D page; `data/platonic.json` holds every claim as exact text and `tools/check-solids.py` checks it (in CI, about 10 seconds). `stage2` was rebased on `main` at the start of S6 (D11), so it now holds the live page.

## S6, what changed
- Make it tab: the five nets (`netList`) are drawn at true size in the chosen unit and size. `netPairs` folds each net in 3D (each face turned by the solid's dihedral angle) and matches boundary edges whose ends land together; the count is E − F + 1 for all five. `netTabs` puts a numbered trapezoid glue tab on one edge of each pair, steepening the tab (55°, 40°, 30°, 20°) or switching to the mate edge so no tab lies over a face or another tab (the dodecahedron's 36° corner gaps need it). The tab's edge is dashed (a fold); the mate edge carries the same number inside the net.
- Print sheet (`#print-sheet`, `buildNetSheet`, also on Ctrl+P): the five nets one block each at true size, with a 5 cm / 2 in scale line. A note says whether the widest net fits a portrait page (about 190 mm).
- Copy SVG and Download SVG for each net and for all five in one SVG (`sheetSvg`, packed rows up to 190 mm or the widest net, with the scale line). Downloads use a normal link on Pages; the viewer's save service is still used inside the artifact.
- Tested with Playwright (no console errors, downloads, print to PDF) and `node tools/validate.mjs`.

## Known problems
- Nets are not validated in CI: the pairing and tab clearance were checked by hand with a scratch script. A small `tools/check-nets.mjs` would keep them honest.
- At the default size the cube's wide net is about 237 mm across (landscape only); the page says so.
- Print pagination puts one net per block, so the tetrahedron can drop to a second page.
- A wrong claim sometimes stops `check-solids.py` with a traceback instead of a `FAIL` line (still exit 1).
- `docs/stage2/AGENTS-3D.md` was not in the repo, so it was not read.

## Next
Port the page to read its numbers from `data/platonic.json` (typed in the page's script today), or the next ps step in the ledger.
