# Doubao handover — Rubik's Cube solver, round 12 (re-review of v9 before submission)

## Why there is a round 12

Round 11 (task "魔方求解第十一轮复核") did produce a CAN SUBMIT verdict,
but its reviewer stated it has **no code-execution capability**: it could
not run the solver, the kit scorer or the kill test, could not generate a
zip or compute a sha256, and admitted every number in its reply was quoted
from this handover rather than independently run. It also retracted one
unsupported claim (a "3,116 nodes → 2,996 nodes" figure for set 3 i010
that has no basis in the handover). Its verdict therefore rests on static
code reading only — useful, but not the executed re-review this entry
needs. **This round must be done by an agent with code execution.** If
you cannot execute code or deliver a zip with run evidence, say so in
your first reply instead of writing a review from the handover's numbers.

## What this round is

A REVIEW, not an optimization round. The entry is v9, already on `main`
(commit `e62b3189a4ec70580835491abadbb4dff3c259ad`, 9 files, 78,135 bytes).
v9 = v8 + the two documentation fixes from the round-10 review (P2-1,
P2-2). Muse fixed them after independent verification — but the standing
rule is that a version whose fixes have not been re-reviewed must not be
submitted, not even a version Muse verified itself. Your job is to review
v9 and give a verdict: CAN SUBMIT, or a concrete list of issues. **Do
not rewrite the solver in this round.** If you find a real defect, report
it with the evidence that proves it; the fix round, if one is needed, is
separate.

## What changed in v9 (the only diff vs v8)

`main.ts` +3/−2 lines and `README.md` +3/−2 lines. Everything else is
byte-identical to v8.

```ts
// K17, last: the only arm that costs nothing. A cube the stages above leave at 18 has a one-move-shorter answer that
// lives at phase-1 depth 14 (round 9: i008's 17 at crossing depth 14), and a depth-14 pass *queried at maxLength 17* over
// the first 20M nodes answers such a cube on 3 of 6 self-drawn sets (18 -> 16 twice, 18 -> 17 once). Run here, after
// every other stage, it can only spend budget those stages did not use: on practice they use all 520M, so this arm never
// runs there and the practice answers are byte-identical. Frames 4 and 6 are the frames the round-10 sweep found it firing in
// (frame 4: set 2 i001 and set 6 i002; frame 6: set 3 i010); the arm tries frame 4 first and frame 6 only if frame 4
// did not improve the cube.
const K_FRAMES = [4, 6];
```

(The v8 code had `const K_FRAMES = [4];` and the comment's last sentence
read "Frame 4 is the frame the round-9 sweep found it firing in.")

README changes: a v9 row in the score table ("v8 + a second K17 frame
(6), so the shipped arm realises all three in-sample hits", practice
828,887); the regression sentence now ends "v9 scores the same as v8 on
practice and on all six sets, byte-identical file for file"; the size
sentence now reads "this entry is about 76 KB" (was "about 68 KB").

The arm uses the same `arm()` helper as every other stage (same
replay-before-keep: an inverse answer is mapped back, replayed on the
real cube, kept only if solved). `TOTAL_NODES` is 520,000,000; `spent`
is the running node count across all stages. The `break` after an
improvement means frame 6 is only tried when frame 4 did not improve the
cube.

## Muse's independent verification of v9 (not just claimed)

Full detail: `~/workspace/makefun/rubiks/verify-v10/VERIFICATION.md` on
Muse's machine (summarized here so you can check it against your own runs).

| check | result |
|---|---|
| Practice, kit scorer, v9 run 1 | 828,887, lengths 16,17,16,15,17,16,16,18,18,17, 520,000,000 nodes, passed=1 |
| Practice, v9 run 2 | 828,887, byte-identical to run 1 |
| Practice, v9 vs v8 | byte-identical, all 10 files |
| Set 1 | 737,894, all 10 files byte-identical to v8 |
| Set 2 | 816,823, all 10 files byte-identical to v8 |
| Set 3 | 729,208, all 10 files byte-identical to v8 |
| Set 4 | 750,034, all 10 files byte-identical to v8 |
| Holdout 5 | 698,075, all 10 files byte-identical to v8 |
| Holdout 6 | 759,810, all 10 files byte-identical to v8; perStage K17 34,544,190, total 520,000,000 — frame 6 never reached (budget gone after i002 + i003), exactly as the round-10 counterfactual predicted |
| Kill test, 20 s SIGKILL, practice | exit 137, 10/10 files present and readable, score 654,517, passed=1 |
| Tree size | 78,135 bytes (9 files), under the 1,048,576 limit; README "about 76 KB" is accurate (76.3 KiB) |

Note on the kill score: it is load-dependent (a partial state after 20 s),
so your own kill run will almost certainly score differently from
654,517 — that is expected, and the 10/10-files guarantee is what matters,
not the exact score. Do not quote 654,517 as your own result.

## What to review

