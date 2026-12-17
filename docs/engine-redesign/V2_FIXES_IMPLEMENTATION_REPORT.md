# Creative engine v2 fixes: implementation report

Branch `claude/creative-engine-v2-fixes`, from `claude/creative-engine-v2`. **Offline only.** No NVIDIA or Firecrawl calls, no credits, no deployment, no merge. The default engine is unchanged (v1), the homepage, billing and accounts were not touched, and every earlier engine, live evaluation, raw response and baseline is preserved (the baseline hashes are re-verified by a test, and `docs/live-test-3` is untouched).

Labels: **Measured** (read from code or a test), **Judgement** (mine), **Unproven** (needs a live run).

**What this does and does not establish.** The fixes are tested against the preserved live replies and hand-written fixtures. That shows the new checks, repairs and readiness treat those replies correctly. It does **not** show that the new prompts make the real model write better, because the preserved replies were written for the old prompts. That is for a live run, which I have not made.

---

## 1. Results

| Suite | Result |
|---|---|
| `typecheck` | clean |
| original engine (`test:brief`) | 97 / 97, unchanged |
| knowledge libraries (`library:check`) | 24 / 24, unchanged |
| website app (`test:app`) | 13 / 13, unchanged |
| foundations (`test:foundations`) | 27 / 27, unchanged |
| **v2 (`test:v2`)** | **93 pass, 0 fail, 8 `todo`** (101 tests in four files: 35 + 19 earlier, **9 live-replay and 30 new regression tests**; the 8 todos are the things only a real model can show) |
| 53-brief audit | v2 blocks everything the original checks blocked (0 missed); 5 extra blocked, all far-too-short scripts |

### Existing tests I changed, and why

I did not weaken a test to get a pass. The assertions listed below, in `v2.test.ts`, `v2-products.test.ts` and the harness, encoded the old policy that you explicitly asked me to change. Each is marked in the file with "Changed". None is in the v1 suites.

| Test | Old expectation | New expectation | Driven by |
|---|---|---|---|
| S4 lead hook that fails every check | an invalid hook ships with a blocker | **no hook ships, no script is written, status "incomplete draft"** | item 2 |
| S4 editor findings are advisory | a verified editor concern leaves the brief "ready" | status "needs creative editing", never a factual blocker | item 7 |
| S4 creator-facing text (note text) | the editor's wording appears in a note | the editor's wording appears nowhere customer-facing; the note is rendered by code | item 8 |
| S1 the editor sees the script, not the facts | no fact card in the editor prompt | exactly one compact fact card, never the research JSON | item 3 |
| S4 rewrite refused warning | "did not improve" | "refused" (per-beat, with reasons) | item 4 |
| R2 shorter-duration recommendation (numbers) | 36 words recommend 15s; 55 words is "just under" | the same properties, computed from each length's own pacing window, not fixed numbers | item 9 |
| L1 recommended length fits the old flat window | `wordRange(rec)` | the recommended length's own pacing window | item 9 |
| S1 leakage corpus | prompt-corpus built with the old prompt signatures | new signatures, and a blank concept so concept data is not mistaken for instructions | API change |
| harness rewrite reply | parsed the old prompt layout | parses the new one | item 4 |

---

## 2. The nine fixes (and the two investigations)

### 1. READ-stage JSON reliability

**Investigation (measured).** All three invalid READ replies (serum twice, lure once) have the same shape: the whole layout is **nested under `product`** (`product.evidence`, `product.assumptions`, `product.interesting`) with nothing at the top level. The retry message was a bare "evidence: Required", and the model repeated the mistake.

**Fix.**
- The reply layout is now shown as a multi-line block with the rule "`evidence` is NOT inside `product`".
- `normaliseRead` moves a misplaced `evidence`, `assumptions` or `interesting` to the top level **only** when the top level lacks it and the nested value is a list. It never overwrites, never invents, and reports what it moved (`meta.v2.repairs`).
- A reply with no evidence anywhere is still an error, and the retry names the key, where it belongs and what it saw ("Top-level key "evidence" is missing. Add it beside "product", "assumptions", "interesting"").
- Four concepts instead of three is repaired by keeping the recommended concept and the first others (reported).

**Replay (measured).** All three invalid READ replies and the invalid Kin Kin concept reply now parse, with the facts word for word, in order, nothing added or dropped. The serum, which failed live, now completes READ in one call.

### 2. Hook ranking

