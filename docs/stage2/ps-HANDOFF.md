# Handoff · ps (Platonic Solids, Stage 2)

Updated 14 Dec 2026, after S11 (docs tidy); S10 before it.

## State
`platonic/index.html` is the live standalone 3D page. `data/platonic.json` holds its claims as exact text, checked in CI by `tools/check-solids.py` (SymPy) and `tools/check-nets.mjs`. Plan: `docs/stage2/ps-PLAN.md`. Agent notes: `docs/stage2/AGENTS-3D.md`.

## Steps
- S6 (#41): Make it tab. True-size nets (`netList`) folded in 3D (`netPairs`, `netTabs`); Print sheet (`#print-sheet`, `buildNetSheet`); Copy and Download SVG (`sheetSvg`).
- Icosahedra (#42, owner's ask): Filling space nest `fill-icosa` (`icosaFill`, `icosaMore`, `buildIcosaFill`); claims in `data/platonic.json` (`icosahedra`) and `tools/check-solids.py`.
- S7 (#43): `tools/check-nets.mjs` runs the page's net functions in CI. The page reads its numbers from `data/platonic.json`, with built-in fallbacks if the fetch fails.
- S9 (#44 run 1, #45 run 2; ongoing): outside audits with `tools/audit.mjs`. Usage: `NODE_USE_ENV_PROXY=1 node tools/audit.mjs <nvidia|openrouter> <model> <file>... [--max=] [--limit=] [--out=]`; send only `data/platonic.json`. Use `poolside/laguna-xs-2.1` on NVIDIA (about 35 s, no reasoning). Reasoning models need `--max=8000` or more. `kimi-k2-instruct` is retired (use `kimi-k3.1-pro`); `gemma-3-4b-it` returns 404.
- S9 fixed: `tetrahedronInIcosahedron.volume` is the whole icosahedron's volume (5Φ²/6), not one tetrahedron's.
- S9 dismissed, with reasons: "spike length 1 should be Φ" (recomputed: the legs are 1); "star tetrahedra T, O inconsistent" (4 + 4·1 = 8 = 2³); "138.19 has fewer decimals" (same number as 138.190); `cell120.needed` naming (a 4D dihedral, and the note says so); a laguna cycle reading (it worked from a wrong scaling and contradicted itself; `check-solids.py` tests the cycle); OpenRouter `nemotron-3-ultra:free` gave no answer in 124 s.
- S10 (#46): typed numbers moved into `data/platonic.json` (`cubeStacks.total`, `shells`, `nextShell`, `kepler`). Fallback object `FB` in the page. Kept typed on purpose: `SPH` numeric formulas and `WORDS`.

## Known problems
- Print pagination (I13): one net per block, so the tetrahedron can drop to a second page.
- Wide cube net (I18): at default size it is about 237 mm across (landscape only); the page says so.
- `tools/check-solids.py` (I14): a wrong claim sometimes stops it with a traceback instead of a `FAIL` line (still exit 1).
- `docs/stage2/AGENTS-3D.md` (I10, I20): was missing before S11; added in S11.
- The cube stacks run n = 1 to 7 in the data; the n = 8 row is not claimed.

## Sources
- Golden nest (S11, owner's note): some steps were inspired by Dan Winter's Star-Mother Kit, among others who shared designs online. Added to the page's Sources list.

## Next
The next ps step in the ledger.
