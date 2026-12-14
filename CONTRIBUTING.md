# Contributing · golden-section

Every construction is a folder with a data file. Adding one needs no change to the code.

1. Copy an existing page folder, for example `triangle/`, to a new name such as `pentagon/`.
2. In the new `index.html`, change only the lines marked `EDIT` (title, description, canonical and Open Graph URL, share image and its alt text, the static `h1`). Each page has its own share card, `<page>/og-image.png`, 2400 × 1260 (1200 × 630 at twice the size): the page's title drawing beside its title and one line (`card.line` in `data/pages.json`), with no byline. `node tools/make-cards.mjs <id>` draws it from the page itself (Playwright); raise the `?v=` on `og:image` and `twitter:image` whenever the card changes. Each page also has its own tab icon, `<page>/favicon.svg`, a small drawing from its share card; the shell links it as `favicon.svg`, so the line is the same in every folder. Add the page's drawing to `tools/make-icons.py` and run `python3 tools/make-icons.py .`. The validator checks the card's size, the tags and that the icon differs from every other page's.
3. Rewrite `figure.json` (format below).
4. Add the page to `data/pages.json` (format below). Use `"status": "draft"` to keep it off the hub while you work.
5. Run `node tools/validate.mjs`. It also runs on every pull request. To look for golden cuts you have not listed, run `node tools/find-cuts.mjs pentagon` (your folder name): it prints every three collinear points whose parts are in the ratio Φ, Φ², Φ³ or Φ⁴. For a symmetric figure, list only the top-right portion (the right half for a left–right mirror, the top half for an up–down mirror, the top-right quarter for both) and say so on the page, as the pentagon page does; the rest is its mirror image. Circles, arcs and spirals are drawn clockwise: order a step's draw items so a figure that goes round goes round clockwise.
6. Preview: `python3 -m http.server 8000`, then open `http://localhost:8000/pentagon/`. The pages fetch JSON and use ES modules, so they need a server.

