# Creative engine v2: implementation report (offline stages 1 to 4)

Branch: `claude/creative-engine-v2` (from `claude/engine-foundations`). No live API calls, no credits used, nothing deployed or merged.

The existing engine, its tests, its knowledge libraries and the website were left in place. v2 is a second entry point (`generateBriefV2`). It is **opt-in** (`BRIEFCRAFT_ENGINE=v2`, or `createApp({ engine: "v2" })`); v1 remains the default.

Labels: **Measured** (read from code or a test run), **Offline estimate** (computed from the real prompts at 3.9 characters per token, the ratio that reproduced a live run's logged tokens), **Estimate** (a forecast that needs a live test).

---

## 1. Test results (all offline)

| Suite | Result | Notes |
|---|---|---|
| `npm run typecheck` | **clean** | |
| `test:brief` (original engine) | **97 / 97** | unchanged |
| `library:check` (knowledge libraries) | **24 / 24** | unchanged |
| `test:app` (website app) | **13 / 13** | unchanged, v1 default |
| `test:foundations` | **27 / 27** | ledger, market, retrieval, baseline hashes |
| `test:v2` (new) | **35 / 35** | stages 1 to 4, below |

Edits to existing files (all small and backwards compatible): `schema.ts` (wider `angle` and `delivery` enums, optional `purpose`, optional `concept`/`alternates`/`meta.v2`), `checks.ts` (a `creator_observation` beat may be empty), `craft.ts` (`hasAction` exported), `studio.ts` (a v2 brief is reviewed by its own flags, not by the v1 heuristics), `server/edit.ts` and `jobs.ts` and `index.ts` (engine switch, v2 re-check after an edit), `site/app/app.js` (the observation moment is read-only in the editor). No library file, homepage file or test was changed or removed.

### What the 35 v2 tests cover

**Stage 1, measurement and guards (5):** the preserved baselines still hash correctly; each stage's prompt stays inside a token budget; the fact card is sent once per call and the research JSON never re-sent; **no prompt text can appear in anything a person reads** (6-word overlap test against every instruction); the v2 brief is accepted by the original timing, shot and hook checks and by the existing creator-handoff view.

**Stage 2, deterministic layer (11):** the timeline tiles exactly for every length 10 to 90s and four story shapes; **derived arithmetic** is exact (integer maths, half-up rounding, units never mixed, an unverified input derives nothing, a disagreement with the listing's own figure is stated); derived figures must carry their qualification; number words ("thirty") are not a loophole; **household-unit doses are caught in hooks, on-screen text and shot notes** while "a measuring cup" is not; invented history is judged by tense and person (invented lines blocked, natural narration such as "I'm pouring" and "I wanted to see" allowed); flags render from codes with ids and cannot carry model words or beat numbers; campaign settings are removed from evidence; page windowing keeps every product fact; hard checks block seeded defects and accept the hand-written target script; the hook gate.

**Stage 3, concept layer (5):** signals and frameworks come only from verified facts (comparison, visual transformation, myth testing, unexpected use are *not* offered for the laundry product); frameworks open only when the customer supplies what they need; lesson cards are offered by signal, never by category, and "none" is allowed (the pets lesson is not forced on laundry); invented evidence, repeated angles and missing demos are rejected; the editor's quotes must exist in the script.

**Stage 4, whole runs (14):** a clean run is **4 calls** and creator-ready; one concept runs from first beat to last; failing hooks are dropped and a replacement call happens only when fewer than three pass; a failing lead hook blocks readiness; one targeted rewrite fixes a flagged line, is adopted only if the script improves, and never runs twice; a false or out-of-scope critique cannot block or invent a "destination" flag; a hard call cap and partial drafts; reading is smaller and drops campaign settings; creator text has no internal ids; derived arithmetic is carried with its conditions; v1 stays the default; the app runs v2 offline end to end; **a v2 brief is re-checked by v2 rules after a customer edit** (a seeded "one cap" blocks, restoring the line unblocks, a weak-stakes hook does not).

### Offline audit across the 53 preserved briefs (`evals/v2-audit.ts`)

Both check sets were run over every preserved brief from earlier runs (several engine versions).

| | Count |
|---|---|
| briefs audited | 53 |
| flagged by anything in the original checks | 47 |
| blocked by v2 | 43 |
| clean under both | 9 |
| blocked by the original but not by v2 | **1** (a "a cup" dose in a cold-brew brief; v2 only treats a household unit as a dose problem when the facts carry a mass or volume, which that one did not) |
| blocked by v2 but not by the original | 6 (all scripts 25% or more under length; see weakness 8) |

Of the original's invented-experience findings, v2 now catches the same lines ("every night", "usually goes cold", "He usually gulps") after I added habitual-aspect patterns; the audit found those gaps and the tests now pin them.

---

## 2. What was built

| Stage | Built | Files |
|---|---|---|
| **1 Measurement** | replay provider (no network), prompt-budget, leakage, golden and negative-control tests, the 53-brief audit | `v2/replay.ts`, `evals/v2.test.ts`, `evals/v2-audit.ts`, `evals/fixtures/v2/*` |
| **2 Deterministic layer** | one timing table; code-derived arithmetic; compact fact card with rules written once; campaign-setting cleanup and contiguous ids; page windowing; tense-aware invention check; structured flags rendered from codes; hard checks over every string; hook gate (units exempt, stakes left to the editor); readiness from hard findings only; guidance, claim slots, checklist, shot times and hook fields built by code | `v2/timing.ts derive.ts facts.ts window.ts speech.ts flags.ts checks.ts builders.ts recheck.ts` |
| **3 Concept layer** | signal extraction; 14 frameworks with hard eligibility; concept card schema and validation; 8 principle cards (6 from the existing library, 2 new: claim-check, label-read) offered by signal, with `do_not_borrow` lists; DIRECT prompt | `v2/signals.ts concept.ts lessons.ts prompts.ts`, `library/principles.json` |
| **4 Write and edit** | WRITE with a fixed clock and per-beat word ranges, the speech kit, an observation slot, a small shot schema; EDIT with verdicts that must quote the script; one targeted rewrite adopted only if it helps; the four-call pipeline and app wiring (mock provider for v2) | `v2/prompts.ts critic.ts pipeline.ts`, `server/mockProviderV2.ts` |

Derived arithmetic (approved): `deriveFacts` computes **size ÷ dose** and **price ÷ uses** in integers, names its inputs, keeps their qualifications, and states whether the result agrees with the source's own figure. For Kin Kin it produced `1050ml ÷ 35ml = 30` (agrees with the listing's "approximately 30 washes") and `10.00 AUD ÷ 30 = 0.33 AUD (rounded to the nearest cent)` with: the listed price can change; it assumes all 30 uses are achieved; it is not a comparison and does not make the product cheap. A script that states the first without "never more than 35" (or similar) is **blocked** (`derived_unqualified`).

---

## 3. Regression fixes (plan Phase 7)

| Regression | Fix and test |
|---|---|
| Invalid hooks pass the 4 S's | Hooks failing Subject, plain words (units exempt) or one idea are **excluded**, never "kept with warnings"; fewer than 3 passing triggers one replacement call; a lead that fails blocks readiness. Test S4 hooks, S4 lead hook. |
| Household-unit dose in hooks | The check runs on every spoken or visible string (hooks, on-screen text, camera notes, shots), and allows up to two adjectives ("one small cup"). Test S2 household-unit. |
| Wrong beat numbering | Beats have stable ids; findings carry `target: "B3"`; text is rendered from the id; no model free text becomes a flag. |
| False CTA flags | `checkCta` is the only source of CTA findings; the editor may not comment on links, offers or destinations (out-of-scope critiques are discarded and counted). Test S4 editor. |
| Internal ids in creator guidance | Guidance is rendered from templates; test scans creator-facing text for `c3`/`e4`/`d1`/`R2`. |
| Prompt text in output | Flags are codes plus templates; test checks 6-word overlap with every instruction. |
| Excess words in a beat | The clock is fixed by code; the prompt prints each beat's range as numbers and no longer says "scripts usually run short"; one timing function used by prompt and check. |
| False creator-readiness | Readiness = no hard code-derived finding. Editor findings are advisory. Positive and negative controls in tests. |
| Contradictory review outcomes | Each decision has one owner; editor quotes must exist in the script or are discarded. |

---

## 4. Efficiency (clean run on the preserved Kin Kin facts)

Input tokens come from the **real v2 prompts**, built offline by the pipeline against the replay provider; output tokens for the reply fixtures I wrote are *lower* than a model will produce, so the output column uses a separate estimate.

| | Last live run (v1) | v2 clean run | v2 with hook replacement and one rewrite (6 calls, the cap) |
|---|---|---|---|
| Model calls | 14 | **4** | **6** |
| Input tokens | 78,577 (measured) | **about 5.8k** (offline estimate) | **about 7.2k** (offline estimate) |
| Output tokens | 11,974 (measured) | **about 4.0 to 5.0k** (estimate) | about 4.5 to 5.5k (estimate) |
| Wall time | 119s (measured) | **about 40 to 60s** (estimate: about 1.5s per call plus about 9.5ms per output token, both from the last run) | about 50 to 70s (estimate) |

Where the input saving comes from (offline estimate, same facts): READ sends 5.0k characters of page instead of 15k (**-67%**, every product fact kept); the fact card is about 2.3k characters against 6.1k for the ledger plus 4.6k for the research JSON, and goes to two calls instead of thirteen; retries no longer resend history.

Per-call input (offline estimate): read 1,841, direct 1,818, write 1,293, edit 854 tokens.

I previously forecast "about 14k" input; the offline measurement is much lower (about 5.8k clean). I would treat the **6 to 14k** range as honest until a live run: the real model's replies decide whether a retry is needed, and I have not measured that rate.

---

## 5. Remaining weaknesses and risks

1. **No live evidence yet.** Nothing here proves the writing is better. The fixtures are replies *I* wrote for one product, so the tests prove the plumbing, the gates and the checks, not model quality. The prompts (DIRECT, WRITE, EDIT) have never met the NVIDIA model.
2. **Overfitting risk.** Fixtures and most tests use Kin Kin. The 53-brief audit and the unfamiliar-product tests reduce but do not remove it; a second and third product should be added before any live run.
3. **Three concepts in one call may be shallower** than one concept per call. A planned A/B arm is in the live test design.
4. **JSON compliance is unmeasured.** I allow one retry per required stage and cap calls at 6. A weaker real-world compliance rate would raise calls and tokens.
5. **The Simple check is still a reading-grade heuristic** and rejected "septic-tank safe" in the fixture. Stakes is left to the editor, whose reliability is unproven (calibration needs live calls).
6. **Signals are keyword-based.** An unfamiliar industry can mis-fire a signal or open too few frameworks; the fallback (one honest exploration) is tested only for a thin product.
7. **Derived facts cover two calculations** (size ÷ dose, price ÷ uses) in ml/g and one currency each. Other calculations are not offered, and minor-unit wording ("cents", "pence") is only for AUD, USD, NZD, CAD, EUR and GBP.
8. **Timing blocks scripts 25% or more off target.** A short but honest script is blocked, and the v1 "recommended shorter duration" logic was not ported.
9. **Library is thin:** 8 principle cards, two newly authored by me and not reviewed by a creative professional.
10. **The UI does not yet show the concept card or alternates** (they are stored in `brief.concept` and `brief.alternates`); review items and blockers share the existing flags panel; the observation moment is read-only text.
11. **More code overall until v1 is retired.** v2 is about 1,300 lines of source against v1's roughly 3,000; both exist now, so complexity went up, not down, in the repo. The simplification arrives when v1 is removed after a live comparison.
12. **Windowing was tested on one retailer page** (plus the full-text fallback when fewer than 800 characters survive).
13. **Prompt-size numbers assume 3.9 characters per token.** Real tokenization can differ by roughly 10%.

---

## 6. What happens next (needs your approval)

Nothing live has been run. Before a live test I recommend, offline: add two more products and fixtures (one software, one physical consumer good), then run the whole suite again. The live design is in `ARCHITECTURE_REVIEW_AND_PLAN.md` section 10.10 (E0 smoke test of 1 generation first, then breadth, guidance A/B, critic calibration, noise). **I have not started any of it and will not without your approval.**
