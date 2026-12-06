// Whole-cube rotations for the two-phase solver, written for this entry.
//
// Kociemba's two-phase algorithm treats the U/D axis specially, so the length of the solution it finds
// depends on how the cube is oriented. Rotating the cube in space (and renaming the colours so the
// centres are canonical again) conjugates the cube's state: a solution of the rotated cube maps back
// to a solution of the original by renaming each move's face. This module builds those rotations from
// the 3D geometry of the facelet net in cube.mjs's header (axes X -> R, Y -> U, Z -> F): every facelet
// gets a (position, normal) pair, and a rotation is a signed permutation matrix applied to both.

const FACES = 'URFDLB';
const NORMALS = { U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], R: [1, 0, 0], L: [-1, 0, 0] };
// Position of facelet (row, col), row/col in 0..2 as drawn on the net, cross-checked against the
// corner/edge facelet tables of the cube model.
const POS = {
  U: (r, c) => [c - 1, 1, r - 1],
  D: (r, c) => [c - 1, -1, 1 - r],
  F: (r, c) => [c - 1, 1 - r, 1],
  B: (r, c) => [1 - c, 1 - r, -1],
  R: (r, c) => [1, 1 - r, 1 - c],
  L: (r, c) => [-1, 1 - r, c - 1],
};
const facelets = [];
for (const f of FACES) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)
  facelets.push({ pos: POS[f](r, c), nrm: NORMALS[f] });
const key = (p, n) => p.join(',') + '|' + n.join(',');
const indexOf = new Map(facelets.map((fl, i) => [key(fl.pos, fl.nrm), i]));

/** A rotation from a 3x3 signed permutation matrix: string conjugation + move renaming. */
function makeRotation(R) {
  const mul = (M, v) => [0, 1, 2].map((i) => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2]);
  const to = new Array(54); // sticker at index i moves to index to[i]
  for (let i = 0; i < 54; i++) to[i] = indexOf.get(key(mul(R, facelets[i].pos), mul(R, facelets[i].nrm)));
  // faceMap[rotated face] = original face whose centre moved there; a move of the rotated face is a
  // turn of that original face with the same power (proper rotations preserve turn direction).
  const faceMap = {};
  for (const f of FACES) {
    const n = mul(R, NORMALS[f]);
    faceMap[[...FACES].find((g) => NORMALS[g].join() === n.join())] = f;
  }
  // rho[original colour] = face its centre moves to; renaming colours by rho after the spatial
  // rotation puts the centres back to U R F D L B order, giving the conjugated cube.
  const rho = {};
  for (const nf of FACES) rho[faceMap[nf]] = nf;
  return {
    /** The conjugated cube's facelet string (canonical centres), ready for Cube.fromFacelets. */
    applyCubeString: (s) => {
      const out = new Array(54);
      for (let i = 0; i < 54; i++) out[to[i]] = rho[s[i]];
      return out.join('');
    },
    /** A move number of the rotated cube as the move number it names on the original cube. */
    mapMove: (m) => FACES.indexOf(faceMap[FACES[(m / 3) | 0]]) * 3 + (m % 3),
  };
}

// One rotation per phase-1 axis choice, in a fixed order: identity, the U/D axis tipped onto the
// F/B axis both ways, onto the R/L axis both ways, and the U/D axis flipped.
export const ROTATIONS = [
  makeRotation([[1, 0, 0], [0, 1, 0], [0, 0, 1]]),
  makeRotation([[1, 0, 0], [0, 0, -1], [0, 1, 0]]),
  makeRotation([[1, 0, 0], [0, 0, 1], [0, -1, 0]]),
  makeRotation([[0, -1, 0], [1, 0, 0], [0, 0, 1]]),
  makeRotation([[0, 1, 0], [-1, 0, 0], [0, 0, 1]]),
  makeRotation([[1, 0, 0], [0, -1, 0], [0, 0, -1]]),
];
