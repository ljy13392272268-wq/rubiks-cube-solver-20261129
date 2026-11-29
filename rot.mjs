// The 24 rotational symmetries of the cube, as facelet permutations.
//
// A frame change is a rigid rotation of the cube: the new cube's facelet at position q (outward normal m) takes the
// colour of the old cube's facelet at M^T q (normal M^T m). Solving the rotated cube and mapping the moves back
// through M^-1 solves the original, because a rotation preserves the turn direction (det M = +1).
//
// Everything here is derived from the facelet geometry below and checked at load time by `verify`, which asserts the
// automorphism property r(S . m) = r(S) . r(m) over random cubes and all 18 moves. If the geometry were wrong the
// check throws; nothing downstream trusts a hand-written table.

import { BASIC, Cube } from './cube.mjs';

// x right, y up, z front. Face -> outward normal.
const FACE_NORMAL = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
export const FACE_NAMES = 'URFDLB';

/** facelet index -> [x, y, z, nx, ny, nz] */
const FACE_POS = [];
for (let fc = 0; fc < 6; fc++) {
  const n = FACE_NORMAL[fc];
  for (let i = 0; i < 9; i++) {
    const row = (i / 3) | 0;
    const col = i % 3;
    let p;
    switch (fc) {
      case 0: p = [col - 1, 1, row - 1]; break;     // U: row 0 at the back
      case 1: p = [1, 1 - row, 1 - col]; break;     // R: col 0 at the front
      case 2: p = [col - 1, 1 - row, 1]; break;     // F
      case 3: p = [col - 1, -1, 1 - row]; break;    // D: row 0 at the front
      case 4: p = [-1, 1 - row, col - 1]; break;    // L: col 0 at the back
      default: p = [1 - col, 1 - row, -1]; break;   // B: col 0 at the right
    }
    FACE_POS.push([...p, ...n]);
  }
}

const KEY = (p) => p.join(',');
const AT = new Map();
FACE_POS.forEach((p, i) => AT.set(KEY(p), i));

/** All 24 signed permutation matrices with det +1, as flat arrays. */
function rotations() {
  const out = [];
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const p of perms) {
    for (let s = 0; s < 8; s++) {
      const sg = [(s & 1) ? -1 : 1, (s & 2) ? -1 : 1, (s & 4) ? -1 : 1];
      const M = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      M[0 * 3 + p[0]] = sg[0];
      M[1 * 3 + p[1]] = sg[1];
      M[2 * 3 + p[2]] = sg[2];
      const det = M[0] * (M[4] * M[8] - M[5] * M[7]) - M[1] * (M[3] * M[8] - M[5] * M[6]) + M[2] * (M[3] * M[7] - M[4] * M[6]);
      if (det !== 1) continue;
      out.push(M);
    }
  }
  return out;
}

const mv = (M, v) => [
  M[0] * v[0] + M[1] * v[1] + M[2] * v[2],
  M[3] * v[0] + M[4] * v[1] + M[5] * v[2],
  M[6] * v[0] + M[7] * v[1] + M[8] * v[2],
];
// M^T v
const mtv = (M, v) => [
  M[0] * v[0] + M[3] * v[1] + M[6] * v[2],
  M[1] * v[0] + M[4] * v[1] + M[7] * v[2],
  M[2] * v[0] + M[5] * v[1] + M[8] * v[2],
];

