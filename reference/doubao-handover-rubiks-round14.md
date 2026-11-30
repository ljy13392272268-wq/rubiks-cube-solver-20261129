# Doubao handover — Rubik's cube solver, round 14 (RE-REVIEW of v10)

## Your task

Review v10 of our make.fun entry and give a verdict: **CAN SUBMIT** or
**NOT SUBMITTABLE**. This is a review round, not an optimization round:
do not change the solver, do not propose a new version. Read the code,
check the logic, and report every issue you find, graded P0 / P1 / P2 /
trivial. A CAN SUBMIT verdict only counts if every issue in this round
is either fixed (nothing to fix here — this is a review) or explicitly
closed as not-a-problem with the reason.

## What you are reviewing

- Bounty: rubiks-cube-solver-01-run-20261129 ($175, deadline 2026-12-02
  20:00 CST). No blind rounds. No authorship gate (transcripts_required:
  false).
- Repo: https://github.com/ljy13392272268-wq/rubiks-cube-solver-20261129
  (public), branch `main`, commit **9bc2d1e3** (v10).
- v9 was commit e62b3189. v10 is v9 plus exactly the diff in §5 below
  (nothing else changed: the other 8 files are byte-identical to v9's).
- Repo total 80,260 bytes (limit 1 MiB). README says "about 78 KB".
- Entry point: `node /bot/main.ts`, 10 cubes per run, 60 s wall total,
  1 CPU, 512 MB, 520,000,000 node budget per run, two runs must be
  byte-identical (all cutoffs are node counts, never the clock).
- Scoring per cube: solved = 200 + 800 × min(1, par/moves)²,
  par = scramble length L (16–18) minus 2. Total = 1,000 × mean over
  10 cubes. House baseline 564,967.

## What round 13 changed (and what Muse verified independently)

Round 13 (optimization) changed two things in `main.ts`:

1. `I12_NODES` 3,000,000 -> 4,000,000 (the depth-12 inverse pass cap).
2. `I12B`: one extra depth-12 inverse frame (frame 2) for every cube the
   pass leaves at 19 or worse, capped at 1,500,000 nodes a cube.

Muse re-ran the whole matrix on its own machine (kit scorer, Node 22)
and reproduced every number:

| set | v9 | v10 | delta | v10 lengths |
|---|---|---|---|---|
| Practice (x3) | 828,887 | 828,887 | 0 | 16,17,16,15,17,16,16,18,18,17 |
| Set 1 | 737,894 | 737,894 | 0 | 18,16,19,19,17,19,17,20,18,17 |
| Set 2 | 816,823 | 823,302 | +6,479 | 18,15,20,16,19,18,18,15,19,17 |
| Set 3 | 729,208 | 741,217 | +12,009 | 18,17,18,19,18,20,19,17,19,18 |
| Set 4 | 750,034 | 750,034 | 0 | 18,16,16,20,19,19,20,16,18,16 |
| Set 5 | 698,075 | 698,075 | 0 | 19,19,18,17,19,19,20,19,19,19 |
| Set 6 | 759,810 | 759,810 | 0 | 19,16,18,18,19,19,16,18,19,18 |
| seven-set total | 5,320,731 | 5,339,219 | +18,488 | |
| Set 7 (fresh, never tuned on) | 753,746 | 773,763 | +20,017 | 17,17,19,18,18,17,20,18,17,18 |
| Set 8 (fresh) | 710,271 | 710,271 | 0 | 17,19,18,19,17,18,19,19,19,19 |

All runs passed the kit scorer. Practice byte-identical across 3 runs.
Kill test: SIGKILL at 20 s, 10/10 solution files present, score 692,416.
Practice per-stage (run 1): A0 3,587,775, P 205,950,043, A 27,538,936,
G 168,000,000, I12 19,838,443, I12B 4,500,000, I13 40,000,000,
J14 11,000,000, D 39,584,803 — total exactly 520,000,000 nodes.

Byte-level diffs of the outputs (v10 vs v9): practice 0 files differ;
set 2 only i006 (19 -> 18); set 3 i003 (19 -> 18) and i009 (20 -> 19);
set 7 i009 (20 -> 17) and i010 (19 -> 18); sets 1, 4, 5, 6, 8 zero.

Two prose slips Muse already caught in round 13's report (scores
unaffected, already confirmed by the runs above): the round-13 report
attributes the set-2 gain to i009/i010, but the lengths show it is i006
19 -> 18; and its I12B comment says set 3's i009 went "19 -> 18", but it
went 20 -> 19. Please confirm these two corrections from the table above.

## What to check

1. **I12B budget safety.** The loop is `cap = min(1,500,000,
   invRoom())`, `if (cap < 500,000) break`, one `invArm` per cube left
   at 19 or worse. Trace what `invRoom()` counts and whether the I12B
   spend can starve the stages that run after it (D, then K17): is there
   any cube where D is left with too little to do its job, or where the
   total can exceed 520,000,000 nodes? Use the practice per-stage
   numbers above as a worked example.
2. **I12 4M plateau.** The claim is that 4M, 5M and 6M score identically
   on all seven sets. Check the code path: is there any way a 4M cap
   behaves differently from 5M/6M other than through the hits it finds?
   (You do not need to re-run the sets; check the mechanism.)
3. **Determinism.** Confirm from the code that nothing depends on the
   clock, randomness, or machine state — every cutoff is a node count.
   Flag anything that could make two runs differ.
