# Doubao handover — Rubik's Cube solver, round 7 (one more tree for i009's 19 and the 17s)

## Decision behind this round

Round 6 was a big jump (practice +48,353) from a new tree, the inverse-cube
probe. Round 7 is the first round under the stop conditions: stop and report
"ready to submit" when the score has plateaued, under ~1 h remains to the
deadline, or two consecutive rounds bring no real improvement. This round
exists because v6 left a real, named upside on the table — i009 still at 19
and four cubes at 16–18 against pars of 14–15. If nothing here beats 822,408,
say so plainly and keep v6. Do not force a change in, and do not reshuffle
budgets for a tie.

## Where we are (verified by Muse, not just claimed)

- Repo: https://github.com/ljy13392272268-wq/rubiks-cube-solver-20261129, branch `main`, HEAD `32df2022ad3d6d5eaaddbef7aa869b5674e08d19` = v6 (local git HEAD is a different commit object with the same content — the remote is the source of truth). All 9 files byte-verified on GitHub via the blob API. Repo 72,976 bytes, limit 1,048,576.
- v6 files: `main.ts` (driver), `rot.mjs` (24 rotations + `invertCube`/`invertMoves`), `main3.ts` (v3 driver, kept as fallback), `fast.mjs`, `cube.mjs`, `twophase.mjs` (unused, kept), `LICENSE`, `NOTICE`, `README.md`.
- Practice set (kit scorer, Muse re-ran it twice): **822,408**, lengths 16, 17, 16, 15, 17, 16, 16, 18, 19, 17; 520,000,000 nodes; two runs byte-identical; all ten move sequences identical to your run1 solutions.
- Self-drawn sets re-drawn and re-scored by Muse from the seeds: set 1 **737,894**, set 2 **816,823**, set 3 **729,208**, set 4 **750,034**. Holdouts 5/6 (fresh seeds, drawn after v5 was fixed): **698,075** / **745,053**. No regression vs v5 anywhere; five of six sets improve.
- Simulated kill, Muse's own test (`timeout -s KILL 20`): 10/10 files present, score 742,238 (same as v4/v5 on this machine; your 768,523 on your faster machine stands as the comparable figure).
- v5 (for A/B): practice 774,055; sets 715,847 / 786,685 / 722,317 / 745,073; holdouts 698,075 / 739,359. House baseline 564,967.

## The target, measured (do not re-measure what is settled)

