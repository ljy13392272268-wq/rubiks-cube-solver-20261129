// rubiks-cube-solver-01 entry, v10 (round 13): v9's stage ladder with the depth-12 inverse probe widened by one cap
// and one cheap second frame. Nothing else in the driver changed.
//   I12_NODES 3M -> 4M: the pass loses hits that land just past 3M (set 3's i003, 19 -> 18 at 3.9M; fresh set 7's
//   i009, 20 -> 17). 4M/5M/6M score identically on all seven sets, so the cap sits on a plateau, not an edge.
//   I12B: one extra depth-12 inverse frame (2) at 1.5M a cube for whatever the pass leaves at 19 or worse.
// Seven sets: 5,320,731 -> 5,339,219 (+18,488), no set regresses (set 2 +6,479, set 3 +12,009). Fresh sets: set 7 and
// set 8 unchanged or better (see CHANGES-round13.md).
//
// v9 (unchanged by this round): v7's inverse probe, plus one depth-14 inverse arm for a cube the depth-13 pass
// leaves at 19, plus the leftover-budget K17 arm and its second frame.
//
// v6 (round 6) added the inverse-cube probe: solving the inverse cube asks for a solution whose *last* moves are phase-2
// moves, which is a different tree from every forward frame and much cheaper where it answers. Round 7 measured what it
// still leaves. Three suggestions were on the table; all three were measured single-cube before anything was wired in.
//   - A depth-12 inverse pass over frames 7/12/20/5 on the five cubes still at 17-19 answers nothing new: i010's 17
//     fires in frames 7/12/5 and i002's in 12/20, but both cubes already have 17 from frame 15, and the three cubes
//     above 17 stay where they are. Dead as a stage.
//   - A depth-14 inverse arm turns out to be a different corner: on practice i009's 18 sits in the inverse of frame 2
//     at 10.27M nodes (frame 0 at 35.58M; d1max 15 and 16, forward frame 0, and frames 1/3/7/15 dead at 50M). That is
//     affordable, so it is wired in as the J14 arm: one frame, one cube, for whatever the depth-13 pass leaves at 19.
//   - A second depth-12 pass after the depth-13 pass is the same measurement as the first bullet and buys nothing.
// The J14 arm is paid for by the probe's own cap, 9M -> 8.2M. On the four sets traced the probe gives back 17.7-20.8M
// (22-26 arms spending the whole cap, 0.8M each), more than the 11M the arm can spend, and the deepening stage ends with
// 8-10M more than v6 gave it on three of them and unchanged on the fourth (which already sits at its own 200M cap). One
// probe improvement in the seven sets sits above the new cap -- set 6's i002, 19 at 8.24M in frame 4 -- and it costs
// nothing: that cube still finishes at 16 from another arm. Same 520M total, and no stage after the probe is worse off.
//
// v5: the v4 frame portfolio, with the deepening's budget spent on the cubes that have
// nothing before it is spent on the cubes that already do.
//
// v3 measured the wall of one frame exactly: a phase-1 pass to depth 14 costs about 870M nodes, because the tree's
// bulge is the set of 8-move paths whose end is within six of the phase-2 subgroup -- and that set is exactly what the
// near table already decides exactly, so no phase-1 table can shrink it. That is why v3 could not buy a 16 for i007
// with 500M nodes.
//
// But the phase-2 subgroup is a choice. Rotating the cube and solving the rotated cube searches for a path that
// crosses a *different* subgroup, and a solution's crossing depth moves with the frame. Measured on the practice set
// (24 frames x 10 cubes, every hit replayed on the original cube): i003's 16 appears at 2.1M nodes in frame 9 where
// v3's frame answers 19, i005's 17 at 40K nodes in frame 4 where v3 answers 18, i004's 15 at 11.4M nodes in frame 7
// where v3 answers 20, i010's 19 at 2.1M nodes in frame 17 where v3 answers 20. The 24 frames fall into 3 groups of 8
// (the axis permutation, times the four 180-degree flips); a cube's good group differs from cube to cube and no cheap
// probe predicts it -- the d2 lower bound over the phase-1 walk is 17 in all 24 frames -- so the driver samples one
// frame from each group and lets the search answer.
//
// v5 changes one thing. On a fresh set (set 3, never used for tuning) the sweep spent 84M on each of two cubes whose
// every swept frame is dead (i006, i009, both left at 20), and the deepening that follows then had 108M for the other
// eight, which it spent in id order on i001-i004 -- all already at 18 or 19 -- and never reached i009, whose only short
// answer lives in the base frame: 19 at 17.8M nodes there, confirmed by a single-cube replay. v3 finds that 19 because
// its whole budget is the base frame; v4 lost it. So the deepening now walks the cubes still above 19 first, one arm
// each, and only then the rest in id order. On practice, set 1, set 2 and set 4 every arm the reorder moves still lands
// where it did, and all four keep their v4 score; set 3 gains i009's 19 (712,000 -> 767,313, set 716,785 -> 722,317).
//
// The frames come from rot.mjs, derived from facelet geometry and checked at load time (r(S . m) = r(S) . r(m) for all
// 18 moves; a rotated solved cube is solved). A solution found in frame r is mapped back through r^-1 and replayed on
// the original cube before it is kept, so a wrong frame cannot be scored.
//
// The driver keeps every guarantee v2/v3/v4 had: empty answer files before the first search and a write on every
// improvement, floor before hunt, node-counted cutoffs only, replay before keep, and one fixed budget for the run.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, buildNear, solve } from './fast.mjs';
import { rotateFacelets, unmove, verify, invertCube, invertMoves } from './rot.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// One fixed budget for the whole run, in search nodes.
const TOTAL_NODES = 520_000_000;
const A0_NODES = 3_000_000; // per cube, at most 22 moves: the floor nothing can fall through
const A_NODES = 9_000_000; // per cube per group, the 20 floor (a first solution of at most 20 moves)
const C_NODES = 60_000_000; // per cube still above 20, the rescue attempt at 20
const P_NODES = 8_200_000; // per cube per group, the probe arm at 19 (one frame from each of the 3 axis groups)
const D_NODES = 28_000_000; // per cube still above 18, the long attempt at 19 in the base frame
// G_NODES stays 28M: 32M was measured (+4,861 on set 1 alone) but rejected — with I12B it leaves a one-point
// window and scores worse (5,326,265 vs 5,339,219). See CHANGES-round13.md.
const G_NODES = 28_000_000; // per cube still above 19, one more frame of the sweep, at 19
const TARGET = 19;

