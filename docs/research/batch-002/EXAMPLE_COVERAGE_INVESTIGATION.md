# Why 33 of 38 products got no worked example, and what can safely be done about it

Offline only. No live call, no Firecrawl, nothing approved, defaults unchanged, the live experiment not started. The full 38-row table is in `example-coverage-table.md`; the raw data in `example-coverage.json`; everything regenerates with `npx tsx evals/example-coverage.ts`.

**How to read the numbers.** The labels saying which example teaches which product's challenge, and which universal lessons could apply, are **my judgements, written before the tiered retrieval existed** (`evals/fixtures/batch2/example-labels.ts`). They are not independent. Where a threshold was chosen by looking at the results (it was, once), that is said. The held-out eight give only one example pick, so they cannot confirm anything on their own. Nothing here measures how a model writes.

## 1. What the current selector got wrong, including something I under-reported

Against the full labels the **current** selector gave 8 examples to 5 products: **4 were relevant and 4 were not** (precision 50%, not the "3 good, 0 bad" I reported earlier: that count only covered the examples I had pre-labelled, and five were unlabelled). The four that missed: a kettle was given the drill-weight example, a tub set was given the snack-box example, a smart-plug pack the recipe-box example, a colander the soap-level example. So the current selector is both **too narrow** (4 of 24 products that have a clearly relevant example received one) and **not accurate enough** (half its picks are wrong). Both come from the same cause below.

## 2. Missing knowledge versus overly restrictive retrieval

| Question | Answer (38 products, 20 examples) |
|---|---|
| Products for which the library contains a clearly relevant example (my labels) | **24 of 38** |
| Products with only a partially relevant one | 5 more (p05 duvet, p09 toy, p15 beginner app, p26 shirt, h04 crayons) |
| Products with **nothing** in the library that teaches their challenge | **9 of 38**: p18 repair booking, p19 tutoring, p20 dog walking, p25 candle, p27 pouch, p28 dashboard, h03 car wash, h06 tea, h08 "Nimbus" |
| Currently receiving a relevant example | 4 of 24 (**17%**) |
| Batch 002 entries with no linked example at all | 6 of 25 (BC-CW-006, CV-003, CV-004, AF-004, AF-005, CW-007) |

So: **9 products (24%) are a knowledge gap**: no retrieval rule can fix them, and forcing an example on them is exactly what must not happen. **20 of the 24 products that do have a relevant example are a retrieval problem.** The ceiling for safe coverage with the existing 20 is about 24–29 of 38 products if challenges could be identified perfectly, against 5 today.

Why the retrieval misses them, measured over the 63 (product, example) pairs I labelled relevant or partly relevant:

| Cause | Pairs |
|---|---|
| The link names techniques the product can never be offered | 27 (11 fit, 16 weak) |
| Below the relevance floor | 18 (9 fit, 9 weak) |
| A linked technique was eligible but not among the offered three | 6 |
| No link signal matches the product's facts (signal vocabulary or link too narrow) | 8 |
| Selected | 4 |

The largest cause is a data problem I created: **the researcher's 20 examples carry no technique ids** (confirmed: the entries' `exampleConceptIds` point at the creator handoffs, not at the examples), so the technique each example is linked to is *my inference*. Requiring a shared technique therefore rejects relevant examples for reasons that have nothing to do with the creative challenge. The product signals are the second cause: they are word-based and too coarse to tell *which* challenge a product has (a "washable" duvet and a sock bag both look like "reset work").

## 3. Three-tier retrieval: what was built and what it measured

Implemented in `src/engine/research/examples.ts` (`selectTiered`, `generalLessons`) and wired in as `intelligence.exampleTiers` (experimental, **off by default**; the existing `examples` option behaves exactly as measured before).

* **Tier 1, direct match (refined).** The example's own challenge words (from the researcher's feature chain and evidence, minus the example's product words) are compared with the product's facts, in addition to shared technique and specific signals. An example must have a specific signal **and** either a shared technique or two shared challenge words, and score ≥ 6.
* **Tier 2, cross-industry principle match** (opt-in, not recommended). The example's universal technique can be used by the product, and the product shares its challenge signals; lower floor (5).
* **Tier 3, general lesson.** Only when no example was chosen: the one universal technique the product can best use, in the researcher's own sentence with a one-line plain gloss, with **no example, product, line, number or id**. Five exist (place a visible reference and change one state; ask for a prediction then reveal the deciding detail; let the words point at the next inspection; stay in the scene until the next practical question is answered; stop at the last decision the evidence supports). They map to the researcher's own `appliedStorytellingTechnique` field, so nothing was invented; the plain-English gloss is engineering wording.

| Strategy (38 products) | With an example | With example or lesson | Examples given | Relevant (fit + weak) | Not relevant | Lessons given | Lesson judged applicable | Mean added tokens |
|---|---|---|---|---|---|---|---|---|
| Current (floor 4) | 5 | 5 | 8 | 4 | **4** | 0 | – | 0 |
| Tier 1 refined (floor 6) | 5 | 5 | 5 | **5** (4 fit, 1 weak) | **0** | 0 | – | ~24 |
| Tier 1 refined + tier 3 | 5 | **37** | 5 | 5 | 0 | 32 | 23 (72%) | ~59 |
| Tier 1 + tier 2 (floor 5) + tier 3 | 15 | 37 | 21 | 13 (62%) | **8** | 22 | 15 | ~119 |

Held-out eight only: refined tier 1 gave 1 example (relevant); tier 3 gave 6 lessons, 3 judged applicable (50%).