- Passing the 4 S's is **eligibility only**. New eligibility rule: a **title or label is ineligible** ("Ripple Minnow 70mm Sinking Lure facts", "Seven facts about this lure").
- Eligible hooks are ranked on nine transparent parts (curiosity, viewer interest, emotional relevance, natural speech, visual potential, originality, product relevance, ability to deliver the payoff, evidence), stored in `meta.v2.hook_scores`.
- **If no hook is eligible, none ships and no script is written** (status "incomplete draft"). Five requested never means five shipped.
- Judgement: the weights are my best guess and unproven. On the live replies the lead changed for two of four products: Kin Kin now leads with "Check if the bottle's own numbers add up" instead of the weakest of its four hooks. Software now leads with "Is three projects enough for your team?" (viewer-centred; it does not name the product). Whether that beats the live lead is a human call.

### 3. The editor sees the facts

The editor prompt now includes the compact fact card (only the facts the concept rests on), the concept and hook promise, `may_not_claim`, the campaign objective and the supplied next step, and says the creator-observation beat is empty on purpose. A non-pass factual verdict must cite evidence ids or name the missing fact; a verdict that says something is "not in the facts" when the facts contain it is discarded as **contradicted by the facts**; a "lesson not applied" verdict is dropped when no lesson was used; **a passing verdict is never dropped** (the live run discarded passes that mentioned "offer"). Discard reasons are recorded.

**Replay (measured).** Software's four false objections ("calendar sync is not a verified fact", "14-day trial is not supported") are discarded with the reason recorded; the drill's "B4 is empty" misreading is not repeated.

### 4. The rewrite system

**Why one of three was adopted (measured, from `calls.json`):**
1. The reply layout's example was `{"id": "B2"}`. The model answered for **B2** in the lure (asked about B4) and in the drill (asked about B2 and B5): 3 of 3 anchored on the example.
2. Two of the three problems were false. In software, a code check had flagged "14" as an unsupported figure although the customer supplied the 14-day trial, and the editor falsely objected to calendar sync. The rewrite **removed both supported facts** and the old rule adopted it because it had fewer findings.
3. The instructions said what was wrong but not how much to write, what to keep, or which facts could be used.

**Fix.** Each task states the beat's purpose, seconds, current words and allowed range, the problem (written by code), the figures to keep word for word, and the unused supported facts it may add. The reply layout uses a placeholder, not an example id, and only the listed ids are accepted. Each rewritten beat is judged **alone against the original**: refused if it adds a factual problem, creates a new writing problem, drops a supported figure, replaces most of the original idea (unless the problem was an unsupported claim), runs over its beat, or fails to fix what it was asked to fix. Good beats are adopted even if a neighbour is refused, then the combined script is checked once more. The call cap is unchanged (six).

**Related real defect found and fixed (measured):** the customer's own **offer and price were not supported facts**, so "14-day free trial" was flagged as an unsupported figure by code, which drove the live software rewrite. They are now added as customer-supplied facts.

### 5. Shot list quality

The WRITE prompt now asks for 4 to 7 shots for 30 seconds (about one per 4 to 7 seconds), each with a different job, together showing the concept's demo in the place it needs (a screen for software, the object in use otherwise). New checks (all generic; a test fails if any source file names a product): too few or too many shots, a shot held too long, repeated shots, a shot with no action, a shot unrelated to the concept or the script, a product placed in the bottom fifth, a concept whose **promise involves doing or behaving (casting, pouring, driving, tapping) but no shot shows that kind of action** (words in the same family count), and software where most shots are not on screen. A model that returns one shot is asked **once** for a real shot list (a retry inside the existing cap). One continuous take is allowed if the concept says it is the whole idea. Default framing follows the kind of product, so a screen product is never told to show a label.

**Replay (measured).** The drill's single 30-second shot is flagged; the lure's missing cast is flagged ("promises cast but no shot shows it").

### 6. False claim blockers

Qualifications and attribution are judged by **meaning**, not exact phrases (`semantics.ts`): a ceiling is expressed by "never more than", "never needs more than", "at most", "up to", "a maximum of", "tops out at", "no more than" and others; the listing's own figure may be credited ("the listing says", "according to the page") or hedged ("about", "roughly", "around", "up to"). A calculated figure is "used" only when the script **does the arithmetic** (speaks it or shows the sum), not when it quotes the listing. The live false blocker (Kin Kin, "never needs more than 35ml per load, giving approximately 30 washes") is gone.

