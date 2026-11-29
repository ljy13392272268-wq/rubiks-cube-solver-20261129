# Doubao handover — Rubik's Cube solver, round 9 (one different idea, or stop)

## Decision behind this round

Round 8 tied: all three directions measured empty, and the two candidate
drivers either bought nothing or regressed a set. Per the stop rule that is
the FIRST flat round. This is round 9: one last measured attempt at a
different idea. If round 9 also ties, that is the SECOND flat round — the
work stops, nothing more is opened, and the entry is reported ready to submit
as v7. Do not force a change in, and do not reshuffle budgets for a tie.

## Where we are (verified by Muse, not just claimed)

- Repo: https://github.com/ljy13392272268-wq/rubiks-cube-solver-20261129, branch `main`, HEAD `580c19b78e5087aefe65b1e73630b7e0c50f7def` = v7 (local git HEAD is a different commit object with the same content — the remote is the source of truth). All 9 files verified on GitHub by comparing the tree's git blob SHAs against local `git hash-object`. Repo 76,394 bytes, limit 1,048,576.
- v7 files: `main.ts` (driver), `rot.mjs` (24 rotations + `invertCube`/`invertMoves`), `main3.ts` (v3 driver, kept as fallback), `fast.mjs`, `cube.mjs`, `twophase.mjs` (unused, kept), `LICENSE`, `NOTICE`, `README.md`.
- Practice set (kit scorer, Muse re-ran it twice in round 7 and the round-8 zip's runs are byte-identical to Muse's): **828,887**, lengths 16, 17, 16, 15, 17, 16, 16, 18, 18, 17; 520,000,000 nodes; two runs byte-identical; i009's 18-move solution hashes to d2dd72a8.
- Self-drawn sets re-drawn and re-scored by Muse from the seeds: set 1 **737,894**, set 2 **816,823**, set 3 **729,208**, set 4 **750,034**. Holdouts 5/6 (fresh seeds, drawn after v5 was fixed): **698,075** / **745,053**. All 60 set solution files byte-identical to v6 — no regression anywhere.
- Simulated kill: 10/10 files present at a 10 s kill (score 704,946 on the agent's machine; 654,517 on Muse's loaded VM — the kill score is load-dependent, the 10/10 guarantee is structural).
- v6 (for A/B): practice 822,408; sets 737,894 / 816,823 / 729,208 / 750,034; holdouts 698,075 / 745,053. House baseline 564,967.

## What round 8 settled (do not redo it)

- Second J14 shot (frame 0, next 19-cube, 11M): 6/6 arms to cap, zero hits; driver A/B byte-identical on all seven sets. Out.
- D14 inverse on the 18s/17s in untried frames: 18 arms at 50M, zero hits; widened to all 24 frames × 7 cubes (168 arms at 25M), zero hits; D15 inverse 5 arms at 100M, zero hits. Dead.
- Third I13 frame (frame 7, 14M): 4/4 single-cube arms to cap, zero hits; driver A/B regresses set 2 by 17,815 (i004 16 → 19, D starved of 28M). Out.
- Diagnostics: forward d1 gap-5 at current−1 exhausted in 0.04–5.4M; forward single d1max 13 at current−1 exhausted in 52.8–82.1M; forward and inverse d1max 14 at current−1 in each cube's home frame at 200M each (20 arms) — all to cap, nothing. Budget reshuffles (P 7M, P 12M, fourth probe frame, I12 5M, I13 60M/D 180M, I13 frames [1,15], G 32M) — all exactly 828,887. The 520M split is a sharp local optimum; the score is limited by the trees, not the budget.
- The round-8 zip's raw arm data is in its `verify/05_measurements/` (one JSON line per arm). The round-7 zip has the same structure.

## The one concrete target

i008. Its scramble is 17 moves, so a 17-move solution is known to exist, while the driver answers 18. Round 8's diagnosis: a 17-move sequence whose prefixes almost never land in the phase-2 subgroup — the two-phase search can only reach it through a phase-1 depth the wall cannot pay for. Every other practice cube is at the same kind of wall; i008 is the one where the shorter answer is guaranteed to exist, so it is the only place a measurement can prove a new idea works.

## The attack (suggestions, not orders — your review decides)