4. **Correctness of the new code.** Read the I12B loop and the I12 cap
   change line by line. Is `frame 2` a valid second inverse frame (does
   it differ from the first pass's frame 15 in the right way)? Does the
   `atMost(c.id, TARGET - 1)` skip condition match the other arms?
   Any off-by-one, wrong frame, or wrong mode?
5. **Repo hygiene.** File list (9 files), total 80,260 bytes, README
   "about 78 KB" accurate, no leftover debug or dead code introduced
   by this round, header comment accurate (it must not claim anything
   the code does not do — the delivered file once carried a stale
   comment about G_NODES 32M; confirm the pushed file's comments are
   all true).
6. **Anything else** in `main.ts` you can see that would cost score,
   break a run, or violate the competition rules (repo ≤ 1 MiB, 60 s,
   deterministic, valid solutions).

## Rules for this review (these are hard requirements)

- **No unverified items.** If you cannot run something, do not list it
  as "not verified" and stop. Find your own way to a result: read the
  code, trace the logic on the numbers in §2, simulate the loop by hand
  or in your sandbox, download the kit from the competition page. For
  every check, state HOW you verified it (code reading, trace, sandbox
  run, arithmetic) and the result. A review with an open "not verified"
  list does not count.
- Grade every issue P0 (blocks submission) / P1 / P2 / trivial, with
  the exact file and line.
- Give an explicit verdict: **CAN SUBMIT** or **NOT SUBMITTABLE**.
- If you produce a report file, send it as an **ordinary attachment**
  in your reply (the chat attachment button), not as a zip download
  card — the card has failed to download before.
- Do not change the solver. Do not open a new task. Reply in this task.

## The v9 -> v10 diff (complete)

```
--- bot-v9/main.ts
+++ repo/main.ts (v10, commit 9bc2d1e3)
@@ -1,5 +1,13 @@
-// rubiks-cube-solver-01 entry, v7: v6's inverse probe, plus one depth-14 inverse arm for a cube the depth-13 pass
-// leaves at 19, paid for out of the probe's own cap.
+// rubiks-cube-solver-01 entry, v10 (round 13): v9's stage ladder with the depth-12 inverse probe widened by one cap
+// and one cheap second frame. Nothing else in the driver changed.
+//   I12_NODES 3M -> 4M: the pass loses hits that land just past 3M (set 3's i003, 19 -> 18 at 3.9M; fresh set 7's
+//   i009, 20 -> 17). 4M/5M/6M score identically on all seven sets, so the cap sits on a plateau, not an edge.
+//   I12B: one extra depth-12 inverse frame (2) at 1.5M a cube for whatever the pass leaves at 19 or worse.
+// Seven sets: 5,320,731 -> 5,339,219 (+18,488), no set regresses (set 2 +6,479, set 3 +12,009). Fresh sets: set 7 and
+// set 8 unchanged or better (see CHANGES-round13.md).
+//
+// v9 (unchanged by this round): v7's inverse probe, plus one depth-14 inverse arm for a cube the depth-13 pass
+// leaves at 19, plus the leftover-budget K17 arm and its second frame.
 //
 // v6 (round 6) added the inverse-cube probe: solving the inverse cube asks for a solution whose *last* moves are phase-2
 // moves, which is a different tree from every forward frame and much cheaper where it answers. Round 7 measured what it
@@ -64,6 +72,8 @@
 const C_NODES = 60_000_000; // per cube still above 20, the rescue attempt at 20
 const P_NODES = 8_200_000; // per cube per group, the probe arm at 19 (one frame from each of the 3 axis groups)
 const D_NODES = 28_000_000; // per cube still above 18, the long attempt at 19 in the base frame
+// G_NODES stays 28M: 32M was measured (+4,861 on set 1 alone) but rejected — with I12B it leaves a one-point
+// window and scores worse (5,326,265 vs 5,339,219). See CHANGES-round13.md.
 const G_NODES = 28_000_000; // per cube still above 19, one more frame of the sweep, at 19
 const TARGET = 19;
 
@@ -210,7 +220,15 @@
 // The inverse probe: solve the inverse cube (a solution whose first moves are phase-2 moves). Two depths: a cheap
 // depth-12 pass and a depth-13 pass for the cubes it leaves at 19 or worse.
 const I12 = [15];
-const I12_NODES = 3_000_000;
+// 3M -> 4M (round 13). The depth-12 inverse pass is the cheapest tree that answers a cube the forward frames leave at
+// 19-20, and at 3M a hit that lands just past the cap is lost: set 3's i003 (19 -> 18 at 3.9M) and fresh set 7's i009
+// (L 18, 20 -> 17) are both inside 4M and outside 3M. 4M, 5M and 6M score identically on all seven sets, so the cap
+// sits at the bottom of a measured plateau, not on an edge.
+const I12_NODES = 4_000_000;
+// A second, cheap depth-12 inverse frame for whatever the first pass leaves at 19 or worse (round 13). A cube the
+// forward frames leave at 19-20 often answers in a second inverse frame within a couple of million nodes: set 2's i009
+// and i010 (19 -> 18), set 3's i003 and i009 (19 -> 18). 1.5M a cube keeps the whole arm inside the budget the D stage
+// needs (a 4M second frame costs set 2 its i004 16), and frames 2 and 8 both pay on the seven sets; frame 2 is kept.
+const I12B = [2];
+const I12B_NODES = 1_500_000;
+for (const r of I12B) {
+  for (const c of cubes) {
+    if (atMost(c.id, TARGET - 1)) continue;
+    const cap = Math.min(I12B_NODES, invRoom());
+    if (cap < 500_000) break;
+    invArm(c, r, { mode: 'single', d1max: 12, maxLength: TARGET, initLen: TARGET + 1, nodes: cap }, 'I12B');
+  }
+}
 const I13 = [15, 1];
 const I13_NODES = 14_000_000;
 const I_BUDGET = 300_000_000;
```