Not comfortable editing JSON? Open an [issue](https://github.com/Sacred-Geometry/golden-section/issues) with the steps in plain words, the golden cuts you claim, a drawing and the credit you want.

All text is plain Unicode: √, Φ, φ, superscripts, ÷, −. There is no maths library. Capital Φ = 1.618… and small φ = 0.618… = 1/Φ.

## `data/pages.json`

| key | meaning |
| --- | --- |
| `pages[]` | One entry per construction page, in the order the hub shows them. |
| `pages[].id` | The page's id; must equal `id` in its `figure.json`. |
| `pages[].path` | Its folder, ending in `/`, e.g. `triangle/`. |
| `pages[].title`, `summary` | Card title and one or two sentences. |
| `pages[].source` | Who the construction is credited to, as the source reports it. |
| `pages[].status` | `live` (on the hub) or `draft` (checked by the validator, not shown). |
| `pages[].added` | Date, `YYYY-MM-DD`. |
| `pages[].standalone` | Optional, `true` for a page that is its own single file (the 3D `platonic/`): no `figure.json`, so the validator checks only that `index.html`, `card.image` and `og-image.png` exist, the hub shows `card.image` (with `card.alt`) in place of a drawing, and `tools/make-cards.mjs` skips it. |
| `pages[].card.line` | The one line on the page's share card (title from `title`). |
| `card` | The hub's share card: `{eyebrow, title, line}`. |
| `sisters[]` | `{title, url, summary}` for the Sacred Geometry pages in other repositories. |

The hub draws each card's figure from the page's own `figure.json` and counts its steps and golden cuts, so nothing else needs updating.

## `<page>/figure.json`

Top level: `{version, id, title, short, lede, summary, unit, sources, checks, legend, construction, points, lengths, groups, cuts}`, plus the optional `layers`, `curves`, `compare`, `spiralGroups`, `spirals`, `circles`, `circleGroups` and `circlePairs` (below). `groups` and `cuts` may be empty lists: a page with no golden cuts (the spiral page) hides the Golden cuts tab.

| key | meaning |
| --- | --- |
| `title`, `lede` | The page heading and the paragraph under it. |
| `short`, `summary` | Short name and one-line summary. |
| `unit` | One or two sentences on the coordinates: where the center is, the radius, which unit lengths use. It sits beside the heading "The figure and its coordinates", so it starts with the drawing, not with the word "Coordinates". |
| `sources` | `{label, text, url, link}`: who found the construction and where, as the source reports it. |
| `checks` | Paragraphs for "What was checked": what holds, what was corrected or dropped, what was found. |
| `legend` | `{intro, was}`: the lettering rule shown above the points table, and the heading of its last column. |

### `construction`

One entry in golden-angle's draw-item format; see [docs/adding-a-construction.md in golden-angle](https://github.com/Sacred-Geometry/golden-angle/blob/main/docs/adding-a-construction.md). In short, each step is `{text, draw: [items]}` and each item has exactly one kind key whose value is its name: `point` (`at` [x, y] or `on` [a, b] with `pick` right/left/upper/lower/{near}/{far}), `circle` (`center` with `radius`, `through` or `compass` [P, Q]; optional `arc` {around, sweep}), `line` (`x`, `y`, `through` with `dir`, or `through` [P, Q]), `segment` (`from`, `to`), `ray` (`from`, `through`). Coordinates and radii may be exact text (`"2√3"`). `O` = (0, 0) is built in.

Added here:

| key | meaning |
| --- | --- |
| `name` | Shown above the step player. |
| `originLabelAt` | Side for O's label: `n`, `ne`, `e`, `se`, `s`, `sw`, `w`, `nw`. |
| `result` | `{vertex, from, to}` naming two drawn points. The engine needs it for its bounds; these pages show no angle. |
| `overview`, `completed` | The text before step 1 and at Completed. |
| `fitShown` | Optional, `true`: during the steps the view fits only what is drawn so far, so a growing figure (a spiral) starts large and zooms out step by step. The overview and Completed fit everything. |
| `thumbSteps` | Optional whole number: the title drawing and hub card draw only the first that many steps (the spiral page shows its first 8 turns of 21, so the early turns stay visible). The step count on the hub card stays the full one. |
| `choice` | Optional `{after, text, completed}`: after step `after` the reader may complete the figure there (a "Complete with N turns" button; the Completed screen then shows `completed` and the steps up to `after`) or keep going. Autoplay stops at that step. |
| `arcsClockwise` | Optional, default `true`: every circle and arc is drawn and animated clockwise (house rule; the engine does it). `false` draws arcs counterclockwise; the `mirror` switch sets it for the mirror image. The title drawing and hub card follow it too. |
| `mirror` | Optional `{label, steps: [...], unit?, overview?, completed?}`: a switch that shows the figure in a mirror (x → −x), e.g. the spiral turning counter-clockwise. The page mirrors every coordinate, point, label side, left/right pick and the arc direction; `steps` gives each step's text for the mirror image (texts name coordinates, so write them out), and `unit`, `overview`, `completed` replace those texts when given. The title drawing keeps the data's own direction. The validator checks that the mirrored figure builds, its points match and every step has a text. |
| `stages` | Optional, instead of `steps`: the steps in stages, with ways to do the first one. See "Stages and ways" below. |
| `compassStyles` | Optional list of styles, e.g. `["fib"]`: only new arcs of these styles get the drawing compass. Use it when a step draws several arcs at once. |
| `stats` | Optional `[{label, value}]` added to the overview's numbers. |

A draw item may also carry `"helper": true`: a working mark of the stage that has ways (see below). The page puts helpers away once that stage is over, and the hub card, the title drawing and the finished figure leave them out.

Styles an item may name: `ring` (gold circle), `midline` (blue), `red`, `perp` (violet), `aux` (teal), `arcchord` (gold, dashed), the spiral page's `fib` (blue), `fib-square` (gray), `golden` (gold), `golden-square` (gold, dashed), `golden-inner` (gold, thinner) and `golden-inner-square` (gold, fine dashes) for the golden spiral's turns inside O, `golden-eye` (a point ringed in gold) and `golden-same` (violet, dashed), the pentagon page's `golden-ring` (thin gold circle through a ring of points) and `incircle` (thin violet dashed circle that touches lines), and the engine's `main` (default), `light`, `compass`, `hidden`. A new style is one rule in `css/golden-section.css`: `.shape.style-<name>, .thumb-shape.style-<name>`.

### Stages and ways (optional)

A construction has `steps` or `stages`, not both. `stages` is a list; each entry is `{name, intro, steps}`, and one entry may instead have `ways: [{id, label, summary, steps}]` in place of `steps`: several ways to do that stage. The page joins the stages into one list of steps (the first way unless the reader picks another), shows "Stage 1, step 2 of 4" in the player, and lets the reader pick the way, from the overview or during that stage. The pentagon page has three stages: Stage 1 finds the five corners in three ways, Stage 2 draws the figure from there, and Stage 3 finds the golden spiral's points with the compass and draws it. Only one stage may have ways, and an item marked `"helper": true` must belong to that stage.

- Every way must end at the same drawing. Mark the stage's working items (extra circles, arcs, points, spokes) with `"helper": true`; everything not marked stays in the finished figure. The validator builds every way and checks that each draws only points that `points` lists, puts them at their exact coordinates, and leaves the same finished figure once the helpers are put away.
- Helper points (the pentagon's S, T and U) are listed in `points` like any point, with `"helper": true`. `tools/find-cuts.mjs` leaves them out; the points table lists them last.
- The step player's hash is `#recipe-<n>` and `#recipe-done`, counting over the way shown, with `-<way id>` added for a way that is not the first (`#recipe-3-measure`).
- `fitShown: true` suits a staged page: the view fits what is drawn so far, so Stage 1 is drawn large and the view zooms out as the figure grows.
- `mirror` does not work with `stages`.

### `points` and letters

One entry per drawn point, including `O`: `{id, exact: [x, y], where, was}` (and `helper: true` for a stage's working point). `exact` is text (`"(3√15 − 5√3)/5"`); the page computes the decimals. `where` describes the point; `was` is its letter in the source figure, or `""`.

The rule for a new page: `O` is the center. The other points take one capital letter each in a defined sequence: clockwise from the top (or the upper left), one ring at a time (outer points, then inner), in the order the steps draw them where that agrees, skipping `I` so it is not read as 1. Say the order in `legend.intro`. Pages built before this rule (the triangle and spiral pages) keep their letters. A page may set a clearer order and say so in `legend.intro`: the pentagon goes clockwise from the upper left for its corners and from the top for its inner corners and tips, and a stage's helper points take the last letters (S, T, U). The validator checks that every drawn point has an entry and that its exact text matches the construction.

### `lengths`

Segment name (two letters) → exact text, e.g. `"AK": "4√3 φ"`. Either order of the letters finds it. Exact text may use everything `exactValue` reads (`√`, `sqrt(…)`, brackets, `+ − × ÷ / ^`) plus `Φ`, `φ` and the powers `² ³ ⁴ ⁵`. The validator checks each one against its points' coordinates.

### `groups` and `cuts`

`groups` are `{id, title, intro}` headings for the cuts list, in order. Each cut:

| key | meaning |
| --- | --- |
| `id` | Row title, e.g. `K on AD`. Also its link: `#cut-k-on-ad`. Keep links unique. |
| `group` | One of the `groups` ids. |
| `from`, `at`, `to` | The cut reads along the segment: the long part is `from`→`at`, the short part `at`→`to`. |
| `ratio` | `Φ` (a golden cut, the default), `Φ²`, `Φ³` or `Φ⁴`. |
| `kind` | Leave out for a point on a segment. `chords` for a point on the circle (center O) between `from` and `to`: the parts are the two chords, and the page also measures the arcs. |
| `was` | Optional: the source's name for the row. |
| `work` | The exact working, shown as written. |
| `note` | Optional remark under the card. |

The page computes each ratio from the coordinates and shows its gap from the claim. The validator fails if a cut point is off its segment or the ratio misses its claim by more than 1e-12. Verify a claim before adding it; if a source's claim fails, correct it and say so in `checks` and the cut's `note`.

### `layers` (optional)

Extra switches above the steps, each showing or hiding every drawn item of some styles: `{id, label, styles: [...], checked}`. A layer with `"checked": false` starts off and stays out of the title drawing and the hub card. A layer with `"title": false` starts on but still stays out of the title drawing and the hub card (the pentagon page's circles about O). A style in two layers shows only while both are on. The validator checks that each style is drawn. A layer may have no styles (`"styles": []`) when it only switches a `curves` entry.

### `curves` (optional)

A smooth curve drawn over the figure while its layer is on; for now the true logarithmic spiral that a chain of circle arcs stands in for (the spiral page): `{id, layer, eye, start, turn, growth, from, to, byStep?, arcs}`. The point at t is `start` turned by t × `turn` degrees about `eye` (clockwise, or the other way in a mirror view) and moved out by `growth`^t; it is drawn from t = `from` to t = `to`. With `"byStep": true` the step player draws it only as far as the steps shown (one turn per step). `arcs` names the styles of the arcs it stands behind: the validator checks that each such arc starts and ends on the curve at whole t, in the mirror view too.

### `spiralGroups` and `spirals` (optional)

Spirals wound through the finished figure, listed in a Spirals tab beside Steps and Golden cuts (the tab is hidden on a page without them). Picking one draws it over the figure, arc by arc and clockwise, with a "↻ Replay" button; `#spirals` opens the tab and `#spiral-<id>` draws one spiral. `spiralGroups` are `{id, title, intro}`, listed in order (the pentagon page groups by starting point). Each spiral:

| key | meaning |
| --- | --- |
| `id`, `group`, `title` | Unique id (also its link), its group, and its name. |
| `path` | The points it passes through, as shown beside its name: `"L → V → D → Z → F"`. |
| `text` | A paragraph on how it is made and what is golden about it. |
| `turn` | Degrees each arc turns, clockwise: `90` for a golden spiral in quarter turns, `108` for whirling golden triangles, `144` for whirling golden gnomons, `36` for a pentagram's tips and corners. |
| `growth` | Each arc's radius ÷ the last one's, as exact text: `"φ"` winding in, `"Φ"` winding out. |
| `eye` | The point it winds about: a letter or an exact pair. |
| `arcs[]` | `{from, to, center, radius?}`, in drawing order. A point is a letter from `points` or an exact pair, e.g. `["φ³", "0"]`; `radius` is optional exact text. Each arc turns clockwise from `from` to `to`. |
| `rotate` | Optional angles, e.g. `[72, 144, 216, 288]`: copies turned counterclockwise about O (each copy still winds clockwise). |
| `lines` | Optional extra segments, pairs of points (e.g. a smaller pentagram). |
| `marks` | Optional dots `{at, on?}`; `on` lists lines, each a pair of points, that the dot lies on. |

Keep every spiral clockwise. For a symmetric figure, list the right-hand spiral first and give its mirror image run the other way (in for out), so it still turns clockwise. The validator checks each spiral to 1e-12: each center is equally far from both ends of its arc; each arc turns clockwise by `turn`; each arc starts where the last ends, with the two centers and the joint in line (no corner); each radius is `growth` times the last and equals `radius` where written; the points it passes through turn by `turn` about `eye` and scale by `growth`; each mark lies on its lines. `python3 tools/check-spirals.py <page>` (needs `pip install sympy`) checks the same in exact arithmetic.

Each spiral's card shows its pitch, the angle at which the true logarithmic spiral through its points crosses every circle about the eye: tan(pitch) = ln(growth) ÷ turn, the turn in radians (17.03° for Φ per 90°). A switch above the list draws that true spiral, dashed, over the arcs (`logSpiralAt` and `pitchOf` in `js/figure-data.js`); nothing in the data is needed for it.

A spiral drawn in the steps is ordinary draw items (`circle` with `arc`, style `golden`). Working arcs that stay on the finished figure, such as the compass arcs that find the spiral's points, take style `aid`: thin, gray and dashed, and left out of the title drawing and the hub card.

### `circles`, `circleGroups` and `circlePairs` (optional)

Circles about O, compared pair by pair in a Circles tab beside Steps (the tab is hidden on a page without `circlePairs`). Picking a pair lights both circles over the finished figure, the outer one solid and the inner one dashed, each with its radius from O and dots where it passes through a point or touches a line; `#circles` opens the tab and `#circle-<id>` lights one pair. Each circle:

```json
{"id": "vw", "name": "ring V", "label": "through V and W, found in Stage 3", "radius": "Φ", "through": ["V", "W"], "draw": "rV"}
{"id": "in-sides", "name": "the inscribed circle", "label": "touching the sides AB to EA at their middles", "radius": "Φ/2", "touches": ["AB", "BC", "CD", "DE", "EA"], "draw": "iS"}
```

`radius` is exact text (Φ and φ allowed); `through` names points on the circle, `touches` names segments (two letters) whose lines it touches; `draw` is the construction's full circle about O that draws it (`"c"` for the first circle); `at` (optional) names the point its radius is drawn to (default: the first `through` point, or where it touches the first `touches` segment). List the circles from the outside in. `circleGroups` are `{id, title, intro}`. Each pair: `{id, group, outer, inner, ratio, work, note?}`, where `outer` and `inner` name circles and `ratio` is the exact outer radius ÷ inner radius. The pair is shown as golden when `ratio` is `Φ`, `Φ²`, `Φ³` or `Φ⁴`; list the pairs that are not golden too, with their exact ratio (`2φ`, `2`), so the page says where the golden ratio stops. The validator checks to 1e-12 that each circle is drawn about O with its radius, every `through` point is that far from O, every `touches` line is that far from O and is touched inside the segment, and each `ratio` is the ratio of the radii. `python3 tools/check-circles.py <page>` checks the same in exact arithmetic and also that a pair called golden is that power of Φ and a pair not called golden is no power of Φ.

### `compare` (optional)

Tables of numbers that approach a target, each with a small chart; the page shows the current step's rows beside the step player and every row in the "How close, turn by turn" section. Each block:

| key | meaning |
| --- | --- |
| `id`, `title`, `intro` | Block id (unique), heading and one paragraph. |
| `target` | Exact text every row is measured against, e.g. `"Φ"`. A row may give its own `target` instead. |
| `heads` | Column headings `{n, label, value, target, gap}`. `"label": ""` leaves the label column out and shows the exact value. |
| `over`, `under` | Words for a value above or below its target, e.g. `"over Φ"`, `"bigger"`. |
| `chart` | `value` (each value against the one target) or `gap` (value − target around zero). |
| `rows[]` | `{n, label, value, target?, gap, step?}`: `value`, `target` and `gap` are exact text; `step` (counting from 1) ties the row to a step, and its number in the table opens that step. |

The validator checks every row: value − target must equal `gap` to 1e-12, so write the gap exactly (`"−φ³/2"`, `"φ⁵/√5"`). Exact text reads superscript powers of any size (`φ¹⁰`).

## `data/platonic.json` (the Platonic Solids page's claims)

Every number the Platonic Solids page states lives here as exact text (Φ, φ, √, ², ³, fractions), and `python3 tools/check-solids.py` reads it and checks each claim against the solids it builds from the `coordinates` (about 10 seconds, in CI). Add a claim here, not in the checker; add a new kind of claim by adding a block here and a section to the checker. `--data <file>` checks another copy; `--time` prints each check's time.

| block | meaning |
| --- | --- |
| `steps[]` | The golden nest, nine steps: `n`, `solid`, `edge` (or `spike`), optional `ways` (the tetrahedron's three), `meets` (prose). Edges are in the unit "the dodecahedron's edge at step 5 = 1". |
| `coordinates` | Corner generators of the cube, the dodecahedron's extra corners, the octahedron and the icosahedron: `base` (three exact numbers), `cyclic` (also the cyclic turns); all sign changes are always added. One tetrahedron is the cube's corners with x·y·z > 0, its mirror those with x·y·z < 0. |
| `counts` | `corners` and `edges` of each solid. |
| `spheres`, `sharedSpheres` | Radii for edge `a` (corners, edges, faces), and groups of spheres of equal radius (`times`: another sphere that many times larger). |
| `cycle`, `shortcut`, `shortcutSpike` | The step-9 ratio (length, area, volume) and the spike length of the short way round. |
| `dihedral` | Per solid the exact `cos` and `deg` (3 places); `threeDodecahedraGap`, `cell120`. |
| `tetrahedronInIcosahedron`, `cubeStacks`, `starTetrahedra`, `dodecahedra`, `icosahedra` | The later claims: overshoot, squat tetrahedron, the n³ stacks (`cubeStacks`: `n`, then `total`, `shells` (cubes per shell, center first) and `nextShell`, one entry per n), the lattice counts (`T`, `O`, `shared`, `series`), the 13 / 132 / 60 / 72 dodecahedra, and the 21 / 30 overlapping pairs / 380 / 300 / 80 icosahedra (`pairOverlap`, `overlaps` by value and count, `openTwo`, `excessThree`). |
| `kepler` | Kepler's nest: `order` (the five solids by name, outside in), `ratios` (corner sphere : face sphere of each, outer : inner, 3 decimals, checked against `spheres`) and `planets` (`[name, mean distance in AU]`, Saturn inward, Earth = 1: published values). The page reads the table, the order and the planets from here; the fallback copies for a failed fetch (`FB` in the page) must match. |
| `duals.pairs[]` | `first`, `second`, `firstEdge`, `secondEdge`, optional `secondScale` (the second solid built by scaling the nest's), `midsphere`, `edgeRatio`, `edges`. Checked: both edge sets, shared midpoints on the middle sphere, right-angle crossings, corners along the first solid's face normals. |
| `fiveCubes`, `fiveTetrahedra` | The five cubes of edge Φ in the dodecahedron (`axis`, `turn` in degrees, counts) and their five tetrahedra (`edge`, `five`, `ten`, `tetrahedraPerCorner`). |
| `goldenRectangles` | `corners`: one generator per rectangle (a zero in the coordinate it is perpendicular to), `short`, `long`, `ratio`. |

The checker evaluates exact expressions to 30 digits and compares at 1e-25; lattice counts are integer enumeration; the dodecahedra and icosahedra parts are floating point to 1e-9 (about 20 seconds).