- The remaining upside on practice: i009 at 19 (par 16), i008 at 18 (par 15), i002 and i010 at 17 (par 15), i006 at 16 (par 14). i001/i003/i007 at 16 and i004 at 15 are already under par.
- i009's 18 does not exist in the places already searched: no answer of 18 or better in its inverse tree (24 frames at D13), no D14 answer in the base frame at 742M nodes, no D15 answer at 10.3B nodes. Its 18, if it exists at all, needs a tree nobody has tried yet.
- The cheap inverse answers the driver already buys (all measured in round 6, `verify/05_deep_arm/` and §3 of the round-6 CHANGES): i010 17 at 102,569 nodes (frame 7) / 1.02M (f15) / 3.10M (f5); i002 17 at 22.15M (f12), 20.1M (f20), 23.4M (f15); i008 18 at 7.48M (f7), 7.69M (f15); i006 16 at 10.0M (f1), 13.4M (f21). The driver runs only frames 15 (I12) and 15+1 (I13) — frames 7, 12, 20 and 5 are measured cheap and untried by the driver.
- The deep arm is priced out for good: D15 i009 10.3B nodes, D15 i002 (frame 5) 14.4B nodes, both nothing; D14 arms 216M–1.1B each. Do not redo any of that.
- Per stage on practice (v6): A0 3.59M, P 225.82M, A 27.54M, G 168.00M, I12 15.00M, I13 40.00M, D 40.05M (D's 200M budget is cut by the global total). The wall is 25.4–26.8 s on your machine (≈19.8M nodes/s), ≈40 s at 1.5× slower, ≈52 s at the kit's pessimistic 10M nodes/s — the 60 s wall has only ~8 s of margin at the pessimistic rate, so any new stage must be paid for out of an existing one. Do not raise TOTAL_NODES above 520M without measuring the wall first.

## The attack (suggestions, not orders — your review decides)

1. **Widen the inverse probe's frame set at depth 12.** The driver only tries frame 15 (I12) and frames 15+1 (I13). Measure a cheap D12 inverse pass over the other measured-cheap frames — 7, 12, 20, 5 — at 3M nodes each, on the five cubes still at 17–19. If any of them answers (i010's 17 sits in frame 7 at 102k nodes; i002's 17 in frame 12 at 22M), wire in only the frames that hit, paid for by cutting I13's 40M cap or the probe's third group — and measure the trade on practice AND on sets 1–4 plus holdouts 5–6 before keeping it.
2. **A depth-14 inverse probe for i009 only.** The forward D14 costs 216M–1.1B per cube, but the inverse tree is a different corner and may be far cheaper there — the round-6 inverse answers cost 0.1M–23M where the forward search needed 200M–1B. Measure single-cube inverse D14 on i009 (frames 0, 7, 15, 1 first) before wiring anything in: if it finds an 18 under ~50M nodes, it is affordable; if it costs hundreds of millions for nothing, the idea is dead and the measurement is the deliverable.
3. **A second inverse pass on what I13 leaves.** After I13, i009 is still at 19 and i008 at 18. Try one more inverse pass at d1max 12 over frames 7/12/20 for exactly those cubes, capped at ~10M total, paid for from D (which spends only 40M on practice and finds nothing there). Measure whether it buys anything on practice and on the seven sets; a pass that buys nothing on all seven sets is out.
4. **Do not redo what rounds 5–6 measured as dead.** D fully worst-first: set 2 −24,445. D_BUDGET 200M → 500M: wasted nodes, identical score. D floor before G: starves practice's G. Wide cheap sweep (18 untried frames × 10M): 1 hit in 90 probes. D14/D15 as a stage: 216M–14.4B nodes per arm. I13 at 60M with D off: practice holds but set 2 regresses to 774,564. v5's floor-first D order: with the inverse probe in front, it spends its first arm on set 2's i003 (at 20, no answer) before i002 — id order is what ships.

Whatever you build, the driver guarantees from v2–v6 stay: **incremental writes** (`publish()` on every improvement, empty files up front — a run killed at any point leaves 10 readable files), **floor before hunt**, **determinism** (node-counted cutoffs only, never the clock), **replay-before-keep** (inverse answers included — map back, replay on the real cube, keep only if solved), and the **520M-node total budget** with the wall inside 60 s on a CPU ~1.5× slower than yours.

## What counts as success

- The new version beats v6 on practice (**> 822,408**) while not regressing any of sets 1–4 (737,894 / 816,823 / 729,208 / 750,034) or holdouts 5–6 (698,075 / 745,053), with the kill test still leaving 10/10 files. Then it replaces v6.
- If it does not beat v6, report the measurements and keep v6. A round that ties v6 is not a failure — the measurements are the deliverable — but do not swap the driver over for a tie. This is round 7: if it ties, that is one flat round; a second flat round (round 8) stops the work and the entry is reported ready to submit.

## Reference material (download, do not ask for uploads)

- Kit + practice set + Muse's experiments: branch `reference` of the same repo, HEAD `aace34efacb1fc9a36c03096c6f1fb0a8471f7e3`. Raw files, e.g. `https://raw.githubusercontent.com/ljy13392272268-wq/rubiks-cube-solver-20261129/reference/reference/RESULTS.md`. Never use the file-upload button.
- Current v6 code: branch `main`, same repo. Start from v6, do not rebuild from the kit.
- Self-drawn set seeds (sha256 of "muse-rubiks-extra-N"): set 1 `3049b110a6e06e14c4398c485b115dadfb3bd5b3b30d40f62bfdacdce4c06138`, set 2 `4b897a9d30e20493cd1aec6befa49af8eb414fee234616cbcb8a36f740baff9a`, set 3 `d3dbcd2c0e0b66c29f4c2212635fc0b7c57c5ffe88df1d3c7090e42bbd78decf`, set 4 `314598aff2f3f359568b089df3cce106d1ed38b3b63d29b45ee876b33e5efbd5`, set 5 `76fd7c2340fc7279cf00b3095b1542295cc536ba89aa40ce8e6950d10b06efd4`, set 6 `c4f03ef6a5f6e4e40082f78b13fa09137c08626304ef5cd848b8fa92f3a47596`. Draw with `program/generator/draw.ts`, L 16–18, par = L − 2.
- Round-6 evidence is in the v6 zip's `verify/` (not in the repo): `verify/06_ab_table.md` has the full per-cube A/B, `verify/05_deep_arm/` the D14/D15 measurements and raw logs, `verify/04_kill/` the kill test.

## Hard constraints (unchanged)

- Node 22, no dependencies, repo ≤ 1,048,576 bytes, one run answers 10 cubes in 60 s wall total, 1 CPU, 512 MB.
- Deterministic: two executions byte-identical. Cut off searches by node counts, never by the clock.
- No hardcoded practice cubes, no hardcoded answers. The scored set is 10 new cubes drawn after the deadline (drand round 34470012) — do not overfit practice. A trick that only works for one practice cube is worthless.
- Do NOT submit anything. Do NOT create `.makefun/owner.json`. Do NOT change LICENSE. Do NOT push to GitHub.

## Deliver

A zip with the changed/new files only, plus `CHANGES.md` and a `verify/` folder: kit scorer output for the practice set (two runs), all six self-drawn sets re-scored (sets 1–4 and holdouts 5–6), both wall times, the simulated-kill result (all 10 files present, score of the killed run), the single-cube inverse measurements for each direction tried (frame, depth, node count, what was found — including the ones that failed), and an A/B table (v6 vs new) on all seven sets. State the practice score, the per-cube lengths, the total node count, and what you changed and why, in the same format as round 6. If the new version does not beat v6, say so in the first paragraph of CHANGES.md.
