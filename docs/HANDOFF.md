# Handoff · golden-section

Updated 11 Dec 2026, after S3 (outside audit: a ChatGPT audit the owner pasted, PR 19).

## State
One repo for every new golden-ratio page. `index.html` is the hub (a card per page from `data/pages.json`, each drawn from that page's own `figure.json`, plus the sibling sites and the Φ and φ box). Two pages:
- `triangle/`: Odom's midline and Dettmer's figure, 13 steps, 19 golden cuts and 14 powers of Φ; export row (print, Copy SVG, GeoGebra commands).
- `spiral/`: the Fibonacci spiral against the golden spiral, 8 steps, comparison tables and charts, a "Counter-clockwise" switch.

## Changed in S3 (PR 19)
- Triangle: check 5 names the Ptolemy quadrilateral ACDJ (corners in circle order) and writes the identity; step 6 adds that EF ∥ CD and half its length, and the symmetry about AB.
- Spiral: gap ratio is φ·Fₙ ÷ Fₙ₊₁ (tends to φ²), not a flat 0.382; the "(sympy)" and "checked exactly for all eight turns" claims are gone (no script or validator check backs them); the lede says the drawn spiral is a quarter-circle approximation; check 5 gives r = r₀·e^(bθ), b = 2 ln Φ ÷ π.
- "Checked exactly" is now "worked out exactly and recomputed as a check" in README, hub, page descriptions, triangle check 1; a house-style bullet in AGENTS.md.
- Φ and φ box (hub, both pages): adds Φ² = Φ + 1, or Φ = 1 + 1/Φ.
- No NVIDIA or OpenRouter run this session; the audit was the owner's ChatGPT one. The corner formula φⁿ·√(5 − √5)/5 was confirmed numerically (n = 0 to 8, 1e-15) but only by hand, not in the repo.

## Known problems
- Spiral page: labels near the eye crowd when zoomed out, and from about turn 5 the golden arcs lie on the Fibonacci ones, so the blue reads olive.
- The triangle page uses G and P as point labels (the house style says avoid G); left as is.
- The pages are blank without JavaScript apart from the hub's page links; the validator runs in CI but no browser test does.
- `mathworld.wolfram.com` and `integrate.api.nvidia.com` are blocked by the network policy.

## Next
S7 with the regular pentagon and pentagram (the audit's top pick), or the issues listed in the ledger (corner check in the validator, a symbolic script, a log-spiral layer, a no-JS fallback).
