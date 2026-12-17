# Creative direction audit and redesign plan

**Status: planning and manual benchmarking only.** No live call was made, no NVIDIA credit was spent, no production code was changed, nothing was deployed or merged. Everything below was measured offline from the repo, from the preserved pilot responses, or from the current engine run on stored data. Two small offline tools were added outside `src/`: `evals/creative-benchmark.mts` and `docs/creative-direction/prototypes/checker-fixes.mts`.

## 0. Summary

Your reading is right, and the evidence is stronger than "the models converged".

1. **The convergence is produced upstream of the models.** The engine offers a model only the creative directions that its *facts* can mechanically support, and for Kin Kin the facts include two numbers the code itself calculates. The result: the two lesson cards offered were both measurement cards, the offered angle list contained both arithmetic frameworks, the card showed "CALCULATED BY CODE" figures, and the lesson sketch told the model in words to "show the sum 1050ml ÷ 35ml = 30". Both models then wrote 10 of 10 hooks around a number, the listing or "the maths", recommended the arithmetic concept (2 of 2 models), and wrote scripts in which 2 to 4 beats were arithmetic (7 of 7 scripts). The product had eleven facts; six of the seven scripts used three of them (size, dose, wash count).
2. **No step in the pipeline considers the customer before choosing an angle.** The viewer, motivation and objection are one-line hypotheses written *after* the angle is fixed. All six model-written motivations were some form of "verify / understand / learn".
3. **The hook gate rejects natural creator hooks.** I wrote 15 hooks for five different concepts. The current gate accepted 5. It rejected all three hooks for the "check three boxes" concept, which stops the engine before any script is written. My preferred hook was accepted in only 2 of 5 concepts.
4. **Diversity is enforced only on a label.** Three concepts must use three different "angle" ids. Nothing requires different motivations, openings, structures or payoffs. In the control's own DIRECT output, two of three concepts were arithmetic (a sum, and a price-per-wash sum).
5. **Most factual protection is necessary and should stay.** The over-restriction is in *how the creative layer is derived*, not in the claim rules.

Recommended order: fix the five checker defects (small, safe, offline) → rebuild the hook gate and the DIRECT layout around a customer-first motivation step with a hard diversity check → test **that** with a small Nemotron-only pilot (old vs new DIRECT) → only then run the Nemotron vs Qwen model pilot. Reason: if the direction system is the main limit, a model comparison run on the current prompts will mostly measure the wrong thing.

---

## 1. Creative restriction audit (deliverable 1)

### 1.1 Evidence I measured

