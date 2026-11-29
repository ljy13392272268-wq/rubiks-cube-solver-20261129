// rubiks-cube-solver-01 entry, v3.
//
// Two-phase (Kociemba) search as cubejs 1.3.2 implements it -- see NOTICE -- with the search itself rewritten in
// fast.mjs: pruning tables built by a pointer BFS instead of a full scan per level, a third admissible phase-1
// table over (corner twist, edge flip), an exact distance table for every state within six moves of the phase-2
// subgroup, and a node-counted driver that spends one fixed budget over the ten cubes in widening rounds.
//
// v1 scored 691,184 on the practice set for 460M nodes. v2 kept that score and changed what the run does with its
// wall time:
//
//   1. Every improvement is written to /output/<id>/solution.txt the moment it exists, and every cube is answered
//      in format (an empty move string) before the first search starts. A run killed at any point after its first
//      search leaves ten valid files behind; a run killed at 59 s keeps everything it had already found. v1 wrote
//      all ten files only after the last cube was solved, so a kill at 59 s scored zero.
//   2. The floor comes before the hunt: stage C (a long second attempt at 20 moves for any cube stage A could not
//      reach 20) now runs before stage B spends the budget on 19s. In v1 a hard draw could reach stage C with an
//      empty budget and come back at 22, which costs about 80 points, more than any 19 is worth.
//
// v3 keeps both and spends the wall time the faster phase-1 loop frees. The distance function is now a
// short-circuit chain (fast.mjs): a node stops at the first table that already exceeds the pass limit, so the two
// large tables are not touched for most of the nodes that get pruned. Same tree, same node counts, 1.20x the nodes
// per second end to end on the practice set; the budget rises from 470M to 500M nodes, which keeps the practice
// wall at about 27 s here (about 40 s on a CPU 1.5x slower) while spending 6% more search on the draws that need it.
// The depth-14 work of round 3 (stronger tables, the 24 axis relabellings, the inverse cube) did not buy a 16-move
// solution cheaply enough to change the driver -- see CHANGES.md and verify/ for the measurements.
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
// which is worth more than any 19 this machine can find: a cube left at 21 loses about 40 points by itself, and one
// left at 22 about 80. Stage C is the rescue that keeps a hard draw from ever reaching 22, and it runs before
// stage B so the hunt can never starve it.
const TOTAL_NODES = 500_000_000;
const SAFETY_NODES = 3_000_000; // per cube, at most 22 moves: the floor nothing can fall through
const A_NODES = 48_000_000; // per cube, first solution of at most 20 moves
const C_NODES = 150_000_000; // per cube still above 20, the rescue attempt at 20
const B_NODES = 35_000_000; // per cube, best solution of at most 19 moves found in that many nodes
const D_NODES = 70_000_000; // per cube still above 19, last push at 19
const E_NODES = 30_000_000; // per cube at exactly 19, a push at 18
const TARGET = 19;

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

/** Writes one cube's answer. Called on every improvement, so a run that dies keeps everything it has. */
const publish = (id, moves) => {
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
};

// Every cube is answered in format before the tables are even built: an empty move string is a well-formed
// solution.txt (it simply solves nothing), so even a run killed in its opening seconds leaves ten readable answer
// files instead of none.
for (const { id } of cubes) publish(id, []);

initTables();
buildNear();

/** Runs one search inside the global budget; keeps its answer only if replaying it solves the cube. */
const attempt = (cube, opts) => {
  const cap = Math.min(opts.nodes, TOTAL_NODES - spent);
  if (cap <= 0) return null;
  const r = solve(cube, { ...opts, nodes: cap });
  spent += r.nodes;
  perStage[stage] = (perStage[stage] ?? 0) + r.nodes;
  if (!r.moves) return null;
  return cube.clone().apply(r.moves).isSolved() ? r.moves : null;
};

const keep = (id, moves, maxLen) => {
  const cur = best.get(id);
  if (moves && moves.length <= maxLen && (!cur || moves.length < cur.length)) {
    best.set(id, moves);
    publish(id, moves);
  }
};

// Stage A0: 22 moves for every cube first, so nothing can come back empty, then A: 20 moves for every cube.
stage = 'A0';
for (const { id, cube } of cubes) keep(id, attempt(cube, { maxLength: 22, first: true, nodes: SAFETY_NODES }), 22);

stage = 'A';
for (const { id, cube } of cubes) keep(id, attempt(cube, { maxLength: 20, first: true, nodes: A_NODES }), 20);

// Stage C: the cubes stage A could not bring to 20 get a long attempt at 20 -- before stage B spends anything on
// 19s. This is what keeps a hard draw (a cube that needs ~120M nodes for its first 20) off 22. It stops at the
// first solution it finds, because the 19 hunt in stage B will search the same cube again anyway.
stage = 'C';
for (const { id, cube } of cubes) {
  const cur = best.get(id);
  if (!cur || cur.length <= 20) continue;
  keep(id, attempt(cube, { maxLength: 20, first: true, nodes: C_NODES }), 20);
}

// Stage B: one best-mode sweep per cube. Best mode keeps hunting after it finds a 19, so a cube at 19 spends the
// rest of its cap looking for an 18, and a cube whose sweep finds nothing shorter gives the rest back to the budget.
stage = 'B';
for (const { id, cube } of cubes) {
  keep(id, attempt(cube, { maxLength: TARGET, initLen: TARGET + 1, nodes: B_NODES }), TARGET);
}

// Stage D: whatever is still above 19 gets a second, longer attempt at 19; stage E spends what is left trying to
// turn a 19 into an 18.
stage = 'D';
for (const { id, cube } of cubes) {
  const cur = best.get(id);
  if (!cur || cur.length <= TARGET) continue;
  keep(id, attempt(cube, { maxLength: TARGET, initLen: TARGET + 1, nodes: D_NODES }), TARGET);
}

stage = 'E';
for (const { id, cube } of cubes) {
  const cur = best.get(id);
  if (!cur || cur.length !== TARGET) continue;
  keep(id, attempt(cube, { maxLength: TARGET - 1, initLen: TARGET, nodes: E_NODES }), TARGET - 1);
}

for (const { id } of cubes) if (!best.has(id)) publish(id, []);
if (process.env.MAKEFUN_TRACE) {
  console.error('perStage ' + JSON.stringify(perStage));
  console.error(`nodes=${spent} ` + cubes.map(({ id }) => `${id}:${(best.get(id) ?? []).length}`).join(' '));
}
