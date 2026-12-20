# Research Batch 003: offline integration and evaluation report

Branch `claude/research-batch-003`, from the latest `claude/research-batch-002` commit (`52ba0fa`, preserved as the baseline). **Offline only.** No NVIDIA call, no Firecrawl credit, no 48-request experiment, no deployment, no merge, no change to production defaults, nothing approved. The sealed 24-product set was not opened or run. Tier 2 is disabled; the refined tier 1 and tier 3 retrieval and every threshold are unchanged. Detail is in `IMPORT_VALIDATION_REPORT.md`, `CREATIVE_QUALITY_AUDIT.md`, `COMPARISON_SUMMARY.md` (and `COMPARISON_20_VS_70.md` for all 38 products), `SEALED_EVAL_PREPARATION.md` and `FREEZE_MANIFEST.json`.

## 1. Official import results
The official dry run (`--expect-batch-003`) passed with no errors, plan problems or warnings: 50 examples, ids BC-TE-021 to BC-TE-070, group counts 5, 5, 5, 5, 10, 5, 5, 5, 5, all technique ids and tags valid, every example carrying a specific product signal, kind and exclusion gates, evidence fields, no six-word duplication against the library, the handoffs, the voice corpus or the benchmark files, all draft. Installed with `--install` on this branch; the installed file is byte-identical to the delivered one (SHA-256 `92da5d24...e118711`) and the four delivered files are kept unchanged beside it. The supplied example-links file matches the embedded metadata exactly (0 differences in 50) and was not installed; the embedded metadata is authoritative. The six formerly unlinked entries all now have examples (BC-CW-006 x5, BC-CV-004 x5, BC-AF-005 x10, BC-CW-007 x5, BC-CV-003 x7, BC-AF-004 x1).

## 2. Combined library
37 research techniques; **70** worked teaching examples (20 + 50); 8 hook-payoff principles (and 5 scenarios); 6 research categories (consumer psychology, advertising frameworks, hook psychology, creative writing, visual storytelling, conversion psychology); 15 creator handoffs (never shown to models). All draft pending review; `reviews.json` empty; experimental-only. Registry errors 0, warnings 0.

## 3. Creative quality review (all 50, my judgement, not independent)
**36 suitable for approval, 14 need minor improvement, 0 need substantial improvement, 0 rejected.** The fourteen minor ones have specific fixable wording problems (ambiguous or stacked questions, over-recited terms, a scripted "Oh, brilliant", two mixed metaphors). The question-ending finding is confirmed: 26 of 50 end with a question, and another 19 end by telling the viewer to check or ask, so **90% close on one of two shapes** (against 5 of 20 original examples ending in a question). Within their groups the endings suit the teaching challenge (a felt judgement, a preference or a fit belongs to the viewer; a gap in the evidence should become a next step), so this is **a set-level repetition, not a defect in any one example**. It matters at retrieval time: 4 of 38 products received two question-ending examples. Proposed changes are separate and nothing was modified.

## 4. Before and after on the same 38 products (thresholds unchanged)
| | Original 20 | Expanded 70 |
|---|---|---|
| Products with a relevant example | 5 | 10 |
| Products with general guidance only | 33 | 25 |
| Products with no guidance | 0 | 0 |
| Examples selected / relevant / **wrong** | 5 / 5 / **0** | 21 / 11 / **10** |
| Relevant examples missed by the retrieval (apart from correct gates) | 25 | 32 (plus 5 correctly withheld) |
| Mean prompt tokens (estimate) | 3635 | 3722 (+87, worst +443) |
| Retrieval time per product | 0.126 ms | 0.429 ms |
| Source-word or benchmark leakage | none | none |

**The expanded library finds more relevant examples (5 to 11, products with one 5 to 10) but at unchanged thresholds half of what it selects is not relevant (10 of 21), where the original twenty selected nothing wrong.** More selected is not better selected. I do **not** claim an improvement. Not a single wrong pick comes from a classification error, a gate or leakage.

## 5. Wrong-selection analysis
Six of the ten are the variation-choice family: all five examples share the same techniques and signals, so any product that lists colours or sizes qualifies for all of them at a score of 7 to 8.5, far above the floor, and the retrieval cannot tell a clearance comparison from a grade choice from a pattern vote. Common words (stay, each, case, book, first) count as "challenge words" and add points. Three are cross-family. The thresholds were chosen on twenty examples; they separate twenty examples, not seventy with overlapping families. Exploratory variants (not adopted): requiring two real challenge words removes three wrong picks and finds two more relevant ones; a higher floor halves the wrong picks and nearly halves the relevant ones. See `COMPARISON_SUMMARY.md`.

## 6. Defects found and fixed (none changes a threshold or the research)
1. Ledger provenance wording ("Offer supplied by the customer:") was counted as challenge words; the retrieval now reads the product's own words.
2. Batch 003 selections were recorded as Batch 002 in the meta.
3. A tent example shown for a tent said "never reuse tent"; the product's own words are no longer on that list.
4. A cache keyed by example id could serve stale stems across registries.
The first as-built comparison is kept as `COMPARISON_20_VS_70_INITIAL.*`.

## 7. Remaining knowledge gaps
* **Library:** sensory examples are barred for food and health (a caffeine-free tea gets nothing); children's products are barred throughout, so toys and kids' goods rely on the general lesson; only one comic-reversal example; four examples for software with options; five offer examples against a wide range of offers; the ten minimal-information examples all end the same way.
* **Not a library gap but a gate:** sparse products without a destination, services without the customer's notes, and an offer standing in for a destination (existing behaviour).
* **Retrieval:** seven relevant examples are missed by the signal vocabulary or by one challenge word, not by missing knowledge.

## 8. Token impact
Mean +87 tokens per brief on the strategy and writer prompts (2.4%), worst case +443; the context budget (1,400) and the two-example limit hold, and calls are unchanged (mean 4.03, max 5). Retrieval takes under half a millisecond per product.

## 9. Recommended improvements (none applied)
1. **Retrieval, before any live use of the 70:** (a) take product challenge tags from the READ step so families are separated by what the product has; (b) stop-list ordinary words and require two real challenge words; (c) allow one example per challenge family per brief; (d) never offer two question-ending examples together; (e) decide whether an offer should satisfy a destination requirement. Each must be evaluated on data not used to choose it.
2. **Researcher:** the fourteen minor revisions and a less templated set of closings (sensory, variation, clothing and minimal information).
3. **Library:** food and health sensory, children's products and a second comic-reversal example if wanted.

## 10. Readiness
* **Independent offline evaluation: ready, with one decision.** The two arms, thresholds and files are frozen; the sealed set is untouched; the script runs both arms. Needed first: **example-level labels for the Batch 003 examples written blind** as a separate overlay, and your decision on whether to run on the unchanged selector or to reconsider it first (a run on a changed selector needs a new sealed set).
* **Live testing: not recommended with the 70 as the treatment yet.** The development comparison shows precision falling from 100% to about 52% at the same thresholds, and the live design's value depends on the examples being relevant. The approved live design used the original 20; until the selector question is settled, pin the live treatment to Batch 002 (the code default now includes Batch 003). The live experiment is not started and not approved here.
