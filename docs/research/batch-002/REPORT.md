# Research Batch 002 integration: offline report

Branch `claude/research-batch-002`, built from `claude/voice-and-creative-editor`. **Nothing here is live.** No NVIDIA call, no Firecrawl credit, no deployment, no merge, no change to production defaults, pricing, billing or authentication. Every Batch 002 entry, worked example and rule is `draft_pending_human_review`; no review file approves anything.

**What the evidence below can and cannot show.** All numbers are from offline code and mocked replies. They show what the code selects, what each prompt carries and what the checks catch. They do **not** show that a model writes better, more naturally or more persuasively with this material. That needs the live experiment in `LIVE_EXPERIMENT_PLAN.md`, which has not been run.

## 1. Integration summary

| Phase | What was done |
|---|---|
| Import | The eight delivered files are copied byte-for-byte to `docs/research/batch-002/` with `SHA256SUMS`. Knowledge, teaching examples and hook-payoff JSON are stored unchanged under `src/engine/research/` and read by the existing registry. Batch 001 is untouched (checksum test). |
| Bindings | All 25 entries bound by code (`bindings/BC-BATCH-002.json`); full table in `BINDING_REVIEW.md`. |
| Worked examples | 20 examples linked by creative challenge (`links/BC-BATCH-002.json`); selector in `src/engine/research/examples.ts`. |
| Dialogue | Compact principles + 9 entrances as data; eight pattern checks with context exceptions (`src/engine/intelligence/dialogue.ts`). |
| Hook to payoff | Promise record, eight deterministic/heuristic payoff checks mapped to BC-HR-001..008, classifier for the five BC-HX scenarios (`payoff.ts`). |
| Feature to benefit | Six-step chain with a validator that rejects asserted benefits (`translate.ts`). |
| Selection | One integrator with a context budget and a full record of considered / selected / declined (`select.ts`). |
| Switch | `V2Options.intelligence` (needs the `research` option) and `BRIEFCRAFT_INTELLIGENCE=experimental`. Off by default; with it off the prompts are byte-identical to before (test X1). |

The strategy step still reads one call, the writer one, the editor one, plus READ: **four calls in the standard case and a hard cap of six** (measured: mean 4.03, max 5 in all four configurations; the 5th is the existing hook-fix path).

## 2. Library inventory

| | Batch 001 | Batch 002 | Total |
|---|---|---|---|
| Knowledge entries | 12 | 25 (BC-CP-003..006, AF-003..006, HP-003..006, CW-003..008, VS-003..006, CV-003..005) | 37 |
| Sources | 15 | 20 (S06–S15 and their video variants; all 10 video sources keep `servedEditMatchUnresolved`) | 35 |
| Cross-industry applications | 36 | 75 (three per entry) | 111 |
| Worked teaching examples | 0 | 20 (BC-TE-001..020) | 20 |
| Hook-payoff rules / scenarios | 0 | 8 / 5 | 8 / 5 |
| Creator handoffs (never shown to models) | 5 | 10 (BC-UGC-006..015, parsed from Scripts.pdf) | 15 |
| Dialogue guide | 0 | 1 (stored; compact principles extracted, not inserted whole) | 1 |
| Review status | all pending | all pending | **37 pending, 0 approved** |

Alongside them, unchanged: eight V2 lesson cards, 15 draft consumer motivations, 8 draft writing voices, 18 voice teaching pairs (12 manual, 6 real model-line pairs), the manual benchmarks.
Evidence: 24 of 25 new entries are grade D at best and worst (a single ad each, no isolated effect); BC-AF-004 is C. Confidence is `low` for every entry. Validation: zero registry errors, zero warnings (`npm run research:check`).

## 3. Binding review

The complete 25-row table is in `BINDING_REVIEW.md` (generated from the live registry by `npx tsx evals/research-binding-table.ts`). Designed roles: **12 techniques** (concept level), **10 craft aids** (writer and filming; no concept slot; at most 2), **3 closing steps** (at most 1). Customer-supplied-evidence entries are gated on customer notes or a supplied offer/destination, never on page text: BC-CP-003 (`delay_record`), BC-CP-005 (`recurring_use`), BC-CV-004 (offer), BC-CV-003 and BC-CV-005 (destination).

