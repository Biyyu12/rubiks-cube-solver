# Rubik's Cube solver — make.fun entry

An entry for [Build the best Rubik's Cube solver](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)
(rubiks-cube-solver-01-run-20261129) on make.fun.

One program answers all 10 scrambled 3x3x3 cubes of a set: it reads each instance's `cube.txt`
(54-letter facelet string, Kociemba's order) and writes a solving move string to
`solution.txt`, as short as it can find in the half-turn metric.

## How it works

The core is Kociemba's two-phase algorithm as cubejs implements it (`cube.mjs` + `twophase.mjs`,
vendored unchanged from the competition kit's house baseline, MIT — see `NOTICE`). A single
two-phase run sees the cube from one orientation only, and its solution length varies by several
moves with the orientation. So `solve.mjs` runs the core on **12 views of each cube** — 6 whole-cube
rotations (`rot.mjs`, built from the facelet net's 3D geometry) × {the cube, its inverse}:

1. a quick first solution (≤ 22 moves) from every view;
2. then round-robin probing of every view for a solution one move shorter than the best so far.

All search budgets are counted in search nodes, never the clock, in fixed orders with fixed caps —
so the entry is fully deterministic (two executions write byte-identical outputs) and its work per
cube is bounded (15M nodes ≈ a second of one CPU), far inside the 60-second wall for the set.
Pruning/move tables are generated in memory at startup; nothing but source ships in the repo.

On the kit's practice set this scores **≈715,000 of 1,000,000** (solutions of 16–20 moves against
pars of 14–16), versus the house baseline's 564,967 on the same set.

## Layout

- `main.ts` — the driver: input/output protocol, per-instance fallback.
- `solve.mjs` — the orientation-ensemble solver (this entry's own code).
- `rot.mjs` — whole-cube rotations as facelet-string conjugations (this entry's own code).
- `cube.mjs`, `twophase.mjs` — the two-phase core, vendored from the kit (MIT, see `NOTICE`).
- `LICENSE` — MIT. `NOTICE` — upstream attribution.
