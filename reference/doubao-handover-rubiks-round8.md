# Doubao handover — Rubik's Cube solver, round 8 (a second shot, or a smarter depth-13 pass)

## Decision behind this round

Round 7 improved (+6,479) from one arm of the same tree, so there is no
flat round yet. A round-8 tie would be the FIRST flat round; a second flat
round (round 9) stops the work and the entry is reported ready to submit.
(Correction to the round-7 CHANGES note, which called a round-8 tie "the
second flat round": round 5's practice tie came with a real set-3 fix
+5,532, and rounds 6 and 7 both improved, so the count starts at round 8.)
If nothing here beats 828,887, say so plainly and keep v7. Do not force a
change in, and do not reshuffle budgets for a tie.

## Where we are (verified by Muse, not just claimed)

- Repo: https://github.com/ljy13392272268-wq/rubiks-cube-solver-20261129, branch `main`, HEAD `580c19b78e5087aefe65b1e73630b7e0c50f7def` = v7 (local git HEAD is a different commit object with the same content — the remote is the source of truth). All 9 files verified on GitHub by comparing the tree's git blob SHAs against local `git hash-object`. Repo 76,394 bytes, limit 1,048,576.
- v7 files: `main.ts` (driver), `rot.mjs` (24 rotations + `invertCube`/`invertMoves`), `main3.ts` (v3 driver, kept as fallback), `fast.mjs`, `cube.mjs`, `twophase.mjs` (unused, kept), `LICENSE`, `NOTICE`, `README.md`.
- Practice set (kit scorer, Muse re-ran it twice): **828,887**, lengths 16, 17, 16, 15, 17, 16, 16, 18, 18, 17; 520,000,000 nodes; two runs byte-identical; i009's 18-move solution hashes to d2dd72a8, the exact hash you quoted.
- Self-drawn sets re-drawn and re-scored by Muse from the seeds: set 1 **737,894**, set 2 **816,823**, set 3 **729,208**, set 4 **750,034**. Holdouts 5/6 (fresh seeds, drawn after v5 was fixed): **698,075** / **745,053**. All 60 set solution files byte-identical to v6 — no regression anywhere.
- Simulated kill, Muse's own test (`timeout -s KILL 20`): 10/10 files present, score 654,517 on a heavily loaded VM (v5 scored the same here; v6 scored 742,238 here when the VM was faster — the kill score is load-dependent, the 10/10 guarantee is structural).
- v6 (for A/B): practice 822,408; sets 737,894 / 816,823 / 729,208 / 750,034; holdouts 698,075 / 745,053. House baseline 564,967.

## The target, measured (do not re-measure what is settled)

