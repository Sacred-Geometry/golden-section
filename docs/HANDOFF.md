# Handoff · golden-section

Updated 12 Dec 2026, after the pentagon page's circles about O (owner's ask in the project thread), and before that after the review of an outside spiral audit (Grok; owner's ask in the project thread), the pentagon spiral work (owner's ask in the project thread; not a numbered ledger step yet), merged with the spiral page's move of its golden spiral to start at O (S12 follow-up, PR 29).

## State
One repo for every new golden-ratio page. `index.html` is the hub (a card per page from `data/pages.json`). Three pages:
- `triangle/`: Odom's midline and Dettmer's figure, 13 steps, 19 golden cuts, 14 powers of Φ; export row.
- `spiral/`: the Fibonacci spiral against the golden spiral, both starting at O (golden squares Φⁿ/√5 in the first square's corner, owner's choice 12 Dec), 21 steps (a choice after step 12: complete there, or keep going to 21), title and hub card show the first 8 turns, three comparison tables (rectangles, turns, corners), switches for the golden spiral's inner turns to its eye B = (φ/5, Φ²/5), the same-first-square spiral, and "Counter-clockwise"; a `log` switch draws the true logarithmic golden spiral (pitch ≈ 17.03°) behind the arcs.
- `pentagon/`: regular pentagon, pentagram, inner pentagon (F to K), larger star (L to Q), axes; four stages (Stage 1: three ways to place the corners; Stage 2: five steps; Stage 3: find the spiral's points V to Z with the compass, then draw the golden spiral L → V → D → Z → F); 24 points; 39 listed cuts; a Spirals tab with twelve clockwise spirals, each with its pitch and a switch for the true logarithmic spiral; Stage 4 draws circles about O and a Circles tab compares them (11 pairs).

## This session (12 Dec 2026)
- Owner's asks: each page its own favicon (hub keeps the triangle-and-midline logo; triangle, spiral and pentagon each get one from their share cards; `tools/make-icons.py`), share cards re-drawn at 2400 × 1260 from the real page drawings (`tools/make-cards.mjs`, words in `data/pages.json` `card`), no byline (none had one), `?v=` raised. The validator checks size, tags and distinct icons. Golden Angle and Nine Square icons and cards are their own repos' work.
- Owner report: on the pentagon page the steps stopped changing the figure from Stage 3. Cause: the "Golden spiral and its compass arcs" and "Circles about O" switches were off, which hid every item those steps draw. Now a step that draws in a switched-off layer turns it back on and says so; `tools/validate.mjs` fails a step that draws nothing that shows; `tools/smoke-steps.mjs` (Playwright, run by hand) steps every page and way with the switches on and off.
- Circles about O on the pentagon page (owner's question: are circles round each pentagon and pentagram golden?). Rings through L, V, the corners, Y and F: Φ², Φ, 1, φ, φ², so neighbors are Φ apart, every second ring Φ². Inscribed circles (Φ/2, φ/2) are Φ² apart but 2φ ≈ 1.236 from their own pentagon's circle (not golden) and half the rings through V and Y. Stage 4 draws them (layer `circles`, `"title": false` keeps them off the hero and hub card); Circles tab (`circles`, `circleGroups`, `circlePairs`, `#circle-<id>`); validator section 9b and `tools/check-circles.py` (SymPy, in CI).
- The old spiral step named T and U, which are Stage 1 working points: hidden by Stage 2 and missing in the measure way. Stage 3 now finds them again for every way: circles about D and X = (0, 1) with the side's and the diagonal's openings cross at (±φ, 0) and (±Φ, 0).
- Spirals tab (`spiralGroups`, `spirals`, `#spiral-<id>`): from L inward (quarter turns; golden triangles), their mirror images from F outward, five of each, and on inward through smaller pentagrams. Validator checks them to 1e-12; `tools/check-spirals.py` (SymPy, run in CI) checks them exactly.
- Five new axis cuts (group "On the spiral's axes"); `find-cuts` now finds 62 cuts among 21 points.
- Outside audit (Grok, pasted by the owner): verified each claim. Added the true logarithmic spiral (spiral page layer `log` with top-level `curves`; on the pentagon page a switch for every spiral), pitch on every spiral card, and five pentagon spirals: golden gnomons in and out (Φ per 144°), the 36° pentagram spiral in and out (Φ² per 36°, eye O), and the nested quarter-turn spiral coming out. Not added: a Lucas spiral (needs its own tiling from squares 2 and 1), a half-turn Φ spiral and polygon spirals (nothing on the figures to pass through), mixed 90°/108° chains (not one logarithmic spiral).
- Also merged today (PR 29): the spiral page's golden spiral now starts at O with the Fibonacci spiral; eye B = (φ/5, Φ²/5).

## Known problems
- Triangle page: `tools/find-cuts.mjs triangle` finds one cut it does not list (E on JH, Φ²).
- The spiral labels crowd near the eye; the triangle page uses G and P as labels.
- Pages are blank without JavaScript apart from the hub's links; no browser test runs in CI (`node tools/smoke-steps.mjs` by hand).
- `mathworld.wolfram.com`, `www.cut-the-knot.org` and `integrate.api.nvidia.com` are blocked here.

## Next
Submission path (port and update golden-angle's, now with spirals) is confirmed as a future step: see `docs/BUILD-PLAN.md`, Proposed. S7 stays ongoing (next cut-the-knot construction); S3: audits at the next milestone.
