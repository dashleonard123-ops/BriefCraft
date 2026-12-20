# Preparing the sealed 24-product evaluation (Phase 5)

**The sealed set was not opened, read, run or edited.** Its checksum is unchanged (`SEALED.sha256`), its run log is empty, and the tests assert both. This document is written from the set's design record (`SEALED_EVAL_SET.md`), not from its contents.

## 1. Frozen before opening
`FREEZE_MANIFEST.json` records a SHA-256 for each of the 28 files that decide what the retrieval selects (the selectors, the classifier and its lexicon, the pipeline wiring, the prompts, the signal readings, every research batch, binding, link, teaching, vocabulary, hook-payoff and exemplar file), the two configurations, the thresholds and the sealed set's own checksum. A test fails if any of them changes. **Changing one before the sealed run is allowed only by re-freezing deliberately (`npm run batch003:freeze`), in the open, with the reason in the commit.** Nothing may be adjusted in response to the sealed result.

| | Arm A | Arm B |
|---|---|---|
| Library | original 20 worked examples | all 70 |
| Techniques | Batch 001 + 002 (identical in both arms) | same |
| Retrieval | refined tier 1 (floor 6) + tier 3 general lesson | same |
| Tier 2 | disabled | disabled |
| Dialogue, payoff, translation | on | on |
| Product-kind classifier | frozen (`kind.ts` and lexicon) | same |
| Context budget, example limit | 1,400 tokens, 2 | same |
| Provider | the offline capture-only provider (no model, no network) | same |

## 2. Criteria, fixed in advance
Run once, both arms in one invocation, same products and settings. Report separately, never merged: products with a relevant example; products with a general lesson only; products with nothing; correct matches; relevant examples missed although the library holds one (and, apart, those correctly withheld by a gate); wrong picks, each with a stated reason; repeated selection; prompt tokens; source-word leakage; and whether the product classifier's output was right (a classification miss is reported apart from a library miss).

**Reading the result, decided now.** (1) Strict precision is reported for both arms; no improvement is claimed for B unless its strict precision is within ten points of A's **and** it finds more relevant examples. (2) The three outcomes that matter are "B finds relevant examples A could not", "B's extra examples are wrong", and "B abstains where it should". (3) Wrong picks at the group level (right family, wrong example) and across groups are counted separately. (4) **No threshold is changed in response, and the set is spent after one run;** poor results mean new knowledge, better signals or a challenge tag from READ, then a new sealed set. (5) The result says nothing about how a model writes with the examples.

## 3. Are the existing sealed labels suitable for the new 50 examples?
**Partly.**
* **Usable now: product-level challenge labels.** Each sealed product carries the controlled-vocabulary challenge tags a person says it genuinely has, including the nine Batch 003 groups (at least two products per group, by design). These allow a *group-level* judgement of each chosen Batch 003 example: right family or not.
* **Not usable: example-level fit labels.** The labels that name which examples teach each product (`fits20`, `weak20`) refer only to the original twenty. They say nothing about the fifty. Treating every Batch 003 pick as "not labelled relevant" would count good picks as wrong; treating group membership as relevant would flatter the retrieval.
* **Gate expectations need care.** Some sealed products were designed with no destination (the minimal-information products), so the minimal-information examples must be *withheld* for them; a rule that expects an example there would be wrong.
* **Which labels must not change:** the sealed file is hashed and stays as sealed. **No label is to be rewritten after retrieval has been seen.**

## 4. Recommendation for running it
1. **Write a separate overlay file of example-level labels for the Batch 003 examples** (`--labels-b3 path`, one entry per product: which of 021 to 070 are fits, which weak), **before** any retrieval is run on the sealed set, by someone who has not seen the Batch 003 retrieval results (the development-set comparison, `COMPARISON_SUMMARY.md`, counts as having seen them: ideally not the author of that comparison), and hash it. The sealed file itself is never edited. The script already accepts the overlay and, if absent, reports group-level agreement only.
2. Confirm `FREEZE_MANIFEST.json` still matches (the test), and that the working tree is clean.
3. Run once: `npm run eval:sealed -- --run "Batch 003 sealed evaluation, arms A and B" --labels-b3 <overlay>`. The run is logged.
4. Report as in section 2. Do not run again.

**Decision still to be made by you before this is run:** whether to hold off until the **selector is reconsidered** (see the final report). The development comparison shows that at the current thresholds the 70-example library selects more examples with about half not relevant; running the sealed set on the unchanged selector would measure that honestly, and a run on a changed selector would need a **new** sealed set because this one would no longer be independent of the change.
