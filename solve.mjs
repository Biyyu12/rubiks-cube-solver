// This entry's solver, written for rubiks-cube-solver-01: an ensemble of two-phase searches over the
// cube's orientations, keeping the shortest solution found.
//
// The two-phase core (cube.mjs + twophase.mjs, vendored from the kit's house baseline, MIT) finds a
// first solution of at most 22 moves. One run of it sees the cube from one orientation only, and its
// answer varies by several moves with the orientation and with whether the cube or its inverse is
// solved. So for each scrambled cube this solver runs the core on 12 views of the cube — 6 whole-cube
// rotations (rot.mjs) x {the cube, its inverse} — first for a quick solution from every view, then
// letting every view search on past its first shorter solution for a shorter one still.
//
// Everything is budgeted in search nodes, never the clock (the core counts nodes), in fixed orders
// with fixed caps, so two executions of the entry write byte-identical outputs. Per cube the search
// spends at most NODE_BUDGET nodes in total; measured locally that is about 1.6 s of one CPU per cube
// worst case, about 16 s for a set of ten including table building, inside the set's 60-second wall.

import { Cube } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { ROTATIONS } from './rot.mjs';

const NODE_BUDGET = 30_000_000; // per cube, across all views and stages
const STAGE1_NODES = 200_000; // per view: first solution of at most 22 moves
const IMPROVE_NODES = 2_500_000; // per view: keep searching past the first shorter solution
const PERFECT = 15; // no solution of a drawn cube can score better than par+1 by much; stop early

/** The inverse of a cubie cube (the cube that undoes it). */
function inverseCube(c) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) {
    inv.cp[c.cp[i]] = i;
    inv.co[c.cp[i]] = (3 - c.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inv.ep[c.ep[i]] = i;
    inv.eo[c.ep[i]] = c.eo[i];
  }
  return inv;
}

const invMove = (m) => ((m / 3) | 0) * 3 + [2, 1, 0][m % 3];
const invertSeq = (ms) => ms.slice().reverse().map(invMove);

/** The 12 views of a facelet string: {cube to solve, unmap: its solution -> the original's solution}. */
function views(facelets) {
  const out = [];
  for (const rot of ROTATIONS) {
    const c = Cube.fromFacelets(rot.applyCubeString(facelets));
    if (c === null) continue;
    out.push({ cube: c, unmap: (ms) => ms.map((m) => rot.mapMove(m)) });
    const ci = inverseCube(c);
    out.push({ cube: ci, unmap: (ms) => invertSeq(ms).map((m) => rot.mapMove(m)) });
  }
  return out;
}

/**
 * The shortest solution of the cube named by `facelets` the ensemble finds within its node budget,
 * as move numbers, or null when no view produced one (the caller falls back).
 */
export function solveCube(facelets) {
  initTables();
  const vars = views(facelets);
  let spent = 0;
  let best = null;
  // Stage 1: a first solution from every view.
  for (const v of vars) {
    if (spent >= NODE_BUDGET) break;
    const r = solve(v.cube, { maxLength: 22, nodes: STAGE1_NODES, first: true });
    spent += r.nodes;
    if (r.moves) {
      const ms = v.unmap(r.moves);
      if (!best || ms.length < best.length) best = ms;
    }
  }
  // Stage 2: every view searches on past its first solution shorter than the best so far, the core
  // tightening its own bound each time it finds one, until its node cap or the cube budget runs out.
  if (best) {
    for (const v of vars) {
      if (spent >= NODE_BUDGET || best.length <= PERFECT) break;
      const r = solve(v.cube, {
        maxLength: best.length - 1,
        nodes: Math.min(IMPROVE_NODES, NODE_BUDGET - spent),
        first: false,
      });
      spent += r.nodes;
      if (r.moves) {
        const ms = v.unmap(r.moves);
        if (ms.length < best.length) best = ms;
      }
    }
  }
  return best;
}
