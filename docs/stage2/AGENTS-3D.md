# AGENTS-3D.md · Stage 2

Notes for any coding agent on a Stage 2 step. Read with `AGENTS.md` (house style, ground rules, session loop). Keep this file short; `/end-session` changes it only when something durable changes.

## The pages

- **Platonic Solids** (key `ps`): the five solids, their nets, nests and exact checks. Live at `platonic/`.
- Still in chat, no repo folder yet: Torus, Human Body, Cosmic Planes.

Each page is built and settled first as an artifact in chat. A Code step ports a settled artifact into the repo; it doesn't redesign it. Chat pushes the settled source to `stage2` as `drafts/<page>.html`; the port step splits it into the page's files and deletes the draft in the same PR.

## Where work lands

- Base branch `stage2`. Branch per step `<key>-s<n>-<slug>`, PR into `stage2`, title `<Page> S<n>: <step title>`.
- No 3D page is linked from the hub or listed in `data/pages.json` before its release step.

## Ground rules for 3D pages

- Everything in `AGENTS.md` holds: no build step, content in data files, exact values in the data, American spelling, system fonts.
- three.js only from jsDelivr, pinned (`three@0.170.0`), through the page's import map.
- Geometry comes from the exact data in `data/<key>.json`. `tools/check-solids.py` (SymPy) checks every claimed value in exact arithmetic and runs in CI; the page recomputes in floating point and says so ("recomputed", never "proved").
- Fast on a 375 px phone; every control works from the keyboard; dark mode reads well.
- Never read `platonic/index.html` whole: search it and read only the ranges you need.

## Session loop for Stage 2

- The brief gives the Stage 2 ledger link, `/start-session S<n>` and the project key. Here `docs/BUILD-PLAN.md` means `docs/stage2/<key>-PLAN.md`, and `docs/HANDOFF.md` means `docs/stage2/<key>-HANDOFF.md`.
- `/end-session` rewrites the page's handoff and prints the ledger-sync block with `"project": "<key>"`.
- Private steps stay in the ledger. Nothing private, and no personal detail, goes into the repo.
