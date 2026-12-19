# The sealed offline evaluation set

`evals/fixtures/batch2/sealed-products.json`: **24 invented products** (checksum in `SEALED.sha256`) for judging worked-example retrieval after Batch 003 is installed.

**It is independent.** It was written after the retrieval thresholds were fixed, **no retrieval, scoring or comparison has been run on it**, and nothing may be tuned against it. The recorded run log (`sealed-runs.json`) is empty; the test suite fails if the file is edited or if a run is logged without being deliberate. Nothing in the repository except the guarded script reads it.

**What is in it.**
| Group | Products | What they test |
|---|---|---|
| beginner | s01, s02 | beginner_first_attempt (one with a safety class, to be excluded) |
| specification-heavy | s03, s04 | break_up_specifications (a camera, a software monitor) |
| sensory | s05, s06 | sensory_description (a food, a soap) |
| service | s07, s08 | service_demonstration |
| minimal information | s09, s10, s11 | minimal_information (one to three facts) |
| offer and pricing | s12, s13 | offer_and_pricing (customer-supplied offers, destinations) |
| sound | s14, s15 | sound_demonstration |
| variations | s16, s17 | variation_choice |
| fit and sizing | s18, s19 | clothing_fit_sizing |
| existing challenges | s20 to s24 | products the first twenty **should** teach, to detect regressions and false picks |

**Labels** (mine, written before any run): per product, the challenge tags a person says it genuinely has; which of the existing twenty examples teach it (`fits20`), which only partly (`weak20`), and the universal techniques that could apply. For the new groups the labels say which **challenge** the product has; which of the fifty new examples fits is judged when they exist, by someone who has not seen the retrieval's choices.

**How to use it (once).** After Batch 003 is installed: `npm run eval:sealed -- --run "<reason>"`. It runs the treatment retrieval and the original retrieval, records the run in the log, and prints for each product what was chosen and whether it is labelled relevant. The measures to read: share of products with an example; share of chosen examples labelled relevant (target: no wrong pick on the existing-challenge products, no example at all for products whose challenge no example teaches); share of products with only a general lesson. **Do not change a threshold in response; if the result is poor, the answer is new knowledge or better signals, then a new sealed set.** A used set is spent.

**What this set cannot do.** It cannot show that an example or lesson helps a model write better. It measures retrieval only.
