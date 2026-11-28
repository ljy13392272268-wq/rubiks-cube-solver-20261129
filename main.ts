// rubiks-cube-solver-01 entry v0: the kit's two-phase solver (Kociemba's algorithm as
// cubejs 1.3.2 implements it, MIT, see NOTICE), driven harder than the house baseline.
// Baseline (two-phase 1.0.0) takes its first solution of at most 22 moves: 21-22 moves,
// practice score 564,967. This driver takes the first solution of at most 20 moves,
// then spends a fixed 10M-node best-mode pass looking for a shorter one and keeps the
// shorter. Practice set: 665,843 (lengths 16, 20, 20, 20, 19, 20, 20, 19, 20, 20),
// about 10 s on this machine, 203M search nodes.
//
// Deterministic: every cutoff counts search nodes, never the wall clock, so two
// executions write the same bytes. A safety chain guarantees an answer for every
// cube: 20-move first, 10M-node best pass, 22-move first, empty string.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const BEST_NODES = 10_000_000;

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let best = null;
  const first = solve(cube, { maxLength: 20, first: true });
  if (first.moves) best = first.moves;
  const better = solve(cube, { maxLength: 20, nodes: BEST_NODES });
  if (better.moves && (best === null || better.moves.length < best.length)) best = better.moves;
  if (best === null) {
    const fallback = solve(cube, { maxLength: 22, first: true });
    if (fallback.moves) best = fallback.moves;
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
