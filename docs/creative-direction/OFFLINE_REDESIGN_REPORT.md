# Offline redesign report: research bindings, consumer motivation, concept diversity, hook evaluation, checker corrections

Branch `claude/bindings-and-direction` (from `claude/research-library`). Nothing was deployed or merged. **No live call was made and no credit was spent.** The default engine is unchanged: every new behaviour is behind an option, and the existing suites pass.

## 0. What to know first

- **Nothing is approved.** All 12 research entries are still `draft_pending_human_review`; `reviews.json` is empty. Production research offers approved entries only, so it currently offers nothing. Pending entries are reachable only through `research: { experimental: true }` (or `BRIEFCRAFT_RESEARCH=experimental`), and such a brief carries a warning.
- The new direction behaviour is **opt-in**: `generateBriefV2(..., { direction: true })` or `BRIEFCRAFT_DIRECTION=on` for the app.
- Nothing here has met a real model. Prompts and validators are tested with replayed and hand-written replies only. How a real model responds to the longer strategy prompt, and whether it can satisfy the diversity rules in one retry, is unmeasured.

## 1. Binding review (full table: `docs/research/batch-001/BINDING_REVIEW.md`)

Run on **29 invented products in 28 categories** (physical, software, service; five health or children's; two cleaning), with signals computed by the real ledger, derivation and signal code. 38 retrieval tests (positive and negative) plus 23 library tests pass.

| Question | Before | After |
|---|---|---|
| Offered without enough product information | two techniques eligible for 27 of 27 products; three more for 17 to 20 | every non-closing technique needs a signal from the product's own facts; weak matches (below a score floor) leave a slot empty. 7 of 29 products now get no technique (thin or risky) |
| Offered too often | one technique in the offered three for 20 of 27 products (74%) | highest is 10 of 29 (34%); bound 40% |
| Rarely offered | five techniques eligible for 0 to 2 products because the signals could not see colours, fonts, widths or "use 2 to 3 drops" | two signals added (`choice_options`, `instruction`); choice technique 1 → 11 products, outcome-first and occasions stay rare by design |
| Wrong cross-industry applications | the research's examples (a cleaned surface as proof, a promised fit, an outcome with no baseline) would be copied unchecked | blocked by product risk class where the entry itself says so; every binding carries BriefCraft guardrails shown to the model; cross-industry examples never go to the model |
| Contribution to diversity | 17 distinct offers in 27 products, dominated by three cards | 19 distinct offers in 29; no offer repeats a story shape; **only 27% of offered techniques add a shape no existing angle covers**; an overlapping technique ranks lower when its angle is already on offer |

Suggested approval status (my recommendation, not a decision): **approve** CP-001, CP-002, AF-001, HP-001 (restricted), CW-001, VS-001, VS-002, CV-001, CV-002; **keep pending** AF-002 (unresolved file match), HP-002 (baseline handling needs a human check), CW-002 (its required evidence, actual customer language, is not captured by any input; also never offered because CP-002 shares its shape).

## 2. Consumer motivation selection (`src/engine/direction/motivation.ts`, `motivations.json`)

- **Fifteen motivations**, one per item on your list, as *data*: each has a family, a viewer-moment question, the facts that can pay it off (any one of several alternatives, a stated-word lexicon, product kind, audience wording), whether it can be an **open experiment**, the risk classes that block it, what it may say and what it must never extend to. Every moment seed is a question; a test enforces that, so the library cannot state a fact about a person.
- **Selection is by payoff, not by the viewer.** A motivation is offered only when the facts can honestly resolve it, or when it can be an open experiment. Examples: saving money needs a price plus a derived or quantity figure (offered for laundry, not for a lure); saving time needs stated steps or directions, or software with a visible task, and is offered as an open time test with no time claim; enjoyment is offered for a stated scent; identity needs the customer's audience wording; health and children's products never get comfort, identity, enjoyment, saving-time or frustration-avoidance; problem solving is blocked wherever it would be a result claim.
- **The menu** is at most eight, at most two per family, ordered by how strongly the facts back each; a thin product honestly gets fewer (a cleaning service gets none and falls back to the existing engine behaviour).
- The strategy prompt now shows the menu *before* the angles, with the three taxonomies (12 story shapes, 8 opening families, 6 payoff types, each in plain words), and asks each concept to declare `motivation_id`, `viewer_moment`, `story_shape`, `opening_family` and `payoff_type`.

## 3. Concept diversity validation (`diversity.ts`, hooked into concept validation)

Hard rules, checked in code, each returning a message that goes back to the model as the retry reason (the retry already existed; no call was added):
1. every concept declares valid axis values and a motivation from the menu;
2. the viewer moment is a question or hypothetical, not a statement about what has happened to the viewer ("people who always overpour", "we all hate measuring" are rejected);
3. any two concepts come from **different motivation families**;
4. any two concepts differ in **at least two of** story shape, opening family and payoff type (so three wordings of one idea fail);
5. **at most one concept is arithmetic-led**;
6. a sum is a payoff only for the money, curiosity, simplicity or purchase motivations;
7. if the menu holds a feeling- or knowledge-led motivation, three all-rational concepts are rejected.

Recommendation: the model's choice counts one point, but an arithmetic-led concept loses one and concepts with a human moment, a surprising detail or an enabled decision gain; the score is recorded per concept in `meta.v2.direction` and the brief says whether the model or the code chose. On a replay where the model recommends the arithmetic concept, the engine chose the curiosity concept and said so.

## 4. Hook evaluation (`direction/hooks.ts`)

The 4 S's stay as **eligibility**, not ranking. What stays hard: at most ten words, spoken (not a title), no stage direction, link, domain or "visit"/"click", no stock phrase, no invented history, proof, urgency or result, and every number must be supported (a calculated figure counts as supported). What was relaxed because it rejected natural openings:

| Gate | Before | Now |
|---|---|---|
| Subject | must name the product | the product, the situation, the thing being checked, or the product on screen can orient the viewer |
| Stakes | a word list of problems, or a task question | any question, challenge, contrast, unexpected detail or honest uncertainty, or direct address |
| Simple | grade ≤ 6 | grade ≤ 8; units and number words exempt |
| Super clear | one idea, ≤ 8 words | one sentence of ≤ 10 words or two of ≤ 7; at most one separator |
| Title test | "I'm smelling a laundry liquid for you." read as a title | first-person present speech is speech |

Measured (offline, 25 hooks): of my **15 hand-written hooks the previous gate accepted 6; the new gate accepts 13** (it still rejects "First sniff. No script." and "Ten dollars. Thirty washes. Do the sum."). Of the pilot's **10 model-written hooks** the previous gate accepted 3 and the new one 5; flat statements such as "The listing says never more than 35 millilitres per load" and "I did the maths on this laundry liquid" are still rejected for having no stake. Ranking no longer rewards a numeral or the brand name; it adds viewer-moment fit and motivation fit; the alternates are chosen from different hook families (question, challenge, contrast, direct address, unexpected detail, uncertain creator). In direction mode the strategy step writes three hooks per concept (tagged), so hook diversity exists across concepts as well as within one.

## 5. Remaining claim-checker corrections (`v2/numbers.ts`, `semantics.ts`, `checks.ts`, `creative.ts`, `pipeline.ts`, `read.ts`)

Applied to the v2 engine (the v1 engine is untouched). Nine regression tests in `evals/v2-checker-fixes.test.ts`, each with a case that must still be blocked:

| Defect | Correction | Still blocked |
|---|---|---|
| "Ten fifty" read as 50 | adjacent number groups read as 1050 when the facts contain it (or neither part alone) | "fifteen fifty" → 1550, flagged with that number |
| "One thousand fifty" flagged | thousand/hundred groups folded | a wrong bottle size |
| "Thirty-three cents" not matching 0.33 AUD | cents read as hundredths of a dollar; calculated figures count as supported | "thirty-four cents" |
| "…if every load uses the maximum" flagged | a stated maximum used as the condition of a calculation is not a result claim | "works for every load", "every load comes out clean", "fine for every wash", and an absolute hidden inside a qualification |
| Price sum credited as the size-and-dose sum | a calculated figure counts as shown only by its own operands, or its result beside one | the real sum without its condition |
| Creator observation slot silently overwritten | the slot stays empty, the writer is asked once to leave it empty (the existing retry), and anything written is set aside, recorded and flagged | the text is never shown as dialogue |
| Fragment test fired on commands, sums, label lines | imperatives, "equals/divided by" and short label lines read out after a reading lead-in are sentences | "Bottle. Jug. Done.", a bare "Weighted for long casts." |
| `story` written as "hook: …" failed the schema | the beat name is kept and the normalisation is noted | |

## 6. Verification

All green after the work: typecheck; `test:brief` 97; `library:check` 24; `test:app` 13; `test:foundations` 27; `test:v2` 102 pass, 8 todo (93 existing, 9 new); `test:research` 61 (23 library, 38 retrieval); `test:direction` 19. `npm run test:all` runs them in order; `npm run research:check` and `npm run research:audit` check the library and print the retrieval metrics. The live-replay tests (the five preserved live generations) still pass unchanged. Research source files are byte-identical (`SHA256SUMS`).

Expectations corrected after inspection (reasons in the binding review): three fixture expectations (cold brew, pet feeder, bike light) and the live-replay fragment test, which taught me that the "label line" exemption had to be limited to lines that follow a reading lead-in.

## 7. Not done, risks, uncertainties

- **No real-model evidence.** The strategy prompt grows (estimate +600 to 900 input tokens in direction mode, plus three hooks per concept); a real model may fail the diversity rules after one retry. The engine then proceeds with a warning, as it does today for any unresolved concept check.
- **The motivation payoffs are my judgement.** The 15 entries and their fact rules were written by me; a person should review them like the bindings.
- **Hook relaxation can admit weaker hooks** (for example a hook about nothing in particular, when the product is on screen); the ranking is the control, and the test set is small (25 hooks, one product).
- **`productKind` misreads a meal-box subscription as software**; the signal extractor does not know "lumens". Both are noted, not fixed.
- **Diversity depends on the facts.** A product with few facts honestly gets one or two concepts. That is intended, but it means the three-way diversity promise holds only for richer products.
- **Concept recommendation by code is new behaviour** and should be reviewed before anyone relies on it.
- Items still open from the audit: the writer-side changes (the three voices rule, varied attribution), story-shape slot grammars, editor criteria for motivation and native feel, lesson-library rebalancing, and the "choose a direction" product feature.
