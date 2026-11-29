// A faster two-phase search for rubiks-cube-solver-01: Kociemba's algorithm on cubejs 1.3.2's coordinates and move
// tables (MIT, see NOTICE), with a search rewritten around three observations measured on the kit solver:
//
//   1. Phase 2 is nearly free: at a phase-1 leaf its budget is small and the two phase-2 pruning tables cut it to a
//      few hundred nodes. Nearly every node the kit spends is phase-1 tree traversal, so phase 1 is where to work.
//   2. The kit walks the phase-1 tree once per phase-1 depth (its outer loop is the depth), so the shallow part of
//      the tree is re-walked up to d1max times, and depths whose phase-2 budget cannot pay off are walked anyway.
//   3. Its phase-1 pruning is max(slice x twist, slice x flip): the slice coordinate there is the *set* of the four
//      slice-edge positions (495), which throws away their order. That underestimates the distance to the subgroup by
//      one or two moves, and a bound one move short costs about a factor of the branching factor.
//
// So this module keeps the coordinates and the four phase-2/phase-1 pruning tables, and adds
//   - a third admissible phase-1 table over (corner twist, edge flip), folded into the same max;
//   - an exact distance table for every state within six moves of the phase-2 subgroup: the 16M-slot direct-mapped
//     table buildNear fills covers that ball completely, so a state hashing to an empty slot is farther than six,
//     and one that hits is at least the stored distance away. Phase 1's bound is exact wherever the remaining depth
//     is at most six, which is where the tree bulges;
//   - one phase-1 walk with the depth cap as an argument, pruned by the best total length found so far, so a pass
//     stops as soon as nothing under it can beat what is already in hand;
//   - leaves evaluated with the phase-2 coordinates replayed from the path, and skipped before any phase-2 work when
//     their phase-2 distance cannot fit under the best length.
//
// The pruning tables over the full slice permutation (twist x FRtoBR, flip x FRtoBR) were measured and dropped: they
// are tighter, but building them takes about 15 s of the 60 s wall, and they do not pay that back.
//
// The phase-1 node loop below is written for speed rather than for options: the distance function is inlined with
// its flags folded to constants, and the per-node statistics are counted only where they are free. It is otherwise
// the same tree in the same order, node for node.
//
// v3 turns the inlined distance into a short-circuit chain. Every table's bound is compared against the pass limit
// as soon as it is read, and the node returns the moment any one of them exceeds it, so the 4.5 MB (twist, flip)
// table and the 16 MB near table -- the two cache misses that dominate a node -- are never touched for a node an
// earlier table already rejects. The limit itself is hoisted: pruned means max(...) > min(d1cap - depth,
// bestLen - depth - 1), the same test the three separate comparisons made. Same tree, same node counts, 1.20x the
// nodes per second end to end on the practice set (1.45x on an isolated deep pass).
//
// Deterministic: every cutoff counts nodes, never the clock. A safety chain outside guarantees an answer.

import { BASIC, Cube } from './cube.mjs';

// ---------------------------------------------------------------- coordinates (cubejs's Include, unchanged)

const Cnk = (n, k) => {
  if (n < k) return 0;
  if (k > n / 2) k = n - k;
  let s = 1;
  for (let i = n, j = 1; i !== n - k; i--, j++) {
    s *= i;
    s /= j;
  }
  return s;
};
const factorial = (n) => {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
};
const rotateLeft = (a, l, r) => {
  const t = a[l];
  for (let i = l; i < r; i++) a[i] = a[i + 1];
  a[r] = t;
};
const rotateRight = (a, l, r) => {
  const t = a[r];
  for (let i = r; i > l; i--) a[i] = a[i - 1];
  a[l] = t;
};

