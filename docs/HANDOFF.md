# Handoff · golden-section

Updated 11 Dec 2026, after S3 (outside audit of the triangle page, run after S6 and S13).

## State
One repo for every new golden-ratio page. `index.html` is the hub (a card per page from `data/pages.json`, each drawn from that page's own `figure.json`, plus the sibling sites and the Φ and φ box). Two pages:
- `triangle/`: Odom's midline and Dettmer's figure, 13 steps, 19 golden cuts and 14 powers of Φ, each checked exactly; export row (print, Copy SVG, GeoGebra commands).
- `spiral/`: the Fibonacci spiral against the golden spiral, 8 steps, comparison tables and charts, a "Counter-clockwise" switch.

## Changed in S3 (PR 15, PR 16)
- Triangle: step 13, the crossings group intro and check 6 said Q, R, S, T, U all lie on golden cuts; T is only on a Φ³ cut, so the text now says so.
- Check 6 no longer uses a letter (W) that is not on the figure.
- Check 1: the rounding claim now reads "under 10⁻¹⁴ in every row" (measured maximum about 8×10⁻¹⁵).
- Check 3: a traced circle's center can be found by cutting it out and folding it in half (owner note).
- Audit: OpenRouter free tier only (`meta/muse-ember-1.1:free` full report; the Nemotron model spent its budget on reasoning and gave no report). `integrate.api.nvidia.com` is blocked by the network policy and `/mnt/project-files/audit-kit/` was not in the container. Free models need `max_tokens` of about 16000 or more because hidden reasoning counts.

## Known problems
- Spiral page: labels near the eye crowd when zoomed out (zoom separates them), and from about turn 5 the golden arcs lie on the Fibonacci ones, so the blue reads olive.
- The triangle page uses G and P as point labels (the house style says avoid G); left as is.
- The copied engine files still say "centre" in comments until golden-angle changes them.

## Next
S7 (next cut-the-knot construction as a page) or the proposed spelling pass and submission path, once they are in the ledger. Allow the NVIDIA host before the next audit.
