# Retrieval guide • Engineering handover

## Single import authority

BC-BATCH-003.json contains 50 proposed examples. Treat its inline retrieval block as authoritative. The example-link projection is for auditing. Do not import the projection separately or place it where the old loader could discover it twice. No repository or production setting was changed.

Use the engineering package supplied with this task. The five additional signals thin, offer_terms, sizing, service_process and spec_dense supersede the earlier signal list. Treat a definition as a binding. Never infer a product signal from the demonstration we would like to film.

## Gate checks

Check kind, blocked risk classes and required customer inputs before selection. Take the union of every linked technique’s restrictions with the example’s notFor list. For customer_notes, require the relevant facts in those notes. 038 needs the original dated count. 040 needs the actual recurrence.

An offer or stated price must be supplied in the offer field for 051–055. The price signal alone is generic. A sparse product with no destination cannot retrieve the 041–050 examples as written. Use a general lesson or ask a question. Never generate a destination to improve coverage. For 061–065 confirm every variant, whether prices differ, and the available sample before applying the comparison.

## Ranking supplied by engineering

Score = 2 × min(2, shared techniques) + 1.5 × min(2, specific shared signals) + 1.5 × min(6, shared challenge stems) minus 1.5 for recent reuse. Only specific signals at strength two or higher count. Visual, observable_result, rich_facts, price, steps and instruction are generic.

Require a specific shared signal plus either a shared technique or at least two qualifying challenge words. Keep the tier-one minimum at 6. One technique, one specific signal and one word total 5. A second qualifying word raises this to 6.5 before recency. The floor was selected on development labels, so the original 38 cases cannot establish independent generalisation.

Tier two stays disabled. Offer at most two examples with different patterns. Keep the combined 1,400-token context limit and drop the weaker example first. With no eligible match use one permitted tier-three principle. The official spec says challenge tags are stored but inactive for selection. Never depend on them as a safety filter.

## Integration and evaluation

1. Check the complete file against bc-te-batch-003.schema.json and technique-ids.json. Run the official import command in an isolated engineering staging copy only. The supplied ZIP contains no runnable importer.

```text
npm run research:import-examples -- BC-BATCH-003.json --expect-batch-003
```

2. Check 50 draft examples and exactly 70 total only after successful staging. Confirm that draft material remains ineligible outside the review harness. Keep the private evaluation scripts and benchmark IDs outside every prompt, registry, embedding index and search corpus.

3. Preserve the current selector as a baseline. Compare old library versus expanded library with retrieval fixed, then compare selector changes with the library fixed. Hold model, prompt, budget and generation settings constant within a comparison. Rotate models in a separate paired study.

4. Report correct matches, misses despite suitable coverage, wrong picks, abstentions, general lessons and source-word leakage separately. Review at least one reason per rejection. Use independently labelled unseen products and the unchanged private evaluation set. Do not tune thresholds on the holdout.

5. Strip all example vocabulary, facts, prices and dialogue from output suggestions for other products. Test naturalness, fulfilment of the opening, customer proof, realistic filming and credible failure paths. Log the selected IDs and prompt size. No claim of retrieval or quality improvement precedes that test.

## Product classification is an upstream check

The 30 physical, nine software and 11 service labels are proposed bindings. Test what the product classifier actually emits on notes about a recurring visit, especially a walker with pet accessories in the description. Misclassifying a service as physical prevents the right example from qualifying. Report this separately from a library miss.
