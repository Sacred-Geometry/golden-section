# Handoff · ps (Platonic Solids, Stage 2)

Updated 14 Dec 2026, after S10 (typed numbers moved into data/platonic.json); S7 before it (nets check, page reads the data).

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
- The data's cube stacks run n = 1 to 7; the Numbers table showed 8 before S7, now 7 (the n = 8 row is not claimed in the data).
- At the default size the cube's wide net is about 237 mm across (landscape only); the page says so.
- Print pagination puts one net per block, so the tetrahedron can drop to a second page.
- A wrong claim sometimes stops `check-solids.py` with a traceback instead of a `FAIL` line (still exit 1).
- `docs/stage2/AGENTS-3D.md` was not in the repo, so it was not read.

## Next
Port the page to read its numbers from `data/platonic.json` (typed in the page's script today), or the next ps step in the ledger.

## S9, outside audit run 1 (14 Dec 2026)
Sent: `data/platonic.json`, `tools/check-nets.mjs` and the page diff (public content only).
- **OpenRouter** (`nvidia/nemotron-3-ultra-550b-a55b:free`): answered. **NVIDIA** (`integrate.api.nvidia.com`): reachable, but `mistral-large-4`, `minimax-m3.1-flash` and `nemotron-3-ultra` timed out at 150 to 280 s on the full prompt, `nemotron-3.5-lightning` returned only reasoning, `gemma-3-12b-it` gave 404, and `kimi-k2-instruct` is retired (410, use `kimi-k3.1-pro`). No NVIDIA reading this run; retry with a smaller prompt or a non-reasoning model.
- **Fixed:** `tetrahedronInIcosahedron.volume` is the whole icosahedron's volume (5Φ²/6), not one tetrahedron's; the note in the data now says so (the checker already tests it as 20 squat tetrahedra filling the icosahedron).
- **Dismissed:** "spike length 1 should be Φ": recomputed, legs are 1 (icosahedron edge φ, dodecahedron edge 1). "Star tetrahedra T, O inconsistent": an octahedron is 4 unit tetrahedra, so 4 + 4·1 = 8 = 2³ for f = 2. "138.19 has fewer decimals": same JSON number as 138.190, shown to 3 places by the page. `cell120.needed` naming: the 4D dihedral, the note says so. Insphere, shared sphere, 0.0607, 0.9511, 132/60/72 and 30 pairs: it verified them itself as correct. Line numbers it gave were guesses.
- Checks after the fix: `check-solids.py`, `check-nets.mjs`, `validate.mjs` pass.

## S9, outside audit run 2 (14 Dec 2026) · resolves I15
- **Cause of the timeouts:** reasoning models spend the whole budget thinking, and a non-streamed call shows nothing until the end. New `tools/audit.mjs` (`node tools/audit.mjs <nvidia|openrouter> <model> <file>... [--max=] [--limit=] [--out=]`) streams, sets a hard time limit and a `max_tokens`, and prints reasoning separately. Run it with `NODE_USE_ENV_PROXY=1` (node's fetch skips the proxy otherwise, and the key is not added: 401/403). Send only `data/platonic.json` (about 10 KB), not the page.
- **NVIDIA models now (14 Dec):** `poolside/laguna-xs-2.1` answers in about 35 s with no reasoning: use it. `inkling-2-mini`, `kimi-k3.1-pro`, `nemotron-3.5-lightning` and `glm-5.3-flash` think first and gave no answer text within 120 s (raise `--max` to 8000+ if wanted). `gemma-3-4b-it` 404, `nemotron-3.5-bolt-e4b` degraded.
- **Reading (laguna):** it flagged the step edges and the cycle length Φ³. Dismissed: it worked from a wrong "step 5 = icosahedron" scaling and contradicted itself; the data is consistent (step 1 icosahedron φ × Φ³ = step 7 Φ²; step 5 dodecahedron 1 × Φ³ = step 9 Φ³; `check-solids.py` tests the cycle). Nothing to fix.
- **OpenRouter** (`nemotron-3-ultra:free`): 124 s, reasoning only, no answer.

## S10, typed numbers into the data (14 Dec 2026)
- New data: `cubeStacks.total`, `shells` (center first), `nextShell`; `kepler` (`order`, `ratios` outer : inner, `planets`). `cubeFacts` and `tetraFacts` read their counts from the data where it has that n or f (`starTetrahedra` T, O, `shared`), and count only when it does not (the drawing still uses the enumerated cubes and lattice). Face words ("Twelve around one", chip and layer labels) come from `counts` by Euler (`faceWord`); the star nest's sub-line from `starTetrahedra.f` cubed; the sphere formula texts from `spheres`; Kepler's order, ratios and planets from `kepler`.
- Fallbacks for a failed fetch are one object, `FB`, in the page, each key named after the data field it copies; `dvf(path)` reads data first, then `FB`.
- `tools/check-solids.py` gained claims for the shells and the Kepler data. Checked with Playwright (page.route from disk): every nest and sub-choice, the Numbers pane and the two facts functions give the same text before and after, with and without the data file; no console errors apart from the expected 404.
- Kept typed on purpose: `SPH` numeric formulas (the data holds only their text), the number-word table `WORDS`.
- Not fixed (out of scope): print pagination, the wide cube net, the `check-solids.py` traceback on a wrong claim.