**Findings.**
1. **Tier 2 is not safe.** Signal-and-principle matching alone (no lexical confirmation) picked 6 examples for 6 products, **0 relevant** at every threshold tried. Adding lexical confirmation and a lower floor lifts coverage from 5 to 15 products but 8 of 21 picks are wrong (precision 62%, strict 43%). Forcing an example whenever any signal matches reached 32 products with 24 of 37 picks wrong and 5 given to products with nothing to teach. I do **not** recommend tier 2. It stays available behind an explicit switch so the claim can be re-tested when the data improves.
2. **Tier 1 can be made accurate, not much broader.** Requiring the challenge words to agree removed all four wrong picks without losing a right one. The floor (6) was chosen by looking at a grid on these labels, so the 100% is partly fitted; a point on the grid at floor 5 shows precision falling to about 62%. Coverage stays at 5 of 38 (13%).
3. **Tier 3 is the only tier that raises coverage safely**, 5 to 37 of 38, because it carries no example content. Its risk is a poorly chosen lesson, not leakage: 23 of 32 lessons (72%) matched a lesson I would have chosen. A wrong universal lesson is low-cost but not zero, and the writer's quality effect is untested. Coverage is **37 of 38 on the fixture signals and 36 of 38 through the full pipeline**; the products that get nothing are not both thin (see `docs/research/batch-003/COVERAGE_VERIFICATION.md`).
4. **Where the near misses are.** Of 29 relevant "fit" pairs: 4 selectable, 5 just under the floor (scores 5.0–5.5), 7 confirmed but weak (< 5), 2 with a signal only, **11 invisible** (no link signal matches). Widening the net to the 5 near misses also admits 9 wrong ones (the tier 2 band), so a lower floor does not help.
5. **Pipeline level** (configuration E, same capture-only provider): 5 examples across 5 products (4 fit, 1 weak), 31 products got one general lesson, 2 got nothing (p20, a service the pipeline classed as physical, and h08, which has no signals); mean prompt +21 tokens versus configuration D; calls unchanged (mean 4.03, max 5); no leakage.

## 4. Recommendation

1. **Adopt tier 1 (refined) + tier 3 for the live test; leave tier 2 off.** Offline it removes every wrong example and gives every product some usable teaching at about 59 tokens. It does not meaningfully broaden *examples*: only new knowledge or better challenge identification can.
2. **Fix the cause, not the floor.** Two changes would recover most of the 20 products that are currently missed, and both need something I cannot do alone: (a) ask the researcher to attach technique ids and a short list of challenge keywords to each worked example (removes the guessed links); (b) let the existing READ call return a few challenge tags from a fixed list of about 20 (the examples' challenge types), which would replace word-matching with the model's reading of the product. (b) can only be tested live, and would add output tokens but no call.
3. **Do not widen signals ad hoc.** Making the signals looser to catch the 11 invisible pairs would have the same over-selection problem Batch 002 bindings had at the start.

## 5. Worked examples worth commissioning

Ordered by how many products and entries each would unlock. They would need to come from the researcher in the existing `BC-TE` format (fictional products, evidence needed, transfer restrictions); I have not drafted any, and I would not write the research myself.

| Priority | Challenge to teach | Why (products now empty or weak) | Entries it would serve |
|---|---|---|---|
| 1 | A **first attempt by a beginner**, shown without implying success (tent, rope, language app) | no example teaches the beginner challenge of p07, p10 or p15; CP-004 has none | BC-CP-004, CW-005 |
| 1 | A **short aside** that interrupts a run of specifications (presets, modes) | 6 products eligible for BC-CW-006, which has no example | BC-CW-006 |
| 1 | **Describing a sensory product without a claim** (scent, taste, texture) | p25, h06 empty; nothing teaches the subjective case | BC-AF-005, CW-005 |
| 1 | **Showing that a service happened** (a route photo, a technician arriving) with limits stated | p18, p19, p20 empty; no example is about a service | service evidence, BC-CP-003 |
| 1 | **Stopping at the evidence ceiling for thin information** (two examples) | only 2 of 20 teach this technique, and thin or low-information briefs (p27, p28, h08) are the commonest unmet case | BC-CV-005 and tier 3 |
| 2 | **Offer terms** kept apart from value | h03 empty; BC-CV-004 has none | BC-CV-004, CV-003 |
| 2 | An **audible reveal** with a real recorded sound | BC-CW-007 has none | BC-CW-007 |
| 2 | **Options chosen after utility** (colour, size, finish) | the options challenge of p01, p05 and p26 is covered only by TE-008 (a partial fit) | BC-CP-006, VS-004 |
| 2 | **Fit and sizing** for clothing and wearables (a measurement versus a feel) | p26 only weak; p24 only through the clip-fit example | BC-AF-005 |
| 2 | A **family or children's product handled by an adult** without a safety or developmental claim | p09, h04 weak (blocked categories need an example that shows how) | – |
| 3 | A **comic reversal** on a low-stakes fact | BC-AF-004 has none; only worth it if the entry is approved | BC-AF-004 |

Also balance the universal techniques: only 3 examples teach "extend the scene" and 2 teach "stop at the evidence", against 6 for "place a visible reference", and tier 3 leans on exactly the thinly covered ones.

## 6. What is and is not established

Established offline: the current selector's gating is the dominant limit; 9 products have a knowledge gap that no retrieval can fix; signal-only cross-industry matching is unsafe; a challenge-word confirmation makes tier 1 accurate on these 38; general lessons can be given to nearly every product without carrying any example content. Not established: that any example or lesson helps a model write better, that the floors generalise beyond products I labelled myself, or that the 72% lesson agreement reflects what an independent reader would choose. The live test would need to judge examples, lessons and neither as separate arms to say.

> **Later correction.** The two products that received nothing (p20 and h08) have since been fixed; see `docs/research/batch-003/KIND_AND_NO_SIGNAL_REPORT.md`. Every development product now receives guidance, 5 an example and 33 a general lesson.