1. **Measure whether the 17 sits at phase-1 depth 15 or 16 in i008's home frame.** Forward `d1max 15` at `maxLength 17` in frame 15, single cube, with a cap you choose and state — the tree grows ~13× per depth, so a full d1max 15 is ~2.6B nodes and cannot go in the driver; this is a measurement, not a stage. If the 17 is found at 15, report the node index and what it would cost to reach it inside 60 s; if it is not found at 15, try 16 on the same single cube if the measurement is affordable, and say plainly what that costs. Do not wire in a depth-15 arm on a guess.
2. **A different algorithm class for the last few moves.** The two-phase search needs a subgroup crossing inside 14 moves; a three-phase pass (an intermediate subgroup between phase 1 and phase 2) or an optimal finish for the remaining corners/edges does not. Measure on i008 only: can a three-phase or optimal-finish search reach 17 within a budget the driver could pay (≤ ~50M nodes on one cube)? If the measurement says yes, wire it in as a stage for cubes still at 17–18 after I13 and run the seven-set A/B. If it says no, that is the answer for this round.
3. **A cheaper way to make the depth-13 pass itself smarter.** Round 8 priced out a third I13 frame (it regresses set 2). Before adding anything, measure whether I13's frame order (15 then 1) or its 14M/arm cap is what leaves i008 at 18 — e.g. does frame 1 at a higher cap, or a different pair of frames, answer i008's 17 at d1max 13? Single-cube measurements first, wire in only a hit under ~25M that survives the seven-set A/B.
4. **Do not redo what rounds 5–8 measured as dead.** Widening the depth-12 inverse probe to frames 7/12/20/5. A second depth-12 pass after I13. D14/D15 as a forward stage (216M–14.4B nodes per arm). D fully worst-first. D floor before G. I13 at 60M with D off. A second J14 shot. A third I13 frame. Any budget reshuffle of the 520M split (it is a sharp local optimum).

Whatever you build, the driver guarantees from v2–v8 stay: **incremental writes** (`publish()` on every improvement, empty files up front — a run killed at any point leaves 10 readable files), **floor before hunt**, **determinism** (node-counted cutoffs only, never the clock), **replay-before-keep** (inverse answers included — map back, replay on the real cube, keep only if solved), and the **520M-node total budget** with the wall inside 60 s on a CPU ~1.5× slower than yours.

## What counts as success

- The new version beats v7 on practice (**> 828,887**) while not regressing any of sets 1–4 (737,894 / 816,823 / 729,208 / 750,034) or holdouts 5–6 (698,075 / 745,053), with the kill test still leaving 10/10 files. Then it replaces v7.
- If it does not beat v7, report the measurements and keep v7. A round that ties v7 is not a failure — the measurements are the deliverable — but do not swap the driver over for a tie. **This is the last round: a tie here is the SECOND flat round, and the work stops.** Say so in the first paragraph of CHANGES.md either way.

## Reference material (download, do not ask for uploads)

- Kit + practice set + Muse's experiments: branch `reference` of the same repo, HEAD `aace34efacb1fc9a36c03096c6f1fb0a8471f7e3` for the kit (plus the round-7 and round-8 handovers). Raw files, e.g. `https://raw.githubusercontent.com/ljy13392272268-wq/rubiks-cube-solver-20261129/reference/reference/RESULTS.md`. Never use the file-upload button.
- Current v7 code: branch `main`, same repo. Start from v7, do not rebuild from the kit.
- Self-drawn set seeds (sha256 of "muse-rubiks-extra-N"): set 1 `3049b110a6e06e14c4398c485b115dadfb3bd5b3b30d40f62bfdacdce4c06138`, set 2 `4b897a9d30e20493cd1aec6befa49af8eb414fee234616cbcb8a36f740baff9a`, set 3 `d3dbcd2c0e0b66c29f4c2212635fc0b7c57c5ffe88df1d3c7090e42bbd78decf`, set 4 `314598aff2f3f359568b089df3cce106d1ed38b3b63d29b45ee876b33e5efbd5`, set 5 `76fd7c2340fc7279cf00b3095b1542295cc536ba89aa40ce8e6950d10b06efd4`, set 6 `c4f03ef6a5f6e4e40082f78b13fa09137c08626304ef5cd848b8fa92f3a47596`. Draw with `program/generator/draw.ts`, L 16–18, par = L − 2.
- Round-8 evidence is in the round-8 zip's `verify/` (not in the repo): `verify/05_measurements/` has the raw arm JSONL, `verify/06_ab_candidates/` the two candidate drivers' seven-set A/B tables.

## Hard constraints (unchanged)

- Node 22, no dependencies, repo ≤ 1,048,576 bytes, one run answers 10 cubes in 60 s wall total, 1 CPU, 512 MB.
- Deterministic: two executions byte-identical. Cut off searches by node counts, never by the clock.
- No hardcoded practice cubes, no hardcoded answers. The scored set is 10 new cubes drawn after the deadline (drand round 34470012) — do not overfit practice. A trick that only works for one practice cube is worthless.
- Do NOT submit anything. Do NOT create `.makefun/owner.json`. Do NOT change LICENSE. Do NOT push to GitHub.

## Deliver

A zip with the changed/new files only, plus `CHANGES.md` and a `verify/` folder: kit scorer output for the practice set (two runs), all six self-drawn sets re-scored (sets 1–4 and holdouts 5–6), both wall times, the simulated-kill result (all 10 files present, score of the killed run), the single-cube measurements for each direction tried (frame, depth, node count, what was found — including the ones that failed), and an A/B table (v7 vs new) on all seven sets. State the practice score, the per-cube lengths, the total node count, and what you changed and why, in the same format as rounds 7–8. If the new version does not beat v7, say so in the first paragraph of CHANGES.md.

**Delivery note: last round the deliverable card downloaded fine, but round 7's card only worked on the computer that ran the task. Deliver the zip as an ordinary chat attachment/link as well, so it can be downloaded directly. Do not change the zip contents for this; the same file, two ways to get it.**
