# BriefCraft creative engine: architecture review and redesign plan

Status: **proposal only**. No production code was changed, no NVIDIA calls were made, nothing was deployed or merged. This document is the only addition (`docs/engine-redesign/`). Branch: `claude/engine-foundations`.

Everything below is labelled as one of:

- **Measured**: read directly from the preserved generations or the code.
- **Reconstructed**: rebuilt offline from the code and the preserved brief (prompt composition, using the 3.9 characters-per-token ratio that reproduces the logged strategy-call tokens: 17,242 characters estimated 4.42k tokens against 4,435 logged).
- **Estimate**: a forecast. Needs a controlled test before it is believed.
- **Judgement**: my opinion.

---

## 0. The short version

**The engine is not under-ruled. It is over-ruled and under-directed.** Facts are now handled well. Creative direction is thin, and the machinery around it is heavy.

1. **63% of all input tokens in the last run were not new information.** About 49.8k of 78.6k tokens were the fact ledger (20.2k), the research JSON (10.9k), the system prompt (5.2k), settings and market text (3.4k) re-sent on every call, plus conversation history from retries (10.1k). (Reconstructed.)
2. **61% of the time (about 72 of 119 seconds) went on retry and repair loops** (hooks 2 extra attempts, script 2, review 2, the polish stage and the repair stage). These loops ended with a hook still failing the 4 S's and a script beat still at 3.2 words per second. (Measured stage times, attempt share is proportional: estimate.)
3. **Only about 6% of the creative-stage input was creative knowledge** (lessons, techniques, writing pass: roughly 950 of 15,100 first-call tokens across strategy, hooks and script). The rest is facts, rules and history. (Reconstructed.)
4. **The retrieved lessons were ignored because nothing in the system makes them matter.** The strategy has no field to record which lesson it uses. The script prompt wraps each example in four warnings not to copy it. The only lesson-related check *penalises copying* and none checks *application*.
5. **The engine's own 4 S's gate would reject two of the five hooks I consider good, and the review stage invents blockers.** I ran the current checks offline on my hand-written target (Section 9). Three of five hooks pass. The same gate previously let a failing hook through after three attempts, because the last attempt is accepted "with warnings". It is simultaneously too strict and not enforcing.
6. **The same false blocker appeared before the foundations work** ("names a destination", also in `evals/output-thinking/COMPARE.md`, fold-bottle). This is a design problem in how a free-text model review becomes a hard blocker, not a one-off.

**Recommendation: restructure, don't patch.** Replace the seven-stage chain (research, strategy, hooks, script, polish, review, repair: 14 calls in the last run) with **four calls** (read, direct, write, critique) plus at most two conditional micro-repairs. Move everything that can be calculated or templated out of the model. Make a **concept card** the single creative object that every later step follows. Keep the fact ledger, market profile and structured-fact extraction (they are the real gains) but render them compactly and once.

**Estimates (to be proven):** 4 calls typical (6 hard cap) against 14; about 14k input tokens typical against 78.6k; about 5k output against 12k; roughly 60 to 80 seconds against 120. Details and caveats in Section 8.

**What I would like you to approve** is in Section 10.12. Short form: approve the plan; then approve implementation in four offline-testable stages; then approve one small, budgeted live test series (about 12 to 16 generations) to learn whether the NVIDIA model is the ceiling.

---

## PHASE 1: Full architecture audit

### 1.1 What every model call receives and produces (measured from `pipeline.ts`, `prompts.ts`)

| # | Call | Temp | Max tries | Receives | Produces | Code gate on the reply |
|---|---|---|---|---|---|---|
| 1 | **research** | 0.2 | 3 | system prompt; settings JSON; user-supplied text; page text (first 15,000 chars); extraction rules | `product`, `evidence[1..12]` (id, fact, label, source, excerpt), `assumptions[]` | excerpt must appear in the source; duplicate ids. Price and availability are then added by code from the page's structured data. |
| 2 | **strategy** | 0.7 | 3 | system; settings; market block; **fact ledger**; **research JSON again**; lesson steps (1 or 2 lines); technique block; NO_INVENTIONS; THIN_INFO playbook | `audience` (5 fields), `strategy` (8 fields incl. rationale, cta, test_variation), `testing_recommendations` | schema only. No quality check, so it never retries. |
| 3 | **hooks** | 0.8 | 3 | system; settings; market; ledger; research JSON; strategy JSON; lesson "why"; technique block; the 4 S's text; NO_INVENTIONS; THIN_INFO; banned list | 5 hooks, each: angle, says, camera, on-screen text, why_relevant, viewer_motivation, a **four_s self-check** (4 sentences) | `checkHooks` (count, angle uniqueness, length, direction words), `checkFourS` (subject, stakes, simple, super-clear by regex and reading grade), copied-example, unsupported claims, inventions. After 3 tries the best attempt is **kept with warnings**. |
| 4 | **script** | 0.7 | 3 | system; settings; market; ledger; research; strategy; chosen hook; 4 other hooks; word target; writing pass; 1 or 2 voice examples with disclaimers; technique block; CTA rule; NO_INVENTIONS; shot-list rules; checklist rules | `beats[4..9]` (8 fields), `shots[5..8]` (**14 fields each**), `filming_checklist[]` | hook match; 0-3s opening; `checkScript` (timing, words, rushed beats); `checkShots`; `craftIssues` (14 further checks). Best attempt kept with warnings. |
| 5 | **polish** (conditional) | 0.5 | 5 | system; settings; market; **ledger again**; fact list; every beat; problem list; rules | beats 2..n (`says`, optional `camera`) | dialogue problems and per-beat word windows; adopted only if no worse |
| 6 | **review** | 0.2 | 3 | system; settings; market; ledger; research; all beats; hooks and shot actions; the review rules | 3 claims, `script_fixes[]` (zero-based `beat_index`), `creator_guidance` (dos, donts, can_adapt, must_say), `compliance` (disclosure, **free-text flags**) | claim grounding; `evaluateFixes` (length, resolves-the-problem, story). Best attempt kept. |
| 7 | **repair** (conditional) | 0.5 | 4 | the polish prompt with "restructure" allowed | beats 2..n | the problems list; adopted only if no worse |

