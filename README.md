# Rubik's Cube Solver — make.fun bounty rubiks-cube-solver-01-run-20261129

One program (`main.ts`, Node 22, no dependencies) answers all 10 cubes of a set
in one run, writing `/output/<id>/solution.txt` for each. It uses Herbert
Kociemba's two-phase algorithm as cubejs 1.3.2 implements it (MIT, see NOTICE),
with the search rewritten in `fast.mjs`: pruning tables built by pointer BFS,
a third admissible phase-1 table over (corner twist, edge flip), an exact
distance table for states within six moves of the phase-2 subgroup, and a
node-counted driver that buys a 20-move floor for every cube first, rescues any
cube the floor missed, hunts 19s and 16s in rotated frames, and spends what is
left on a base-frame deepening that serves the cubes with no answer under 20
before the cubes that already have one.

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

Score per cube: 200 + 800 × min(1, par/moves)² when solved, 0 otherwise;
total = 1,000 × mean over the 10 cubes.

Four extra sets drawn from seeds of our own (L 16–18, par = L − 2) are kept as
regression sets. v4 scores 715,847 on the first (v3: 672,180), 786,685 on the
second (v3: 775,459), 716,785 on the third and 745,073 on the fourth; v5 keeps
715,847, 786,685 and 745,073 and takes the third from 716,785 to 722,317 (set 3
i009, 20 → 19). Two further holdout sets (698,075 and 739,359) are equal under
both. See CHANGES.md.

## Local run

```sh
mkdir -p out
MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
MAKEFUN_OUTPUT_DIR=out MAKEFUN_REFERENCE_DIR=<kit>/practice/reference \
  MAKEFUN_SCORES_DIR=scores node <kit>/program/scorer/score.ts
```

Repo size limit is 1 MiB; this entry is about 68 KB.
