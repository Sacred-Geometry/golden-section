# ps plan · Platonic Solids (Stage 2)

Status: `[ ]` to do, `[x]` done. One step is one session and one PR into `stage2`.

- [x] S5 Exact checks in CI: `tools/check-solids.py` reads its claims from `data/platonic.json`, checks the dual pairs, five cubes (and tetrahedra) and golden rectangles, and runs in `.github/workflows/validate.yml` (about 10 seconds).
- [x] S6 Make it: print sheet and true-size nets. Glue tabs found by folding each net in 3D; Print sheet, Copy SVG and Download SVG (per net and all five).
- [x] Owner's ask (14 Dec, after S6): Filling space → Icosahedra: twenty round one, the overlaps, the open wedge, the 380 further places; claims in `data/platonic.json` and `tools/check-solids.py`.
