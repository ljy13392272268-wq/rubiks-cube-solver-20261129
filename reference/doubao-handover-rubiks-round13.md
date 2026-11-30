# Doubao handover — Rubik's Cube solver, round 13 (optimization: raise the score)

## What this round is

An OPTIMIZATION round. The entry is v9, on `main` at commit
`e62b3189a4ec70580835491abadbb4dff3c259ad` (9 files, 78,135 bytes).
Junyan asked for a higher score. Your job: find a real improvement and
prove it. Start from v9; do not rebuild from the kit.

## Where the score stands (Muse's own runs, kit scorer)

| set | score | notes |
|---|---|---|
| Practice | 828,887 | lens 16,17,16,15,17,16,16,18,18,17 — i008 and i009 sit at 18 |
| Set 1 | 737,894 | self-drawn |
| Set 2 | 816,823 | self-drawn |
| Set 3 | 729,208 | self-drawn |
| Set 4 | 750,034 | self-drawn |
| Holdout 5 | 698,075 | self-drawn |
| Holdout 6 | 759,810 | self-drawn |

Scoring per cube: solved = 200 + 800 × min(1, par/moves)², par =
scramble length L (16–18) minus 2; total = 1,000 × mean over 10 cubes.
What a move is worth on an L18 cube (par 16): 18 → 17 is +77 per cube
(+7,700 total), 18 → 16 is +168 per cube. Practice has two 18s
(i008, i009): both to 17 would be +15,400.

## The solver as it stands (v9)

Node 22, no dependencies. One run answers 10 cubes in 60 s wall total,
1 CPU, 512 MB, total node budget 520,000,000, deterministic by node
count (never the clock). Stages, in order, with the practice node spend:

A0 3,587,775 → P (probe) 205,950,043 → A 27,538,936 → G 168,000,000 →
I12 15,000,000 → I13 40,000,000 → J14 11,000,000 → D 48,923,246 →
K17 (leftover only). K17: after D, for cubes still at exactly 18, run
the depth-14 forward pass queried at maxLength 17 in frames [4, 6],
cap min(20M, TOTAL_NODES − spent) — it spends only budget other stages
did not use, and `keep()` only ever replaces an answer with a strictly
shorter one, so it can never worsen an answer. On practice the stages
spend all 520M, so K17 never runs there; on set 6 it spends 34,544,190
and takes i002 18 → 16.

## Acceptance rule (a candidate only counts if it clears this)

Improve on ANY of the seven sets with ZERO regressions on all seven
(practice + sets 1–6), measured with the kit scorer on Muse's
verification matrix. A practice-only gain that regresses any other set
is a rejection, not a win. A candidate that ties on all seven sets is
a tie — do not adopt it. Every number must come from a run you actually
did, with the raw JSON behind it (see Delivery). **No unverified
items — no reason excuses one.** If you cannot run something, do not
report it as open and do not give a reason for leaving it: no reason
is accepted (no tool, cannot run it, no access, file will not open,
environment limitation). You must find your own way to solve it —
write the missing test script, download the kit from the competition
page, change the method, ask for the file in another form — and report
results for every item. A review is not complete while its "not
verified" list is still open.

## Do NOT repeat these measured dead ends

These were measured, not guessed — redoing them wastes the round:

- i008's guaranteed 17 sits at cross depth 14, cheapest frame ~111M
  nodes (668M in its home frame) — measured, not payable inside 520M.
- Depth-13 trees exhausted empty in all 24 frames for both practice
  18s (48 arms) — a proof, not a guess.
- All 70 answer tails provably optimal under ≤6-move unrestricted
  replacement (70/70, zero improvements).
- Practice lockout: 480 arms at 15M (7.2B nodes) found no shorter
  practice answer.
- Paying for K17 out of the probe cap (P 8.2M → 7.0M) costs practice
  −47,803 for +7,655 on set 2 — rejected.
- Replacing D for 18-cubes throws away set 2 i002's 15 (−16,789) to buy
  set 2 i001's 17 (+7,655) — rejected (and the net is in fact worse
  than recorded: freed budget is re-consumed by D before K17 sees it).

## Directions worth trying (your choice — measure, don't argue)

