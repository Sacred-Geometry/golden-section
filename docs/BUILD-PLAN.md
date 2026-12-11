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

## Phase 3 · More constructions
- [~] S7 Ongoing: add the next cut-the-knot construction as a page (Sonnet · medium)
- [x] S12 Page: the Φ spiral and the Fibonacci spiral from the same point (Opus · high)
- [ ] S8 Hub: group the pages by figure once there are six or more (Sonnet · medium)

## Phase 4 · Share and publish
- [ ] S9 README polish, social preview images and SEO pass (Haiku · low)
- [ ] S10 Release v1.0 on GitHub Pages (owner)

## Proposed (not yet in the ledger; the owner gives them step numbers)
Raised in the S5 review of the triangle page, 11 Dec 2026.
- [ ] Spelling pass: "center" on every Sacred Geometry page. This repo is done (page text, data, docs). Still to check: golden-angle (`data/constructions.json` has the most, about 39 lines; also `index.html`, `js/export.js`, `docs/`, `README.md`, and comments in `js/figure.js` and `js/geometry.js`) and nine-square. Then re-copy the shared engine files here so the comments match, and look for other British spellings (e.g. "millimetre") at the same time. (Haiku · low)
- [ ] Submission path for golden-section: port golden-angle's "Submit a construction" issue form (`.github/ISSUE_TEMPLATE/construction.yml`, label `construction`) and its "adding" doc with the steps issue → data entry → validator, so a reader can send a figure or a new golden cut. The validator workflow here already runs `tools/validate.mjs`; add the form's fields (steps, claimed cuts, drawing, credit wanted), a section in `CONTRIBUTING.md`, and a check that a submitted cut's ratio is exact. (Sonnet · medium)
- [ ] Triangle page: more golden cuts at the crossing points. The S5 search (every drawn segment against every other, then every collinear triple) found cuts the page does not list, at points where lines already drawn cross: AB × PK, AB × CJ, AB × HJ, AD × GJ, CF × PK, CF × AM, CJ × AM. Examples: PK crosses the diameter at Q with AQ ÷ QO = Φ; GJ crosses AD at a point R with AF ÷ FR = Φ², FK ÷ KR = Φ, GM ÷ MR = Φ and GR ÷ RJ = Φ; CJ crosses AB at S with CS ÷ SK = Φ. Each needs a letter (next free: Q, R, S, T, U, V, W), an exact position in `figure.json`, and a cut row the validator checks. Also open: the arcs between the six points on the circle give no Φ (only the chords do, via Ptolemy), and no right triangle or rectangle on the named points has golden legs; add a "Not golden" note to the page only if a reader asks. (Sonnet · high)