Over- and under-selection testing used 38 invented products in eight groups (physical, digital, service, technical, household, subjective, limited-information, demonstration), none in an earlier fixture:

| Set | Products | "Should be eligible" | Found | "Must not be eligible" | Violations |
|---|---|---|---|---|---|
| Tuned (used once to adjust bindings) | 30 | 28 | 27 | 85 | 0 |
| Held out (labelled before the first run, not used to change a binding) | 8 | 5 | 5 | 28 | 0 |

The one recorded miss is BC-CW-008 on `p14` (the quote tool): the signal extractor does not read "totals calculate automatically" as an observable output. It is a known recall gap, asserted in the test so it cannot silently change.

**What was changed after the first run, and why** (`docs/research/batch-002/audit.md` has the complete list): the first run over-offered BC-CW-003 (7 of 30) and BC-AF-004 (6 of 30), so both rules were tightened; `audible`, `small_visible` and `finite_count` were matching too loosely (a zip is not a sound; a light is not a small detail) and were narrowed; the cleaning risk class treated "dishwasher safe" as a cleaning product and the security class treated "safe" as a safe, both corrected; BC-CP-006, BC-VS-004 and BC-CW-008 were too strict and were relaxed one step; six human labels were corrected after review, each with a written reason (`LABEL_CORRECTIONS`).