// One frame from each axis group. The groups are {0-3, 20-23}, {4-7, 12-15}, {8-11, 16-19}: the axis permutation the
// frame applies, times the four 180-degree flips. Frame 0, the base frame, doubles as v3's own search.
const PROBE = [0, 4, 8];
// Then the rest of the frames for the sweep. The four 180-degree flips about the equatorial axes (12-15) come first:
// they are the frames that answer where the base frame cannot (i007's 16 in 13, i004's 15 in 13 and 15, both at 12-24M),
// and they were the only rotations round 3 found to move that needle. Then the flips of the other two groups (20-23 in
// group 0, 16-19 in group 2), then the plain rotations, so that a cube whose flip frame answered is not followed by a
// run of dead quarter turns before its siblings.
const SWEEP = [13, 21, 17, 12, 20, 16, 14, 22, 18, 15, 23, 19, 5, 9, 1, 4, 8, 0, 6, 10, 2, 7, 11, 3];

const cubes = readdirSync(I)
  .sort()
  .map((id) => {
    const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
    const cube = Cube.fromFacelets(facelets);
    if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
    return { id, cube, facelets };
  });

// The frame module is checked before anything is solved: hand-written facelet geometry that breaks throws here.
verify(4);

const best = new Map();
const frames = new Map(); // id -> frame -> Cube
let spent = 0;
const perStage = {};

const publish = (id, moves) => {
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
};

// Every cube is answered in format before the tables are built; a run killed in its opening seconds still leaves ten
// readable answer files.
for (const { id } of cubes) publish(id, []);

initTables();
buildNear();

const cubeInFrame = (c, r) => {
  if (r === 0) return c.cube;
  let byFrame = frames.get(c.id);
  if (!byFrame) frames.set(c.id, (byFrame = new Map()));
  let fc = byFrame.get(r);
  if (!fc) {
    fc = Cube.fromFacelets(rotateFacelets(c.facelets, r));
    if (!fc) throw new Error(`${c.id}: frame ${r} is not a cube`);
    byFrame.set(r, fc);
  }
  return fc;
};

