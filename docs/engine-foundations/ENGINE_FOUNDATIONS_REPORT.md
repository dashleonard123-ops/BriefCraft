# Engine foundations: report

Branch `claude/engine-foundations`, from `claude/briefcraft-working-app`. No live generation and no paid call was made. The saved laundry-liquid brief is untouched (its hash is checked by a test). The creative writing system was not rewritten.

## 1. Root causes
See `ENGINE_DIAGNOSIS.md` for the table. In one line each:
1. **Claims had no single source of truth.** A model wrote the claims, guidance and flags in free text, so it could call "30 washes" unverified and forbid it, while the evidence said verified.
2. **Review prose was never checked against the copy.** It mislabelled hooks and shots, numbered lines from the wrong base, and flagged a link the customer had supplied.
3. **No check understood interpretation.** A measured dose became "one cap"; a listing figure could become a promise; outcomes and superlatives only partly caught.
4. **Retrieval was category-keyword matching.** Laundry matched nothing and got an empty lesson.
5. **Market was a silent US default** in the schema and again in the app.
6. **Structured data on the page was ignored.** Price was left unconfirmed.
7. **A UI helper flattened one level of nested lists.**
8. **Readiness ignored the review flags**, so it said "no blockers" beside open flags.

## 2. Corrections implemented
- **Fact ledger** (`src/engine/claims.ts`). One record per fact, built deterministically from grounded evidence: id, evidence id, exact quote, source URL, status, qualifications ("approximately"), permitted wording, restrictions, and every kind that applies (dose, quantity, safety...). Invariants are enforced (`ledgerProblems`): a supported claim needs a quote, a verified one needs a source page, and a supported claim cannot carry a "needs confirmation" restriction. The same ledger is passed to strategy, hooks, script and review, and stored on the brief.
- **Source wording versus interpretation.** Restrictions state what a quote does not prove, e.g. "the listing says approximately 30 washes. It is not a promise that any customer will get that number."
- **Interpretation checks** that now run in the script stage, polish and repair, readiness and edits: household-unit dosage (`unsupported_dosage`), an unattributed or promised listing figure (`unattributed_quantity`), outcomes and superlatives (`unsupported_performance`), and availability (`unsupported_availability`). All four are blocking.
- **Review reconciliation** (`reconcileReview`): flags that contradict a supported ledger fact are dropped with the ledger id; hook, shot and beat references are checked against the quoted wording and corrected (or dropped if the quote exists nowhere); a destination flag about a CTA that only points at the customer's own link is dropped; flags that point at the copy the creator will use block readiness; guidance that forbids a supported fact is replaced by its attribution rule; "can adapt" lines are renumbered to their real beat. Every change is recorded in `meta.flag_audit` with a reason and shown in the app.
- **Readiness** includes audit-blocking flags and ledger problems. Manual edits re-run all of this.
- **Price and availability** are read from the page's JSON-LD with the matching quote, replacing a model-marked placeholder. An out-of-stock listing produces a warning.
- **Market** (`src/engine/market.ts`): Australia, New Zealand, United States, United Kingdom, Canada. Each sets spelling, currency, units, culture note and disclosure guidance (ACCC and Ad Standards for Australia, FTC for the US, ASA/CAP for the UK, and so on). The customer chooses explicitly in the app; the link's domain only suggests. The engine's legacy default is kept for old callers and announced in a warning. The market block is in every writing and review prompt, disclosure text comes from the market profile instead of the model, spelling and unit mismatches warn, and availability assumptions are removed.
- **Rendering bug**: `site/app/dom.js` flattens nested lists to any depth.
- **App**: market selector (required), link-based suggestion, fact ledger, retrieval and review-correction sections in the research tab.
- **Not changed**: pricing, billing, authentication, deployment, the NVIDIA provider code and the creative prompts' instructions.

## 3. Why knowledge retrieval fell back
`selectLesson` compares the product's name, then its category, then its facts, against short tag lists on 12 lessons (software, pets, food, beauty, bags, clothing, audio, attachment, drinkware, household, service, hobby). Matching needs the whole tag to appear. A laundry liquid contains none of them, so it returned `general`, a lesson with no spoken example. The technique selector was working and found "one real task" and "lead with an objection" through affordances, but its reasons were not recorded. The old behaviour is kept and tested; the new selector adds a second route (`retrieval.ts`):
- It infers which creative principle the product's own facts, pain points, objection and visual proof support (a measurable amount, an open question, an obstacle, one visual detail, a decision, a place of use).
- It borrows a lesson that teaches that principle, preferring one that shares product traits (liquid, dose, consumable, kitchen, skin...), so a skincare "same-detail" lesson can serve a cleaning spray.
- It keeps the category lesson when there is one, adds at most one transferable lesson, and uses the general fallback, with the reason, when no characteristic reaches the threshold. Nothing is forced.
- For the laundry brief it now selects the food/"limit" lesson (a measured dose, shared traits: liquid, dose, quantity, measure) and the pets/"prediction" lesson (the open "will it clean a full load?" worry), and logs why in `meta.retrieval`.

