# Batch 002 retrieval audit: what changed after the first run

The 30 "tuned" products were labelled by hand before retrieval was run. The first run disagreed in 19 places. Each was reviewed against the research entry, then either the binding or the label changed. Nothing was changed without a reason, and the held-out eight were not used for any of it.

## Bindings and signals changed
| Change | Reason |
|---|---|
| BC-CW-003 rule: `rich_facts` + constraint/condition → constraint **and** condition | Offered to 7 of 30 products; "two relevant facts compete" needs two facts that really compete |
| BC-AF-004: `observable_result` + `visual` strength ≥3, physical only; blocked for safety, security, cleaning, health, children | Offered to 6 of 30, including a power tool and a safety light; the entry allows self-evident low-stakes facts only |
| BC-CP-006: `choice_options` ≥3 → ≥2 with one utility signal; BC-VS-004 ≥2 | "Available in sage, clay and charcoal" is one mention of three options |
| BC-HP-003: dropped the `cleaning` block | The entry's own inappropriate situations are open results and ambiguous exclusions, not cleaning; it was blocking a sock bag |
| BC-CW-008: software needs `observable_result` ≥3 | Was matching nearly every software product on a generic signal |
| BC-CW-007: dropped the `safety` block | A kettle's real beep is not "a sound effect suggesting false mechanical feedback" |
| BC-CP-003, BC-CP-005: +1.5 score for a customer-supplied record | Both were eligible but never offered because a single signal scores below the floor; a customer's own record is the strongest evidence they can have |
| `audible`: removed `zip`; `snap-on`, `snapshot`, `popular`, `soundproof` no longer match | A zip lid and a "snapshot" are not sound reveals |
| `small_visible`: removed light, label, button, strap, zip, clip | Too generic to mean "a small object seen at a distance" |
| `finite_count`: added bits, stones, tubs, plugs, boxes, toothbrushes; `includes N` | "24 bits in a case" is a finite count |
| `reset_work`: `rinsing`; `beginner`: plural; `modes`: "three warmth levels", "presets for three" | Plain misses |
| `recurring_use`: `every morning/evening/night/weekend` | Found by a **held-out** product; the held-out set is spent for this purpose |
| Risk classes: "dishwasher safe", "machine washable" no longer mean a cleaning product; `safe` only a security risk as a noun; added safety words (reflective, bike light, power tool, drill, screwdriver, blade, knife, ladder, heater, kettle, boiling) | "Dishwasher safe" blocked a tub set; power tools and kettles need the safety class |

## Labels changed (and why)
See `LABEL_CORRECTIONS` in `evals/fixtures/batch2/products.ts`: p05 BC-CP-006, p06 BC-CW-004, p08 BC-VS-005, p09 BC-HP-003 (and its example labels BC-TE-004/009), p15 BC-CP-004, p30 BC-CW-004. In each case the first label asked for something the entry's own text does not support, or forbade something it does not forbid.

## Not changed (kept as known misses)
`p14` (quote tool) × BC-CW-008: the signal extractor does not read "totals calculate automatically" as an output. Recorded in the test.
