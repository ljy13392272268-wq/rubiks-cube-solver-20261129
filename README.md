# Rubik's Cube Solver — make.fun bounty rubiks-cube-solver-01-run-20261129

One program (`main.ts`, Node 22, no dependencies) answers all 10 cubes of a set
in one run, writing `/output/<id>/solution.txt` for each. It uses Herbert
Kociemba's two-phase algorithm as cubejs 1.3.2 implements it (MIT, see NOTICE),
driven harder than the house baseline: first solution of at most 20 moves, then
a fixed node-budgeted pass looking for a shorter one.

Deterministic: every search cutoff counts nodes, never the wall clock, so two
executions write the same bytes.

## Scores on the kit practice set (10 cubes, par 14–16)

| version | lengths | score |
|---|---|---|
| house baseline two-phase 1.0.0 (first ≤ 22) | 21–22 | 564,967 |
| v0: first ≤ 20 + 10M-node best pass | 16, 20, 20, 20, 19, 20, 20, 19, 20, 20 | 665,843 |

Score per cube: 200 + 800 × min(1, par/moves)² when solved, 0 otherwise;
total = 1,000 × mean over the 10 cubes.

## Local run

```sh
mkdir -p out
MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
MAKEFUN_OUTPUT_DIR=out MAKEFUN_REFERENCE_DIR=<kit>/practice/reference \
  MAKEFUN_SCORES_DIR=scores node <kit>/program/scorer/score.ts
```

Repo size limit is 1 MiB; this entry is about 25 KB.