**Restrictions are unchanged and tested** (blocked): "you'll get 30 washes", "this bottle gives you 30 washes", "guaranteed", "one scoop", "I've been using this every morning", "removes every stain and works on every load". Twelve equivalent phrasings of the verified facts pass.

### 7. Creator readiness

One of five statuses, decided last from structured findings:

| Status | When |
|---|---|
| Generation failed | the product information could not be read into facts |
| Incomplete draft | a step did not finish, or no valid hook exists |
| Needs factual review | an unsupported claim, dose, history, destination or derived figure; or the information is too thin |
| Needs creative editing | hook promise unresolved, demonstration not shown, fragments or spec-list dialogue, a beat that adds nothing, a closing line that points at something never said or is generic, unrealistic timing, shot coverage problems, or a verified editor concern |
| Ready for creator review | every automated check passed |

"Ready" carries a note: "Automated checks passed... they cannot prove the writing will perform, so a person should still read it aloud." The old yes/no `creator_ready` remains (true only for "ready for creator review"). The app shows the status label.

**Demonstrated (measured, replay of the preserved replies):** the live run marked the **lure and the drill ready**. They are now **needs creative editing**: the lure for two fragments ("Weighted for long casts."), a generic closing line and a promised cast no shot shows; the drill for one shot in 30 seconds, an over-long beat and a generic closing line.

### 8. Template leakage

Creator guidance is built from the concept and what the script actually touches: a pricing rule appears only if the price is spoken; a label rule only for physical products; software gets screen-recording guidance; the generic "another brand's logo" and "edit inside a test" lines appear only when relevant; props lists drop "the product"; can-adapt is two lines instead of one boilerplate line per beat; "Don't claim X" became "Don't say or imply: X". The checklist drops model-written reviewer notes ("Verify en-AU spelling", "Confirm no results are claimed", "Ensure 'says' is empty in B5") and, for software, bottle or label directions. Editor commentary no longer reaches anything a customer reads: findings are rendered by code from the criterion and the quoted words. A test scans every brief for prompt wording, model commentary and internal ids across all ten products.

### 9. Short scripts

**Investigation (measured and judgement).** The four live scripts were 41, 47, 43 and 56 words against a flat 2.2 words per second (about 59 to 66). Likely causes: (a) one flat rate ignores that a beat where the creator's hands are busy carries fewer words; (b) the prompt's own advice ("show a fact by doing something, at most two spec items") steers toward brevity; (c) the model sees a range but nothing about what to say with it; (d) the editor/rewrite loop did not target length. I could not separate these further without live calls.

**Fix.** One timing table, used for both the prompt and the check: pace by what the beat does (hook 2.3, setup 2.1, proof 1.9, turn 1.7, payoff 2.0, next step 2.0, observation 0 words per second), floor 80% of the pace, ceiling a natural 2.6 words per second. A 30-second script now aims for about 52 to 55 words, not 66, and a demonstration-heavy script is judged by its own pacing. The prompt says to use the range for the specific detail and why it matters, never pad, and write fewer words if the facts honestly support fewer. A short script gets a **block** below 70% of its pacing and a **review** item just under the floor, both with a **recommended shorter duration** computed from each length's own window. A precise rewrite task (with the unused supported facts) is offered **only when a supported fact is still unused and the information is not thin**; with thin information the answer is a shorter video and a request for **specific** additions ("a measurable detail", "how it is used, step by step", "the price"). 

### 10. Why the model declined the lessons (investigation, with one small fix)

**Measured from the preserved DIRECT replies (12 concepts, four products):**

| Answer | Count | What it was |
|---|---|---|
| used a lesson | 2 | Kin Kin (claim-check and limit) |
| "none" with the template's empty fields | **6** | software ×3, drill ×3: the reply was `"lesson":"none","principle":"","applies_as":""`, exactly the **example in the prompt's reply layout** |
| "none" with a reason | 4 | lure ×3 ("shares only page facts"), Kin Kin ×1 |

So **six of ten refusals were copying the template's default**, not a decision. That is a prompt defect. The other four were deliberate, and the lure's are arguably right for a "list the facts" concept.