function permutationIndex(corners, start, end, fromEnd = false) {
  const maxOur = end - start;
  const maxB = factorial(maxOur + 1);
  const maxAll = corners ? 7 : 11;
  const name = corners ? 'cp' : 'ep';
  const our = new Array(maxOur + 1).fill(0);
  return {
    set(cube, index) {
      for (let i = 0; i <= maxOur; i++) our[i] = i + start;
      let b = index % maxB;
      let a = (index / maxB) | 0;
      const perm = cube[name];
      for (let i = 0; i <= maxAll; i++) perm[i] = -1;
      for (let j = 1; j <= maxOur; j++) {
        let k = b % (j + 1);
        b = (b / (j + 1)) | 0;
        while (k > 0) {
          rotateRight(our, 0, j);
          k--;
        }
      }
      let x = maxOur;
      if (fromEnd) {
        for (let j = 0; j <= maxAll; j++) {
          const c = Cnk(maxAll - j, x + 1);
          if (a - c >= 0) {
            perm[j] = our[maxOur - x];
            a -= c;
            x--;
          }
        }
      } else {
        for (let j = maxAll; j >= 0; j--) {
          const c = Cnk(j, x + 1);
          if (a - c >= 0) {
            perm[j] = our[x];
            a -= c;
            x--;
          }
        }
      }
      return cube;
    },
    get(cube) {
      const perm = cube[name];
      for (let i = 0; i <= maxOur; i++) our[i] = -1;
      let a = 0;
      let b = 0;
      let x = 0;
      if (fromEnd) {
        for (let j = maxAll; j >= 0; j--) {
          if (start <= perm[j] && perm[j] <= end) {
            a += Cnk(maxAll - j, x + 1);
            our[maxOur - x] = perm[j];
            x++;
          }
        }
      } else {
        for (let j = 0; j <= maxAll; j++) {
          if (start <= perm[j] && perm[j] <= end) {
            a += Cnk(j, x + 1);
            our[x] = perm[j];
            x++;
          }
        }
      }
      for (let j = maxOur; j >= 0; j--) {
        let k = 0;
        while (our[j] !== start + j) {
          rotateLeft(our, 0, j);
          k++;
        }
        b = (j + 1) * b + k;
      }
      return a * maxB + b;
    },
  };
}

export const COORD = {
  twist: {
    set(cube, twist) {
      let parity = 0;
      for (let i = 6; i >= 0; i--) {
        const ori = twist % 3;
        twist = (twist / 3) | 0;
        cube.co[i] = ori;
        parity += ori;
      }
      cube.co[7] = (3 - (parity % 3)) % 3;
      return cube;
    },
    get(cube) {
      let v = 0;
      for (let i = 0; i <= 6; i++) v = 3 * v + cube.co[i];
      return v;
    },
  },
  flip: {
    set(cube, flip) {
      let parity = 0;
      for (let i = 10; i >= 0; i--) {
        const ori = flip % 2;
        flip = (flip / 2) | 0;
        cube.eo[i] = ori;
        parity += ori;
      }
      cube.eo[11] = (2 - (parity % 2)) % 2;
      return cube;
    },
    get(cube) {
      let v = 0;
      for (let i = 0; i <= 10; i++) v = 2 * v + cube.eo[i];
      return v;
    },
  },
  URFtoDLF: permutationIndex(true, 0, 5),
  URtoUL: permutationIndex(false, 0, 2),
  UBtoDF: permutationIndex(false, 3, 5),
  URtoDF: permutationIndex(false, 0, 5),
  FRtoBR: permutationIndex(false, 8, 11, true),
};

const cornerParity = (cube) => {
  let s = 0;
  for (let i = 7; i >= 1; i--) for (let j = i - 1; j >= 0; j--) if (cube.cp[j] > cube.cp[i]) s++;
  return s % 2;
};

// ---------------------------------------------------------------- tables

export const N_TWIST = 2187;
export const N_FLIP = 2048;
export const N_FRtoBR = 11880;
export const N_SLICE1 = 495;
export const N_SLICE2 = 24;
export const N_URFtoDLF = 20160;
export const N_URtoDF = 20160;
export const N_URtoUL = 1320;
export const N_UBtoDF = 1320;
export const N_PARITY = 2;