/** One search of `c` in frame `r`; the answer in the original frame, replayed, or null. Counts nodes against the budget. */
const attempt = (c, r, opts, stage) => {
  const cap = Math.min(opts.nodes, TOTAL_NODES - spent);
  if (cap < 1_000_000) return null;
  const res = solve(cubeInFrame(c, r), { ...opts, nodes: cap });
  spent += res.nodes;
  perStage[stage] = (perStage[stage] ?? 0) + res.nodes;
  if (process.env.TRACE_ARMS) console.error(`ARM ${stage} ${c.id} f${r} nodes=${res.nodes} len=${res.moves ? res.moves.length : '-'} spent=${spent}`);
  if (!res.moves) return null;
  const back = r === 0 ? res.moves : unmove(res.moves, r);
  return c.cube.clone().apply(back).isSolved() ? back : null;
};

const attemptInv = (c, r, opts, stage) => {
  const cap = Math.min(opts.nodes, TOTAL_NODES - spent);
  if (cap < 1_000_000) return null;
  const res = solve(invertCube(cubeInFrame(c, r)), { ...opts, nodes: cap });
  spent += res.nodes;
  perStage[stage] = (perStage[stage] ?? 0) + res.nodes;
  if (process.env.TRACE_ARMS) console.error(`ARM ${stage} ${c.id} inv f${r} nodes=${res.nodes} len=${res.moves ? res.moves.length : '-'} spent=${spent}`);
  if (!res.moves) return null;
  const back = invertMoves(r === 0 ? res.moves : unmove(res.moves, r));
  return c.cube.clone().apply(back).isSolved() ? back : null;
};

const keep = (id, moves, maxLen) => {
  if (!moves || moves.length > maxLen) return false;
  const cur = best.get(id);
  if (cur && cur.length <= moves.length) return false;
  best.set(id, moves);
  publish(id, moves);
  return true;
};

const atMost = (id, len) => {
  const cur = best.get(id);
  return cur !== undefined && cur.length <= len;
};

// The floor nothing can fall through: a solution of at most 22 moves for every cube, before any hunt.
for (const c of cubes) keep(c.id, attempt(c, 0, { maxLength: 22, first: true, nodes: A0_NODES }, 'A0'), 22);

// home[id]: the frame whose arm last improved the cube. That frame is the only measured signal a cube gives about
// where its short solutions live -- a probe that only reads the phase-1 walk sees nothing (the d2 lower bound over the
// d1 <= 12 walk is 17 in all 24 frames of all 10 practice cubes), but the frame that answers is evidence.
const home = new Map();
const arm = (c, r, opts, stage) => {
  const before = best.get(c.id);
  const got = attempt(c, r, opts, stage);
  if (keep(c.id, got, opts.maxLength) && best.get(c.id) !== before) home.set(c.id, r);
  return got;
};

// The probe: one frame from each axis group, every cube, all three arms whether or not they answer. A cube's group is
// not predictable, and the arm that answers 19 is often not the arm that would answer 16 (i003: frame 0 answers 19 at
// 10.2M, frame 8 answers 16 at 8.87M), so the probe does not stop at its first hit.
for (const r of PROBE) {
  for (const c of cubes) {
    if (atMost(c.id, TARGET - 1)) continue;
    arm(c, r, { maxLength: TARGET, initLen: TARGET + 1, nodes: P_NODES }, 'P');
  }
}
// The 20 floor, for whatever the probe did not already bring under 20.
for (const r of PROBE) {
  for (const c of cubes) if (!atMost(c.id, 20)) arm(c, r, { maxLength: 20, first: true, nodes: A_NODES }, 'A');
}
for (const c of cubes) if (!atMost(c.id, 20)) arm(c, 0, { maxLength: 20, first: true, nodes: C_NODES }, 'C');