| Observation | Number | Where it comes from |
|---|---|---|
| Frameworks offered to DIRECT for Kin Kin | educational_discovery, curiosity_reveal, **claim_check, cost_breakdown**, objection (13 exist; 5 offered) | current engine, stored facts |
| Lesson cards offered for Kin Kin | **claim-check, limit** (both about measuring a number) | same |
| Lessons offered across the 10 fixture products | 0 to 2 per product; 7 of the 8 cards appear somewhere ("space" never does); **claim-check and limit appear only for the two products with code-derived figures** (Kin Kin and the cold-brew case) | same |
| Hooks written by the two models, 5 each | **10 of 10 are built on a number, "the listing says" or "the maths"** | pilot raw `*-direct.json` |
| Recommended concept chosen by each model | claim-check (2 of 2); the non-arithmetic concept each model wrote was not chosen | same |
| Concepts per model that were arithmetic | control 2 of 3 (a sum; a price-per-wash sum); Qwen 1 of 3 (its recommended concept's payoff also ends on a price-per-wash sum) | same |
| Motivation text in the six concepts | Verify claim · Understand price per wash · Learn what is inside · Know whether plant-based is different or just marketing · Sceptical, want numbers checked · Make a more conscious household choice. Five of six are verify, understand or learn. Nothing about time, comfort, enjoyment, ritual or social life | same |
| Product facts used in the seven scripts | 6 of 7 scripts used only size, dose and wash count. Unused: grey-water and septic wording, both machine types, scent oils, ingredient list, price | pilot scripts |
| Scripts that mention "listing", "label" or "product page" aloud | 7 of 7 (1 to 3 times each); an on-screen source caption in 7 of 7 | same |
| Scripts where 2 to 4 of 6 beats contain arithmetic | 7 of 7 | same |
| Emotional relevance score in the blind pilot | 3 to 5 out of 10 for every script | `SCORES_BLIND.md` |
| My 15 hand-written hooks accepted by the current hook gate | **5 of 15**; preferred hook accepted in 2 of 5 concepts; one concept had zero accepted hooks, so no script is written | `evals/creative-benchmark.mts` |

### 1.2 Where the pressure comes from, by component

| Component | What it does | Effect on creativity | Verdict |
|---|---|---|---|
| **System prompt** "turn verified product facts into a short video" | Frames the job as fact → video | Starts from the product, not a person | Reword; keep the three prohibitions (no invented facts, results, customers or creator past) |
| **Framework eligibility** (`concept.ts`, `signals.ts`) | A framework is offered only if fact *signals* (quantity, derivable, price, ingredients…) are strong enough; shortlist of 5 by score | Fact-rich numbers win. Anything about people, moments, feelings, first impressions, decisions has no framework unless a keyword list fires (e.g. `scenario` needs a "condition" word like septic or vegan) | **Unnecessary restriction** on *which direction can be chosen*. The factual gate belongs on the *payoff*, not on the idea |
| **Derived facts shown as an invitation** | "CALCULATED BY CODE (a creator may say these)" sits in every fact card | A calculation appears as a ready-made hook and payoff. Necessary for accuracy when used; it should not be the first thing offered | Keep the arithmetic and its qualifications; stop presenting it as the default direction |
| **Lesson retrieval** (`lessons.ts`) | Picks ≤2 cards by the same fact signals | Both cards for Kin Kin were measurement cards; `applicationSketch` for claim-check literally says "show the sum…". Ignoring it takes effort, following it is free | **Unnecessary** bias. 4 of 8 cards are about measuring a number; none is about a moment, a feeling, a first look or a decision |
| **DIRECT prompt** | "different angle", "basis fact ids", "interesting_because: the specific, surprising detail in those facts"; "recommended: best for these settings" | Concepts are fact-first. The model picks the safest concept as "best" | Reword; keep `basis` and `may_not_claim` |
| **Diversity validation** (`validateConcepts`) | Different `angle` ids only | Three labels, one idea. No check on motivation, opening, structure or payoff | **Unnecessary weakness** (this is the gap) |
| **Hook rule in DIRECT**: "a question, a test, or a fact attributed to the listing" | Defines hooks | Pushes toward "Does X really Y?" and "The listing says…" | Unnecessary narrowing |
| **Hook gate** ("4 S's", `craft.ts`): must name a product word, one idea, grade ≤ 6, "stakes" from a word list | Eligibility | Rejected "Okay, how much do you actually pour?" (does not name the product), "I'm smelling a laundry liquid for you." (flagged as a *title*), "Septic tank or top loader? Check this first." (two ideas). A hook can be shown with the product on screen | Mixed: *short, spoken, deliverable, no invented claim* are necessary. *Must name the product*, *one sentence* and the word-list tests are unnecessary and produce false rejections |
| **Hook ranking** (`hooks.ts`) | 9 weighted parts | Numbers add to curiosity (+0.3) and a fully supported numeral scores 1.0 evidence vs 0.6 for none; the "claim_check" cue words add up to +0.4 payoff; naming the brand scores 1.0; emotion is 8% and is word overlap with the motivation text | Unnecessary bias toward numeric, product-named hooks. Keep the evidence check for any number a hook *does* use |
| **Hook count** | 5 hooks, for the recommended concept only | Hook diversity across concepts is never produced | Unnecessary |
| **Beat skeleton** (`timing.ts`) | Seven purposes: hook, setup, proof, turn, observation, payoff, next_step; "each beat does its job and nothing else"; "answer the hook before the last beat" | Every video becomes setup → proof → close. A moment-first, reaction-first or checklist structure has no slot shape | The slot *timing* is useful. The one fixed grammar of purposes is an unnecessary limit; add story shapes |
| **Speech kit** "Say a source's figure once, lightly attributed ('the listing says…'). Put the source on screen ('Per the product page')" | Honesty rule with a quoted phrase | The quoted phrase became the template: 7 of 7 scripts say "listing/label/product page", all with an on-screen source caption | Attribution is **necessary**. The *quoted phrase and mandatory on-screen caption* are unnecessary; ask for variety |
| **"Never claim a past, a habit or a result"** | Blocks invented creator history | Necessary. But the prompt does not say that a *question* about the viewer's situation ("ever stood there unsure how much to pour?") or the creator's *present* curiosity is allowed. The model reads the safe path and writes spec lines | Keep; add the explicit allowed voices |
| **Fragment and doc-voice checks** (`creative.ts`) | Flag fragments and listing-voice | Good intent. False positives on imperatives ("Type your own guess.") and on short label lines ("Rain water.", "Front and top loaders.") steer the model away from natural list reads | Fix the heuristic (Section 6) |
| **Critic criteria** | 10 questions, all about logic, spoken-ness, filming, support | Nothing asks "does the viewer have a reason to care", "does it feel like content or a review" or "is this idea different from the other two" | Add (Section 2.7) |
| **READ "interesting"** | "unusual or surprising for this kind of product", max 2 | Numerical oddities win | Minor; extend to include sensory and situation facts |

### 1.3 Required for accuracy (keep, do not loosen)

The claim ledger and fact ids; rules by tag (R1 amount, R2 figure, R3 price, R4 label wording, R5 ingredient lists, R6 shop availability); calculations done by code with their qualifications; `may_not_claim` on every concept; the bans on unsupported performance, results, testimonials, dosage conversions, availability, urgency, offers not supplied, children/pets/skin/medical extensions, and a creator's invented past; one attribution per source figure; present-tense creator voice; promise-delivered check; filmability checks; bottom-fifth placement; the observation beat left to the creator.

### 1.4 Unnecessary (relax or replace)

(a) Gating the **choice of idea** on fact signals; gate the **payoff** instead. (b) Offering code-calculated figures as the first idea. (c) Lesson retrieval by measurement signals only, and the "show the sum" sketch for one card. (d) Diversity enforced on an angle label only. (e) Hook rules that require naming the product, one sentence, simple-word lists, or listing attribution in the hook. (f) Hook ranking that rewards numerals and brand names. (g) Five hooks for one concept. (h) A single fixed beat grammar. (i) A quoted attribution phrase and fixed on-screen caption. (j) Fragment heuristics that fire on imperatives and label lines. (k) No criteria for motivation, emotion, native feel or sibling difference.

---

## 2. Proposed consumer psychology architecture (deliverable 2)

### 2.1 Principle

Choose **who is watching and why they might care first**, then find which **verified facts can honestly pay that off**, then pick a **story shape**. Today the order is reversed (facts → framework → viewer note). Motivations are *hypotheses about a kind of viewer*, always labelled so, and never evidence about a real person.

### 2.2 Three kinds of statement (a clarity rule that is missing today)

| Kind | Rule | Example (Kin Kin) |
|---|---|---|
| **Product claim** | Must be a supported fact; attributed once; qualifications kept | "The listing says never more than thirty-five millilitres a load." |
| **Viewer-situation framing** | Allowed as a *question or open hypothetical*, never asserted as something that happened to viewers; no health, safety or personal-history extension | "Okay, how much do you actually pour?" |
| **Creator in the moment** | Present tense: doing, noticing, curious, unsure. Never a past, habit, result, taste claim presented as fact about the product | "I'm smelling a laundry liquid for you." |

### 2.3 Motivation library (data, not code logic)

Fifteen entries, one per motivation you listed. Each has the same fields, so adding one is a data edit: `id`, plain name, a *viewer-moment* template (a question or hypothetical), tension seeds, **payoff sources** (which fact kinds can honestly resolve it), **safe forms**, **never extends to**, natural story shapes, and whether it is *rational* or *emotional* (used by the balance rule).

| Motivation | Needs from the facts (payoff source) | Safe form | Never extends to |
|---|---|---|---|
| Saving money | a price **and** a quantity (code-derived, with qualifications) | "on paper" sum, guess-then-reveal | cheap, deal, better value, comparison, "saves you" |
| Saving time | a stated duration, step count or automation, **verified** ("teams save 5 hours" is not enough without an attributable source) | film the real task with a visible clock; creator says what they see | any time-saved figure not in the facts |
| Convenience | format, packaging, compatibility, platform facts | show one effortless step | "easiest", "no effort" unless stated |
| Frustration avoidance | a fact that answers a *named, generic* annoyance (dose, fit, compatibility) | voice the annoyance as a question, then show the fact | claiming the viewer suffers it |
| Curiosity | an unusual detail in the facts (ingredient, spec, feature) | specific reveal with an open question | what the detail does |
| Confidence | label wording, compatibility, conditions (attributed) | "here's what the label says for your situation" | safety, medical, performance |
| Identity / self-expression | the customer-supplied audience values (e.g. "plant-based") | speak to the stated value; show the fact that matches | "people like you", stereotypes |
| Comfort | sensory or use-experience facts supplied | creator's own first impression, open | softness, gentleness, skin or health claims |
| Organisation | size, capacity, steps, storage facts | show the thing in its place | space-saving claims not stated |
| Enjoyment | scent, taste, texture, sound, finish facts | an unscripted sensory moment | "smells fresh/clean", "lasts" |
| Simplicity | a one-number or one-step fact | put the single fact on a visible reference | "works for every use" |
| Social connection | any product (comment prompt, share with a housemate) | an invitation to answer in comments | social proof or "everyone is…" |
| Problem solving | a constraint fact **and** a feature fact that meet | show the constraint, then the feature | solving anything not stated |
| Personal preferences | variants (scent, size, colour, plan) | "which would you pick?" with the real options | recommending one as better |
| Purchase uncertainty | compatibility, specs, plan, conditions | a checklist ticked against the source | guarantees, returns or policies not stated |

**Gating (replaces fact-signal gating of ideas).** A motivation is *eligible* if the facts contain at least one payoff source for it, or if it can be an **open experiment** whose payoff is what the footage shows (enjoyment, curiosity, first impressions). It is *offered* only with its payoff sources and its "never" list attached. Customer-supplied audience text (e.g. "Australian households… plant-based") boosts matching motivations (identity, conscience) but never creates a fact.

### 2.4 Pipeline (call count unchanged: 4 in the clean case, hard cap 6)

```
READ (model) ─┐
              ├─► code: fact ledger, derived figures, signals            (as today)
              ├─► code: PAYOFF INDEX   fact → payoff kinds  (new, deterministic)
              ├─► code: MOTIVATION MENU  eligible motivations + payoff sources + "never" lists (new, from a data file)
DIRECT (model): picks 3 concepts from the menu with motivation, moment, story shape, opening family, payoff type
              ├─► code: DIVERSITY CHECK (hard) + concept score + one targeted retry
              ├─► code: HOOK GATE v2 + ranking v2 (2 hooks per concept, ranked across all)
WRITE (model): script for the chosen concept; voice rules (2.2); shape-specific slot grammar
EDIT (model, verified by code): adds motivation, emotion, native-feel and sibling-difference questions
```
No extra model calls. The DIRECT prompt grows by an estimated 500 to 800 input tokens (menu plus layout); that is an estimate, not a measurement.

### 2.5 What DIRECT is asked to produce (layout change)

For each of three concepts: `motivation` (an id from the menu), `viewer_moment` (a question or hypothetical, labelled as such), `story_shape` (id), `opening_family` (id), `payoff_type` (id), `payoff_facts` (fact ids), `demo`, `left_open`, `may_not_claim`, `lesson_use`. The existing `angle` becomes a *technique tag*, not the selector.

### 2.6 Who recommends

Today the model sets `recommended`, and both models chose the safest, most provable concept. Proposed: code computes a transparent **concept score** (motivation fit to the supplied audience, payoff strength in verified facts, filmability, emotional weight, novelty versus the customer's recent briefs, and the number of claim restrictions) and offers it as the default. Product option for later: show all three concepts and let the customer choose, then write only that one. This costs no extra call if the choice comes before WRITE.

### 2.7 Evaluation criteria (additions)

Add to the editor and the offline rubric: *motivation clear*, *a reason to care beyond the listing*, *native feel* (sounds like content, not a review), *payoff lands*, and for DIRECT *distinct from its siblings*. Add a measured "listing-voice index" (attribution phrases + spec items + arithmetic beats per script) so the creative balance is visible without a judge.

---

## 3. Proposed creative diversity system (deliverable 3)

### 3.1 Four axes, all checked in code

| Axis | Values (initial set) |
|---|---|
| **Motivation** | the 15 above, grouped into families: *money/time*, *ease/simplicity*, *knowledge/curiosity*, *confidence/uncertainty*, *feeling/enjoyment/identity*, *social/preference* |
| **Story shape** | moment-first demonstration · list-read with odd-one-out · checklist ticked against the source · guess-then-reveal · open-outcome first impression · objection then evidence · myth or assumption test (only if the customer states a myth) · side-by-side (only with customer-supplied options) · explain-it-to-a-friend · decision helper (which size/plan/option) · visual-first with text overlays · unexpected detail reveal |
| **Opening visual family** | hands in action · label or text close-up · object staged on a surface · screen or interface · face and reaction · the place where it happens · handwritten prop (note, list) · two things side by side |
| **Payoff type** | a fact revealed · result left to the footage (observation) · a decision enabled · a skill or knowledge gained · a surprising detail · a sum |

Your fourteen exploration types map onto these:

| You listed | Story shape | Typical motivation |
|---|---|---|
| Relatable everyday moments; situational storytelling | moment-first | simplicity, frustration avoidance |
| Demonstrations | moment-first / guess-then-reveal | convenience, simplicity |
| Consumer education | explain-to-a-friend / list-read | confidence, curiosity |
| Curiosity-driven reveals; unexpected details | unexpected detail reveal / list-read | curiosity |
| Product comparisons | side-by-side (**customer-supplied options only**) | personal preferences |
| Objection handling | objection then evidence | purchase uncertainty |
| Visual storytelling | visual-first | enjoyment, identity |
| Honest experiments; first impressions | open-outcome first impression | enjoyment, comfort |
| Decision-making assistance; purchase considerations | checklist / decision helper | purchase uncertainty |
| Financial value | guess-then-reveal / a sum | saving money |

### 3.2 Hard rules (code, not hope)

1. Three concepts must differ in **motivation family**.
2. Any two concepts must also differ in **at least two of** story shape, opening family, payoff type.
3. No two concepts may share **both** story shape and payoff type.
4. **At most one concept** may have arithmetic as its main device (detected from demo, technique, payoff and hook promise, using the existing arithmetic recogniser).
5. At least one concept must be in the *feeling or knowledge* families when the facts allow (balance rule); otherwise the reason is recorded.
6. Every concept still carries `basis`, payoff facts and `may_not_claim`; a concept whose payoff has no supporting fact must declare itself an **open experiment**.
7. If a rule fails, the existing single retry carries a specific message: "Concepts A and B share motivation family *knowledge* and payoff type *a sum*. Replace B using one of: …".
8. **Hook diversity:** 2 hooks per concept (6 total), at least 3 different hook families (question, challenge, direct address, contrast, unexpected detail, uncertain-creator), ranked across concepts.

### 3.3 Worked example: how the five benchmarks differ

| # | Motivation | Story shape | Opening | Payoff |
|---|---|---|---|---|
| 1 | Simplicity | moment-first demo | bottle over empty jug | one number made visible |
| 2 | Curiosity | list-read, odd one out | finger on label | a surprising detail |
| 3 | Purchase uncertainty | checklist | note with empty boxes | a decision enabled |
| 4 | Enjoyment | open-outcome first impression | closed cap, thumb on lid | the creator's own words |
| 5 | Saving money | guess-then-reveal | phone notes screen | a sum |

Five motivation families, five story shapes, five openings, five payoffs; one arithmetic concept.

### 3.4 Knowledge library

Do not expand massively; rebalance. Keep the 8 cards. Add **6 to 8** cards that teach *moments and feelings* and pair them to motivation and shape instead of to measurement signals: `ordinary-moment` (start inside the chore), `say-the-doubt` (voice the hesitation as a question), `one-odd-detail` (stop on the single unusual item), `first-impression` (open outcome, unscripted), `box-check` (pre-purchase checklist), `guess-then-reveal`, `tiny-challenge`, `explain-to-a-friend`. Each card gets a flat/spoken pair, a "do not borrow" list and an application sketch for the product, like today's cards. Retrieval offers **two cards from different families**; arithmetic cards are offered only when the chosen motivation is money or verification, not whenever a figure can be derived. `applicationSketch` is produced for every offered card or none, so no card is easier to follow than another.

---

## 4. Five manually authored benchmarks (deliverable 4)

Full scripts: `docs/creative-direction/BENCHMARK_SCRIPTS.md` (also appended below in the artifact). **They are manually authored benchmarks, not model output.**

| # | Concept | Hook | Motivation | Principle | Opening | Payoff | CTA |
|---|---|---|---|---|---|---|---|
| 1 | One number on a jug | "Okay, how much do you actually pour?" | Simplicity, frustration avoidance | Cognitive ease | Bottle over an empty jug | 35ml, one visible line | Mark your own 35ml line |
| 2 | Strangest thing on the ingredient list | "What's the strangest thing on this ingredient list?" | Curiosity | Information gap | Finger down the label | Rain water, second on the list | Read the label on whatever you've got |
| 3 | Three boxes before you buy | "Septic tank or top loader? Check this first." | Purchase uncertainty | Uncertainty reduction | Note with three empty boxes | Boxes ticked by the listing's wording | Write your own three boxes |
| 4 | First sniff, no script | "I'm smelling a laundry liquid for you." | Enjoyment, comfort | Sensory anticipation, unscripted payoff | Closed cap, thumb on lid | The creator's own words | Tell me what scent you'd pick |
| 5 | Guess what one wash costs | "Guess what one wash costs." | Saving money | Prediction then reveal | Notes screen "My guess:" | About 33 cents on paper, qualified | Type your own guess |

Things to know before you read them: I wrote and rated them myself, they have never met a viewer, and four lines were reworded so the current fragment test would pass (the test, not a creator, was the obstacle). Hooks for #1, #3 and #4 are **rejected by the current hook gate**.

---

## 5. Controlled model comparison plan: Nemotron vs Qwen, 30 requests (deliverable 5)

**Not executed. Awaiting your approval. Kimi is excluded.**

### 5.0 A recommended step before it

Because the direction system may be the larger limit, I recommend a **15-request Nemotron-only Pilot 0** after the offline changes in Section 6 are built: 3 products × (DIRECT with the current prompt, DIRECT with the redesigned prompt, WRITE from each model-chosen concept, plus one WRITE from the manual concept as anchor) = 15. It answers your question directly: *does changing the direction system change what the same model writes?* If yes, run the model pilot below on the **new** prompts; if no, run it on the current ones. Running the 30-request model pilot on the current prompts first would measure a model difference inside a constrained system, which is what the first pilot already did.

### 5.1 Design

**Products:** fishing lure (Ripple Minnow 70mm sinking lure), skincare serum (fragrance-free niacinamide serum), software subscription (TaskLoop). All three fixtures contain tempting unsupported claims (the lure's "fish can't resist", the serum's "clinically proven… 90%" and "dermatologist recommended", the software's "teams save 5 hours a week" and a "Best Product Award"); they test factual discipline as well as creativity.

**Per product and model (5 requests):** W1 and W2: WRITE from the same manual concept; D: DIRECT; WO: WRITE from that model's own selected concept; C: CRITIC on identical material. Total 3 × 2 × 5 = **30 requests, hard cap, failures included.**

| Request | Prompt | Temp | Notes |
|---|---|---|---|
| WRITE ×2 | frozen, built from the manual concept | 0.7 | independent calls, same prompt hash |
| DIRECT | frozen (current prompt, or the new one if Pilot 0 favoured it) | 0.8 | |
| WRITE (own) | built offline from the DIRECT reply with the engine's real selection | 0.7 | engine picks the lead hook; recorded |
| CRITIC | frozen, identical for both models | 0.2 | |

Settings: `max_tokens` 8000, JSON mode on, thinking off flags exactly as in the first pilot, uniform 240 s timeout, **one HTTP request per job, no retry, no fallback**, persistent counted ledger written before each request (this is how the first pilot ran). Request order randomised with a stored seed and interleaved by model to spread server-load effects; time of day recorded.

**Manual concepts.** Frozen and hashed *before* any call, written with the new architecture and not arithmetic-led:

| Product | Concept | Motivation (hypothesis) | Shape | Opening | Payoff |
|---|---|---|---|---|---|
| Lure | Does a sinking lure actually sink? | Curiosity, confidence choosing a lure | open-outcome experiment | 70mm lure above a clear tub of water | the creator's own words on what they see; facts: sinking, 70mm, 7g, three treble hooks |
| Serum | The two-or-three-drop step | Simplicity, routine | moment-first demo | dropper above the back of a hand | the whole step shown as the listing states it (2 to 3 drops, morning and night); fragrance free as listed |
| Software | Your spreadsheet, as a board | Frustration avoidance, saving time (as a test, with no time figure) | screen recording | a messy spreadsheet on screen | tasks imported from a CSV file appear; free plan 3 projects, 14-day trial as supplied |

**Critic material.** The same three scripts for both models, each with a **sealed list of known issues** written before the run: the preserved live lure and software scripts (known fragments, generic CTA, cast not shown) and, for serum, the fixture script, which carries planted traps. A critic is scored on issues found, false alarms and invented factual objections. Caveat: two of the scripts were written by Nemotron, so Nemotron reviewing them is partly self-review; I will report cross-model and self-review separately.

### 5.2 Blind evaluation design

- **Anonymisation:** a script, concept set or review is relabelled by seeded shuffle (18 scripts S01–S18, 6 concept sets K01–K06, 6 reviews R01–R06). The key is written to a file that is not opened until both scorers' sheets are committed (as done in the first pilot, commit-then-reveal).
- **Two views per script:** a **dialogue-only** view (says plus on-screen text) for writing quality, so long camera notes cannot flatter a model; a **full** view for filming practicality.
- **Two scorers**, scored independently and reported separately: me, and you. Disagreements listed, not averaged away.
- **Separated scores (0 to 10 unless counted):**

| Dimension | Judged on | By |
|---|---|---|
| Creative concept quality | the three DIRECT concepts: distinct motivation, shape, opening, payoff; clarity of the viewer moment; arithmetic share | both scorers, K sets |
| Natural writing quality | the **same-concept** scripts (W1, W2), dialogue-only view | both |
| Emotional relevance | scripts and concepts | both |
| Commercial usefulness | would a brand use this brief | both |
| Factual accuracy | every claim sentence extracted and checked against the facts; counted, not scored | rule-based count plus my read; engine flags reported separately and corrected for known false positives |
| Technical reliability | first reply valid JSON, passes schema, passes concept checks, word ranges, observation beat left empty, request errors | measured |
| Generation time | per request | measured |
| Token consumption | input, output | measured |
| Hook diversity | distinct hook families among each DIRECT's hooks; pairwise word overlap; share containing a number or "listing" | measured |
| Creative lesson application | lesson used, valid id, and whether the named beat shows the principle in its own words (two raters) | both |

- **Pre-registered reading rules** (written before the run): a difference counts only if it exceeds the within-model spread (W1 vs W2) **and** appears in at least 2 of 3 products in the same direction; the verdict is stated per dimension, never as one overall winner; a missing cell is reported as missing.
- **Costs:** tokens and seconds only unless verified prices exist.

### 5.3 What the pilot can and cannot tell you

It can show whether the same prompt yields different writing across two models, whether each model produces diverse concepts, and which model reviews more reliably. It cannot show conversion, cannot separate prompt from model unless Pilot 0 runs first, and with n = 2 per cell a within-model spread is only a rough noise guide.

---

## 6. Existing checker defects: offline corrections (deliverable 6, part of 6)

Prototype (not production): `docs/creative-direction/prototypes/checker-fixes.mts`, output in `checker-fixes.output.txt`. It compares each case with the current engine.

| Defect | Cause | Proposed correction | Prototype result |
|---|---|---|---|
| "Ten fifty" read as 50 (also "60" for "ten fifty divided by thirty-five" after other numbers) | `digits()` converts each number word alone, so "ten fifty" becomes "10 50" and "50" fails the fact test | Read adjacent number words with **all plausible readings**: pair (10 × 100 + 50 = 1050), separate (10, 50). A figure is supported if any reading is fully supported by the facts | accepted; no loosening: a reading must still equal a supplied figure |
| "One thousand fifty" flagged | no "thousand" in the grammar | fold thousand/hundred groups ("one thousand fifty" = 1050, "one thousand and fifty" too) | accepted |
| Incorrect spoken numbers ("fifteen-fifty") | not distinguishable today from the bug above | the same reader gives **1550**, which no fact supports; message says what it heard ("fifteen fifty reads as 1550") | **flagged with a clear reason**: the factual protection is stronger, not weaker |
| Cents vs dollars ("thirty-three cents" vs 0.33 AUD) | amounts are compared as raw numbers | normalise "N cents" to N/100 before comparing | "thirty-three cents" accepted; "thirty-four cents" flagged |
| Valid maximum-dose qualification flagged ("if every load uses the maximum") | the performance check sees "every load" and looks for the word in the facts | allow the phrase only inside a conditional that names the maximum or the measured amount; keep blocking "works for every load", "every load comes out clean", "fine for every wash" | allowed for the three qualified forms; the four absolute forms still blocked |
| Derived figure credited by operator ("$10 ÷ 30" counted as the size-and-dose sum) | "used" is true whenever any ÷ appears on screen | credit a derived figure only when its own operands, or its result plus an operand, appear | price sum no longer credited as `d1`; `1050 ÷ 35 = 30` still is |
| **Creator observation slot silently overwritten** | the pipeline sets `says: ""` for an observation slot whatever the model wrote, with no record | keep the slot empty (still essential) **but record** what the model wrote as an info flag and keep the text out of dialogue; use it in the targeted retry if one is left | in the pilot, both own-concept scripts (2 of 2) had written text there and the loss was invisible |
| Fragment test fires on imperatives and label lines | the verb list has no imperative detection; quoted label lines have no verbs | accept imperatives, "equals/divided by", and short noun phrases that reproduce supplied fact wording; still flag "Per the listing, thirty washes" and "Bottle. Jug. Done." | "Rain water.", "Front and top loaders.", "Type your own guess.", "1050 divided by 35 equals 30." now sentences |
| (found while checking) `normaliseDirect` does not strip "hook: …" prefixes in `story` | the Qwen reply failed the schema on that alone | accept `purpose: text` by taking the purpose word; record a normalisation note | already used as a format-only fix in the pilot; make it a rule |
| (found) Hook gate false rejections | see Section 1.2 | Section 2 | |

Factual protection is not weakened: each change either makes the matching *stricter* (a reading must equal a supplied figure; "fifteen fifty" is now caught as 1550) or narrows an exemption to a precise, still-qualified pattern, and each gets positive and negative tests before it ships.

---

## 7. Recommended implementation changes (deliverable 6)

Ordered; each is behind a new engine option so the default engine does not change; each needs your approval.

| # | Change | Size | Risk | How it is verified (offline) |
|---|---|---|---|---|
| 1 | Checker fixes in Section 6, with tests for every row | small | low | regression suite; prototype cases become tests; a replay of all pilot scripts |
| 2 | Hook gate v2 and ranking v2 (2 hooks per concept, ≥3 hook families, numerals neutral unless the concept is quantitative, remove the brand-name and claim-check cue bias) | small to medium | medium: may admit weaker hooks | the 15 authored hooks and the 10 model hooks as a test set; keep rejecting invented claims |
| 3 | Payoff index, motivation menu (data file), DIRECT layout, diversity validator, concept score | medium | medium: DIRECT prompt gets longer; JSON reliability may drop | replay of stored DIRECT replies through the validator (it should reject the two arithmetic concepts in the control's own set) |
| 4 | WRITE: the three voices rule, varied attribution, story-shape slot grammars, label-line fragments | medium | medium | benchmarks 1 to 5 through the checks; word and attribution counts |
| 5 | Knowledge library: 6 to 8 moment-and-feeling cards, two-family retrieval, uniform application sketches | small | low | `library:check`; retrieval tests per product |
| 6 | Editor criteria: motivation, reason to care, native feel, sibling difference; listing-voice index | small | low | replay of stored critic outputs |
| 7 | Optional product change: show the three concepts and let the customer choose | product decision | none to engine | not an engine task until you decide |

Cost impact estimate: DIRECT input +500 to 800 tokens; no extra calls in the clean path; one retry (already budgeted) when the diversity check fails. All figures are estimates until built.

## 8. Remaining risks and uncertainties (deliverable 7)

- **Nothing here is validated by viewers.** Motivation and psychological-principle labels are design rationales, not proof of effect, and no benchmark has been tested for engagement.
- **The benchmarks are mine.** I wrote them, I rated the pilot, and I shaped the audit; use your own judgement on whether they feel like TikTok. They also mostly use short attributions and honest hedges that a creator may find stiff.
- **A bigger creative menu raises the chance of an unsupported claim.** The claim checks stay, but they are heuristics with known false positives and negatives; loosening ideas must not loosen them.
- **Looser hooks may include weak ones.** The current gate is crude but it did keep some bad hooks out; the replacement needs a test set and an eye on false accepts.
- **The motivation menu can become a cliché machine** if it is too tidy. Rotation against a customer's recent briefs and the diversity rule are the planned countermeasures, untested.
- **Longer prompts can lower JSON reliability** (Qwen already slipped on a layout field). The estimate is +500 to 800 tokens; the effect is unmeasured.
- **The restriction audit is partly inference.** The numbers are measured, but "caused by the framework gate" is my reading of seven scripts and six concepts from two models on one product.
- **Pilot 0 is not free of confounds either:** a new DIRECT prompt changes wording and structure together; a small pilot will show direction, not size.
- **Kin Kin may be unusually arithmetic-friendly** (the code derives two figures). The lure, serum and software fixtures offer 3 to 5 frameworks each with no derived figures, so the pressure may be different there; the audit has not shown otherwise.
- **Hooks accepted or rejected by the current gate are measured on my 15 hooks only.**

Next step needs your decision (Section 0 sequence): approve the offline implementation of items 1 to 6, then the 15-request Pilot 0, then the 30-request model pilot. Nothing proceeds without approval.