Honest limits: the 30 tuned products cannot show generalisation; the eight held-out ones can, but eight is small. One held-out product exposed a real gap (`every morning` was not read as recurring use). It was fixed afterwards, so the held-out set is now spent for that purpose. After the final bindings, 10 of 38 products receive no Batch 002 offer (the thin, limited-information, subjective and children's products among them), which is intended. The largest share any new entry reached was BC-CW-008 at 7 of 38 (18%), as a writing aid. **Three entries (BC-CW-004, BC-HP-004, BC-HP-005) were never eligible for any of the 38 products.** A test proves each is reachable from its own rule, so this is a gap in the product set, not a dead binding; the set needs products with a real step sequence, a recurring behaviour and a small detail visible in a wide shot.

## 4. Teaching-example retrieval

* **Selected by challenge, not industry.** Industry is not an input. A worked example is a candidate only if it shares a **selected technique** with the concept (2 points each) and at least one **specific product signal** (1.5 each, max 3; generic signals such as `visual`, `observable_result`, `steps`, `price` never count). Same motivation adds 1. The floor is 4, the maximum is two, and the two must teach different patterns. Zero is a normal outcome (33 of 38 products received none).
* **Compact runtime form** (under ~330 tokens, tested for all 20): Problem / Weak / Stronger / Why it works / Transfers as / Never copy (its own product words and its transfer restriction).
* **Separate from evaluation.** Examples are in `teaching/`; benchmarks remain in `docs/…/benchmarks` and are never shown; the registry already rejects a benchmark line that appears in a teaching example. The ten creator handoffs are stored as exemplars and never reach a prompt (leak test, below).
* **Contamination checks.** A script is flagged (`example_contamination`) if it shares a four-word run with a shown example's weak or improved lines that is not ordinary language, or uses one of the example's own distinctive words (`ownWords`) that the product's own facts do not contain. Ordinary phrases ("let's have a look here") and the product's own vocabulary are explicitly allowed (test E6).
* **Leakage (measured over 38 products × configurations B, C, D):** zero source brand names, zero exemplar or benchmark lines in any prompt; no unselected example text in a prompt.
* **Selected examples** (configuration D): 8 shown across 5 of 38 products; of those, 3 matched a challenge I labelled as good, 0 matched one I labelled as wrong, 5 were not labelled either way and still need a human to judge.

## 5. Natural dialogue

`DIALOGUE_PRINCIPLES` (ten compact principles; seven reach the writer, about 190 tokens) and nine entrances are data distilled from the guide; the guide's own example lines are test fixtures, **not prompt text**, and none of its illustrative CTA lines is placed in a prompt. Eight patterns are checked in code, each with an exception: consecutive specifications (not in a measuring or reading beat), repeated listing references, robotic explanation, unnecessary calculation (not when the supplied facts state the sum), generic audience, dialogue that reads as a filming instruction, artificial enthusiasm, and personal testimony (not when the customer supplied first-person notes, and the only one at **block** severity). There is no word ban, no required structure, and "honestly I'm not sure it's tight yet" or "have a look at the middle" are never flagged.

Measured on the guide's own lines: 10 of 10 "robotic" lines flagged, 0 of 10 "situated" lines flagged. **This is a regression fixture, not an accuracy estimate: the robotic pattern was written while looking at those ten lines.** The guide's ten "generic" lines are **not** caught by code (a vague line can only be judged in context); that limit is asserted in a test so it stays visible.

## 6. Hook-to-payoff changes

Each concept may carry a promise record: opening promise, viewer question, why continue, answer evidence, intended payoff, the payoff beat, what happens if the demonstration fails, and whether the result is unknown before filming. **Deterministic** (a structural fact; test H4): promise present and complete; payoff beat exists, comes before the final step, is not itself the final step, and is covered by a shot with an action; the numbers the hook set up reappear in the payoff; an unknown result has a recorded pass/fail/inconclusive branch; no positive verdict is voiced before the observation. **Heuristic** (labelled as such in the finding): the payoff adds content beyond the hook's own words (repeating keywords is not an answer); elapsed time is shown when the promise involves time; every question later gets an answer; the final step shares something with the story. A hook is never taken as evidence of its own fulfilment. A missing or incomplete record is a **note** about the model's reply and does not change the brief's status (test X5); every content finding is **review** level, never a blocker. The five researcher scenarios classify as the researcher classified them (5 of 5) but the classifier was written to separate exactly those five, so this is a regression check; four further cases I wrote also classify correctly (a small, self-written sample). Whether a payoff is *satisfying* remains a human judgement.

## 7. Feature-to-benefit

The chain is feature → functional consequence → situation → potential benefit → emotional relevance → observable demonstration. A consequence containing a benefit claim ("prevents", "saves", "fresher", "never", "secure"…) must be a claim the supplied facts already use, or the chain must be a hypothesis with a test plan; benefits and emotional relevance must be phrased as possibilities; the demonstration must be something the camera shows and must not state its own result; a hypothesis spoken in the script as fact is flagged, but asking it as a question is not. Tests use the researcher's own traps: lightweight ≠ prevents fatigue, concentrated ≠ cleans better, a software feature ≠ saves time. The lexicon is a list of words, so it is a guard, not a proof of truth.

## 8. Cross-industry retrieval results (offline, capture-only provider, 38 products)

| | A: original V2 | B: + Batch 001 | C: + Batch 002 | D: C + examples, dialogue, payoff, translation |
|---|---|---|---|---|
| Calls (mean / max) | 4.03 / 5 | 4.03 / 5 | 4.03 / 5 | 4.03 / 5 |
| Techniques offered (all roles) | 0 | 78 | 120 | 120 |
| Distinct techniques | 0 | 8 | 26 | 26 |
| Batch 002 offers (distinct entries / of 25) | 0 | 0 | 47 (18 / 25 incl. aids) | 47 (18) |
| Offers matching a labelled "must not" | 0 | 0 | 0 | 0 |
| Worked examples shown (products with none) | 0 | 0 | 0 | 8 (33 of 38) |
| Mean strategy+writer prompt tokens (estimate) | 2,466 | 2,896 | 3,012 | 3,615 |
| Extra tokens vs A (mean / max) | 0 | +429 / +922 | +545 / +1,013 | +1,149 / +1,928 |
| Frameworks offered (distinct) | 8 | 8 | 8 | 8 |
| Source-brand / exemplar leakage | none | none | none | none |

Notes: the `mustNot` labels cover Batch 002 entries only, so "0 unsupported" says nothing about Batch 001. Batch 001's closing technique BC-CV-002 is offered to 36–38 of 38 products by design (it takes no slot), so its "max share" dominates every row; it is not new. Framework diversity is unchanged because the angle shortlist is code-driven and independent of research. Whether more technique diversity yields more *creative* diversity is a live question.

## 9. Remaining knowledge gaps

* No Batch 002 entry targets service or software demonstrations beyond the quote and notes patterns; beginner, aftermath and trace entries are physical-product shaped.
* Evidence is grade D almost throughout (one ad each); every entry is a hypothesis, not a result.
* Entries needing customer-supplied material (a wait record, a routine record, an offer, a destination) fire rarely by design, so most briefs will not see them unless the customer supplies the material.
* No entry covers pricing/value framing, objection handling for services, or children's and health products (all intentionally blocked, so those products receive little).
* Three entries are unreached by the 38-product set (section 3); the fixture needs products with step sequences, recurring behaviour and small visible details.
* Signals are lexical. They miss paraphrase ("warmth levels", "totals calculate automatically") and can still match loosely worded text; a model-read signal pass would help but is not built.
* The dialogue and payoff heuristics were fitted to the researcher's examples and need fresh ones.

## 10. Token efficiency

Added prompt tokens per brief (strategy + writer prompts, estimate = characters ÷ 3.9): Batch 001 +429; Batch 001+002 +545; with examples, dialogue, payoff and translation +1,149 mean, +1,928 worst case (configuration D vs A). The context budget (default 1,400 tokens) covers techniques + examples + dialogue principles and is enforced in order: drop the weakest example, then the other, then dialogue principles down to four; **techniques are never dropped for budget**. The payoff and translation instructions (about 330 tokens together in the strategy prompt) are outside that budget. This is measured on mocked-reply prompts; the READ and EDIT prompts and model output tokens are not included. Whether the extra ~1,100 input tokens buy better scripts is unknown until the live experiment.

## 11. Regression results

`npm run test:all` (typecheck, brief, library check, app, foundations, V2, research, direction/voice/editor, intelligence): **all suites pass.** Counts: brief 97, library 24, app 13, foundations 27, V2 110 (102 pass, 8 pre-existing todo), research 123, direction/voice/editor 40, intelligence 33. Tests that asserted the library held only Batch 001 (counts, "no batch-002 content") were updated to filter by batch, and their synthetic "batch 2" fixtures now clone the library without the real Batch 002; no assertion was loosened to hide a failure. The V2 guard that forbids product names in engine code caught one (`lure` in a signal pattern) and the pattern was removed.

## 12. Proposed live experiment (not run)

See `LIVE_EXPERIMENT_PLAN.md`.

## 13. Updates since this report
* `EXAMPLE_COVERAGE_INVESTIGATION.md`: why most products received no worked example, and the three-tier retrieval trial.
* `../batch-003/`: Batch 003 preparation. The live treatment is now refined tier 1 plus tier 3 general lessons (tier 2 off); technique-id reference, example schema, researcher specification, retrieval specification, import process, scale measurements, coverage verification (the correct headline is **36 of 38** products receiving guidance through the full pipeline, 37 of 38 on fixture signals; the earlier "two thin products receive nothing" was wrong) and a sealed evaluation set.
* `../batch-003/KIND_AND_NO_SIGNAL_REPORT.md`: the dog-walking classification fix (a new evidence-scoring product-kind classifier for the v2 engine; about 87 to 90% on unseen invented products against about 58% for the old rule) and the no-signal fallback. Every development product now receives guidance (5 examples, 33 general lessons); no example is forced on a product without evidence. Tier 2 stays off; the sealed set was not opened.
* `../batch-003/BATCH_003_INTEGRATION_REPORT.md`: Batch 003 (50 worked examples) installed on `claude/research-batch-003`; before-and-after comparison, creative review and sealed-evaluation preparation. Offline only.
