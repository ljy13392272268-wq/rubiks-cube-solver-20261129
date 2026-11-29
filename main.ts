// rubiks-cube-solver-01 entry, v1.
//
// Two-phase (Kociemba) search as cubejs 1.3.2 implements it -- see NOTICE -- with the search itself rewritten in
// fast.mjs: pruning tables built by a pointer BFS instead of a full scan per level, a third admissible phase-1
// table over (corner twist, edge flip), an exact distance table for every state within six moves of the phase-2
// subgroup, and a node-counted driver that spends one fixed budget over the ten cubes in widening rounds.
//
// v0 (the kit's solver: first solution of at most 20 moves, then one 10M-node best pass) scored 665,843 on the
// practice set for 203M nodes. This entry keeps the same guaranteed 20-move floor and spends the rest of the budget
// on the cheap 19s and 18s; see CHANGES.md for the measured numbers.
//
// Deterministic: every cutoff counts search nodes and every decision is a function of those counts, never of the
// clock, so two executions write the same bytes. Each candidate solution is replayed on its cube before it is kept,
// and the chain below guarantees an answer for every cube.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, buildNear, solve } from './fast.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// One fixed budget for the whole run, and the caps that divide it. Stage A buys the 20-move floor for every cube,
// which is worth more than any 19 this machine can find: a cube left at 21 loses about 40 points by itself.
const TOTAL_NODES = 460_000_000;
const SAFETY_NODES = 3_000_000; // per cube, at most 22 moves: the floor nothing can fall through
const A_NODES = 45_000_000; // per cube, first solution of at most 20 moves
const B_NODES = 35_000_000; // per cube, best solution of at most 19 moves found in that many nodes
const C_NODES = 70_000_000; // per cube still above 20, second attempt at 20
const D_NODES = 70_000_000; // per cube still above 19, last push at 19
const TARGET = 19;

initTables({ tf: true });
buildNear();

const cubes = readdirSync(I)
  .sort()
  .map((id) => {
    const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
    if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
    return { id, cube };
  });

const best = new Map();
let spent = 0;
let stage = 'A';
const perStage = {};

/** Runs one search inside the global budget; keeps its answer only if replaying it solves the cube. */
const attempt = (cube, opts) => {
  const cap = Math.min(opts.nodes, TOTAL_NODES - spent);
  if (cap <= 0) return null;
  const r = solve(cube, { ...opts, nodes: cap, near: 1, tf: 1 });
  spent += r.nodes;
  perStage[stage] = (perStage[stage] ?? 0) + r.nodes;
  if (!r.moves) return null;
  return cube.clone().apply(r.moves).isSolved() ? r.moves : null;
};

const keep = (id, moves, maxLen) => {
  const cur = best.get(id);
  if (moves && moves.length <= maxLen && (!cur || moves.length < cur.length)) best.set(id, moves);
};

// Stage A: the floor. 22 moves for every cube first, so nothing can come back empty, then 20 moves for every cube:
// a cube left at 22 loses about 80 points by itself, far more than any 19 is worth, so this comes first.
stage = 'A0';
for (const { id, cube } of cubes) keep(id, attempt(cube, { maxLength: 22, first: true, nodes: SAFETY_NODES }), 22);
stage = 'A';
for (const { id, cube } of cubes) keep(id, attempt(cube, { maxLength: 20, first: true, nodes: A_NODES }), 20);

// Stage B: one best-mode sweep per cube. Best mode keeps hunting after it finds a 19, so a cube that is already at
// 19 spends the rest of its cap looking for an 18, and a cube whose sweep finishes early (nothing shorter exists
// inside the two-phase family for it) gives the rest of its cap back to the budget.
stage = 'B';
for (const { id, cube } of cubes) {
  keep(id, attempt(cube, { maxLength: TARGET, initLen: TARGET + 1, nodes: B_NODES }), TARGET);
}

// Stage C: cubes that stage A could not get to 20 get a longer, best-mode attempt, and stage D gives whatever is
// still above 19 a last push. Together they are what keeps a hard draw from leaving a hole.
stage = 'C';
for (const { id, cube } of cubes) {
  const cur = best.get(id);
  if (!cur || cur.length <= 20) continue;
  keep(id, attempt(cube, { maxLength: 20, initLen: 21, nodes: C_NODES }), 20);
}

stage = 'D';
for (const { id, cube } of cubes) {
  const cur = best.get(id);
  if (!cur || cur.length <= TARGET) continue;
  keep(id, attempt(cube, { maxLength: TARGET, initLen: TARGET + 1, nodes: D_NODES }), TARGET);
}

for (const { id } of cubes) {
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best.get(id) ?? []).map(moveName).join(' ') + '\n');
}
if (process.env.MAKEFUN_TRACE) {
  console.error('perStage ' + JSON.stringify(perStage));
  console.error(`nodes=${spent} ` + cubes.map(({ id }) => `${id}:${(best.get(id) ?? []).length}`).join(' '));
}