// The sweep, per cube: the frames of SWEEP, in order, one long arm each, for a cube that still has no answer under 20.
// Round-robin over the frames spends a dead frame's 26M for every cube before any cube reaches the frame that answers
// (i007 answers only in frame 13, i004 only in 5), so each cube walks the frame order itself and stops at 19 or after
// SWEEP_ARMS arms, whichever comes first.
const G_BUDGET = 200_000_000;
const SWEEP_ARMS = 3;
const room = () => Math.min(G_BUDGET - (perStage.G ?? 0), TOTAL_NODES - spent);
for (const c of cubes) {
  if (atMost(c.id, TARGET)) continue; // already under 20: the sweep is for cubes with nothing yet
  let n = 0;
  for (const r of SWEEP) {
    if (atMost(c.id, TARGET)) break; // it has a 19 from an earlier frame: later frames keep their budget
    if (n >= SWEEP_ARMS) break;
    const cap = Math.min(G_NODES, room());
    if (cap < 1_000_000) break;
    arm(c, r, { maxLength: TARGET, initLen: TARGET + 1, nodes: cap }, 'G');
    n++;
  }
}

// The inverse probe: solve the inverse cube (a solution whose first moves are phase-2 moves). Two depths: a cheap
// depth-12 pass and a depth-13 pass for the cubes it leaves at 19 or worse.
const I12 = [15];
// 3M -> 4M (round 13). The depth-12 inverse pass is the cheapest tree that answers a cube the forward frames leave at
// 19-20, and at 3M a hit that lands just past the cap is lost: set 3's i003 (19 -> 18 at 3.9M) and fresh set 7's i009
// (L 18, 20 -> 17) are both inside 4M and outside 3M. 4M, 5M and 6M score identically on all seven sets, so the cap
// sits at the bottom of a measured plateau, not on an edge.
const I12_NODES = 4_000_000;
// A second, cheap depth-12 inverse frame for whatever the first pass leaves at 19 or worse (round 13). A cube the
// forward frames leave at 19-20 often answers in a second inverse frame within a couple of million nodes: set 2's i009
// and i010 (19 -> 18), set 3's i003 and i009 (19 -> 18). 1.5M a cube keeps the whole arm inside the budget the D stage
// needs (a 4M second frame costs set 2 its i004 16), and frames 2 and 8 both pay on the seven sets; frame 2 is kept.
const I13 = [15, 1];
const I13_NODES = 14_000_000;
const I_BUDGET = 300_000_000;
const I13_BUDGET = 40_000_000;
const invArm = (c, r, opts, stage) => {
  const before = best.get(c.id);
  const got = attemptInv(c, r, opts, stage);
  if (keep(c.id, got, opts.maxLength) && best.get(c.id) !== before) home.set(c.id, r);
  return got;
};
const invRoom = () => Math.min(I_BUDGET - ((perStage.I12 ?? 0) + (perStage.I13 ?? 0)), TOTAL_NODES - spent);
for (const c of cubes) {
  if (atMost(c.id, TARGET - 1)) continue;
  for (const r of I12) {
    const cap = Math.min(I12_NODES, invRoom());
    if (cap < 1_000_000) break;
    invArm(c, r, { mode: 'single', d1max: 12, maxLength: TARGET, initLen: TARGET + 1, nodes: cap }, 'I12');
  }
}
const I12B = [2];
const I12B_NODES = 1_500_000;
for (const r of I12B) {
  for (const c of cubes) {
    if (atMost(c.id, TARGET - 1)) continue;
    const cap = Math.min(I12B_NODES, invRoom());
    if (cap < 500_000) break;
    invArm(c, r, { mode: 'single', d1max: 12, maxLength: TARGET, initLen: TARGET + 1, nodes: cap }, 'I12B');
  }
}
for (const c of cubes) {
  if (atMost(c.id, TARGET - 1)) continue;
  for (const r of I13) {
    if (atMost(c.id, TARGET - 1)) break;
    const cap = Math.min(I13_NODES, I13_BUDGET - (perStage.I13 ?? 0), invRoom());
    if (cap < 1_000_000) break;
    invArm(c, r, { mode: 'single', d1max: 13, maxLength: TARGET, initLen: TARGET + 1, nodes: cap }, 'I13');
  }
}