## 4. Remaining weaknesses in creative writing (not touched)
- Hooks: awkward grammar passes the lexical 4 S's check; five hooks can orbit one detail; ranking ties keep the model's order.
- The script can still be a feature list; nothing checks that the hook's question is answered or that there is a payoff.
- The CTA is generic. The ledger gives it permitted wording but nothing asks for a store, price or reason.
- The second transferable lesson can over-trigger: the "uncertain outcome" signal fires on common words (clean, work, fit). It is a heuristic that needs tuning on more products.
- The library holds 12 lessons and no laundry, cleaning, pet-health or fashion-specific examples.
- Review fixes still use zero-based beat indexes.
- The model's own 4 S's self-assessments are generic text.
- Page text is capped at 15,000 characters; JavaScript-rendered and bot-protected shops still return nothing usable.

## 5. Test results
| Command | Result |
|---|---|
| `npm run typecheck` | passes |
| `npm run test:brief` (existing, unchanged) | 97 of 97 |
| `npm run library:check` (existing knowledge and technique tests) | 24 of 24 |
| `npm run test:app` | 13 of 13 (10 existing plus 3 new) |
| `npm run test:foundations` (new) | 27 of 27 |
No existing test was weakened or removed. The only edit to an existing test file is `evals/app.test.ts`: its request bodies now include `market: "AU"` because the app now refuses a missing market. Every new test is a regression for a live-test failure: the baseline hash, ledger shape and invariants, the 30-washes contradiction, the "Shot 2" misreference, the supplied-link flag, can-adapt numbering, "one cap", "removes every stain", availability, edits that add claims, price extraction, the market in every prompt and disclosure, the availability assumption, retrieval for laundry, skincare and an unmatched product, and the nested-list rendering bug.
`evals/reaudit-baseline.ts` re-reads the saved brief with the new code: it would now be **not creator-ready** (the "one cap" line), and the contradictory flags, wrong shot reference, wrong beat numbers and supplied-link flag are corrected.

## 6. Recommended architecture improvements
1. Make the ledger the only fact input to prompts: it now repeats the research JSON (about 1,500 extra input tokens a stage, roughly 6,000 per brief, about 17% of the baseline's 37,000). Replace the research JSON with the ledger in later stages.
2. Replace the review stage's free-text flags and guidance with structured output keyed to ledger ids and beat or shot ids, so references can't be mislabelled.
3. Number every beat and shot from 1 everywhere, including review fixes.
4. Add a payoff check: the hook's promise must be answered by a script line or a shot.
5. Add structured extraction for more page data (JSON-LD, OpenGraph, Shopify product JSON) and a sufficiency gate beyond 200 characters, plus a fallback fetcher for JavaScript-rendered sites.
6. Generate hooks as separate candidates and score them with a judge pass, not only the lexical 4 S's.
7. Grow the lesson library by principle (pour-and-measure, before-and-after on one detail, fit tests, comparisons) and keep the transfer traits next to it. Evaluate retrieval on 20 or more product types offline.
8. Store the ledger, retrieval log and audit with every brief (done) and use them in evals to catch regressions in claim consistency.

## 7. Is the NVIDIA model limiting quality?
**Possibly in part, and the evidence doesn't settle it.**

What the saved runs show (51 saved briefs, all one model, `nemotron-3.5-super-vl-120b-a12b`):
- The script stage needed more than one attempt in 92% of runs (mean 2.8 attempts), the review stage in 96% (mean 2.85), polish 3.7. Hooks needed a repair in 31%. The model rarely satisfies the engine's length, format and claim constraints on the first try. That could be a model limit or an over-tight set of constraints.
- A controlled comparison with script-stage thinking ON (`docs/THINKING_COMPARISON.md`) improved no measured gate, doubled time and invented more. More reasoning from the same model did not help.
- Only 9 of the saved briefs carry a creator-ready verdict and 1 of the 9 is ready.
- The live brief's grammar and spec-list dialogue are what a model produces when it is asked to satisfy many constraints at once; that points at the model but also at the prompt load.

What points away from the model:
- Every concrete weakness traced above that was fixed here came from deterministic layers (review contradictions, retrieval fallback, market default, rendering, missing checks), not from model output.
- The script stage had no spoken example at all for this product. We don't know how much better the same model writes with one.

Uncertainty: there is no second model in the data, no controlled prompt variant, one live sample of the laundry product, and the changes in this branch have not been run live. The honest next experiment is the same product set through two or three alternative models behind the existing provider interface, scored offline, plus one live run of this branch. Both need your approval.
