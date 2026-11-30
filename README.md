# Rubik's Cube Solver — make.fun bounty rubiks-cube-solver-01-run-20261129

One program (`main.ts`, Node 22, no dependencies) answers all 10 cubes of a set
in one run, writing `/output/<id>/solution.txt` for each. It uses Herbert
Kociemba's two-phase algorithm as cubejs 1.3.2 implements it (MIT, see NOTICE),
with the search rewritten in `fast.mjs`: pruning tables built by pointer BFS,
a third admissible phase-1 table over (corner twist, edge flip), an exact
distance table for states within six moves of the phase-2 subgroup, and a
node-counted driver that buys a 20-move floor for every cube first, rescues any
cube the floor missed, hunts 19s and 16s in rotated frames, solves the *inverse*
cube at depth 12 and then 13 (a solution whose first moves are phase-2 moves —
a part of the tree the forward search reaches only through a much deeper
phase-1 crossing), and spends what is left on a base-frame deepening.

Every answer is written to disk the moment it exists (and every cube is
answered in format before the first search starts), so a run killed by the wall
clock keeps everything it had already found.

Deterministic: every search cutoff counts nodes, never the wall clock, so two
executions write the same bytes.

## Scores on the kit practice set (10 cubes, par 14–16)

| version | lengths | score |
|---|---|---|
| house baseline two-phase 1.0.0 (first ≤ 22) | 21–22 | 564,967 |
| v0: first ≤ 20 + 10M-node best pass | 16, 20, 20, 20, 19, 20, 20, 19, 20, 20 | 665,843 |
| v1: faster search + 460M-node staged driver | 16, 19, 19, 20, 18, 19, 20, 19, 19, 20 | 691,184 |
| v2: incremental writes, floor before hunt, faster phase 1 | 16, 19, 19, 20, 18, 19, 20, 19, 19, 20 | 691,184 |
| v3: short-circuit phase-1 distance, 500M-node budget | 16, 19, 19, 20, 18, 19, 20, 19, 19, 20 | 691,184 |
| v4: solving in rotated frames, 500M-node budget | 16, 19, 16, 15, 17, 19, 16, 19, 19, 19 | 774,055 |
| v5: v4 + the deepening's floor before its hunt | 16, 19, 16, 15, 17, 19, 16, 19, 19, 19 | 774,055 |
| v6: v5 + the inverse-cube probe (I12/I13), deepening re-budgeted after it | 16, 17, 16, 15, 17, 16, 16, 18, 19, 17 | 822,408 |
| v7: v6 + one depth-14 inverse arm (J14) for a cube the depth-13 pass leaves at 19 | 16, 17, 16, 15, 17, 16, 16, 18, 18, 17 | 828,887 |
| v8: v7 + one depth-14 forward arm (K17) after D, spending only leftover budget, for a cube still at 18 | 16, 17, 16, 15, 17, 16, 16, 18, 18, 17 | 828,887 |
| v9: v8 + a second K17 frame (6), so the shipped arm realises all three in-sample hits | 16, 17, 16, 15, 17, 16, 16, 18, 18, 17 | 828,887 |

Score per cube: 200 + 800 × min(1, par/moves)² when solved, 0 otherwise;
total = 1,000 × mean over the 10 cubes.

Six extra sets drawn from seeds of our own (L 16–18, par = L − 2) are kept as
regression sets: v5 scores 715,847 / 786,685 / 722,317 / 745,073 on sets 1–4 and
698,075 / 739,359 on the holdouts 5–6; v6 scores 737,894 / 816,823 / 729,208 /
750,034 / 698,075 / 745,053 — no set regresses. v7 scores the same on all six sets, byte-identical file for file (only practice i009 moves, 19 → 18). v8 scores the same as v7 on practice and on sets 1–5, byte-identical file for file, and improves set 6 to 759,810 (only i002 moves, 18 → 16, via the leftover-budget K17 arm). v9 scores the same as v8 on practice and on all six sets, byte-identical file for file. See CHANGES.md.

## Local run

```sh
mkdir -p out
MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
MAKEFUN_OUTPUT_DIR=out MAKEFUN_REFERENCE_DIR=<kit>/practice/reference \
  MAKEFUN_SCORES_DIR=scores node <kit>/program/scorer/score.ts
```

Repo size limit is 1 MiB; this entry is about 76 KB.