export const ROTS = rotations().map((M) => {
  const perm = new Int8Array(54);
  for (let i = 0; i < 54; i++) {
    const [x, y, z, nx, ny, nz] = FACE_POS[i];
    const q = mtv(M, [x, y, z]);
    const qn = mtv(M, [nx, ny, nz]);
    const j = AT.get(KEY([...q, ...qn]));
    if (j === undefined) throw new Error('rotation geometry: no facelet at ' + [...q, ...qn]);
    perm[i] = j;
  }
  // face map: face f -> face whose normal is M n_f
  const face = new Int8Array(6);
  for (let f = 0; f < 6; f++) {
    const n = mv(M, FACE_NORMAL[f]);
    const g = FACE_NORMAL.findIndex((m) => m[0] === n[0] && m[1] === n[1] && m[2] === n[2]);
    if (g < 0) throw new Error('rotation geometry: bad face map');
    face[f] = g;
  }
  // move map: 18 move indices -> 18 move indices
  const moves = new Int8Array(18);
  for (let m = 0; m < 18; m++) moves[m] = face[(m / 3) | 0] * 3 + (m % 3);
  return { perm, face, moves };
});

/**
 * The facelet string of `cube` seen from frame r: move the stickers, then rename the colours, because the rotated
 * cube's own centres define its frame (an old R sticker on the new U face is "U" in the new frame).
 */
export function rotateFacelets(facelets, r) {
  const { perm, face } = ROTS[r];
  const relabel = new Array(6);
  for (let f = 0; f < 6; f++) relabel[f] = FACE_NAMES[face[f]];
  let out = '';
  for (let i = 0; i < 54; i++) out += relabel[FACE_NAMES.indexOf(facelets[perm[i]])];
  return out;
}

/** Maps a move list found in frame r back to moves on the original cube. */
export function unmove(moves, r) {
  const fm = ROTS[r].moves;
  const inv = new Int8Array(18);
  for (let m = 0; m < 18; m++) inv[fm[m]] = m;
  return moves.map((m) => inv[m]);
}

/** r(S . m) === r(S) . r(m) for every move, on random cubes; a solved cube stays solved. */
export function verify(samples = 10) {
  const applyMove = (str, mi) => {
    const c = Cube.fromFacelets(str);
    const f = (mi / 3) | 0;
    const t = (mi % 3) + 1;
    for (let k = 0; k < t; k++) {
      c.cornerMultiply(BASIC[f]);
      c.edgeMultiply(BASIC[f]);
    }
    return c.toFacelets();
  };
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let t = 0; t < samples; t++) {
    let s = new Cube().toFacelets();
    for (let k = 0; k < 24; k++) s = applyMove(s, (rnd() * 18) | 0);
    for (let r = 0; r < 24; r++) {
      for (let m = 0; m < 18; m++) {
        if (rotateFacelets(applyMove(s, m), r) !== applyMove(rotateFacelets(s, r), ROTS[r].moves[m])) {
          throw new Error('rotation ' + r + ' is not an automorphism for move ' + m);
        }
      }
    }
  }
  const solved = new Cube().toFacelets();
  for (let r = 0; r < 24; r++) {
    const rs = rotateFacelets(solved, r);
    if (rs !== solved) throw new Error('rotation ' + r + ' does not fix the solved cube');
  }
  return true;
}

/** The inverse of a cube state: position i holds the cubie that was at position i in the inverse permutation. */
export function invertCube(g) {
  const h = new Cube();
  const invcp = new Array(8);
  for (let j = 0; j < 8; j++) invcp[g.cp[j]] = j;
  for (let i = 0; i < 8; i++) {
    const j = invcp[i];
    h.cp[i] = j;
    h.co[i] = (3 - g.co[j]) % 3;
  }
  const invep = new Array(12);
  for (let j = 0; j < 12; j++) invep[g.ep[j]] = j;
  for (let i = 0; i < 12; i++) {
    const j = invep[i];
    h.ep[i] = j;
    h.eo[i] = (2 - g.eo[j]) % 2;
  }
  return h;
}

/** The inverse move sequence: reversed order, each move inverted (quarter turns swap, half turns stay). */
export function invertMoves(moves) {
  const out = [];
  for (let i = moves.length - 1; i >= 0; i--) {
    const m = moves[i];
    const f = (m / 3) | 0, p = m % 3;
    out.push(f * 3 + (p === 1 ? 1 : 2 - p));
  }
  return out;
}