- The remaining upside on practice: i008 at 18 (par 15), i002 and i010 at 17 (par 15), i006 at 16 (par 14). i009 is now at 18 (par 16); i001/i003/i007 at 16 and i004 at 15 are already under par.
- The J14 arm's own design limitation, stated in the round-7 CHANGES and real: it gives its whole 11M to the first cube the depth-13 pass leaves at 19, in id order, and any second such cube gets under the 1M floor and is skipped. Set 2 has three cubes at 19 when the arm runs and only the first is tried.
- Per stage on practice (v7, Muse's own trace): A0 3,587,775, P 205,950,043, A 27,538,936, G 168,000,000, I12 15,000,000, I13 40,000,000, J14 11,000,000, D 48,923,246. Total 520,000,000. The wall is 22.9–23.4 s on your machine, ≈40 s at 1.5× slower, ≈52 s at the kit's pessimistic 10M nodes/s — the 60 s wall has only ~8 s of margin at the pessimistic rate, so any new stage must be paid for out of an existing one. Do not raise TOTAL_NODES above 520M without measuring the wall first.

## The attack (suggestions, not orders — your review decides)

1. **A second J14 shot.** After the first J14 arm runs, try one more inverse arm at d1max 14 — frame 0 this time (i009's 18 also sits there at 35.58M, so frame 0 is the next-cheapest corner) — for the next cube the depth-13 pass left at 19, capped at 11M. The budget has to come from somewhere measured: D spends 48.9M on practice and finds nothing there, and the probe's saving already paid for the first J14. Measure on all seven sets whether a second shot buys anything anywhere, and whether taking its 11M from D costs anything on practice or the sets. If it buys nothing on all seven sets, it is out — one lottery ticket was enough.
2. **Depth-14 inverse on the 18s and 17s, in frames not yet measured.** Round 7 priced out D14 inverse on those cubes at 50M per frame — but only in the frames it tried (i008: 7/15/forward-0; i002: 12/20/15; i010: 7/15/5; i006: 1/21). The J14 hit for i009 sat in frame 2, a frame nobody had tried for it either. Measure single-cube D14 inverse on i008/i002/i010/i006 in the untried frames (2, 4, 8, 12, 20 first) at 50M each before wiring anything in. Wire in only a hit under ~25M, and only if it survives the seven-set A/B.
3. **Make the depth-13 pass itself smarter instead of adding another tree.** I13 runs frames 15 then 1 at 14M per arm with a 40M stage cap, and it is what leaves i008 at 18 and i002/i010 at 17. Measure whether a third I13 frame (7 — where i010's 17 sits at 102k nodes in the cheap pass) at 14M for cubes still at 17–18 buys anything, paid for from D. If the third frame buys nothing on all seven sets, the pass is what it is and the round is a measurement round.
4. **Do not redo what rounds 5–7 measured as dead.** Widening the depth-12 inverse probe to frames 7/12/20/5 (12 probes, no cube improves — the answers found were already held from frame 15). A second depth-12 pass after I13 (same measurement again, buys nothing). D14/D15 as a forward stage (216M–14.4B nodes per arm). D fully worst-first (set 2 −24,445). D floor before G (starves practice's G). I13 at 60M with D off (practice holds, set 2 regresses to 774,564). v5's floor-first D order (with the inverse probe in front it spends its first arm on set 2's i003 at 20 before i002 — id order is what ships).

Whatever you build, the driver guarantees from v2–v7 stay: **incremental writes** (`publish()` on every improvement, empty files up front — a run killed at any point leaves 10 readable files), **floor before hunt**, **determinism** (node-counted cutoffs only, never the clock), **replay-before-keep** (inverse answers included — map back, replay on the real cube, keep only if solved), and the **520M-node total budget** with the wall inside 60 s on a CPU ~1.5× slower than yours.

## What counts as success

- The new version beats v7 on practice (**> 828,887**) while not regressing any of sets 1–4 (737,894 / 816,823 / 729,208 / 750,034) or holdouts 5–6 (698,075 / 745,053), with the kill test still leaving 10/10 files. Then it replaces v7.
- If it does not beat v7, report the measurements and keep v7. A round that ties v7 is not a failure — the measurements are the deliverable — but do not swap the driver over for a tie. This is round 8: a tie here is the FIRST flat round; a second flat round (round 9) stops the work and the entry is reported ready to submit.

## Reference material (download, do not ask for uploads)

- Kit + practice set + Muse's experiments: branch `reference` of the same repo, HEAD `aace34efacb1fc9a36c03096c6f1fb0a8471f7e3` for the kit (plus the round-7 handover at commit `e22598b9`). Raw files, e.g. `https://raw.githubusercontent.com/ljy13392272268-wq/rubiks-cube-solver-20261129/reference/reference/RESULTS.md`. Never use the file-upload button.
- Current v7 code: branch `main`, same repo. Start from v7, do not rebuild from the kit.
- Self-drawn set seeds (sha256 of "muse-rubiks-extra-N"): set 1 `3049b110a6e06e14c4398c485b115dadfb3bd5b3b30d40f62bfdacdce4c06138`, set 2 `4b897a9d30e20493cd1aec6befa49af8eb414fee234616cbcb8a36f740baff9a`, set 3 `d3dbcd2c0e0b66c29f4c2212635fc0b7c57c5ffe88df1d3c7090e42bbd78decf`, set 4 `314598aff2f3f359568b089df3cce106d1ed38b3b63d29b45ee876b33e5efbd5`, set 5 `76fd7c2340fc7279cf00b3095b1542295cc536ba89aa40ce8e6950d10b06efd4`, set 6 `c4f03ef6a5f6e4e40082f78b13fa09137c08626304ef5cd848b8fa92f3a47596`. Draw with `program/generator/draw.ts`, L 16–18, par = L − 2.
- Round-7 evidence is in the v7 zip's `verify/` (not in the repo): `verify/06_ab_table.md` has the full per-cube A/B, `verify/05_deep_arm/` the single-cube measurements and raw logs, `verify/04_kill/` the kill test.

## Hard constraints (unchanged)

- Node 22, no dependencies, repo ≤ 1,048,576 bytes, one run answers 10 cubes in 60 s wall total, 1 CPU, 512 MB.
- Deterministic: two executions byte-identical. Cut off searches by node counts, never by the clock.
- No hardcoded practice cubes, no hardcoded answers. The scored set is 10 new cubes drawn after the deadline (drand round 34470012) — do not overfit practice. A trick that only works for one practice cube is worthless.
- Do NOT submit anything. Do NOT create `.makefun/owner.json`. Do NOT change LICENSE. Do NOT push to GitHub.

## Deliver

A zip with the changed/new files only, plus `CHANGES.md` and a `verify/` folder: kit scorer output for the practice set (two runs), all six self-drawn sets re-scored (sets 1–4 and holdouts 5–6), both wall times, the simulated-kill result (all 10 files present, score of the killed run), the single-cube measurements for each direction tried (frame, depth, node count, what was found — including the ones that failed), and an A/B table (v7 vs new) on all seven sets. State the practice score, the per-cube lengths, the total node count, and what you changed and why, in the same format as round 7. If the new version does not beat v7, say so in the first paragraph of CHANGES.md.

**Delivery note (new, from round 7): the deliverable card on the task page could not be downloaded from Muse's browser — it said it only works on the computer that ran the task. Deliver the zip as an ordinary chat attachment/link as well, so it can be downloaded directly. Do not change the zip contents for this; the same file, two ways to get it.**