Candidate causes, judged against that evidence:
- *Cards too abstract:* **plausible, secondary.** Kin Kin used its cards; the prompt gave only the principle. 
- *Retrieval badly targeted:* **not supported.** Offered lessons were mostly sensible for the facts (claim-check and limit for Kin Kin; choice for the drill's speeds).
- *Instructions make lessons unattractive:* **supported.** "Answer none if none fits" came first, with "none" as the example, and nothing said what a lesson would mean for this product.
- *Model struggles to transfer a principle:* **possible, untested.** Kin Kin shows it can when the lesson is concrete.

**Small fix made:** the reply layout no longer shows `"lesson":"none"`; "none" must come with a full-sentence reason; and each offered lesson now carries a **first step built from the product's own facts** (for example, "use the amount in "never requiring more than 35ml per load" as the one quantity"). **Recommendations (not done):** judge it live in one A/B (with and without the sketch) before adding any card; add two or three whole worked examples rather than more principles; and consider making the editor verify "lesson applied" against the beat it names. I did not expand the library.

### 11. Model comparison

See `MODEL_COMPARISON_RECOMMENDATION.md`. Offline groundwork: `evals/model-compare-export.ts` freezes 18 bundles (the DIRECT and WRITE prompts) from the preserved live facts and from the hand-written concepts. No model was called.

---

## 3. Preserved efficiency (measured on the replays)

| | Live V2 evaluation | Replay through the fixed engine |
|---|---|---|
| Kin Kin calls / input tokens | 5 / 8,431 | 5 / about 9.1k |
| Lure | 6 / 11,299 | 5 / about 9.6k |
| Software | 6 / 8,046 | 6 / about 9.6k |
| Drill | 5 / 7,681 | 6 / about 10.5k |

Prompt tokens are an offline estimate (3.9 characters per token) and cover only the calls the replay could make. Input rose by roughly 10 to 30 percent for the richer editor and write prompts. The earlier engine used 78,577. The six-call cap and the four-call clean shape hold for all ten products (a test).

## 4. Replay of the five preserved live generations (measured)

| | Live status | Fixed engine, same replies | Why |
|---|---|---|---|
| Kin Kin | not ready (false blocker + short) | **needs creative editing** | false blocker gone; short script, a closing line about "that same maths" never said, a shot in the bottom fifth, a shot with no action |
| Lure | **ready** | **needs creative editing** | two fragments, generic closing line, promised cast not shown, editor concern about "Weighted for long casts." |
| Serum | failed at READ | READ passes in one call (later steps are my fixture replies, so its "ready" is not a live result) | layout normalised |
| Software | not ready (short) | **needs creative editing** | the supplied trial no longer an unsupported figure; generic closing line remains; supported facts kept |
| Drill | **ready** | **needs creative editing** | one shot for 30 seconds, over-long beat, generic closing line |

## 5. Remaining weaknesses

1. **Everything new is untested against the real model.** The prompts, pacing, hook weights and the shot request have not met NVIDIA's model. The live replies were written for the old prompts.
2. **The creative checks are lexical heuristics** (fragments, generic closing lines, dangling references, spec lists, shot relevance). I tuned them so my own good fixtures pass and the live bad outputs fail; that is a small sample and a risk of overfitting. They will produce false positives and negatives.
3. **A verified editor concern now downgrades the status.** The editor model made false findings in the live run; the new verification removes the kinds I saw, but a plausible false concern will still send a good script to "needs creative editing".
4. **Hook ranking weights are a guess.** The Kin Kin ranking was decided by 0.001 between two hooks in one fixture.
5. **Page windowing is unchanged:** on short-line pages the safety guard sends the whole page to READ (about 4.3k tokens on the fixtures).
6. **Pacing numbers are my estimate** from realistic speech. They have not been validated against filmed creators.
7. **The engine is bigger** (about 2,100 lines of v2 source, up from about 1,300). It buys reliability; it is not simpler.
8. **One hook can be the whole brief** when only one passes (the lure replay ships a single hook).
9. **Unfilled gap:** nothing yet checks that the closing line follows from the concept beyond the lexical test.

## 6. Files

New in `src/engine/v2`: `semantics.ts`, `read.ts`, `hooks.ts`, `creative.ts`, `rewrite.ts`, `status.ts`, `info.ts`. Substantially changed: `pipeline.ts`, `prompts.ts`, `checks.ts`, `critic.ts`, `builders.ts`, `timing.ts`, `flags.ts`, `lessons.ts`, `recheck.ts`. Small: `derive.ts`, `speech.ts`, `replay.ts`, `schema.ts` (status fields), `server/edit.ts`, `site/app/app.js` (status label). Tests: `v2-fixes.test.ts`, `v2-live-replay.test.ts`, harness and two updated files. Tools: `model-compare-export.ts`. Nothing in the v1 engine, the libraries, the homepage, billing or accounts changed.

I stopped before any live testing, as asked.
