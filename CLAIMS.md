# Let there be light: the claims, registered before the sealed run

This file is committed, with the seal (`SEAL.json`), before the run is made. The verdicts are worked out by
`src/claims.mjs` from the recorded run (`data/run.json`), and the bars in that file are the bars below. A claim that
fails stays on the page, failed, in red. No bar is moved after the run.

## What these claims are about

They are about **this page**: whether it is honest, and whether its own re-runnable parts do what they say. They are
**not** claims that the organs it shows work. Each organ's own record says that, in its own words, in red or in green.
The page shows those records as they stood on 16 December 2026 (`data/status.json`); the hash of the organ list is
frozen with the seal.

## The claims

**S1 · The registry is honest.** No organ contradicts its own counts (a failed claim without a red kept, a design
carrying a claim or a gate, a passed claim with no receipt, a gate that is not clean), and the organ records hash to
the hash that was sealed.

**S2 · Every failure stays in view.** Each failed claim of every organ is kept in words, and the composition fold is
shown red.

**S3 · A design is not claimed as built.** An organ that is only a design carries no claim and no gate number.

**S4 · The traced line re-derives.** All eight checks on the recorded line of the dot-cube tongue ("a hollow still
gold ring") pass when worked out again by code: symbols, joined form, byte and cell counts, a read-back with the
table, no read-back without it.

**S5 · Nothing fires before the check says PASS.** Over 2,000 generated cases (seed 7), no organ fires on BLOCK or
PENDING, and no severe harm is bought off by a high positive score. All three verdicts occur. This tests the toy in
`src/ethics.mjs`, not any claim about the papers.

**S6 · A dream cannot act until it is reviewed.** Over 500 generated nights (seed 11), every dreamed join is inert, and
the waking review keeps only joins at or above 0.7. This tests the toy in `src/dream.mjs`.

**S7 · An edit breaks the chain at that record.** Editing any one record in the hash chain over the organs is caught at
exactly that record, every time.

**S8 · A hidden failure is caught.** Hiding a failure, claiming a design is proved, or dropping a receipt is refused,
every time, by the consistency rules and the sealed hash together.

**S9 · The credit holds.** Both credit lines are present in full, and no model name, private sign or private word is in
the records.

## What is not claimed

That any organ works as the papers describe. That the toys in the mind-law section are the papers' mathematics: their
thresholds are the estate's own illustration, and the one real test of the combiner is the composition fold, which is
red. That the numbers of the private organs can be checked by a reader: they are marked private. A seeded run is
repeatable, not exhaustive.

These are checks on the build, not blind predictions. The experiments were developed alongside the page and run many
times on the way; the seal froze the code, the records and these bars before the recorded run was made, and the page
re-makes that run in your tab.
