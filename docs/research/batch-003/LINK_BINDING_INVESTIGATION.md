# Can explicit technique ids be added to the existing twenty examples without touching the research?

Offline. `npx tsx evals/example-binding-investigation.ts`; figures in `COVERAGE_VERIFICATION.json`.

## What exists
* The researcher's teaching file (`teaching/BC-BATCH-002.json`) is **unchanged and byte-identical** to what was delivered (checksum test). It carries no technique ids.
* A **separate binding file already exists** (`links/BC-BATCH-002.json`). It now records, for each of the twenty, its universal technique (`principleId`), its challenge tag, its product signals, its own words, and the technique ids with a field saying where they came from: **`techniqueSource: "engineering_inferred"`**. Every one of the current technique ids is my inference.
* **Replacement is supported without editing anything.** A later links file may carry `techniqueSource: "researcher_declared"` entries; for the same example id it **replaces** the inferred entry, while any other double link is an error (tested). So the researcher can supply ids for the first twenty in a separate file and the original research is never modified.

## What better technique ids would change (a ceiling, not a forecast)
To bound the benefit I replaced each example's technique ids with ids chosen **because** they were offered to the products I had labelled as fits. That is fitted to the labels, so it is an upper limit on what correct ids could achieve, not a prediction of what a researcher's ids would do.

| Retrieval (38 products, refined tier 1, floor 6) | Products with an example | Picks | Relevant | Wrong | Products with a fit that got one |
|---|---|---|---|---|---|
| Current inferred ids | 5 | 5 | 5 (4 fit, 1 weak) | 0 | 4 of 24 |
| Oracle ids | 9 | 9 | 7 (6 fit, 1 weak) | **2** | 6 of 24 |

**Reading.** Even ids fitted to the answers lift coverage only from 5 to 9 of 38 products and bring back two wrong picks. Explicit ids are necessary (otherwise the system guesses) but they are **not the main limit**. The rest is the product signals and the challenge words: eleven of the 29 relevant pairs match no declared signal at all. That is why Batch 003 examples declare their own `productSignals`, why four new signals were added for them (`offer_terms`, `sizing`, `service_process`, `spec_dense`), and why `challengeTags` are stored for a future product-tagging step.

## Recommendation
1. Ask the researcher for explicit ids for the first twenty, in a separate file in the format of `links/`, with `techniqueSource: researcher_declared`. Nothing else changes.
2. Do not treat the current inferred ids as research. They are labelled as engineering inference everywhere they appear.
