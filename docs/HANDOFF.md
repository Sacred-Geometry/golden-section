# Handoff · golden-section

Updated 11 Dec 2026, after S12 (the spiral page, built in the project thread; PR 4, then turned clockwise at Duke's request).

## State
One repo for every new golden-ratio page. `index.html` is the hub: a card per page from `data/pages.json`, each drawn from that page's own `figure.json`, plus the sibling sites and the Φ and φ box. Two pages:
- `triangle/`: Odom's midline and Dettmer's figure, 12 steps, ten golden cuts and six powers of Φ, each checked exactly.
- `spiral/` (new, S12): the Fibonacci spiral (squares 1…21) and the golden spiral from the same first square, 8 steps that zoom out as the spiral grows, turning clockwise. The golden spiral drawn is the one the Fibonacci corners approach: squares Φⁿ/√5, eye B = (−1/5, 3/5). Beside each step and in "How close, turn by turn": the rectangle ratio Fₙ₊₁ ÷ Fₙ against Φ (gap (−φ)ⁿ/Fₙ) and the turn radius Fₙ against Φⁿ/√5 (gap −(−φ)ⁿ/√5), as tables and zig-zag charts. A "Counter-clockwise" switch mirrors the figure, points table and step texts (the title drawing stays clockwise). Another switch shows the golden spiral that shares the first square itself, which runs away (explained under What was checked).

New optional, data-driven page features (documented in CONTRIBUTING.md): `layers`, `construction.fitShown`, `arcsClockwise`, `mirror`, `compassStyles`, `stats`, `compare` (js/compare.js). The validator checks every compare row exactly.

## Known problems
- Point labels near the spiral's eye (O, A, B, C) crowd once the figure zooms out; zoom separates them.
- On the spiral page the golden arcs lie on the Fibonacci ones from about turn 5, so the blue reads olive; that is the point, but a reader may want a "Fibonacci only" switch.
- P (play) is ignored while focus is on a player button (same on every page).
- No export row yet (S6). Shared engine files are copies of golden-angle `main` (AGENTS.md names the PR they were copied after).

## Next
S4 turn on Pages (owner) if not yet done; S7 next construction (ledger D1, default pentagon and pentagram).
