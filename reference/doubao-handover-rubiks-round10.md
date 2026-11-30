# Doubao handover — Rubik's Cube solver, round 10 (re-review of v8 before submission)

## What this round is

A REVIEW, not an optimization round. The entry is v8, already on `main`
(commit `cf17aa4f94d82ca094f405e9328bb4476bdb7d5f`, 9 files, 77,747 bytes).
v8 = v7 + one new arm (K17, the round-9 candidate cand3). Muse adopted it
after independent verification — but the standing rule is that a version
whose fixes have not been re-reviewed must not be submitted, not even a
version Muse verified itself. Your job is to review v8 and give a verdict:
CAN SUBMIT, or a concrete list of issues. **Do not rewrite the solver in
this round.** If you find a real defect, report it with the evidence that
proves it; the fix round, if one is needed, is separate.

## What changed in v8 (the only diff vs v7)

`main.ts` only, +18 lines, appended after the D stage (the last stage
before the output publish). Everything else is byte-identical to v7.

```ts
// K17, last: the only arm that costs nothing. A cube the stages above leave at 18 has a one-move-shorter answer that
// lives at phase-1 depth 14 (round 9: i008's 17 at crossing depth 14), and a depth-14 pass *queried at maxLength 17* over
// the first 20M nodes answers such a cube on 3 of 6 self-drawn sets (18 -> 16 twice, 18 -> 17 once). Run here, after
// every other stage, it can only spend budget those stages did not use: on practice they use all 520M, so this arm never
// runs there and the practice answers are byte-identical. Frame 4 is the frame the round-9 sweep found it firing in.
const K_FRAMES = [4];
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
```

The arm uses the same `arm()` helper as every other stage (same
replay-before-keep: an inverse answer is mapped back, replayed on the
real cube, kept only if solved). `TOTAL_NODES` is 520,000,000; `spent`
is the running node count across all stages.

## Muse's independent verification of v8 (not just claimed)

Full detail: `~/workspace/makefun/rubiks/verify-v9/VERIFICATION.md` on
Muse's machine (summarized here so you can check it against your own runs).

