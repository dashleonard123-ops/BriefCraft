# Verification of the reported coverage numbers

Offline. Recomputed from the code with `npx tsx evals/example-binding-investigation.ts`; raw figures in `COVERAGE_VERIFICATION.json` (a test pins them).

## The statement under test
"37 of 38 products receive guidance while two thin products receive nothing."

**It is wrong as written, in two ways.** The earlier text said 37 of 38 in one place and "two products get nothing" in another; both cannot be true, and the two products that get nothing are not both thin.

| Measured two ways | Example | General lesson | Nothing | Guidance |
|---|---|---|---|---|
| **Fixture signals** (the retrieval run on the declared product kind and the signals as the fixtures state them) | 5 | 32 | **1** (h08) | **37 of 38** |
| **Full pipeline** (the same capture-only engine run that produced configuration E: signals and product kind as the engine derives them) | 5 | 31 | **2** (p20, h08) | **36 of 38** |

The pipeline figure is the one that matters, because it is what a brief would get. **36 of 38 is the correct headline.** The 37 of 38 came from the fixture-signal run, whose declared kind and signals differ from what the engine computes.

## Who gets nothing, and why
| Product | What it is | Why it gets nothing |
|---|---|---|
| h08 "Nimbus" | two facts, "Handmade" and "Limited run" | The engine derives **no signals at all** for it (not even the "thin" signal, which needs fewer than two usable facts), so no universal technique applies. A product with almost nothing to say is exactly where "stop at what the evidence supports" would help, but the rule needs a signal and there is none. |
| p20 dog-walking service | a service with four facts | **The engine's product-kind guess says "physical".** The fixture declares it a service. With the engine's guess no universal technique has a signal, so no lesson. This is a **classification error that would also affect which techniques are offered**, not a thinness problem. |

The two genuinely **thin** products, **p27** (one constraint fact) and **p28** (the "thin" signal at full strength), **do** receive a general lesson (stop at the evidence ceiling). So "two thin products receive nothing" is false.

## Further checks on the other reported numbers (all hold)
* Current retrieval: 5 products receive an example, 8 examples, 4 relevant, 4 not (reproduced; the original retrieval is pinned to a snapshot, see below).
* Refined tier 1: 5 products, 5 examples, 4 fit and 1 weak, 0 wrong. Of the 24 products that have a clearly relevant example, **4** receive one.
* Tier 3 lessons: 32 given on fixture signals, 31 through the pipeline. 23 of 32 matched a lesson I judged applicable (72%).
* 9 of 38 products have nothing in the library to teach them; 24 have a clearly relevant example; 5 more have a weak one.

## What was not changed
No threshold, floor, rule or label was changed to improve these numbers. Fixing the two causes above would be a classification fix and a rule for a product with no signals, not a loosened threshold; both are listed as recommendations, **not applied**, because the first alters which research techniques are offered and should be its own reviewed change.

## Update: after the classification and no-signal fixes (this branch)
Both causes above were then fixed (see `KIND_AND_NO_SIGNAL_REPORT.md`): the dog-walking service is now classified as a service (a general classifier that scores evidence, replacing the single-word rule for the v2 engine), and a product with no recognised signal receives the one honesty lesson that needs no product fact. No threshold or floor was changed, and no example was added for any product.

| Measured through the full pipeline | Example | General lesson | Nothing | Guidance |
|---|---|---|---|---|
| Before the fixes | 5 | 31 | 2 (p20, h08) | **36 of 38** |
| After the fixes | 5 | 33 | 0 | **38 of 38** |

The five examples are the same five. Relevance of the examples is unchanged (4 fit, 1 weak, 0 wrong). 24 of the 33 lessons were judged applicable by my labels (73%); the two lessons that are new are the fallback "say only what the facts support" for h08 and a service lesson for p20. **"38 of 38" means every product receives guidance, not that every product receives an example: 33 of them receive a general lesson with no example and no product information.**
