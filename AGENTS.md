# AGENTS.md · golden-section

Canonical notes for any coding agent. Claude Code reads them through CLAUDE.md. Keep this file short; `/end-session` updates it only when something durable changes. The day-to-day state lives in `docs/HANDOFF.md`.

## Project

**Golden Section**: a hub of interactive pages that find the golden ratio in classic figures (many from cut-the-knot.org's list), one folder per construction, each with a step player and every golden cut worked out exactly in the data and recomputed to 1e-12. By Giacomo Aureo.
Live: GitHub Pages from `main`, root: https://sacred-geometry.github.io/golden-section/ (hub) and `…/triangle/` (first page).

Part of the Sacred Geometry pages with [Golden Angle](https://github.com/Sacred-Geometry/golden-angle), [Nine Square](https://github.com/Sacred-Geometry/nine-square). The pages share one page shell, figure engine and step player: a shared feature is built once in the lead page, then ported with the same element ids, CSS classes and function names.

### Page notes (first build, S2)

- **Layout.** `index.html` is the hub. Each construction is a folder (`triangle/`) holding `index.html` (the page shell, identical in every folder apart from the lines marked `EDIT`: title, description, canonical and Open Graph URL, share image and alt) and its share card `og-image.png` (1200 × 630, page title drawing + title + one line, no byline) and `figure.json` (all content). `data/pages.json` lists the pages for the hub (`pages[]`: id, path, title, summary, source, status live/draft, added) and the sibling sites (`sisters[]`).
- **Shared engine, copied unchanged from golden-angle `main` after its PR 43 (re-copied 11 Dec 2026):** `css/style.css`, `js/geometry.js` (`buildConstruction`, `exactValue`), `js/figure.js` (`class Figure`), `js/calipers.js` (`initCalipers`). Re-copy all four together when golden-angle changes them; never edit them here.
- **This site's own files.** `css/golden-section.css` (palette extras, figure styles named in the data, explorer layout, cuts panel, tables, hub cards) · `js/figure-data.js` (pure, shared with the validator: `evalExact` reads exact text with Φ, φ and ², ³; `pointMap`, `segment`, `cutFacts`, `TARGETS`, `slug`; for staged pages `stagedConstruction`, `defaultWay`, `setHelpersHidden`) · `js/thumb.js` (`drawThumb(svg, c)`: static drawing of a finished construction for hub cards and the page title) · `js/figure-page.js` (one script for every page: fills the shell from `figure.json`; step player `goStep`, `showOverview`, `startPlay`, `stopPlay` with nine-square's ids and classes; cuts `renderCuts`, `selectCut`, `cutDetail`, `drawCut`; stages and ways `setWay`, `chooseWay`, `waysHtml`; points table; hash `#recipe-n`, `#recipe-done` (with `-<way>` for a way that is not the first), `#cuts`, `#cut-<slug>`) · `js/hub.js` (cards from `data/pages.json`, each drawing built from the page's own `figure.json`) · `js/replay.js` (`initReplay`: the `.hero-replay` "↻ Replay" button under a hero drawing, named by `data-replay-target`; restarts its CSS draw-in via `getAnimations`, hidden with reduced motion) · `tools/validate.mjs` + `.github/workflows/validate.yml`.
- **figure.json.** `{version, id, title, short, lede, summary, unit, credit, sources[], checks[], legend, construction, points[], lengths{}, groups[], cuts[]}`. `construction` is golden-angle's draw-item format (`docs/adding-a-construction.md` there) plus `originLabelAt`, `overview`, `completed`, and optionally `stages` in place of `steps` (a stage may offer several `ways`; items marked `"helper": true` are put away after it); `result` must name two points so the engine's bounds work (no angle is shown: `fig.drawAngle` is a no-op). `points` carry exact text only (decimals are computed); `lengths` map a two-letter segment to exact text; a cut is `{id, group, from, at, to, ratio: Φ|Φ²|Φ³|Φ⁴, kind?: "chords", was?, work, note?}`: long = from→at, short = at→to. Full format in `CONTRIBUTING.md`.
- **Figure styles** a draw item may name: `ring` (gold circle), `midline` (blue), `red`, `perp` (violet), `aux` (teal), `arcchord` (gold dashed), plus the engine's `main`, `light`, `compass`, `hidden`. The coordinate grid is off by default (`#show-grid`); `#tri-grid` ("Triangular grid") calls golden-angle's `Figure.setTriangular`, turns the grid on, and is cleared when the grid is turned off.
- **Letters.** O is the center; other points take one capital letter in drawing order, skipping I (the pentagon page sets its own clockwise order, below; a stage's helper points take S, T, U). Cuts read along the segment (`AK ÷ KD`), not alphabetically. `points[].was` keeps the source figure's letter.
- **Spiral page (S12).** `spiral/`: Fibonacci squares 1…21 and their quarter turns from O, turning clockwise, against the golden spiral with squares Φⁿ/√5 and eye B = (−1/5, 3/5) (the one the Fibonacci corners approach, by φ each turn). Page-level extras, all optional and data-driven: `layers` (extra switches), `construction.fitShown` (fit what is drawn so far), `construction.arcsClockwise` (arcs and their compass drawn clockwise; `drawThumb`'s `clockwise` option), `construction.mirror` (a "Counter-clockwise" switch: `mirrorFigure` in `js/figure-data.js` mirrors the figure, the data gives the mirrored step texts; the hero stays clockwise), `compassStyles`, `stats`, and `compare` tables + charts (`js/compare.js`, `compareFacts` and `applyLayers` in `js/figure-data.js`). The shell has a hidden `#compare` section and nav link that show when the data has `compare`. A page with no cuts hides the Golden cuts tab.
- **Pentagon page (S7, revised 12 Dec 2026).** `pentagon/`: a regular pentagon in a circle of radius 1, flipped vertically so the larger star's tip L points up (D at the bottom, side AB across the top). Letters go clockwise: the corners A (upper left) to E; the inner corners F to K and the star's tips L to Q start at the top (F lies under side AB, L over it; G and M at BC, and so on). **Two stages** (`construction.stages`, `fitShown`): Stage 1 finds the five corners in one of three ways, each ending at the same A to E: `compass` (a circle about S = (−1/2, 0) through D meets the axis at T = (φ, 0); DT is the side, stepped round), `golden` (the same circle also meets the axis at U = (−Φ, 0); DU is the diagonal, which finds A and B, then the side finds E and C), `measure` (72° apart, a protractor or a clock face: not a compass step). Stage 2 has five steps: the pentagon, the diagonals (the pentagram), the crossings F to K with the inner pentagon (one step), the larger star L to Q found by carrying the sides on, and the five axes. A way's working marks carry `"helper": true`, and S, T, U are in `points` with `"helper": true` (listed last, left out of `tools/find-cuts.mjs`); `tools/validate.mjs` builds every way and checks that each lands on the same corners and the same finished figure. Golden Angle's Pentagram (P3) uses the first and third ways. In the `measure` way the corners are `at` exact coordinates; in the other two they are compass intersections. The page lists 34 cuts, the right-hand half of a figure symmetric about the vertical axis through D (swapping A with B, C with E, G with K, H with J, M with Q, N with P); each listed cut has a mirror image on the left that is not listed (said on the page). `tools/find-cuts.mjs <page>` searches a page's points for every collinear golden-power cut (55 on this page, 29 listed plus 26 mirror images). Lengths on this page are powers of φ times s = √(10 − 2√5)/2, √5, or 1. cut-the-knot.org could not be opened while it was built, so the source's text was not read (said on the page); no person is credited for the cuts.
- **Check:** `node tools/validate.mjs` rebuilds every page, matches each point's exact text to the construction, each exact length to its points, each cut's ratio to its claim and each `compare` row's value − target to its exact gap, to 1e-12, and, for a staged page, every way of its first stage. Testing: Playwright with `/usr/bin/google-chrome` and `page.route` serving the repo from disk (no local server needed).

## House style (owner's conventions)

- Author: **Giacomo Aureo**. Use this name in credits, READMEs and page text.
- Capital **Φ = 1.618…** (golden ratio), small **φ = 0.618…** (= 1/Φ). In code, `PHI` is Φ.
- **Spelling.** American English: *center*, not *centre* (owner's choice, 11 Dec 2026). Also *labeled*, *colored*, *gray*, *millimeter*. The shared engine files use it too.
- Links that leave the page open in a new tab (`target="_blank" rel="noopener"`); in-page anchors don't. The page scripts set this on every `http` link.
- No absolute claims ("no gaps", "never"). Outside sources are reported as the source's claim, not settled fact. Credit the people a source names (e.g. George Odom, Hans J. Dettmer) as that source reports them.
- A page that opens with a quick hero animation gets a "↻ Replay" button for it (golden-angle's seed pattern, this hub's logo, each page's title figure); a new page inherits it from the shell.
- The Φ and φ box opens by saying that phi is the 21st letter of the Greek alphabet; keep that line in every copy of the box.
- Verify every golden section before showing it; correct or drop a claim that doesn't hold, and say so on the page (the triangle page's arc row is the example).
- **↻ Replay.** Any page with a landing hero animation or quick opening display gets a `↻ Replay` button beside it, like Golden Angle's seed pattern (`#seeds-replay` in golden-angle: cancel and play each of the element's `getAnimations({subtree: true})`; hide the button where `getAnimations` is missing or reduced motion is set). Future pages include it from their first build.
- **"Exact" wording (S3 audit).** "Worked out exactly" is the algebra written in the data (exact text, each cut's `work`). What `tools/validate.mjs` and the pages do is recompute in floating point to 1e-12; say "recomputed" or "checked to 1e-12" for that, never "proved" or "checked exactly". A symbolic (SymPy) run counts only if its script is in the repo.
- **Fonts.** System font stacks only (`--serif`, `--sans` in `css/style.css`). No Google Fonts or other third-party font, script or tracking requests.

## Ground rules

- No build step. Static HTML, CSS and JavaScript that GitHub Pages serves from the root of `main`. A library only from a CDN, pinned to an exact version.
- Content lives in data files, not in page code, so adding an item never needs a code change. Document every data format in `CONTRIBUTING.md`.
- Keep exact values (surds, fractions) in the data and compute decimals from them. Say which unit every number uses.
- Fast and readable on a 375 px phone and in dark mode; every control works from the keyboard.
- Search large files and read only the ranges you need. Never read a large file whole.

## Session loop

The owner plans work in a private ledger. Its link is at the top of every brief. One step is one session and one pull request.

- **Start:** the owner pastes `Ledger: <link>`, `/start-session S<n>` and a brief (`.claude/commands/start-session.md`).
- **End:** `/end-session` rewrites `docs/HANDOFF.md` and prints a `ledger-sync` JSON block. The owner pastes it into the ledger (`.claude/commands/end-session.md`).
- **Private steps:** the brief only points to the ledger. Read the item there with the claude-artifacts tools: `read_artifact` for the page, then `db_get` on `gs-items/S<n>`. If you can't reach it, stop and ask. Nothing from a private step goes into this repo, a commit message, a branch name or a PR.
- Step list: `docs/BUILD-PLAN.md` (public steps only). Current state: `docs/HANDOFF.md`.

## Outside audits

Outside audits and readings from NVIDIA and the OpenRouter free tier are set up for this environment. Run them at milestones (the brief says so on the last step of a phase) and before a Pages release, not every session. Use discretion: not every note is correct or relevant. Check each note against the code, fix what holds up, report real problems as new issues in `ledger-sync`, and list dismissed notes with a one-line reason. Send no private ledger content to them.

## Model and effort

The owner sets these before pasting the brief. Opus 5.5 · high: a figure engine or geometry built for the first time, page architecture. Sonnet 5.5 · high: validators, many items at once. Sonnet 5.5 · medium: most features and ports, and a new construction page in the existing format. Haiku 5.5 · low: docs and small text changes.

## Uploads

Changes to two or more files from chat arrive as a zip. `.github/workflows/unpack-zip.yml` unpacks any `*.zip` pushed to the root of `main` into the repo, then deletes it.
