# Rubik's Cube solver — make.fun entry

An entry for [Build the best Rubik's Cube solver](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
(rubiks-cube-solver-01-run-20261206) on make.fun.

One program answers all 10 scrambled 3x3x3 cubes of a set: it reads each instance's `cube.txt`
(54-letter facelet string, Kociemba's order) and writes a solving move string to `solution.txt`,
as short as it can find in the half-turn metric.

## How it works

The core is Kociemba's two-phase algorithm as cubejs implements it (`cube.mjs` + `twophase.mjs`,
vendored byte-identical from the kit's house baseline, MIT — see `NOTICE`). One run of that core
sees a cube from a single orientation, and the length it finds varies by several moves with the
orientation and with whether the cube or its inverse is solved, so `solve.mjs` runs it as an
ensemble over 12 views of each cube (6 whole-cube rotations from `rot.mjs` x {cube, inverse}):
a quick first solution from every view, then every view searching on past its first shorter
solution for a shorter one still. All budgets are node counts in fixed orders with fixed caps —
no clock reads — so two executions write byte-identical outputs.

## Layout

- `main.ts` — the driver: reads instances, writes answers, falls back to one plain two-phase run
  per instance if the ensemble ever returns nothing.
- `solve.mjs` — the ensemble (this entry's own code).
- `rot.mjs` — whole-cube rotations as facelet-string conjugations (this entry's own code).
- `cube.mjs`, `twophase.mjs` — the vendored two-phase core (MIT, see `NOTICE`).
- `LICENSE` — MIT for this entry's own code.
