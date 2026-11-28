# Reference files for the Rubik's Cube solver bounty, round 1

This branch (`reference`) holds only reference material for the Doubao agent.
It never touches the submission branch (`main`).

- `reference/kit/` — the competition kit: RULES.txt, competition.yaml,
  instance.yaml, starter/, baselines/two-phase/ (the house baseline solver),
  program/scorer/ (score.ts + checker), program/generator/ (draw.ts, rng.ts,
  subject/), practice/input/ + practice/reference/ (the 10 practice cubes
  with manifest.json giving L and par per cube).
- `reference/exp/` — Muse's experiment scripts (exp1/2/3.mjs).
- `reference/RESULTS.md` — the measured numbers: baseline score, first-20,
  v0 chain, and the per-cube cost of 19-move solutions.

Raw URLs (branch `reference`):
`https://raw.githubusercontent.com/ljy13392272268-wq/rubiks-cube-solver-20261129/reference/<path>`

The submission branch `main` holds the entry: main.ts, cube.mjs,
twophase.mjs, LICENSE, NOTICE, README.md. Current HEAD is v0, practice
score 665,843, deterministic, about 11 s per run.
