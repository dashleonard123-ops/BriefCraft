# Batch 003: official import validation (Phase 1)

Offline. Branch `claude/research-batch-003`, created from the latest `claude/research-batch-002` commit (`52ba0fa`); the pre-Batch-003 baseline is preserved as that commit and as the local tag `baseline/pre-batch-003` (the tag push to the remote failed on a network disconnect; the batch-002 branch itself is the preserved baseline). No NVIDIA call, no Firecrawl credit, no deployment, no merge, no change to production defaults. Nothing was approved.

## 1. The official dry run
```text
npm run research:import-examples -- BC-BATCH-003.json --expect-batch-003
```
Run on a byte-identical copy of the delivered file (the delivered name carries an upload prefix) **before** anything was installed. Result: **`ok: true`, 50 examples, no errors, no plan problems, no warnings**: batch `BC-BATCH-003`; every rule below. Then installed with `--install` on the new branch only. The installed `teaching/BC-BATCH-003.json` is **byte-identical** to the delivered file (SHA-256 `92da5d24...e118711`, the hash the researcher's own validation note quotes). The four delivered files are preserved unchanged in `docs/research/batch-003/delivered/` with `SHA256SUMS`, and a test fails if any changes. The delivered ZIP was not supplied here and contains no importer; the repository's own importer was used.

## 2. Requirements checked
| Requirement | Result | How |
|---|---|---|
| 50 examples | 50 | importer |
| IDs BC-TE-021 to BC-TE-070, contiguous, each once | pass | importer plan check and an independent check |
| Challenge group counts 5, 5, 5, 5, 10, 5, 5, 5, 5 | 5, 5, 5, 5, 10, 5, 5, 5, 5 (beginner, break-up, sensory, service, minimal information, offer, sound, variation, clothing) | importer |
| Technique references | every id exists in the 37-entry library; 19 distinct entries named | registry |
| Retrieval metadata complete and closed | every example has a full `retrieval` block; no extra keys | schema (strict) |
| Product signals | all valid and each example has at least one specific signal; the five new signals `thin`, `offer_terms`, `sizing`, `service_process`, `spec_dense` are all used (10, 5, 5, 6, 5 times) | registry |
| Universal techniques | every example names one of the five (`evidence_stop` 19, `words_direct` 11, `reference_state` 11, `extend_scene` 5, `prediction_reveal` 4) | schema |
| Exclusion conditions | every example lists them; the importer's gates (kind, `notFor`, `needs`) are applied together with the blocked risk classes of every linked technique | registry; test |
| Evidence requirements | `requiredEvidence`, `evidenceLimitations`, `transferRestrictions`, `failedTestDirection` and `expectedPayoff` present on all 50 | independent check |
| Duplicate content | no six-word run shared with any other worked example, any knowledge entry's example text, the 15 creator handoffs, the voice teaching lines or the voice benchmarks; all 50 patterns, products and ids distinct | importer (six-word rule) |
| Benchmark contamination | none against the benchmark files and voice teaching lines in the repository. The private evaluation corpus was not queried and cannot be | importer |
| Review statuses | all 50 `draft_pending_human_review`; none approved; `reviews.json` still empty | registry |
| Forbidden brand names | none | importer |
| Numbers in the scripts | every figure in a weak or improved line appears in the example's own facts or evidence fields | independent check |

## 3. Cross-check of the supplied example-links file
The links file is an audit projection. **Result: 0 differences** between it and the embedded `retrieval` blocks for all 50 examples on pattern, technique ids, signals, own words and motivations. The embedded metadata is authoritative and is what the registry uses (each example's link is derived from it with `techniqueSource: researcher_declared`). The projection was **not** installed under `links/` (the loader would reject a double declaration anyway); it is kept only with the delivered files. Within each example the extra top-level fields (`primaryTechniqueId`, `challengeTags`, `requiredProductSignals`) agree with the embedded block, 50 of 50.

## 4. Gates the retrieval applies (from the embedded metadata)
| Gate | Examples |
|---|---|
| Needs a customer-supplied **offer** | 051, 052, 053, 054, 055 |
| Needs customer **notes** | 038, 040 |
| Needs a **destination** | 036, 037, 039, 040, 041, 042, 043, 044, 045, 046, 047, 048, 049, 050, 051, 052, 055 (17 of 50) |
| `notFor` risk classes declared | 35 of 50, plus the union of every linked technique's restrictions |
| Kind of product | physical 30, software 9, service 11 |

Following the retrieval guide: a sparse product with no destination cannot retrieve examples 041 to 050 as written; it receives a general lesson. Nothing generates a destination. **One thing to flag for engineering:** the existing engine counts a customer-supplied **offer** as a destination (`destinationFor`), so a product with an offer satisfies the "needs a destination" requirement. This was already the behaviour; it affects 036 to 055 and was not changed.
The customer-notes gate checks that the notes mention a delay or a recurrence; it **cannot** check that example 038's "original dated count" is actually there. That remains a human check.

## 5. The six formerly unlinked entries
| Entry | Examples now naming it |
|---|---|
| BC-CW-006 | 5 (026 to 030) |
| BC-CV-004 | 5 (051 to 055) |
| BC-AF-005 | 10 (031 to 035 and 066 to 070) |
| BC-CW-007 | 5 (056 to 060) |
| BC-CV-003 | 7 |
| BC-AF-004 | 1 (065 only; optional) |

## 6. Combined library after installation
37 research techniques; 70 worked teaching examples (20 + 50); 8 hook-payoff principles and 5 scenarios; 6 research categories; registry errors 0, warnings 0; every entry and example draft_pending_human_review. Experimental-only use is unchanged (production retrieval offers only approved entries, and none is approved).

## 7. What this validation cannot show
* The importer checks structure, references and originality against the repository's own corpora; it cannot establish global originality or that an example is good (see `CREATIVE_QUALITY_AUDIT.md`).
* The researcher's own validation note reports that their run of the official importer did not happen; ours did.
