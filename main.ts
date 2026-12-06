// Entry for make.fun's "Build the best Rubik's Cube solver" (rubiks-cube-solver-01-run-20261206).
// Reads every instance's cube.txt under the input dir, solves it with solve.mjs (an ensemble of
// two-phase searches over the cube's orientations; see that file), and writes the move string to
// <output>/<id>/solution.txt. Outside the sandbox, MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR stand in
// for /input and /output.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { solveCube } from './solve.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  let moves = null;
  try {
    moves = solveCube(facelets);
  } catch {
    moves = null;
  }
  if (moves === null) {
    // Fallback: one plain two-phase run, exactly as the house baseline answers. An instance this
    // still cannot solve gets an empty (valid, scoreless) answer rather than failing the whole set.
    const cube = Cube.fromFacelets(facelets);
    if (cube !== null) {
      try {
        moves = solve(cube, { maxLength: 22, first: true }).moves;
      } catch {
        moves = null;
      }
    }
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