1. **The second frame.** Read the K17 loop with `K_FRAMES = [4, 6]`.
   Can frame 6 ever spend a node another stage was going to spend, or
   push the total over 520M? Can it ever make an answer worse (it only
   replaces `best` when the arm returns a shorter solution — verify that
   claim in the code, don't take it on faith)? Is the `break` logic right
   — frame 6 tried only when frame 4 did not improve the cube, and the
   loop stops after the first improvement? Is the comment now accurate:
   does the shipped arm realise all three in-sample hits (set 2 i001 17
   in frame 4, set 3 i010 16 in frame 6, set 6 i002 16 in frame 4)?
   Run the checks yourself — do not restate the table above as your own
   evidence.
2. **Determinism.** Two executions byte-identical? Termination by node
   count only, never the clock? Run practice twice yourself and compare
   byte for byte.
3. **Budget, wall, kill.** Total nodes ≤ 520,000,000 on every set you
   run. Wall inside 60 s at the kit's pessimistic 10M nodes/s (52 s for
   520M) — measure your own wall and state it. Kill the practice run
   at 20 s and confirm 10/10 files are present and parse.
4. **Solution validity.** Score v9's outputs with the kit scorer on
   practice and on at least the six self-drawn sets (seeds below) and
   confirm passed=1 everywhere and the numbers above.
5. **Repo hygiene.** 9 files, 78,135 bytes ≤ 1,048,576. LICENSE and
   NOTICE untouched. No practice answer and no practice cube hardcoded
   in the code. README's v9 row, regression sentence and size sentence
   accurate.
6. **Closed-loop check (round 10's items — confirm each is closed, or
   flag it if it is not):**
   - P2-1: the K17 comment's "3 of 6" was a 24-frame figure; frame 4
     alone realised 2 of 3. Fixed by `K_FRAMES = [4, 6]` (and the
     comment now names both frames) — confirm the shipped arm now
     realises all three hits and the comment is accurate.
   - P2-2: README's "about 68 KB" was stale (v8 tree 77,747 bytes).
     Fixed to "about 76 KB" — confirm against the v9 tree size.
   - Trivial-1: the round-10 handover said "main.ts only, +18 lines";
     the v8 diff also carried README +2/−1 (the v8 row and regression
     sentence the handover itself requires). No action — documentation.
   - Trivial-2: two round-9 rejection figures overstate the upside /
     understate the loss (P7's "+7,655 on set 2" does not appear, set 2
     stays 816,823; cand2's set-2 net is −24,444, not −16,789) because
     freed budget is re-consumed by D. Both rejections stand and are
     stronger than recorded. No action on the entry — a record note.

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

- Current v9 code: branch `main` of
  https://github.com/ljy13392272268-wq/rubiks-cube-solver-20261129,
  commit `e62b3189a4ec70580835491abadbb4dff3c259ad`. Start from this
  commit; do not rebuild from the kit.
- Kit + practice set + earlier handovers: branch `reference` of the
  same repo. Raw files, e.g.
  `https://raw.githubusercontent.com/ljy13392272268-wq/rubiks-cube-solver-20261129/reference/reference/doubao-handover-rubiks-round11.md`.
  Never use the file-upload button.
- Self-drawn set seeds (sha256 of "muse-rubiks-extra-N"): set 1
  `3049b110a6e06e14c4398c485b115dadfb3bd5b3b30d40f62bfdacdce4c06138`,
  set 2 `4b897a9d30e20493cd1aec6befa49af8eb414fee234616cbcb8a36f740baff9a`,
  set 3 `d3dbcd2c0e0b66c29f4c2212635fc0b7c57c5ffe88df1d3c7090e42bbd78decf`,
  set 4 `314598aff2f3f359568b089df3cce106d1ed38b3b63d29b45ee876b33e5efbd5`,
  set 5 `76fd7c2340fc7279cf00b3095b1542295cc536ba89aa40ce8e6950d10b06efd4`,
  set 6 `c4f03ef6a5f6e4e40082f78b13fa09137c08626304ef5cd848b8fa92f3a47596`.
  Draw with `program/generator/draw.ts`, L 16–18, par = L − 2.
- Round-10 evidence is in the round-10 zip's `verify/` (not in the
  repo): `verify/18_k46/` has the `K_FRAMES = [4, 6]` counterfactual
  (all seven sets byte-identical to v8), `verify/14_frames18/` the
  312-arm frame sweep behind the P2-1 fix.

## Delivery

- Report as a zip, provided as an ordinary chat attachment/link as well
  as the deliverable card (the card alone cannot be downloaded from
  some machines — the ordinary link is the one that works).
- The zip contains the review report (CHANGES-style, verdict first)
  and the `verify/` evidence: scorer outputs, determinism comparison,
  kill test, and the raw logs behind every number you claim.
- State the zip's file name, byte size and sha256 in your final message.
- If you cannot execute code or deliver a zip, say so in your FIRST
  reply and do not write a review — a text-only verdict from the
  handover's numbers is not a review and will be sent back.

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