1. **Re-tune the stage caps on the 7-set mean, not on practice.**
   The current caps (P 206M, G 168M, I12 15M, I13 40M, J14 11M,
   D 48.9M) were tuned mostly on practice. Sweep the caps and find an
   allocation that raises the MEAN across all seven sets. A cap change
   that gains on practice but loses on any other set is a rejection.
2. **More leftover-only arms (the K17 pattern).** Any new arm that runs
   after D, spends only leftover budget, and can only shorten answers
   is free upside: another depth / maxLength / frame combination, a
   K16-style arm for cubes at 17, a second frame set for K17. Measure
   each one on all seven sets before adopting.
3. **A genuinely new search idea** — a different phase-1/phase-2
   split, a new probe, a different frame set, anything the nine
   optimization rounds have not tried. If it works, it must still pass
   the acceptance rule above on all seven sets.
4. **Generalization check (required for any adopted candidate):**
   draw two FRESH sets, set 7 (seed
   `c36248822699da085908a3fb38b5e72b5398dc58baabffb10ab1e3c387bc9066`)
   and set 8 (seed
   `fe8f3ca524383df5b614df6f7e2e4b1abf267df8ede3c20aa092021f8d83134b`)
   — sha256 of "muse-rubiks-extra-7" and "muse-rubiks-extra-8" — with
   `program/generator/draw.ts`, L 16–18, par = L − 2. Report the
   candidate's scores on both. A candidate that wins on the seven
   known sets but collapses on the fresh ones is overfit — say so and
   do not adopt it. The scored set is 10 NEW cubes drawn after the
   deadline (drand round 34470012); do not overfit practice.

## Reference material (download, do not ask for uploads)

- Current v9 code: branch `main` of
  https://github.com/ljy13392272268-wq/rubiks-cube-solver-20261129,
  commit `e62b3189a4ec70580835491abadbb4dff3c259ad`. Start from this
  commit; do not rebuild from the kit.
- Kit + practice set + earlier handovers: branch `reference` of the
  same repo. Raw files, e.g.
  `https://raw.githubusercontent.com/ljy13392272268-wq/rubiks-cube-solver-20261129/reference/reference/doubao-handover-rubiks-round12.md`.
  Never use the file-upload button.
- Self-drawn set seeds (sha256 of "muse-rubiks-extra-N"): set 1
  `3049b110a6e06e14c4398c485b115dadfb3bd5b3b30d40f62bfdacdce4c06138`,
  set 2 `4b897a9d30e20493cd1aec6befa49af8eb414fee234616cbcb8a36f740baff9a`,
  set 3 `d3dbcd2c0e0b66c29f4c2212635fc0b7c57c5ffe88df1d3c7090e42bbd78decf`,
  set 4 `314598aff2f3f359568b089df3cce106d1ed38b3b63d29b45ee876b33e5efbd5`,
  set 5 `76fd7c2340fc7279cf00b3095b1542295cc536ba89aa40ce8e6950d10b06efd4`,
  set 6 `c4f03ef6a5f6e4e40082f78b13fa09137c08626304ef5cd848b8fa92f3a47596`.
  Draw with `program/generator/draw.ts`, L 16–18, par = L − 2.
- Full verification record for v9 (what was run, what was rejected
  and why): `~/workspace/makefun/rubiks/verify-v10/VERIFICATION.md`
  on Muse's machine — summarized above; the round-9 evidence is in
  the round-9 zip's `verify/` (candidate drivers and A/B matrix in
  `verify/06_ab/`, raw arm JSONL in `verify/05_measurements/`, one
  JSON per scored run in `verify/raw/`).

## Delivery

- If a candidate passes the acceptance rule, deliver it as a zip with
  the full new code (main.ts + any changed files), a CHANGES-style
  report (verdict first: IMPROVED / TIE / REGRESSED, with the
  seven-set table and the two fresh-set scores), and the `verify/`
  evidence: candidate drivers, the A/B matrix, and the raw JSON for
  every scored run (score, lens, nodes, perStage). If nothing passes,
  deliver the same zip with the verdict TIE and the measured evidence
  for each direction tried — a measured dead end is still a result.
- The zip must be provided as an ordinary chat attachment/link as well
  as the deliverable card (the card alone cannot be downloaded from
  some machines — the ordinary link is the one that works).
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
  change LICENSE. Do NOT push to GitHub. Do NOT rewrite the solver from
  scratch — start from v9.