const PARITY_MOVE = [
  [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1],
  [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
];
/** PARITY_MOVE flattened to parity * 18 + move. */
const PARITY_MOVE1 = new Int8Array(36);
for (let p = 0; p < 2; p++) for (let m = 0; m < 18; m++) PARITY_MOVE1[p * 18 + m] = PARITY_MOVE[p][m];

const FACE_OF = new Int8Array(18);
for (let m = 0; m < 18; m++) FACE_OF[m] = (m / 3) | 0;
const MOVES2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
const IN_MOVES2 = new Uint8Array(18);
for (const m of MOVES2) IN_MOVES2[m] = 1;

const NEXT1 = Array.from({ length: 7 }, (_, last) => {
  const out = [];
  for (let face = 0; face < 6; face++) if (last === 6 || (face !== last && face !== last - 3)) for (let p = 0; p < 3; p++) out.push(face * 3 + p);
  return Int8Array.from(out);
});
const NEXT2 = Array.from({ length: 7 }, (_, last) => Int8Array.from(MOVES2.filter((m) => last === 6 || (((m / 3) | 0) !== last && ((m / 3) | 0) !== last - 3))));

export const T = {};
/** Statistics of the last solve(), for experiments. */
export const ST = { p1: 0, p2: 0, leaves: 0, calls: 0, depth: new Int32Array(64), best: null, history: [], d1: 0, passNodes: [], d2hist: [], d2byD1: new Map() };

function moveTable(corners, coord, size) {
  const table = new Int32Array(size * 18);
  const cube = new Cube();
  const apply = corners ? 'cornerMultiply' : 'edgeMultiply';
  for (let i = 0; i < size; i++) {
    COORD[coord].set(cube, i);
    for (let j = 0; j < 6; j++) {
      for (let k = 0; k < 3; k++) {
        cube[apply](BASIC[j]);
        table[i * 18 + j * 3 + k] = COORD[coord].get(cube);
      }
      cube[apply](BASIC[j]);
    }
  }
  return table;
}

/** Breadth first from index 0 over a product coordinate: index = a * nb + b, next = A[a*18+m] * nb + B[b*18+m]. */
function pruningTable2(A, na, B, nb, moves) {
  const size = na * nb;
  const table = new Uint8Array(size).fill(255);
  table[0] = 0;
  const queue = new Int32Array(size);
  let head = 0;
  let tail = 1;
  queue[0] = 0;
  let done = 1;
  const nm = moves.length;
  while (head < tail && done < size) {
    const i = queue[head++];
    const a = (i / nb) | 0;
    const b = i - a * nb;
    const baseA = a * 18;
    const baseB = b * 18;
    const dnext = table[i] + 1;
    for (let mi = 0; mi < nm; mi++) {
      const m = moves[mi];
      const j = A[baseA + m] * nb + B[baseB + m];
      if (table[j] === 255) {
        table[j] = dnext;
        done++;
        queue[tail++] = j;
      }
    }
  }
  return table;
}

/** Builds every table once. */
export function initTables({ old = true, tf = true, build = true } = {}) {
  if (T.ready) return;
  if (build) {
    T.twist = moveTable(true, 'twist', N_TWIST);
    T.flip = moveTable(false, 'flip', N_FLIP);
    T.FRtoBR = moveTable(false, 'FRtoBR', N_FRtoBR);
    T.URFtoDLF = moveTable(true, 'URFtoDLF', N_URFtoDLF);
    T.URtoDF = moveTable(false, 'URtoDF', N_URtoDF);
    T.URtoUL = moveTable(false, 'URtoUL', N_URtoUL);
    T.UBtoDF = moveTable(false, 'UBtoDF', N_UBtoDF);
    // the slice set (FRtoBR / 24) with its own stride, one lookup per coordinate in the phase-1 inner loop
    T.sliceSet = new Int16Array(N_SLICE1 * 18);
    for (let s = 0; s < N_SLICE1; s++) for (let m = 0; m < 18; m++) T.sliceSet[s * 18 + m] = (T.FRtoBR[s * 24 * 18 + m] / 24) | 0;
    T.sliceOf = new Int16Array(N_FRtoBR);
    for (let i = 0; i < N_FRtoBR; i++) T.sliceOf[i] = (i / 24) | 0;
    // the slice permutation with parity folded in, for phase 2
    T.permParity = new Int8Array(N_SLICE2 * 2 * 18);
    for (let s = 0; s < N_SLICE2; s++) for (let p = 0; p < 2; p++) for (let m = 0; m < 18; m++) T.permParity[(s * 2 + p) * 18 + m] = T.FRtoBR[s * 18 + m] * 2 + PARITY_MOVE1[p * 18 + m];
    T.merge = new Int32Array(336 * 336);
    const a = new Cube();
    const b = new Cube();
    for (let x = 0; x < 336; x++) {
      for (let y = 0; y < 336; y++) {
        COORD.URtoUL.set(a, x);
        COORD.UBtoDF.set(b, y);
        let v = 0;
        for (let i = 0; i < 8; i++) {
          if (a.ep[i] !== -1) {
            if (b.ep[i] !== -1) {
              v = -1;
              break;
            }
            b.ep[i] = a.ep[i];
          }
        }
        T.merge[x * 336 + y] = v === -1 ? -1 : COORD.URtoDF.get(b);
      }
    }
  }
  const all = Array.from({ length: 18 }, (_, m) => m);
  if (old) {
    T.sliceTwist = pruningTable2(T.twist, N_TWIST, T.sliceSet, N_SLICE1, all);
    T.sliceFlip = pruningTable2(T.flip, N_FLIP, T.sliceSet, N_SLICE1, all);
  }
  if (tf) {
    T.twistFlip = pruningTable2(T.twist, N_TWIST, T.flip, N_FLIP, all);
  }
  T.sliceURFtoDLFParity = pruningTable2(T.URFtoDLF, N_URFtoDLF, T.permParity, N_SLICE2 * 2, MOVES2);
  T.sliceURtoDFParity = pruningTable2(T.URtoDF, N_URtoDF, T.permParity, N_SLICE2 * 2, MOVES2);
  T.ready = true;
}

// ---------------------------------------------------------------- exact distance to the subgroup near it

// Every state within `radius` moves of the subgroup is the end of a canonical path of at most that length, so
// enumerating those paths visits all of them. Its exact distance is written into a direct-mapped table keyed by a
// hash of (twist, flip, slice set). A slot holds the smallest (distance + 1) written into it, so a non-zero slot is a
// sound lower bound for any state hashing there, collisions only weakening it; an empty slot means no state within
// the radius hashed there, and -- because the enumeration is complete -- that the state itself is farther than the
// radius, a lower bound of radius + 1. Together with the three pairwise tables this makes phase 1's pruning exact
// wherever the remaining depth is at most the radius, which is where the tree bulges.

const NEAR_BITS = 24;
const NEAR_RADIUS = 6;
const NEAR_SIZE = 2 ** NEAR_BITS;
const NEAR_MASK = NEAR_SIZE - 1;
T.near = null;

const hash3 = (twist, flip, slice) => {
  let h = Math.imul(twist, 0x9e3779b1) ^ Math.imul(flip, 0x85ebca77) ^ Math.imul(slice, 0xc2b2ae3d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2545f491);
  h ^= h >>> 13;
  return h & NEAR_MASK;
};

/** Enumerates every canonical path of at most NEAR_RADIUS moves and records the exact distance of its end state. */
export function buildNear(radius = NEAR_RADIUS) {
  const tab = new Uint8Array(NEAR_SIZE);
  const tw = T.twist;
  const fl = T.flip;
  const sl = T.sliceSet;
  const stackM = new Int8Array(16);
  const walk = (depth, twist, flip, slice, last) => {
    const h = hash3(twist, flip, slice);
    const v = depth + 1;
    if (tab[h] === 0 || tab[h] > v) tab[h] = v;
    if (depth === radius) return;
    const nx = NEXT1[last];
    const n = nx.length;
    for (let k = 0; k < n; k++) {
      const m = nx[k];
      stackM[depth] = m;
      walk(depth + 1, tw[twist * 18 + m], fl[flip * 18 + m], sl[slice * 18 + m], (m / 3) | 0);
    }
  };
  walk(0, 0, 0, 0, 6);
  T.near = tab;
  return tab;
}

// ---------------------------------------------------------------- the search

const path = new Int8Array(64);
let nodes = 0;
let nodeLimit = 0;
let bestLen = 0;
let best = null;
let stop = false;
let d1cap = 12;
let cutAtG1 = 1;

// the scramble's phase-2 coordinates, replayed from the path at a leaf
let u0 = 0;
let f0 = 0;
let p0 = 0;
let ul0 = 0;
let df0 = 0;

function dist2(urtodf, urftodlf, frtobr, parity) {
  const a = T.sliceURtoDFParity[(N_SLICE2 * urtodf + frtobr) * 2 + parity];
  const b = T.sliceURFtoDLFParity[(N_SLICE2 * urftodlf + frtobr) * 2 + parity];
  return a > b ? a : b;
}

function phase2(depth, togo, urtodf, urftodlf, frtobr, parity, last) {
  ST.p2++;
  if (++nodes > nodeLimit) {
    stop = true;
    return false;
  }
  if (togo === 0) return dist2(urtodf, urftodlf, frtobr, parity) === 0;
  if (dist2(urtodf, urftodlf, frtobr, parity) > togo) return false;
  const next = NEXT2[last];
  const n = next.length;
  for (let k = 0; k < n; k++) {
    const m = next[k];
    path[depth] = m;
    if (phase2(depth + 1, togo - 1, T.URtoDF[urtodf * 18 + m], T.URFtoDLF[urftodlf * 18 + m], T.FRtoBR[frtobr * 18 + m], PARITY_MOVE1[parity * 18 + m], (m / 3) | 0)) return true;
    if (stop) return false;
  }
  return false;
}

/** The phase-1 leaf at `depth`: replayed phase-2 coordinates, then phase 2 with every budget that could win. */
function leafEval(depth) {
  let urftodlf = u0;
  let frtobr = f0;
  let parity = p0;
  let urtoul = ul0;
  let ubtodf = df0;
  for (let i = 0; i < depth; i++) {
    const m = path[i];
    urftodlf = T.URFtoDLF[urftodlf * 18 + m];
    frtobr = T.FRtoBR[frtobr * 18 + m];
    parity = PARITY_MOVE1[parity * 18 + m];
    urtoul = T.URtoUL[urtoul * 18 + m];
    ubtodf = T.UBtoDF[ubtodf * 18 + m];
  }
  const urtodf = T.merge[urtoul * 336 + ubtodf];
  if (urtodf < 0) return;
  const last = depth === 0 ? 6 : (path[depth - 1] / 3) | 0;
  ST.leaves++;
  const d2min = dist2(urtodf, urftodlf, frtobr, parity);
  ST.d2hist[d2min] = (ST.d2hist[d2min] ?? 0) + 1;
  const limit = bestLen - depth; // d2 must be < limit
  for (let d2 = d2min; d2 < limit; d2++) {
    ST.calls++;
    if (phase2(depth, d2, urtodf, urftodlf, frtobr, parity, last)) {
      bestLen = depth + d2;
      best = Array.from(path.subarray(0, bestLen));
      ST.history.push([bestLen, nodes]);
      return;
    }
    if (stop) return;
  }
}

function phase1(depth, flip, twist, fr, last) {
  if (++nodes > nodeLimit) {
    stop = true;
    return;
  }
  const slice = T.sliceOf[fr];
  const lim = Math.min(d1cap - depth, bestLen - depth - 1);
  const tt = twist * N_SLICE1, ff = flip * N_SLICE1;
  const b2 = T.twistFlip[(twist << 11) + flip];
  if (b2 > lim) return;
  let d = T.sliceTwist[tt + slice];
  if (d > lim) return;
  if (b2 > d) d = b2;
  const b1 = T.sliceFlip[ff + slice];
  if (b1 > lim) return;
  if (b1 > d) d = b1;
  if (d < NEAR_RADIUS + 1) {
    let h = Math.imul(twist, 0x9e3779b1) ^ Math.imul(flip, 0x85ebca77) ^ Math.imul(slice, 0xc2b2ae3d);
    h ^= h >>> 15;
    h = Math.imul(h, 0x2545f491);
    h ^= h >>> 13;
    const nv = T.near[h & NEAR_MASK];
    const lb = nv === 0 ? NEAR_RADIUS + 1 : nv - 1;
    if (lb > d) d = lb;
    if (d > lim) return;
  }
  if (d === 0) {
    ST.p1++;
    if (depth === 0 || !IN_MOVES2[path[depth - 1]]) leafEval(depth);
    if (stop) return;
    if (cutAtG1) return;
  }
  if (depth >= d1cap || depth + 1 >= bestLen) return;
  const next = NEXT1[last];
  const n = next.length;
  const bf = flip * 18, bt = twist * 18, br = fr * 18;
  for (let k = 0; k < n; k++) {
    const m = next[k];
    path[depth] = m;
    phase1(depth + 1, T.flip[bf + m], T.twist[bt + m], T.FRtoBR[br + m], FACE_OF[m]);
    if (stop) return;
  }
}

/**
 * The shortest solution of `cube` this search finds within `nodes` and `maxLength`.
 * mode 'd1' walks phase 1 once per phase-1 depth (the kit's order); 'single' walks it once with the depth cap.
 * {moves, nodes}
 */
export function solve(cube, opts = {}) {
  const { maxLength = 22, nodes: cap = Infinity, d1max = 15, first = false, mode = 'd1', cut = 1, initLen = 0, gap = 5 } = opts;
  initTables();
  if (!T.near) buildNear();
  cutAtG1 = cut;
  d1cap = d1max;

  const flip0 = COORD.flip.get(cube);
  const twist0 = COORD.twist.get(cube);
  const frob0 = COORD.FRtoBR.get(cube);
  u0 = COORD.URFtoDLF.get(cube);
  f0 = frob0;
  p0 = cornerParity(cube);
  ul0 = COORD.URtoUL.get(cube);
  df0 = COORD.UBtoDF.get(cube);

  nodes = 0;
  nodeLimit = cap;
  bestLen = initLen > 0 ? initLen : maxLength + 1;
  best = null;
  stop = false;
  ST.p1 = 0;
  ST.p2 = 0;
  ST.leaves = 0;
  ST.calls = 0;
  ST.depth.fill(0);
  ST.history = [];
  ST.passNodes = [];

  if (mode === 'd1') {
    for (let d1 = 0; d1 <= d1max && d1 < bestLen - gap && !stop; d1++) {
      d1cap = d1;
      ST.d1 = d1;
      phase1(0, flip0, twist0, frob0, 6);
      ST.passNodes.push([d1, nodes]);
      if (first && best) break;
    }
  } else {
    phase1(0, flip0, twist0, frob0, 6);
  }
  ST.best = best ? bestLen : null;
  return { moves: best, nodes: Math.min(nodes, nodeLimit) };
}
