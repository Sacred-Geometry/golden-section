# Golden Section

Interactive constructions that display the golden ratio, Φ ≈ 1.618, inside classic drawings. Each page illustrates its figure step by step, highlights golden aspects, and computes before displaying: their exact values are expressed mathematically, then recomputed from the figure. By Giacomo Aureo, part of [Sacred Geometry](https://github.com/Sacred-Geometry).

Live: https://sacred-geometry.github.io/golden-section/

## Pages

| page | what it shows |
| --- | --- |
| [The golden midline: a triangle in a circle](https://sacred-geometry.github.io/golden-section/triangle/) | George Odom's midline and Hans J. Dettmer's figure: an equilateral triangle in a circle, several golden cuts, and one corrected claim from the source. |
| [The golden spiral and the Fibonacci spiral](https://sacred-geometry.github.io/golden-section/spiral/) | The Fibonacci spiral (squares 1 to 21) against the golden spiral, both from the same mark O: turns and rectangles alternately over and under, each gap from Φ worked out exactly and recomputed as a check. |
| [The pentagram: golden cuts in a regular pentagon](https://sacred-geometry.github.io/golden-section/pentagon/) | A regular pentagon with its pentagram. Stage 1 places the five corners in one of three ways (compass, a golden cut then the diagonal, or measured from a clock face or protractor); Stage 2 draws the figure: each diagonal is cut by two others in the golden ratio, and the inner pentagon, a larger star, the axes and the chords give more golden cuts (the right-hand half is listed; the left is its mirror image). Each is worked out exactly and recomputed as a check. |
| [Platonic Solids, nested by the golden ratio](https://sacred-geometry.github.io/forms/platonic-solids/) | The five Platonic solids in 3D, each nested in the next by the golden ratio, with the star solids, other nestings, how cubes, tetrahedra and dodecahedra fill space, exact numbers, and an STL download. Now in the [Forms](https://github.com/Sacred-Geometry/forms) repo; `platonic/` here forwards to it. |

Sibling pages: [Golden Angle](https://sacred-geometry.github.io/golden-angle/) · [A Golden Ruler: nine squares, one circle](https://sacred-geometry.github.io/nine-square/) · [Phi Checker: golden calipers for any screen](https://sacred-geometry.github.io/phi-checker/) · [Forms: solids and tori in 3D](https://sacred-geometry.github.io/forms/) · [Archimedean Solids: the 13 in 3D](https://sacred-geometry.github.io/forms/archimedean-solids/) · [Yin Yang Generator](https://sacred-geometry.github.io/YinYangGenerator/) · [Circular Labyrinth](https://sacred-geometry.github.io/circular-labyrinth/) · [Square Labyrinth](https://sacred-geometry.github.io/square-labyrinth/).

## How it works

- Static HTML, CSS and JavaScript served by GitHub Pages from `main`; no build step.
- Every page is a folder with the same `index.html` shell and its own `figure.json`. The hub lists pages from `data/pages.json`.
- The figure engine (`js/geometry.js`, `js/figure.js`), the calipers and `css/style.css` are shared with [golden-angle](https://github.com/Sacred-Geometry/golden-angle).
- `node tools/validate.mjs` rebuilds every figure and checks every golden cut to twelve decimal places. It runs on every pull request.
- `python3 tools/check-cuts.py <page>` (SymPy) checks the points, lengths, cuts and comparison rows in exact arithmetic, also on every pull request.
- `node tools/find-cuts.mjs <page>` searches a page's points for golden cuts it does not list yet.

Adding a construction needs no code change: see [CONTRIBUTING.md](CONTRIBUTING.md). New pages come from [cut-the-knot.org's list of golden-ratio constructions](https://www.cut-the-knot.org/do_you_know/GoldenRatio.shtml) and from readers.

## Notation

Capital Φ = (1 + √5) / 2 = 1.618…; small φ = (√5 − 1) / 2 = 0.618… = 1 / Φ. A point cuts a segment in the golden ratio when the longer part is Φ times the shorter.