// The depth-14 inverse probe. The depth-13 pass is the last tree the two-phase side reaches for a cube stuck at 19, but
// a solution's crossing depth moves with the frame, and depth 14 is a different corner: on practice i009's 18 sits in
// the inverse of frame 2 at 10.27M nodes (frame 0 at 35.58M, every other frame tried dead at 50M). One arm, one frame,
// for the cubes the depth-13 pass leaves at exactly 19, paid for out of the probe's own cap (9M -> 8.2M). Measured on
// six further sets: 16 other cubes at 19 give nothing at 11M in two frames (32 arms), and three of those give nothing at
// 40M across four frames either, so this is a cheap lottery ticket, not a general 19->18 machine -- it is kept because it
// costs the stages after it nothing (the probe's saving pays for it on every set) and because a fresh set can hit it too.
const J_FRAMES = [2];
const J_NODES = 11_000_000;
const J_BUDGET = 11_000_000;
const jRoom = () => Math.min(J_BUDGET - (perStage.J14 ?? 0), TOTAL_NODES - spent);
for (const c of cubes) {
  if (best.get(c.id)?.length !== TARGET) continue;
  for (const r of J_FRAMES) {
    const cap = Math.min(J_NODES, jRoom());
    if (cap < 1_000_000) break;
    invArm(c, r, { mode: 'single', d1max: 14, maxLength: TARGET - 1, initLen: TARGET, nodes: cap }, 'J14');
  }
}

// The deepening last, so that the arms above are not starved: one long arm in the base frame, the same place v3 spent
// its whole budget, for every cube the sweep could not bring under 19. This is what reaches a depth-14 answer on a cube
// whose frames are all dead (set 2's i002 answers 15 at 26.5M in frame 0 and in no other frame).
//
// Plain id order, not the floor-first order of v5. Floor-first was measured better when the deepening was the last
// stage with 200M behind it; with the inverse probe in front of it the budget is 60M and the order matters the other
// way: on set 2 the floor-first order spends its 28M arm on i003 (at 20, and no answer exists) before it reaches i002,
// and i002's 15 is the difference between 799,008 and 774,564 on that set. Id order reaches i002 first. On practice the
// order costs nothing: both orders spend the 40M on cubes the arms do not improve.
const D_BUDGET = 200_000_000;
const deepest = [...cubes].sort((a, b) => (a.id < b.id ? -1 : 1));
for (const c of deepest) {
  if (atMost(c.id, 16)) continue;
  const cap = Math.min(D_NODES, D_BUDGET - (perStage.D ?? 0), TOTAL_NODES - spent);
  if (cap < 1_000_000) break;
  arm(c, 0, { maxLength: TARGET, initLen: TARGET + 1, nodes: cap }, 'D');
}

// K17, last: the only arm that costs nothing. A cube the stages above leave at 18 has a one-move-shorter answer that
// lives at phase-1 depth 14 (round 9: i008's 17 at crossing depth 14), and a depth-14 pass *queried at maxLength 17* over
// the first 20M nodes answers such a cube on 3 of 6 self-drawn sets (18 -> 16 twice, 18 -> 17 once). Run here, after
// every other stage, it can only spend budget those stages did not use: on practice they use all 520M, so this arm never
// runs there and the practice answers are byte-identical. Frames 4 and 6 are the frames the round-10 sweep found it firing in
// (frame 4: set 2 i001 and set 6 i002; frame 6: set 3 i010); the arm tries frame 4 first and frame 6 only if frame 4
// did not improve the cube.
const K_FRAMES = [4, 6];
const K_NODES = 20_000_000;
for (const c of cubes) {
  if (best.get(c.id)?.length !== 18) continue;
  for (const r of K_FRAMES) {
    const cap = Math.min(K_NODES, TOTAL_NODES - spent);
    if (cap < 1_000_000) break;
    const before = best.get(c.id);
    arm(c, r, { mode: 'single', d1max: 14, maxLength: 17, initLen: 18, nodes: cap }, 'K17');
    if (best.get(c.id) !== before) break;
  }
}

for (const { id } of cubes) if (!best.has(id)) publish(id, []);
if (process.env.MAKEFUN_TRACE) {
  console.error('perStage ' + JSON.stringify(perStage));
  console.error('home ' + JSON.stringify([...home]));
  console.error(`nodes=${spent} ` + cubes.map(({ id }) => `${id}:${(best.get(id) ?? []).length}@f${home.get(id)}`).join(' '));
}