| check | result |
|---|---|
| Practice, kit scorer, v8 run 1 | 828,887, lengths 16,17,16,15,17,16,16,18,18,17, 520,000,000 nodes, passed=1 |
| Practice, v8 run 2 | 828,887, byte-identical to run 1 |
| Practice, v7 control run | 828,887, byte-identical to v8 run 1 (K17 never runs on practice: the stages spend all 520M) |
| Per-stage nodes, practice | A0 3,587,775, P 205,950,043, A 27,538,936, G 168,000,000, I12 15,000,000, I13 40,000,000, J14 11,000,000, D 48,923,246 — identical to v7, no K17 entry |
| Set 1 | 737,894, all 10 files byte-identical to v7 |
| Set 2 | 816,823, all 10 files byte-identical to v7 |
| Set 3 | 729,208, all 10 files byte-identical to v7 |
| Set 4 | 750,034, all 10 files byte-identical to v7 |
| Holdout 5 | 698,075, all 10 files byte-identical to v7 |
| Holdout 6 | **759,810** (+14,757 vs v7's 745,053), exactly one file differs: i002, 18 → 16, solution `F L B' R F2 B D B2 D L' F B L2 R B D2` (sha 2c35397f); the other 9 files byte-identical to v7 |
| Set 6 trace | pre-K17 stages spend exactly 485,455,810 (= v7's set-6 total); K17 spends the leftover 34,544,190; total 520,000,000 |
| Kill test, 20 s SIGKILL, practice | exit 137, 10/10 files present and readable, score 742,238, passed=1 |
| Agent's raw logs (round-9 zip) | `verify/06_ab/ab.json` matrix and `verify/raw/run-cand3-s6.json` (759,810, 520M nodes, lens [19,16,18,18,19,19,16,18,19,18]) match Muse's runs exactly |

## What to review

1. **K17 correctness.** Read the arm and the `arm()` helper. Is the cap
   logic right — can K17 ever spend a node another stage was going to
   spend, or push the total over 520M? Can it ever make an answer
   worse (it only replaces `best` when the arm returns a shorter
   solution — verify that claim in the code, don't take it on faith)?
   Is frame 4 a sound choice, or is it overfit to the three cubes round
   9 measured? Does it interact correctly with the D stage and with
   `publish()` (incremental writes — a killed run must still leave 10
   readable files)?
2. **Determinism.** Two executions byte-identical? Termination by node
   count only, never the clock? Run practice twice yourself and compare
   byte for byte.
3. **Budget, wall, kill.** Total nodes ≤ 520,000,000 on every set you
   run. Wall inside 60 s at the kit's pessimistic 10M nodes/s (52 s for
   520M) — measure your own wall and state it. Kill the practice run
   at 20 s and confirm 10/10 files are present and parse.
4. **Solution validity.** Score v8's outputs with the kit scorer on
   practice and on at least the six self-drawn sets (seeds below) and
   confirm passed=1 everywhere and the numbers above.
5. **Repo hygiene.** 9 files, 77,747 bytes ≤ 1,048,576. LICENSE and
   NOTICE untouched. No practice answer and no practice cube hardcoded
   in the code. README's v8 row and regression sentence accurate.
6. **Closed-loop check (round 9's items — confirm each is closed, or
   flag it if it is not):**
   - cand3 adopted as v8, verified (this round's subject).
   - cand rejected: paying for K17 out of the probe cap (P 8.2M →
     7.0M) costs practice −47,803 for +7,655 on set 2.
   - cand2 rejected: replacing D for 18-cubes throws away set 2
     i002's 15 (−16,789) to buy set 2 i001's 17 (+7,655).
   - i008's 17 sits at cross depth 14, cheapest frame ~111M nodes
     (668M in its home frame) — measured, not payable inside 520M.
   - Depth-13 trees exhausted empty in all 24 frames for both
     practice 18s (48 arms) — a proof, not a guess.
   - All 70 answer tails provably optimal under ≤6-move unrestricted
     replacement (70/70, zero improvements).
   - Practice lockout: 480 arms at 15M (7.2B nodes) found no shorter
     practice answer.

## Verdict format

First paragraph of your report AND of your final message: **CAN SUBMIT**
or **NOT SUBMITTABLE**, with the one-line reason. Then the issue list, if
any: P0 (blocks submission), P1, P2, trivial — each with the exact
reproduction (command, file, numbers) that proves it. **No unverified
items — no reason excuses one.** Every claim in the report must come
with the run or log behind it. If there is an item you could not verify,
do not report it as open and do not give a reason for leaving it: no
reason is accepted (no tool, cannot run it, no access, file will not
open, environment limitation). You must find your own way to solve it —
write the missing test script, download the kit from the competition
page, change the method, ask for the file in another form — and report
results for every item. A review is not complete while its "not
verified" list is still open, and a version is not submittable while its
review has open checks. A CAN SUBMIT verdict only counts when every
item in this round is closed (fixed and verified, or verified as
not-a-problem with the reason recorded) — small items included.

## Reference material (download, do not ask for uploads)

- Current v8 code: branch `main` of
  https://github.com/ljy13392272268-wq/rubiks-cube-solver-20261129,
  commit `cf17aa4f94d82ca094f405e9328bb4476bdb7d5f`. Start from this
  commit; do not rebuild from the kit.
- Kit + practice set + earlier handovers: branch `reference` of the
  same repo. Raw files, e.g.
  `https://raw.githubusercontent.com/ljy13392272268-wq/rubiks-cube-solver-20261129/reference/reference/doubao-handover-rubiks-round9.md`.
  Never use the file-upload button.
- Self-drawn set seeds (sha256 of "muse-rubiks-extra-N"): set 1
  `3049b110a6e06e14c4398c485b115dadfb3bd5b3b30d40f62bfdacdce4c06138`,
  set 2 `4b897a9d30e20493cd1aec6befa49af8eb414fee234616cbcb8a36f740baff9a`,
  set 3 `d3dbcd2c0e0b66c29f4c2212635fc0b7c57c5ffe88df1d3c7090e42bbd78decf`,
  set 4 `314598aff2f3f359568b089df3cce106d1ed38b3b63d29b45ee876b33e5efbd5`,
  set 5 `76fd7c2340fc7279cf00b3095b1542295cc536ba89aa40ce8e6950d10b06efd4`,
  set 6 `c4f03ef6a5f6e4e40082f78b13fa09137c08626304ef5cd848b8fa92f3a47596`.
  Draw with `program/generator/draw.ts`, L 16–18, par = L − 2.
- Round-9 evidence is in the round-9 zip's `verify/` (not in the repo):
  `verify/06_ab/` has the candidate drivers and the A/B matrix,
  `verify/05_measurements/` the raw arm JSONL, `verify/raw/` one JSON
  per scored run (score, lens, nodes, perStage).

## Delivery

- Report as a zip, provided as an ordinary chat attachment/link as well
  as the deliverable card (the card alone cannot be downloaded from
  some machines — the ordinary link is the one that works).
- The zip contains the review report (CHANGES-style, verdict first)
  and the `verify/` evidence: scorer outputs, determinism comparison,
  kill test, and the raw logs behind every number you claim.
- State the zip's file name, byte size and sha256 in your final message.

## Hard constraints (unchanged)

- Node 22, no dependencies, repo ≤ 1,048,576 bytes, one run answers 10
  cubes in 60 s wall total, 1 CPU, 512 MB.
- Deterministic: two executions byte-identical. Cut off searches by node
  counts, never by the clock.
- No hardcoded practice cubes, no hardcoded answers. The scored set is
  10 new cubes drawn after the deadline (drand round 34470012) — do not
  overfit practice.
- Do NOT submit anything. Do NOT create `.makefun/owner.json`. Do NOT
  change LICENSE. Do NOT push to GitHub. Do NOT rewrite the solver.
