# 38 development products: original 20 versus expanded 70 worked examples

Offline. Same 38 products, same engine, same settings, same thresholds (tier 1 floor 6, tier 2 disabled), same treatment, same classifier, same capture-only provider; **only the worked-example library differs**. Per-product results are in `COMPARISON_20_VS_70.md`; the raw data in `COMPARISON_20_VS_70.json`. Regenerate with `npm run batch003:compare`. The sealed set is neither read nor run.

**Labels.** Which examples are relevant to which product are my judgements, written and committed before the Batch 003 retrieval was first run (`example-labels-b3.ts`, the commit before the first comparison). They are strict: an example is relevant only if it teaches a challenge the product really has. They are not independent of me.

## 1. Headline

| Measure (38 products) | A: original 20 | B: expanded 70 |
|---|---|---|
| Products receiving **any** worked example | 5 | 13 |
| Products receiving a **relevant** worked example | 5 | 10 |
| Products receiving general guidance only (a lesson, no example) | 33 | 25 |
| Products receiving no guidance | 0 | 0 |
| Examples selected | 5 | 21 |
| of which labelled relevant | 5 | 11 |
| of which **not** labelled relevant (wrong selections) | **0** | **10** |
| Strict precision of the examples chosen | 100% | 52% |
| Products that have a labelled fit in the library | 24 | 34 |
| ... that received one of their fits | 4 | 8 |
| Relevant examples missed despite being in the library | 25 | 37 |
| ... missed legitimately (the product lacks a destination, an offer, the customer's notes, or is the wrong kind) | 0 | 5 |
| ... missed by the retrieval | 25 | 32 |
| Distinct examples used | 5 | 18 |
| Most repeated example | 007x1 | 065x3 (and 021x2) |
| Research techniques selected | identical in both arms: **true** | |
| Mean strategy + writer prompt tokens (estimate) | 3635 | 3722 (mean +87, worst case +443) |
| Retrieval time per product (selection step only) | 0.126 ms | 0.429 ms |
| Calls (maximum) | 5 | 5 |
| Product-specific contamination (source brands, handoff, benchmark or unselected-example text in a prompt) | none | none |

## 2. Relevant coverage is not the same as more examples
* The expanded library **doubles the products that receive a relevant example (5 to 10) and the relevant examples (5 to 11)**, which is real: the new examples did find the products they teach (tent, repair booking, linen shirt, mobile detailing, among others).
* It also adds **10 examples that are not relevant**, where the original twenty added none. Of 21 examples chosen, 11 are relevant: strict precision falls from 100% to about 52% **at unchanged thresholds**. More examples selected is therefore not an improvement in itself; the gain in relevant coverage comes with a loss in accuracy that matters more, because a wrong example is shown to a writer as teaching.
* Measured leniently (the example belongs to the same challenge group as one I labelled relevant for that product), 18 of the 21 examples chosen are in the right *family*; the errors are mostly the wrong example within the right family (a tub set given the apron pattern vote), plus three outright cross-family picks. That is a different failure from "wrong product", and a different remedy.
* No product loses guidance. Every product still receives an example or a general lesson (25 receive the lesson only), so the general-lesson tier continues to carry the coverage.

## 3. Wrong selections (all 10, with the score decomposition)

| Product | Name | Example | Group | Score | Shared techniques | Specific signals | Challenge words matched |
|---|---|---|---|---|---|---|---|
| p01 | Tilly self-draining herb planter | BC-TE-065 | variation choice | 8.5 | VS-004+CP-006 | choice_options | availabl, stay |
| p01 | Tilly self-draining herb planter | BC-TE-062 | variation choice | 7 | CP-006+CP-001 | choice_options | stay |
| p02 | Stackwell stacking pantry tubs | BC-TE-065 | variation choice | 8.5 | VS-004+CP-006 | choice_options | storag, each |
| p02 | Stackwell stacking pantry tubs | BC-TE-064 | variation choice | 7 | CP-006+CP-001 | choice_options | each |
| p21 | Torq 12V cordless screwdriver set | BC-TE-027 | break up specifications | 8.5 | CW-006+CW-008 | modes | case, charg |
| p26 | Everhem linen shirt | BC-TE-061 | variation choice | 7 | CP-006+VS-002 | choice_options | availabl |
| p30 | Coilmate 15m hose reel | BC-TE-058 | sound demonstration | 6.5 | VS-006 | moving_path | guid, move |
| h01 | Sieveo fold-flat colander | BC-TE-065 | variation choice | 8.5 | VS-004+CP-006 | choice_options | availabl, stay |
| h03 | Rollup mobile car wash | BC-TE-036 | service demonstration | 6 | - | service_process | book, first, servic |
| h07 | Slidecart three-tier rolling cart | BC-TE-028 | break up specifications | 6 | - | spec_dense, capacity | stay, each |

**What they have in common.**
1. **Six of the ten are the variation-choice examples** (061, 062, 064, 065). All five share the same techniques (BC-CP-006, BC-VS-004, BC-VS-002, BC-CP-001) and the same signals (`choice_options`, `variants`). Any product that lists colours or sizes and is offered those techniques qualifies for all five on technique and signal alone, scoring 7 to 8.5, well above the floor. Only the two-per-brief limit and the same-pattern rule limit it. The floor cannot separate them, because they are all equally "relevant" to a colour choice in the way the retrieval can measure.
2. **Generic challenge words inflate the score.** The matched words (stay, each, availabl, case, charg, guid, move, book, first, servic) are ordinary words, not the challenge. Two of them add 3 points.
3. **A shared technique plus one specific signal is enough for the variation and break-up families** (a product with modes and two offered writing techniques qualifies for the headphone example), and two of the ten reach exactly 6 with **no shared technique at all**, on one specific signal plus two ordinary words.
4. **Three wrong picks are cross-family** (p30 gets a sound example for a hose reel because both involve a moving part and the word "reel"; h03 gets a different service's boundary example; h07 gets a battery spec example for a cart).

## 4. Missed relevant examples
| Reason | Original 20 | Expanded 70 |
|---|---|---|
| Below the relevance floor (usually by one challenge word: 5.0 against 6) | 12 | 15 |
| No specific product signal in common (signal vocabulary or link too narrow) | 11 | 13 |
| Neither a shared technique nor two challenge words | 2 | 3 |
| **Withheld correctly:** the example needs a destination the product lacks | 0 | 3 |
| **Withheld correctly:** it needs customer notes (a dated count, a recurrence) | 0 | 1 |
| **Withheld correctly:** the example is for a different kind of product | 0 | 1 |
| Example limit reached (two already chosen) | 0 | 1 |

Of the 16 relevant (fit) pairings between a dev product and a Batch 003 example, **4 were retrieved** (tent 021, repair booking 038, linen shirt 070, mobile detailing 052), **5 were correctly withheld** (a tutoring service, a dashboard and a handmade item with no destination; a dog-walking service with no customer notes; and a software-only example for a physical kettle) and **7 were missed by the retrieval**: three by the floor (the candle's two sensory examples, each one challenge word short at 5.0 against 6, and the pantry tubs' lid-clearance example, well below at 3.5), two by the signal vocabulary (a duvet's warmth levels do not register as the options the example declares; a screwdriver's facts register neither `spec_dense` nor `capacity`, the signals the battery example declares), one because neither a technique nor two challenge words matched (a beginner Spanish app: the beginner technique is not offered to software without steps), and one by the two-example limit. **A library miss, a classification miss and a gate are different things:** none of these is a classification miss (every kind was right, including the pet-visit service), and none is a library gap: the library holds a relevant example for each.

## 5. Distribution across creative challenges (examples chosen)
Expanded library, 21 examples: variation choice 6, beginner first attempt 3, service demonstration 2, break-up of specifications 2, and one each of clothing fit, sound demonstration, offer and pricing, plus the five original patterns. **Nothing was chosen for sensory description or minimal information**, and the one sound example was chosen wrongly. The ten minimal-information examples need a destination, which the dev products mostly lack (and a sparse product cannot retrieve them as written, by design); the two sensory examples I labelled for the candle sit one challenge word below the floor. Offer examples were chosen for one product only (the mobile car wash).

## 6. Repeated selection
18 distinct examples across 21 selections. BC-TE-065 (the apron) is chosen for three products, none of which it teaches; BC-TE-021 for two (a tent and a skipping rope, both beginners).

## 7. Two questions at once
4 of 38 products received **two examples that both end with a question** (p01, p02, p10, p26). For the original 20, only 5 of 20 end with a question.

## 8. Integration defects found and fixed during the comparison (none changes a threshold)
The first as-built comparison (23 examples, 12 wrong) exposed three defects, kept in `COMPARISON_20_VS_70_INITIAL.*`:
1. **Provenance wording became "challenge words".** A customer's offer is stored in the ledger as "Offer supplied by the customer: ...", and the words "offer" and "customer" matched the offer examples, putting two offer examples on a meal-kit product by wording alone. The retrieval now reads the product's own words (the quotes), not the ledger's labels. (It removed 2 wrong picks.)
2. **A Batch 003 example was recorded in the selection meta as Batch 002.** Fixed.
3. **The "never copy" line could forbid the product's own word** (a tent example shown for a tent said "never reuse tent"). Words the product itself uses are now omitted from the line.
Also: an offer counts as a destination in the engine (`destinationFor` includes it), so an example that "needs a destination" is eligible for any product with an offer. That is existing behaviour and it matters for 036 to 055; flagged for engineering, not changed.

## 9. Exploratory: what selector changes would do with the library fixed (NOT adopted)
Evaluated on the same development labels the floor was originally chosen on, so they cannot show generalisation and are not recommendations to adopt as they stand.

| Variant | Products with an example | with a relevant one | Examples | Relevant | Wrong | Precision |
|---|---|---|---|---|---|---|
| V0 as built (floor 6) | 13 | 10 | 21 | 11 | 10 | 52% |
| V1 require 2 challenge words | 13 | 11 | 20 | 13 | 7 | 65% |
| V2 floor 7.5 | 9 | 6 | 10 | 6 | 4 | 60% |
| V3 two words and floor 7 | 9 | 6 | 10 | 6 | 4 | 60% |
| V4 at most one example per challenge group | 13 | 10 | 18 | 10 | 8 | 56% |

Requiring two real challenge words removes three wrong picks and, because the freed places go to better candidates, finds two more relevant ones in this set; a higher floor halves the wrong picks but also nearly halves the relevant ones; a one-per-group cap barely helps. None is applied. The most useful change is probably to feed the retrieval a **product challenge tag** (from the READ step) so that families such as variation choice are separated by what the product actually has; that needs live testing.
