# Measured results on the kit practice set (Muse, 2026-11-29, this machine)

Practice pars (scramble L, par = L - 2): i001 L16 par14, i002 L17 par15,
i003 L16 par14, i004 L16 par14, i005 L18 par16, i006 L16 par14,
i007 L16 par14, i008 L17 par15, i009 L18 par16, i010 L17 par15.

Score per cube when solved: 200 + 800 * min(1, par/moves)^2.
Total score = 1000 * mean over 10 cubes. Unsolved = 0 for that cube.

Node throughput on this machine: about 21M search nodes per second.
The grader runs 1 CPU, so assume only 10-15M nodes/s there. initTables takes
about 1-3 s. Total node budget for the whole run should stay under about
400M nodes to leave margin inside the 60 s wall.

## Runs (all with the kit solver baselines/two-phase/twophase.mjs)

- House baseline, first solution at most 22 moves: lengths all 21-22,
  score 564,967, 4.07M nodes, 2.0 s wall.
- first solution at most 20 moves: lengths 20,20,20,20,20,20,20,19,20,20,
  score 638,261, 102.8M nodes, 5.6 s.
- first at most 20, then best-mode at most 20 with 10M nodes per cube,
  keep the shorter (this is the v0 entry in the repo main branch):
  lengths 16,20,20,20,19,20,20,19,20,20, score 665,843, 203M nodes,
  about 11 s wall. Two runs byte-identical.
- first solution at most 19, cap 50M nodes per cube: only 4 of 10 solved.
  Cheap ones: i001 16 moves in 127k nodes, i008 19 in 660k, i005 19 in 1.7M,
  i003 19 in 30M. The other six (i002, i004, i006, i007, i009, i010) need
  more than 50M nodes each for a 19-move solution.
- first solution at most 19, cap 200M nodes per cube: 6 of 10 solved
  (i001 16, i003 19, i005 19, i006 19, i008 19, i009 19),
  1,036M nodes, 49.5 s. Too slow to use as-is.
- first solution at most 18, cap 200M nodes per cube: only 2 of 10 solved
  (i001 16, i005 18), 1,747M nodes, 83.9 s. Far too slow.

## What this means

- The plain kit solver cannot buy 19-move solutions for the six hard cubes
  inside the wall budget: each needs well over 50M nodes at maxLength 19.
- Each move shorter is worth about 50-70 points per cube, about 5,000-7,000
  score per move per cube. Going from the v0 average of 19.7 moves to an
  average of 18.5 would be worth roughly +60,000 score.
- The win must come from a faster search, not from a bigger node budget:
  better pruning in phase 1, symmetry reduction, move ordering, trying
  different phase-2 axes, or a smarter budget split across cubes.
- Do not overfit to these 10 cubes: the scored set is 10 different cubes
  drawn from drand round 34470012. Use the kit generator
  (program/generator, subject/generate.mjs) to draw extra test sets with
  random seeds and check any change on those too.

## How to reproduce

- exp1.mjs: baseline first-22, first-20, best-mode 200k / 1M nodes.
- exp2.mjs: first-19 and first-18 with a 200M node cap per cube.
- exp3.mjs: per-cube cost of first-19 with a 50M cap; v0 chain
  (first-20 + best-mode 10M) with fallback.
- The v0 entry: repo main branch. Run it with
  MAKEFUN_INPUT_DIR=.../practice/input MAKEFUN_OUTPUT_DIR=out node main.ts,
  then score it with program/scorer/score.ts
  (MAKEFUN_OUTPUT_DIR=out, MAKEFUN_REFERENCE_DIR=.../practice/reference,
  MAKEFUN_SCORES_DIR=scores).