After the calls, code runs: `reconcileReview` (audits the review's free text against the ledger), `filmTruthNotes`, market spelling and unit warnings, `checkWritingCraft` (advisory), `computeReadiness`.

Calls in the last run: **14** (research 1, strategy 1, hooks 3, script 3, polish 2, review 3, repair 1). The original run: 9.

### 1.2 Token and time breakdown, last run (measured)

| Stage | Calls | Input tokens | Output tokens | Time | Share of time |
|---|---|---|---|---|---|
| research | 1 | 5,861 | 1,234 | 12.2s | 10% |
| strategy | 1 | 4,435 | 424 | 5.4s | 5% |
| hooks | 3 | 18,528 | 2,923 | 30.4s | 26% |
| script | 3 | 20,903 | 3,907 | 33.4s | 28% |
| polish | 2 | 7,008 | 659 | 10.6s | 9% |
| review | 3 | 18,497 | 2,497 | 23.3s | 20% |
| repair | 1 | 3,345 | 330 | 3.5s | 3% |
| **Total** | **14** | **78,577** | **11,974** | **118.7s** | |

Original run for reference: research 5,861/1,249 (1 call); strategy 2,626/395; hooks 12,163/2,250 (3 calls); script 8,351/3,064 (2); review 8,033/1,614 (2). Total 37,034/8,572 in 85s.

Across the 53 older preserved briefs under `evals/output*` (several engine versions, so indicative only): script stage averaged 2.8 attempts and review 2.7; median 31.8k in, 9.5k out, 89s.

### 1.3 What a first call contains (reconstructed, tokens)

| Component | strategy | hooks | script | review | polish |
|---|---|---|---|---|---|
| system prompt | 370 | 370 | 370 | 370 | 370 |
| settings + market text | 259 | 259 | 259 | 259 | 259 |
| **fact ledger** | **1,557** | **1,557** | **1,557** | **1,557** | **1,557** |
| research JSON | 1,191 | 1,078 | 1,078 | 1,078 | (fact list about 150) |
| strategy JSON | n/a | 439 | 439 | n/a | n/a |
| lessons + techniques | 204 | 91 | 509 | n/a | n/a |
| task text, rules, beats | 838 | 1,199 | 1,499 | 2,114 | about 960 |
| **First-call total** | **4,419** | **4,993** | **5,711** | **5,378** | **3,300** |
| Average actually sent (all attempts) | 4,435 | 6,176 | 6,968 | 6,166 | 3,504 |

The gap between the last two rows is conversation history: each retry appends the full previous reply and a problem list. Retry history cost about 10.1k tokens in this run.

The research call is 5,861 tokens, of which about **3,850 are page text**. I checked the preserved page: every product fact (description, 35ml, 30 washes, loaders, grey water, ingredients, price, availability) sits in the first **3,300 characters**. By character 4,200 the text is the shop's navigation menu (categories, brands, supplements). **Roughly 72% of the page text the research call reads is site navigation.** (Measured on the Kin Kin page. Other retailers will differ.)

### 1.4 Findings

#### Duplicated information (measured / reconstructed)

- The **ledger and the research JSON describe the same facts twice**, both sent on every creative call. The ledger adds `may_say` (which restates the statement) and `must_not`. Ledger: 1,557 tokens × 13 calls = **20.2k tokens (26% of all input)**. Research JSON: about 1.1k × 10 calls = 10.9k.
- The ledger repeats rule text. The "wording from the listing, not an independent safety finding..." sentence appears on four claims (c1, c5, c7, c9). Each claim's `statement`, `quote` and first `may_say` are near-identical.
- **Campaign settings are turned into "facts."** Evidence e11 and e12 ("Target audience is...", "Campaign objective is Consideration on TikTok...") are in the evidence list, then in the ledger as c10 and c11 with `kind: "safety"` (a mislabel), then sent to every call as needs-confirmation items. The settings JSON already carries them. The research prompt tells the model not to do this.
- Settings are sent three ways: the `settings` source, the user-supplied text, and the ledger's c10.
- NO_INVENTIONS (713 characters) is pasted into strategy, hooks, script, polish and repair prompts; the same bans are *also* implemented as regex checks.
- The 4 S's are specified three times: in the hooks prompt, in the review prompt (as a hook review task), and in code. The model also writes its **own four-sentence 4 S's self-check** for each hook (about 400 output tokens per attempt, 1.2k over three attempts) which no decision uses; the code recomputes the answer.
- The review is asked to re-judge hooks and script lines the code already checked.
- The creator guidance contains **12 dos and 11 donts**, of which the model wrote generic ones, the ledger added `c3:`, `c4:`, `c12:` rules, and `filmTruthNotes` added three near-identical "sets up a test, film the genuine result" lines (one on the CTA).
- Three flags in the final brief describe the same thing: the model's `script_fixes[].problem`, the audited flag, and the `blockers` text.

#### Conflicting instructions (measured)

1. **Five different word windows** for the same script: total 57-75 words (0.85-1.15× in `checks.ts`), per-beat 0.95-1.2× in `pipeline.ts` (`beatRanges`), 0.8-1.35× in `craft.ts` (`beatWordWindow`, for review fixes), "rushed" above 3.4 words per second, and the prompt says "aim for 66, because scripts usually come out short." That last sentence pushed the writer up: the new script came out at 72 words (about 33 seconds of speech).
2. **Beat numbering has three conventions.** The review prompt says "index from 0" and returns `beat_index`; polish and repair use beats numbered from 1; `blockers` print `beat_index + 1`; the model's own free-text flags say "Beat 1" or "Beat 4" for what is really beat 2 and beat 5. That is the cause of the stale numbering seen in the last brief ("Beat 4 original CTA names a destination": the CTA is beat 5).
3. **The CTA guidance contradicts itself.** The prompts ban the "search the name and have a look" ending; `checkCta` (`craft.ts:118`) tells the writer to use "a plain next step (for example 'Search the product name')"; `coach.ts` flags the stock "search ... have a look" ending. The review prompt tells the reviewer to replace any CTA that "names a destination" with "a plain next step." The result: CTAs get *replaced with the generic version*. (The new run's CTA is the review's replacement, and both runs' CTAs scored 3/10 in my ratings.)
4. **The hook prompt demands five fixed angles** ("problem", "demonstration", "comparison", "social_proof_or_question", "curiosity") and also "five different reasons to stay." A laundry liquid with no supplied competitor still has to produce a comparison hook ("Kin Kin pour versus big glug") which the review then flags as "introduces a competitor bottle."
5. **The 4 S's contradict each other under an eight-word cap.** STAKES must "explain what the answer changes for this viewer," SUPER CLEAR must be one sentence of 5-7 words, and NO_INVENTIONS says questions and tests are safest. The model's only way through is a short generic question, which is what the baseline hooks look like.
6. **The strategy prompt wants "a real person in a real moment" and also "never invent a personal history."**
7. **"Write the spoken take first, as a voice note"** while the output schema is a timed beat table with eight fields.

#### Excessive prompt length (reconstructed)

- 7,087 characters (about 1.8k tokens) of context sit in front of every creative prompt before the model reads a task. The ledger alone is 6,072 characters.
- The research call reads 15,000 characters of which about 72% is navigation.
- The system prompt is repeated on every attempt (370 tokens × 14).
- Shots: each shot has **14 fields** (`timestamp`, `duration_s`, `n`, `lighting`, `movement`, `angle`...). `n`, `timestamp` and `duration_s` are derivable from the beats. The model writes them, then the code validates them, and fails the stage when they disagree.

#### Rules that discourage natural writing (judgement, with evidence)

- `EXPERIENCE` regex (`craft.ts:492`) blocks `i (opened|poured|loaded|tested|used|was|were|had|got|went|needed|wanted|kept)`. It cannot tell "I poured it last week" (invented history, correct to block) from "I wanted to see how far it goes" (natural narration, wrongly blocked). It is a word list, not a tense test.
- `OUTCOME_*` regexes (`craft.ts:419-427`) were written for bag and bottle products ("fits", "slides", "stays", "folds up", "takes up half"). They are product-specific and fire on ordinary sentences.
- The **attribution template became the script's voice.** The ledger's `may_say` is `The listing says: "..."`. The review applied "The listing says approximately 30 washes from this bottle" into the final dialogue. A repair that fixed a *factual* problem introduced a *voice* problem. Attribution is a disclosure of source and can live in on-screen text ("Per the product page") while the voice stays natural.
- `checkWritingCraft`: "No question after the hook" pushes every script towards a question in the middle. Advisory, but in the prompt loop it is reported as a flaw to fix.
- `rankHooks` and the 4 S's stakes heuristics reward a short list of "problem words" (`slide|slip|leak|spill|stick...`) and question starters (`can|will|does|should...`), so hooks converge on yes/no questions. See Section 9: three of my five target hooks pass; two that I consider interesting (a label-read and an ingredient surprise) fail the stakes heuristic because stakes for a specific reader (septic-tank owners) are invisible to a regex.
- The hook rule "makes sense with sound on and no captions" ignores that the on-screen text and the first frame are part of the hook.

#### Constraints that compete with creativity

- Hook count fixed at exactly 5, one per fixed angle, all passing: forces filler hooks and extra loops.
- Script beat count 5-7 for 30s and "beat 2 must make sense after any opening" (because the five hooks are generated first and must all cut to the same body) means the body is *written for no hook in particular*. Hooks are written before the script and the body is then forced to fit them. The creative direction runs hook, then body; it should run concept, then hook and body together.
- The ledger's `must_not` text is written as prohibitions per fact. The writer sees roughly 13 facts, 20 prohibitions and 5 hooks, but no *invitation*: nothing says what is interesting about the product or what the viewer should leave understanding.

#### Repairs that introduce new problems (measured)

| Repair | Fixed | Introduced |
|---|---|---|
| Review fix on beat 2 | attributed the 30-washes figure | document-style voice ("The listing says approximately 30 washes from this bottle"), 16 words in 5 seconds (3.2 wps) |
| Review fix on CTA | "names a destination" | generic CTA ("Check the listing ... to see if it's right for your wash"); the flag itself was false |
| Rejected fix on beat 5 (13 words against a 14-24 window) | nothing | a blocker "Beat 5 needs a person" that flipped `creator_ready` to false. The fix was rejected for **length**, but the *problem it described* (a destination) was never verified. |
| Polish stage (2 attempts) and review | beat 2 at 18 words in 5s | after both, beat 2 is still 16 words in 5s (3.2 wps) |
| Repair stage | | "the rewrite was no better"; the earlier lines were kept and flagged |
| Hooks stage, 3 attempts | | Hook 5 still failed the Subject check and was **kept**; the warning was recorded twice |

#### Knowledge lessons retrieved but ignored (measured; diagnosis in Phase 4)

Retrieved: `food` ("limit") and `pets` ("prediction"), plus the techniques `lead-objection` and `one-real-task` and the closing `check-your-own`. Reflected in the script: the measured dose (but the baseline already had it). Not reflected: prediction (no guess or bet), the objection-first opener, the check-your-own closing.

#### Information that can be calculated without AI

| Currently model-written | Can be computed or templated |
|---|---|
| Shot `n`, `timestamp`, `duration_s` | from beat times (beats own the timeline) |
| 3 "claim slots" in the review | choose from the ledger by what the script actually says |
| `disclosure` text | already from the market profile (done); the model is still asked for it |
| Creator guidance dos/donts | most of it from the concept card, the ledger rules and the shot list, as templates, with no internal ids |
| Filming checklist | from shot props and product placement |
| `testing_recommendations`, `test_variation` | the two non-chosen concept cards |
| Hook `viewer_motivation`, `why_relevant`, `four_s` | from the concept card (motivation, angle) and code (4 S's) |
| Hook ranking and lead choice | code, from the 4 S's and filmability |
| Per-beat word budget | seconds × speaking rate, one function |
| Arithmetic from verified facts | e.g. 1,050ml ÷ 35ml = 30; $10.00 ÷ 30 = $0.33 (derived facts, flagged as derived) |
| Flags | codes plus templates; model text only as an evidence quote |
| Readiness | deterministic over structured findings |

#### Unnecessary model calls (judgement)

- **polish** and **repair**: two stages that rewrite the same lines for length and wording. A good write call, given explicit per-beat budgets, rarely needs them; when it does, one targeted call can do both.
- **hooks as a separate call**: hooks are the opening of the same idea the script serves; separating them creates the "body must fit any hook" problem and a loop of its own.
- **strategy as a separate call**: one call produced 424 output tokens with no quality gate, an inexpensive and *weak* step. The creative direction deserves more thought, not less, and belongs with candidate concepts.
- **review as a generator**: claims, guidance, disclosure and flags can be built in code. A model is useful here only as an *editor* with a rubric (Phase 6).

### 1.5 Inventory of the deterministic checks (judgement, from reading the code and the 2 preserved runs)

| Check | Verdict | Why |
|---|---|---|
| word and timing windows (`checkScript`) | keep, **one source of truth** | measurable |
| beat continuity, shot coverage | keep, but compute shot times instead of asking the model | measurable |
| banned phrases, stage directions in dialogue, links | keep | high precision |
| fact ledger, `interpretationIssues` | keep; **extend to hooks, on-screen text, shots, guidance** | the foundations gain; it missed "small cup" in a hook |
| `checkCta` (destination detection) | keep; fix its suggested wording; make it the **only** source for CTA blockers | the reviewer's CTA flag was false |
| invented experience, testimonial, urgency | keep; make **tense-aware** | word lists block natural narration |
| outcome claims (`OUTCOME_*`, `ABSOLUTE`) | convert to ledger-based checks (numbers, units, absolutes) plus a critic question | product-specific word lists |
| 4 S's | keep Subject, Simple (units exempt) and One-idea; **move Stakes to the critic** | stakes regex misses audience-specific stakes |
| `checkHookPayoffs`, `checkGenericScript`, `checkRepetition`, `checkWritingCraft` | **advisory metrics**, not loop triggers | lexical overlap; useful signals, poor gates |
| `evaluateFixes`, `checkRewrite` | remove with the review rewrite | rewrote lines then argued about length |
| `filmTruthNotes` | replace with the concept's `left_open` field | fired on a CTA |
| `reconcileReview` | replace with structured flags validated by quote | free text is the root cause |
| `computeReadiness` | rewrite over hard vs advisory findings | produced both false positives and false negatives |

---

## PHASE 2: Creative strategy system

### 2.1 Principle

Establish the **creative direction before any dialogue exists**, as hypotheses, and make every later step reference it. The strategy is a set of labelled bets, not facts about customers.

Each strategic field carries a status:

- `F` fact (cites ledger ids)
- `H` hypothesis (a consumer motivation, objection or interest; `basis` says why plausible; never spoken as fact)
- `D` demonstration (an action the camera can capture)

### 2.2 The ten questions, and where each is answered

| Question | Answered by | Status |
|---|---|---|
| Who would actually purchase it? | `viewer` | H (from category + settings audience) |
| What problem might they be experiencing? | `situation`, `tension` | H |
| What outcome do they want? | `motivation` | H |
| What objections might prevent purchase? | `objection` | H, plus F where the listing answers one |
| What would make them stop scrolling? | `opening_visual` + `hook_promise` | D |
| What makes this product interesting? | `interesting_because` (an *unexpected, specific detail from the facts*) | F |
| What can genuinely be demonstrated? | `demo` | D |
| What can the verified facts support? | `fact_ids` and `may_not_claim` | F |
| Why would someone continue watching? | `tension` and `story` | D |
| What should the viewer understand by the end? | `payoff` | F/D |

### 2.3 Working across unfamiliar industries

The engine should never rely on knowing the industry. It relies on **signals read from the verified facts** (Section 3.3): quantities, a derivable calculation, a visible attribute, a surprising listed detail, an audience-specific condition, a stated limit, a price, steps of use. Where a signal is missing, the framework that needs it is simply not offered. For a product with almost no facts the direction falls back to a *single honest exploration* (a product walk-through with one open question), which is already what `THIN_INFO_PLAYBOOK` intends, but as a first-class concept instead of a paragraph at the end of three prompts.

### 2.4 Where the work happens

One call, **DIRECT**, takes the compact ledger, settings, market line, the 3 or 4 retrieved lesson cards and the shortlisted frameworks, and returns three candidate concepts plus a recommendation. Code then validates (every fact id exists and is verified; a demo action exists; concepts differ), scores and picks. This replaces the strategy call *and* the hooks call (Phase 8).

---

## PHASE 3: Creative concept development

### 3.1 The concept card (about 220 tokens each)

```json
{
  "id": "A",
  "angle": "claim-check",                 // framework id from 3.2
  "viewer": "...",                        // H
  "motivation": "...",                    // H, one clause
  "basis": ["c3","c4"],                   // fact ids the concept rests on
  "interesting_because": "...",           // F: the surprising or checkable detail
  "tension": "...",                       // the question the viewer wants answered
  "technique": "one-line psychological device (e.g. 'check the claim yourself')",
  "opening_visual": "...",                // D: first frame, what the hands do
  "hook_promise": "...",                  // what the video will answer
  "story": ["hook", "setup", "proof", "turn", "payoff+cta"],  // 4-6 beat purposes
  "product_entry": "beat 2, as the thing being measured",
  "demo": "...",                          // D: the filmable action
  "left_open": "...",                     // what the footage decides, never scripted
  "payoff": "...",                        // what the viewer understands by the end
  "cta_reason": "...",                    // why this next step follows from the tension
  "may_not_claim": ["cleaning performance", "price comparison"],
  "lesson_use": { "lesson": "food", "principle": "limit", "applies_as": "...", "shown_in_beat": 2 }
}
```

The writer follows **one** card. The other two cards are retained as the A/B test suggestions (replacing the model-written `test_variation` and `testing_recommendations`).

### 3.2 Framework set and when each is eligible

Thirteen frameworks you listed. Each has a **hard eligibility rule** (the evidence it needs) and **soft affinities**. Code computes eligibility from the ledger and settings; the model chooses among the eligible ones (cannot pick an ineligible framework; can propose a variant with a cited reason).

| Framework | Needs (hard) | Strengthened by | Disqualified when |
|---|---|---|---|
| Curiosity and reveal | one surprising, specific verified detail | listing, ingredients, a derived number | nothing unusual in the facts |
| Prediction and demonstration | an action with an observable result the creator can leave open | measurable quantity; a visible attribute | outcome cannot be filmed in the time |
| Honest product testing | a use the camera can run end to end | consumable, tool, wearable | requires long-term use or private data |
| Everyday inconvenience | a *stated* everyday constraint (size, storage, steps) | dimensions, capacity, folding | no stated constraint (would be invented) |
| Cost breakdown | a price and a quantity or duration | per-use arithmetic | price can't be quoted (market rules) |
| Comparison and contrast | two things the creator *owns or supplied* (including the product against its own alternative states, e.g. two settings, sizes, steps) | variants, modes, sizes | the only comparison is an unnamed competitor |
| Objection handling | a stated or likely objection that a verified fact answers | spec that directly addresses it | the answer is a performance claim |
| Educational discovery | several useful facts a viewer may not know | ingredients, materials, compatibility | single-fact products |
| Visual transformation | **supplied** before/after or a visible process the product shows | texture, colour, assembly | the transformation is a result claim |
| Product exploration | at least 2 visible features | physical object with parts | digital-only |
| Unexpected use cases | a stated alternative use | listing says so | invented use |
| Myth testing | a widely held belief the creator can test *without a claim about the product's result* | quantity, method | the myth needs a performance claim |
| Scenario-based storytelling | a stated user scenario (from settings or listing) | condition-specific facts (e.g. septic safe) | scenario requires an invented person |

### 3.3 How the engine selects: signals first, framework second

1. **Extract signals** (code, from the verified ledger and settings, deterministic):
   `quantities`, `derivable_arithmetic`, `price`, `surprising_detail` (an ingredient or attribute rare for the category: the model flags up to two in READ, cheap), `visible_attributes`, `constraints`, `condition_specific_facts` (e.g. septic safe), `steps_of_use`, `variants`, `audience_scenario`.
2. **Eligibility** against the table above.
3. **Shortlist**: top four eligible frameworks by affinity, always including one *not* used most recently in this workspace (a diversity nudge, cheap and deterministic).
4. DIRECT writes one concept per shortlisted framework (three of them) with the lesson application filled in.
5. **Validate and choose** (code): every `basis` id is verified; `demo` contains an action verb and only props the user could plausibly have; concepts differ (framework ids and a lexical difference); `may_not_claim` is not violated by the card's own text; then pick the model's recommendation unless code vetoes it, in which case the next one.

For Kin Kin, signals extracted from the preserved facts: quantity (35ml, 30 washes, 1,050ml), derivable arithmetic (1,050 ÷ 35 = 30; $10.00 ÷ 30), a surprising detail (rain water in the ingredient list), condition-specific facts (grey water and septic safe, front and top loaders), price. Eligible: claim check (cost breakdown + curiosity), honest test, educational discovery (label read), scenario. Not eligible: comparison (no supplied comparator), visual transformation (no supplied result), myth testing (no myth without a result claim), unexpected uses.

---

## PHASE 4: Knowledge library application

### 4.1 Why the food and pets lessons barely appeared (diagnosis)

1. **No place in the strategy to use them.** `StrategyOut` has no lesson field. The strategy sees the lessons as one-line `steps` and nothing it returns records whether it used them, so the hooks and script cannot inherit a decision that was never made.
2. **The writer sees the example last and warned.** The voice example arrives after the writing pass, wrapped in "WRITING EXAMPLE ONLY... Do not reuse the lines, props, facts, outcomes..." and "End example... write fresh words." Four hedges teach "this is dangerous". Then `copiedExample` checks and the `example_copy` loop punish similarity.
3. **Nothing rewards application.** No check, no critic question, no field. The engine verifies the writer did *not* copy; it never verifies the writer *learned*.
4. **The examples are far from the product and contain first-person invented context** ("I've put the tunnel right next to the box it came in"). That collides with NO_INVENTIONS. A cat tunnel and a jar of jam need an *explicit translation step* to a laundry bottle; nothing requests one.
5. **The second lesson was chosen on weak signal.** "Prediction" was picked because the regex `uncertain` matched words like `enough`, `work`, `last`, `fit`, `clean`, `hold`: present in nearly every product description. The retrieval is "which regex fired most", not "which principle is the best bet for this product".
6. **Prompt position and dilution.** The lesson block (about 509 tokens) sits among about 1,500 tokens of rules in a prompt with 5,700 tokens of facts. Lessons are about 6% of the creative input.
7. **Lessons carry the whole example and no mapping.** The model gets spoken text and a "picture" but not the *reason it works* in a transferable form.

### 4.2 Proposed system: lessons as transferable principle cards, applied by the concept

**Library change (authoring, no code):** each lesson becomes a card of about 120-150 tokens:

```
principle   : "Turn an amount into a challenge with a visible finish line."
works_when  : "a measurable quantity or limit is in the verified facts"
does_not_when: "no quantity is stated; the 'limit' would have to be invented"
move        : "Pick one quantity. Give it a visible reference. Leave the result open."
flat_vs_spoken (pair, annotated): 
   flat   : "Apply the spread evenly to toast."
   spoken : "See that corner with no jam? That's where I'm starting."
   why    : "A visible reference point replaces an instruction; the voice names what to watch."
do_not_borrow: ["jam", "toast", "spoon", "'one spoonful'"]
```

Retrieval returns at most **2 cards** by principle fit (required signal present), never by category name alone, and **zero** when no signal is present.

**In DIRECT, each concept must fill `lesson_use`:**

```
"lesson_use": { "lesson": "<id or none>", "principle": "<in its own words>",
                "applies_as": "<what this means for THIS product>",
                "shown_in_beat": <number> }
```

The model may answer `"none"` with a one-line reason (irrelevant lessons are never forced).

**Verification:** code checks that `shown_in_beat` exists, and the **critic** answers one question about it with a quote ("quote the words or action in that beat that show the principle, or say it does not"). The score is "applied / partly / not". Copying remains checked, as now, by `copiedExample`, but it moves from loop trigger to advisory unless it is a verbatim 8-word run.

### 4.3 Will a few excellent examples beat many general instructions?

**Honest answer: unproven here, but there is circumstantial evidence and a cheap way to test it.** The engine currently sends about 950 tokens of creative knowledge inside 15,000 tokens of everything else and the output looks like the baseline. In my judgement (Judgement label) models at this scale follow *concrete transformations* better than abstract directives, and are more affected by instruction *dilution* than by instruction *scarcity*. The test (Section 10.10, E2) holds the facts and the concept constant and varies only the guidance: (a) the current writing pass, (b) two annotated example pairs, (c) none. If (b) does not beat (a) on the blind rubric across 4 products, the lessons stay as concept-card metadata only and the writing guide becomes the lever.

---

## PHASE 5: Natural dialogue

### 5.1 The speech kit (replaces `writingPass`, `NATURAL_CTA`, `THIN_INFO_PLAYBOOK` in the write call; target about 330 tokens)

```
You are writing what one person says to their phone, not what an advert says.
- Speak, don't read: contractions, short sentences next to longer ones, a thought that continues.
- One idea per beat. Each beat has a job: hook / setup / proof / turn / payoff / next step. Put the job in "purpose".
- The picture shows what happens. The voice says why it matters or what to watch for.
- Introduce a fact by doing something with it: "this line is the most the listing says" while pointing, not "Product features: ...".
- Maximum two spec items in the whole script. Each one is followed by why it matters, or it is cut.
- Present-tense narration of what you're doing is fine ("I'm pouring"). Never claim a past: no "I used to", "I've always", "since I switched", no habits, no results you haven't filmed yet.
- Anything not yet shown is a question, a test or "let's see". Never announce a result.
- Where a fact must be attributed, say it lightly once ("the listing says..."), then put "Per the product page" on screen.
- Answer the hook's promise before the next step. The last line is a next step the viewer can do now.
- Never put filming directions in the spoken text.
```

### 5.2 New schema pieces

- Each beat gets `purpose` (one word). It makes the critique checkable ("does each beat have a job") and costs about 40 output tokens.
- A **creator observation slot** (`delivery: "creator_observation"`): a beat where the creator says, in their own words, one short true sentence about what they actually see. This is how a script can contain an honest payoff **without scripting a result**, and it avoids "invented experience". The brief tells them the limits ("Say only what you can see. No claims about stain removal.").
- `on_screen_text` becomes the place for attributions and source tags.

### 5.3 Deterministic speech metrics (advisory, shown to the owner, not loops)

words per second per beat; longest sentence; sentence-length spread; contraction rate; count of spec nouns; count of consecutive imperatives; "document phrases" ("the listing says" appears more than once; semicolons; lists of three or more). These replace today's regex heuristics as *measurements*; the critic gets them as input.

### 5.4 Invented experience, done by tense and person rather than word list

Block: past-tense first-person experience, habitual aspect ("always", "usually", "every morning"), testimonials, results stated before footage. Allow: present-progressive actions, future intent, imperatives to the viewer, questions, quoted attributed facts. This replaces the blunt `EXPERIENCE` list.

---

## PHASE 6: Creative quality control

### 6.1 What is deterministic and what is a judgement

| Question | Type | How |
|---|---|---|
| Does the hook create genuine curiosity? | **judgement** | critic, quote required |
| Does the script deliver what the hook promises? | **both** | code: the concept's `hook_promise` terms appear in a proof beat; critic confirms with a quote |
| Is there a logical connection between beats? | **judgement** | critic, per beat-pair, with the `purpose` chain |
| Would a real person say these words? | **both** | code: speech metrics; critic: "read aloud, which line would you change?" |
| Does the product appear naturally? | **both** | code: product named by beat 2 and not named more than 3 times; critic: natural or forced |
| Is the demonstration possible to film? | **both** | code: demo action has verb + prop, shot times valid, no unfilmable verbs; critic: props and time realistic |
| Does each sentence earn its place? | **judgement** | critic: names the weakest sentence and why |
| Are product benefits supported by evidence? | **deterministic** | ledger interpretation check on all spoken and on-screen text, hooks included |
| Does the CTA give the viewer a reason to act? | **both** | code: CTA exists and has no unsupplied destination; critic: does it follow from the tension |
| Is the timing comfortable aloud? | **deterministic** | per-beat words per second against one table |

### 6.2 The critic (one call, low temperature)

Input: the concept card, final script, hooks, speech metrics and deterministic findings (about 2.2k tokens). Output (about 450 tokens), for each of ten criteria:

```
{ "criterion": "hook_curiosity", "verdict": "pass|weak|fail",
  "quote": "<exact words from the script>", "reason": "<=20 words", "fix_hint": "<=20 words" }
```

Rules that fix the old review's faults:

1. **A finding with a quote that is not in the script is discarded** (logged in the audit, not shown).
2. **No numeric scores from the model** (they inflate and drift). The critic returns verdicts; the pipeline derives a creator-quality band from counts of weak and fail.
3. The critic **does not rewrite** and does not decide readiness.
4. **Hard blockers come only from deterministic checks** (unsupported claim, invented experience, missing or unsupplied CTA, lead hook failing Subject, timing outside the window by more than one beat budget). Critic findings create `advisory` notes. This ends contradictory outcomes: one source of truth for each decision.
5. If any criterion is `fail` on a specific beat, one **targeted rewrite call** receives only that beat, its neighbours, the finding and the budget, and is adopted only if the deterministic checks do not get worse and the critic's quote is no longer present. Maximum one such call.

### 6.3 Calibrating the critic

Before it is trusted it must reproduce known verdicts: the baseline script (spec-list dialogue, no payoff, weak CTA) must receive weak or fail on natural speech, CTA, delivery of the promise; the new script (document voice) must fail the same on natural speech. This is a controlled live test (Section 10.10) with a handful of calls; the harness and parsing are tested offline with recorded replies.

---

## PHASE 7: Fixing the regressions

Each fix targets a root cause, not the symptom. All keep the ledger, the market profile and the structured facts.

| Regression | Root cause (measured) | Fix |
|---|---|---|
| **Invalid hooks pass the 4 S's gate** | After three attempts `runStage` keeps the best result with warnings. `rankHooks` orders but never excludes. Hook 5 failed Subject yet shipped, and the warning was recorded twice. | A hook that fails **Subject, Simple (units exempt) or One-idea** is excluded from the list. Fewer than three passing hooks triggers **one** micro-call for the missing slots. The lead hook must pass; otherwise the next passing hook leads. Show "needs rewrite" rather than hiding a weak hook the user may want. Stakes moves to the critic. De-duplicate warnings. |
| **Unsupported household-unit doses in hooks** | `interpretationIssues` is called with the script beats only (`craft.ts:276`); hooks, on-screen text, shot actions and guidance are not checked. "Small cup" in Hook 5 passed. | Run `interpretationIssues` over every spoken or visible string: hooks, on-screen text, shot actions, guidance, checklist. |
| **Incorrect beat numbering** | Three conventions (0-based `beat_index` in review, 1-based in polish, free-text "Beat N" written by the model). | Beats get stable ids `B1..Bn` shown in every prompt and used in every structured finding. Flags are `{target:"B2", code, quote}`; the text shown to people is **rendered by code** from the id. Model free text never contains a beat number that code prints. Add a test: no output string contains "Beat N" except from the renderer. |
| **False CTA flags** | The review prompt's instruction ("if a CTA names a destination... replace it") primes the reviewer to flag any CTA; the blocker is created when the *length* of the replacement fails, without ever checking the *problem* (`pipeline.ts:381`). | The CTA detector (`checkCta`) is the **only** source of CTA findings. The critic may comment on CTA *effectiveness*, never on destinations. A model finding must carry a verifying quote or it is dropped. |
| **Internal claim ids in creator guidance** | `reconcileReview` prefixes added rules with `c3:`, `c4:`. | Guidance is rendered from templates and rule text without ids. Ids live in a separate `internal_notes` structure and never reach the creator view. Add a test that scans creator-facing strings for `\bc\d+\b`, `e\d+`, "ledger", "listing says:" duplicated. |
| **Prompt instructions leaking into customer output** | Flags are free model text ("Opening-hook fixes require human review per instructions"). | Flags become codes with templates written by us. A test measures n-gram overlap between prompt text and any user-visible string and fails above a threshold. |
| **Excessive words within beats** | Prompt says "aim for 66 because scripts come out short" (the opposite of the observed problem), five different word windows, and no per-beat budget in the *first* write call. | One `timing.ts`: budget per beat = seconds × 2.2 × [0.85, 1.1]. The write prompt prints each beat's budget **as a number next to its time range** and the total target with **no "scripts usually run short"**. Code validates with the same function. A beat over budget is fixed by the targeted rewrite (Phase 6) or flagged, never ignored. |
| **False creator-readiness decisions** | Readiness mixes model free text and code. Baseline: ready while carrying an unsupported dose. New: not ready on a false flag. | Readiness = no hard blockers (deterministic, quoted). Advisory notes never change it. Negative-control tests: a seeded unsupported claim must block; a clean script plus a false critic finding must not. |
| **Contradictory review outcomes** | Model flags vs code checks vs rewriting rules disagree, and each can add a blocker. | One arbitration layer: model findings are *evidence for advisory notes only*; each decision (readiness, claim status, CTA validity) has exactly one deterministic owner. |

**Additional defects found in the audit and fixed in the same work:**

- campaign settings are not evidence: strip `e11`/`e12`-type items in code; mislabelled `kind: "safety"` on a campaign setting; evidence ids with gaps (e10 missing, c12 vs e13): renumber contiguously after filtering.
- `filmTruthNotes` fired on the CTA: remove (replaced by `left_open`).
- Warning duplication (hook 4 S's warned twice).
- "Review flagged the opening hook: assumes a viewer habit" about a plain question: critic findings must quote.

---

## PHASE 8: Efficiency

### 8.1 What changes and the expected effect

| Change | Mechanism | Expected effect (estimate) |
|---|---|---|
| **Read only the product block** | Window the page text around structured data and the first product section; keep the full 15,000 characters only if fewer than 3 facts are found | about -2.5k input on READ (measured: 72% of this page's text is navigation) |
| **One compact fact card, sent once per call** | Merge ledger and evidence into `id|status|fact|"short quote"` lines plus a rule legend (`R1..R6`, defined once); drop `may_say`; drop campaign settings and needs-confirmation items from creative prompts (keep in audit) | ledger 1,557 to about 450 tokens; send to only 3 calls instead of 13 |
| **Remove duplicated research JSON** | Creative calls get the fact card only | about -10.9k |
| **Stage-specific context** | DIRECT sees all facts and lessons; WRITE sees concept card + only the facts the concept cites (+ the "may not claim" list); CRITIC sees the script, the card and findings | per-call input 2.2-3.2k |
| **Merge compatible stages** | strategy + hooks into DIRECT; polish + repair + review-fixes into one targeted rewrite; review becomes the critic | 14 calls to 4 typical |
| **Soft gates, targeted repairs** | Don't resend the whole conversation; a repair sends only failing parts | removes about 10k history tokens |
| **Smaller output schema** | drop model-written `n`, `timestamp`, `duration_s`, hook `four_s`, `why_relevant`, `viewer_motivation`, shot `lighting`/`movement`/`angle` (default templates) | about -2.5k output per full pass |
| **Deterministic builders** | claims slots, guidance, checklist, disclosure, test variations, flags, readiness | about -1.5k output and one call's worth of input |
| **One shared rules block** | NO_INVENTIONS and the speech kit appear once per call, in the WRITE call, not 5 times | about -2k |
| **Caching** | cache READ results by page-text hash and prompt version (instant on regeneration); keep the system and rule text as a stable *prefix* so provider-side prefix caching can help if the endpoint offers it (unknown: to be tested, not assumed) | one call saved on repeats |
| **Structured outputs** | keep `response_format: json_object`; add per-stage schemas small enough for a repair of one field to be a one-field call | fewer whole-stage retries |

### 8.2 Forecast (**estimates only**)

| | Last run | Proposed, typical | Proposed, with one rewrite + one hook micro-call | Basis |
|---|---|---|---|---|
| Calls | 14 | 4 | 6 (hard cap) | design |
| Input tokens | 78.6k | about 14k (12-17k) | about 19k | compact ledger, windowing, no history, 4 calls |
| Output tokens | 12.0k | about 5k (4-6k) | about 7k | smaller schemas, no polish/repair |
| Wall time | 119s | about 60s (55-70) | about 80s | measured about 9-10ms per output token and about 1-2s overhead, from this run's stage times |

Per-call sketch (tokens, in/out): READ 3.3k/1.2k; DIRECT 2.6k/1.6k; WRITE 3.0k/2.0k; CRITIC 2.3k/0.5k → 11.2k in plus margin. The sum is under the 14k typical, to leave room for lessons and the speech kit.

**Do not trust these until the live series measures them.** Risks that would raise the numbers: the DIRECT call exceeding 1.6k output tokens (three concepts); invalid JSON causing retries; a critic call that needs the full script plus metrics.

### 8.3 Resisting the "one call per responsibility" trap

Creative responsibilities (audience, tension, hook, story) are *fields of one object*, not calls. The four calls map to four genuinely different jobs: reading a page (large input, low creativity), choosing a direction (high creativity, small input), writing (medium input, speech craft), and editing (fresh eyes, different role). Section 10.7 gives the option of folding CRITIC into WRITE if the live series shows the critic adds little.

---

## PHASE 9: Target example (**manually authored; not engine output**)

> **Label: manually authored target example.** I wrote this by hand from the verified Kin Kin facts in the preserved ledger. It is **not** output from the current engine, it was not generated by the NVIDIA model, and it has not been filmed or tested on viewers. It shows what the proposed architecture should aim at, and it was run through the current deterministic checks offline (results at the end of this section).

### Facts used (all verified, from the preserved ledger)

- vegan friendly, all natural, ultra concentrated laundry liquid (listing wording)
- 1,050ml bottle (c2)
- "never requiring more than 35ml per load" (c3)
- "approximately 30 washes" (c4)
- Organic eucalyptus and lemon myrtle essential oils (c5)
- suitable for front and top loaders (c6); grey water safe and septic safe (c7)
- contains no phosphorus (c8); ingredient list including rain water (c9)
- listed price $10.00 AUD, in stock at this shop (c12, c13)

Derived by arithmetic only, no new claim: 1,050 ÷ 35 = 30.

### Three distinct creative concepts

**Concept A: "Do the thirty washes add up?"** (claim check: cost breakdown + honest test) *Recommended for the full script.*

- Viewer (H): a household buyer weighing a concentrate who has seen "30 washes" on labels and wonders if numbers like that mean anything.
- Motivation (H): wants to know whether a claim is real before paying.
- Interesting because (F): the two listed numbers can be checked against each other in one line of arithmetic.
- Technique: *check the claim yourself*; the creator doesn't ask for trust, they show the sum.
- Tension: does the label's arithmetic hold, and does that dose then do a load?
- Opening visual: pours to the 35ml line of a clear jug beside the 1,050ml bottle.
- Hook promise: the maths gets checked on camera.
- Story: hook, the dose line, the sum, the honest wash, the viewer's own sum.
- Demo: pour 35ml, calculator on screen, load into drawer, start; later show the opened door.
- Left open: what comes out of the wash (the creator says what they truly see).
- Payoff: the listing's numbers are consistent with each other, and the viewer can run the same sum.
- CTA reasoning: the video's question was "does it add up"; the next step is the viewer's own sum plus the listing.
- Lesson use: `food` / **limit**. "One quantity with a visible reference point and an open result." Applies as: 35ml line on a jug. Shown in beat 2.

**Concept B: "Septic tank households: read the label with me"** (scenario + educational discovery)

- Viewer (H): someone who sends laundry water to a septic system or garden and has to read labels for that reason.
- Motivation (H): avoid products they can't use; wants to see exactly what the label says.
- Interesting because (F): the listing says grey water safe and septic safe, no phosphorus, and the ingredient list includes rain water and coconut-derived surfactants.
- Technique: *show the evidence on the label*; each claim is read at the source.
- Tension: what does the label actually say for my situation?
- Opening visual: a finger under "grey water safe and septic safe" on the back label.
- Hook promise: a label read-through for septic households.
- Story: hook, who this is for, the three label items, the ingredient surprise, what the label does not tell you, next step.
- Demo: back label in frame, one item at a time; no result.
- Left open: nothing about performance. The video says plainly the label does not say how well it cleans.
- Payoff: what the listing says on septic, phosphorus and ingredients, and what it doesn't.
- CTA reasoning: read the full ingredient list on the listing for your own system.
- Lesson use: `household` / **space** does *not* apply (no placement problem); the concept records `lesson: none, reason: no spatial constraint in the facts`.
- May not claim: environmental benefit beyond the listing; performance; "safe for your septic" as a guarantee.

**Concept C: "Is 35ml a lot or a little?"** (visual measure + prediction)

- Viewer (H): someone who free-pours laundry liquid and has no idea what 35ml looks like.
- Motivation (H): curiosity about quantity.
- Interesting because (F): the dose line is a physical, visible quantity.
- Technique: *invite a guess*: "which line do you think 35ml reaches?"
- Tension: the viewer's guess against the actual pour.
- Opening visual: three marked glasses, creator pours to the one that matches the line.
- Hook promise: you'll see what 35ml is.
- Story: hook, the guess, the pour, the bottle for scale, what the listing says it's for, next step.
- Demo: pour into a clear jug, compare to the bottle.
- Left open: the viewer's guess.
- Payoff: 35ml in a clear jug, next to a 1,050ml bottle.
- CTA reasoning: pour your own and compare.
- Lesson use: `pets` / **prediction** applies (invite a guess, leave space for the result). Shown in beat 3.

### Five genuinely different hooks

| # | Hook | Angle | Opening visual | Engine 4 S's (current code) |
|---|---|---|---|---|
| 1 | "Can 35ml of Kin Kin do a load?" | honest test | pours to the 35ml line | passes all four |
| 2 | "Do Kin Kin's thirty washes add up?" | claim check | jug and bottle, "1050ml ÷ 35ml = ?" on screen | passes all four |
| 3 | "Is this laundry liquid septic-tank safe?" | scenario, label read | finger under the label line | fails Stakes (regex) and Simple (reading grade) |
| 4 | "This laundry liquid lists rain water." | curiosity, ingredient detail | finger on the ingredient list | fails Stakes (regex) |
| 5 | "How much is 35ml of Kin Kin?" | visual measure, prediction | marked glasses and jug | passes all four |

*Honesty note:* hooks 3 and 4 fail the current mechanical stakes check. I kept them because I think the stakes are real for a specific reader (septic-system owners; anyone surprised by an ingredient) and a regex cannot see that. The proposal moves Stakes to the critic for that reason. You may disagree, and that is a fair call to make when reviewing.

### Complete 30-second spoken script (Concept A, Hook 2)

Spoken, in order (61 scripted words; the observation slot adds about 5 to 8, so about 66 to 69; the engine's word window for 30 seconds is 57-75):

| Time | Purpose | Says | Words |
|---|---|---|---|
| 0-3s | hook | "Do Kin Kin's thirty washes add up?" | 7 |
| 3-9s | setup | "The listing says never more than 35 millilitres a load. That's this line here." | 14 |
| 9-16s | proof | "The bottle's 1050 millilitres. Divide by 35 and you get thirty. So on paper, it does." | 16 |
| 16-22s | turn | "But sums don't wash clothes. So: one load, one measure. Let's see." | 12 |
| 22-25s | **creator observation slot** | *(the creator says, in their own words, one short true sentence about what they see)* | about 5-8 |
| 25-30s | next step | "Do that sum on your own bottle, then check Kin Kin's listing." | 12 |

Read aloud, without the slot: *"Do Kin Kin's thirty washes add up? The listing says never more than 35 millilitres a load. That's this line here. The bottle's 1050 millilitres. Divide by 35 and you get thirty. So on paper, it does. But sums don't wash clothes. So: one load, one measure. Let's see. Do that sum on your own bottle, then check Kin Kin's listing."*

### Matching shot list

| # | Time | Frame and action | On screen | Props |
|---|---|---|---|---|
| 1 | 0-3s | Locked-off medium-close shot at the machine. Creator pours to the 35ml line of a clear jug beside the 1,050ml bottle, label forward. | "1050ml ÷ 35ml = ?" | clear 35ml-marked jug, bottle |
| 2 | 3-9s | Tight on the jug. Creator taps the 35ml line. Bottle soft in the background. | | jug, bottle |
| 3 | 9-16s | Phone calculator held up to camera: 1050 ÷ 35 = 30. Then the 1050ml on the bottle label. | "Per the product page" | phone, bottle |
| 4 | 16-22s | One continuous take: pour the measured dose into the drawer with an ordinary load already in the drum, close, press start. | | washer, ordinary load |
| 5 | 22-25s | Cut with an honest label: opens the door after the cycle, clothes visible, no cuts inside the shot. Creator speaks the observation slot. | "After the cycle" | washer |
| 6 | 25-30s | To camera with the bottle and jug in frame. Hold still on the last word. | | bottle, jug |

Filming checklist: lens wiped; 35ml line readable on camera; label (1050ml) facing camera; calculator brightness up and digits readable; ordinary load, not staged; no edits inside shots 4 and 5; bottom fifth of the frame clear; quiet room; say only what you can see in the observation slot, no claims about stains or odour.

### Natural CTA and reasoning

**"Do that sum on your own bottle, then check Kin Kin's listing."** The video asked "does it add up?" The viewer can now do the same arithmetic on whatever is in their laundry today (a real action that costs nothing), and the listing is the evidence for the numbers used. It is not a command to buy, uses no invented link, discount or urgency, and follows from the tension. (The "check-your-own" closing technique, applied as a transferable pattern rather than a sentence from the library.)

### Explanation of the creative decisions

1. **The brand's own two numbers become the story.** 1,050 ÷ 35 = 30 is an *interesting, checkable* detail. It also avoids repeating "30 washes" as a promise: the creator tests consistency, not performance.
2. **The hook is answered before the CTA.** "Do the thirty washes add up?" is answered at 16s ("So on paper, it does"). The next beat admits the maths isn't the wash and sets up the only thing the footage can decide.
3. **Attribution is spoken once, lightly** ("The listing says..."), and **carried on screen** ("Per the product page") so the voice does not sound like a document.
4. **No invented experience.** Present-tense narration only; the result is *left to the footage*, with a slot for the creator's own true observation.
5. **The pour is a real, repeatable action** using a measuring jug: 35ml is a measured quantity, never a "cap" or "scoop."
6. **Different from the baseline and the last run:** neither of those had a tension or a payoff; both read specs aloud. This script contains one spec (35ml) and one derived number, each introduced by an action and followed by why it matters.
7. **The lesson is applied, not copied.** `food`/limit: one quantity with a visible reference point (the jug line) and an open result. Nothing from the jam example appears.

### Self-critique (so you don't take my own work on trust)

- The script is competent, **not brilliant**. "Sums don't wash clothes" is the best line; the middle is still fairly dry; the end is modest. My own score for it would be about **6.5 to 7 out of 10**, with 10 meaning ready to film for a paying agency. The baseline I scored about 4 and the last generation about 4 as well.
- It depends on a creator who owns a washing machine, a jug and ten seconds of honesty on camera.
- Whether viewers would watch it is untested.
- Its demonstration includes an unscripted result; some brands will not accept that. The alternative is the label-read concept (B), which has no result.

### What the current deterministic checks say about this target (offline, no model)

| Check | Result |
|---|---|
| hooks: count, length, dupes | 5 hooks pass; 3 of 5 pass the 4 S's regexes (1, 2, 5); 3 and 4 fail Stakes; 3 also fails Simple (reading grade, "septic-tank") |
| script: timing, continuity, banned, rushed beats | passes |
| script word count | 61 (window 57-75, target 66): passes |
| `craftIssues` (claims, inventions, CTA, interpretation, repetition, generic) | none |
| `coach` advisory | "No question after the hook" (advisory) |
| `checkScript` | **flags the observation slot** as an empty line ("Beat 5 has no dialogue but isn't marked as silence"): the schema doesn't model it yet |

So the engine would accept the script and reject two hooks I consider valuable. That is evidence the stakes heuristic should move to the critic, and that the schema needs the observation slot.

---

## PHASE 10: Final implementation plan

### 10.1 Current architecture

```
fetch page ──► READ (research) ─► ledger (code)
                                  │
 strategy ─► hooks (×1-3) ─► script (×1-3) ─► polish (×0-5)
                                            │
              review (×1-3) ─► repair (×0-4) ─► reconcile ─► readiness
```
Seven model stages, 5 to about 20 calls, ledger + research sent to all, each stage has its own prompt, gate and retry loop; "best attempt kept with warnings".

### 10.2 Proposed architecture

```
 fetch page ──► [code] window product block, structured facts, market, signals, derived facts
        │
        ▼
  READ (1 call, small)       facts + one "surprising detail" candidate  ──► [code] fact card, ledger
        │
        ▼
  DIRECT (1 call)            3 concept cards (framework from eligible list, lesson_use)  + 5 hooks for the recommended card
        │   [code] validate cards, veto, choose, pick lead hook, drop failing hooks (1 micro-call if <3 pass)
        ▼
  WRITE (1 call)             script (with per-beat budgets), shots (small schema), checklist, observation slot
        │   [code] timing, claims, interpretation, CTA, inventions, speech metrics; build guidance, claims, flags
        ▼
  CRITIC (1 call)            verdict + quote per criterion (advisory), maybe one targeted rewrite (≤1 call)
        │   [code] verify quotes, adopt rewrite only if checks don't get worse, compute readiness
        ▼
  brief (same schema plus concept card, structured flags)
```

Typical 4 calls; hard cap 6; **no loop retries more than once**; the final stage never silently accepts a failing hard check (it blocks it or flags it).

### 10.3 Problems being removed

Duplicate ledger and research context; whole-conversation retries; "best attempt kept with warnings" as a gate; five word windows; three beat-numbering conventions; free-text flags as blockers; the polish and repair stages; the hook angle quota; the model-written 4 S's self-check; the model-written shot times; internal ids and prompt text in customer output; lessons with no application path.

### 10.4 Components being improved

Fact card and rule legend (from the ledger); market profile (kept); structured facts (kept, add derived facts); framework table and signal extraction (new); lesson cards (re-authored library); the speech kit; the critic with quote verification; deterministic builders for guidance, claims, checklist, disclosure, flags and readiness; extended `interpretationIssues` to every visible string.

### 10.5 Files that would change

| File | Change |
|---|---|
| `src/engine/pipeline.ts` | rewrite: four-call flow, one micro-call helper, no polish/repair stages (about 428 lines to about 220) |
| `src/engine/prompts.ts` | split into `prompts/read.ts`, `direct.ts`, `write.ts`, `critic.ts`; shorter, no duplicated rule blocks |
| `src/engine/schema.ts` | add `Concept`, `purpose`, `creator_observation`, structured `Flag`; remove model-written shot times and unused hook fields |
| `src/engine/claims.ts` | compact fact-card renderer; derived facts; `interpretationIssues` over all strings; drop `reconcileReview` |
| **new** `src/engine/concept.ts` | signals, framework eligibility table, concept validation and choice |
| **new** `src/engine/timing.ts` | one budget function used by prompt and checks |
| **new** `src/engine/critic.ts` | rubric, quote verification, adoption rule |
| **new** `src/engine/guidance.ts`, `flags.ts` | templates for creator guidance and flags; no free text, no ids |
| `src/engine/retrieval.ts`, `writing.ts`, `library/*.json` | principle cards, retrieval by signal, "none" allowed; remove example-copy loop trigger |
| `src/engine/craft.ts`, `checks.ts`, `coach.ts` | prune: keep high-precision checks, make others advisory metrics, make invented-experience tense-aware, fix `checkCta` suggestion text, exempt unit words (ml, g, kg) from the reading-grade test |
| `src/engine/studio.ts` | readiness over hard vs advisory findings; creator view without ids |
| `src/engine/fetchProduct.ts` | product-block windowing; fallback to the full text |
| `src/engine/market.ts` | keep as is |
| `src/server/*`, `site/app/*` | show the concept card and 2 alternates; show advisory notes separately from blockers; show "needs rewrite" for failing hooks |
| `evals/*` | new golden, negative-control, prompt-budget and leakage tests; a replay provider |
| `docs/*` | update |

Billing, authentication, the NVIDIA transport (`llm.ts`) and storage are **not** touched.

### 10.6 Proposed order of implementation

Each stage ends with `typecheck`, the offline test suite and a short report; **no live calls until stage 5.**

1. **Foundations for measurement (no behaviour change).** Add the replay provider, prompt-budget test, leakage test, golden fixtures from the two preserved runs, and a precision audit of the existing checks over the 53 preserved briefs. This also tells us which regexes to retire.
2. **Deterministic layer.** `timing.ts`; structured flags with beat ids; guidance and flags templates; readiness over hard findings; `interpretationIssues` on all strings; page windowing; fact card; derived facts; tense-aware invention check. Fixes the Phase 7 regressions that don't need a creative change.
3. **Concept layer.** signals, framework table, concept schema and validation, lesson principle cards (library authoring), DIRECT prompt.
4. **Write and critic.** WRITE prompt with the speech kit, observation slot, small shot schema, the critic with quote verification, the targeted rewrite.
5. **Controlled live series** (needs your approval; Section 10.10).
6. **Decide** which parts stay (critic fold-in, framework shortlist size, lessons as metadata or as examples) from the measurements.

### 10.7 Estimated token and call reductions (**estimates**)

| Metric | Last run | Proposed typical | Proposed worst case (hard cap) |
|---|---|---|---|
| Model calls | 14 | 4 | 6 |
| Input tokens | 78.6k | about 14k (-82%) | about 19k (-76%) |
| Output tokens | 12.0k | about 5k (-58%) | about 7k (-42%) |
| Time | 119s | about 60s (-50%) | about 80s (-33%) |

Option to cut one more call: fold CRITIC into WRITE as a "self-check" field if the live series shows the critic's findings seldom change anything; the risk is weaker independent judgement.

### 10.8 Risks and potential regressions

| Risk | Mitigation |
|---|---|
| Three concepts in one call reduce depth of each | Concept cards are 220 tokens; keep an A/B arm with one concept per call to compare |
| Merging hooks into DIRECT makes the hooks less varied | Five hooks must cite five different angles from the *chosen* concept's alternates; critic checks variety; diversity measured by lexical distance |
| Removing retries lets bad output through | Hard checks still block; fewer silent "best attempts"; one targeted rewrite for hard failures; honest "not ready" |
| Lessons-as-cards underperform examples | Test (E2) before committing; the old example path stays behind a switch for the test only |
| Critic inflates or is arbitrary | Verdicts only; quotes verified; calibration on known-bad scripts; advisory only |
| The stricter hard-check set is looser on factual accuracy | Keep ledger, interpretation, CTA, invention checks and extend them; **all 27 foundations tests and the baseline-hash tests stay** |
| Tense-aware invention check lets invented history through | Test corpus of invented-history sentences (positive controls), run on every build |
| The smaller schema loses detail creators like | Show defaults for lighting and movement from templates; expand later from feedback |
| Windowed page text drops a fact on other retailers | Fallback to full text when fewer than 3 facts found; test on 4 pages we have |
| Sample size | The live series is small; I will report ranges, not significance |
| Cost savings are estimates | Measured in stage 5 before we rely on them |

### 10.9 Offline testing strategy (no NVIDIA calls)

1. **Replay provider**: returns recorded or hand-authored JSON per stage; tests flow, schema, caps, repairs and flag rendering.
2. **Golden negatives from the preserved runs**: the baseline's "one cap" must block; the last run's "names a destination" flag must **not** block; hook 5 must not lead; guidance must contain no `c\d+`; no "Beat N" outside the renderer; nothing from the prompts leaks.
3. **Positive controls**: my Phase 9 script must pass every hard check; each of the five hooks must be accepted or rejected for stated reasons.
4. **Property tests**: timing budgets sum correctly for any duration 10-90s; shot times derived from beats always tile the timeline.
5. **Prompt budget tests**: each stage's reconstructed token estimate stays under its cap; the ledger appears at most in the calls that need it.
6. **Precision audit**: run old and new checks over the 53 preserved briefs and count disagreements; manually review a sample.
7. **Mock-provider app tests** (existing 13) and the foundations suite (27) unchanged and green.

### 10.10 Controlled live testing strategy (**needs your approval before any call**)

Budgeted in advance; I report all raw outputs and costs in calls and tokens.

| Series | Purpose | Size (estimate) |
|---|---|---|
| **E0 smoke** | one Kin Kin run through the new pipeline, same inputs as before | 1 generation (about 4-6 calls) |
| **E1 breadth** | the same pipeline on 4 products (Kin Kin plus the 3 in `evals/fresh-products.json`) | 4 generations |
| **E2 guidance A/B** | WRITE with (a) current writing pass, (b) speech kit + 2 annotated example pairs, (c) speech kit alone; concept card held fixed | 3 arms × 4 products = 12 WRITE calls only |
| **E3 critic calibration** | the critic on the baseline script, the last script and my target script | 3 calls (+ repeats to see consistency) |
| **E4 noise** | repeat E0 three times to measure run-to-run variation | 3 generations |

Total about 12 to 16 generations plus about 15 single calls. Scoring: the same 14 criteria, blind (outputs labelled A/B/C, order shuffled), scored by me *and* by you for at least the final comparison; I will report my scores separately from yours and say where we disagree.

**Success criteria (set now, so we can't move the goalposts):** (1) mean quality at least +1.0 over the baseline on the same rubric across products and not lower on any criterion by more than 0.5; (2) zero unsupported claims and zero false hard blockers; (3) input tokens at most 50% of the last run; (4) typical calls at most 6; (5) the script a reviewer would send to a creator after minor edits in at least half of the products.

### 10.11 How we can tell whether the NVIDIA model itself is the limit

The configured model is `nvidia/nemotron-3.5-super-vl-120b-a12b`. By its name it is a mixture-of-experts model with about 12B active parameters (my reading of the name; I have not checked its documentation). A smaller active model is more sensitive to instruction overload, so I would expect it to improve most from the redesign; the experiments distinguish "bad prompts" from "weak model":

| Experiment | Question | Reading |
|---|---|---|
| **Oracle-concept test** | Give the model *my* hand-written concept card (Phase 9) and ask only for the script | Good script from my card, poor from its own card: the *strategy step* is the limit. Poor script even from my card: the *writing step* (the model) is the limit. |
| **Human ceiling** | My target script vs the model's script from the same card, blind | Gap size shows the writing headroom |
| **Same pipeline, stronger model** | Run E1 with another model on the same provider, chosen from the provider's catalogue at test time (I haven't looked it up; no calls made) | If a bigger model improves a lot with the *same* prompts, the model is a ceiling. If it improves only slightly, the prompts and concept design are the limit. |
| **Thinking on or off for WRITE** | The earlier comparison (`evals/output-thinking/COMPARE.md`, fold-bottle) found thinking cost about +38s and 7.7k reasoning tokens on fold-bottle with fewer retries; test again with the new architecture | Whether reasoning helps *quality*, not just retries |
| **Temperature sweep (0.5, 0.7, 0.9)** for DIRECT only | Concept diversity | Whether novelty is constrained by sampling |
| **Noise** | E4 repeats | Whether differences are larger than run-to-run variation |

Reading rule: if oracle-concept + WRITE gives a score near my target, the architecture work is the lever; if not, no amount of prompt engineering will fix it and we should consider a stronger or different model for WRITE only (a cost decision for you).

### 10.12 What I need from you

1. **Approve or amend the plan** (especially: the 4-call shape, the concept card, the move of Stakes to the critic, the observation slot).
2. **Approve implementation stages 1 to 4 offline** on this branch (no NVIDIA calls, no deploy, no merge, no billing).
3. A policy decision for later: may the creator *state derived arithmetic* from verified facts (1,050 ÷ 35 = 30), and may a *cost per wash* ($10.00 ÷ 30 = about 33 cents) be spoken if the price is quoted with its date and currency and not called cheap? I'd say yes for the first and "yes, cautiously, attributed" for the second; the market rules and your risk appetite decide.
4. Separately and later: approval for the live series in 10.10, with the call budget above.

---

*Appendix: reproducibility.* The prompt-composition numbers come from `size.mts` in the scratchpad, which rebuilds each prompt with the engine's own functions from `docs/live-test-2/stored-original.json` (no model calls). The page-navigation measurement uses the engine's `htmlToText` on the preserved page. The hook and script checks use the engine's `fourS`, `checkScript`, `craftIssues`, `checkWritingCraft`. All offline.
