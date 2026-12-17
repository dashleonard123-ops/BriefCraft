# Creative engine v2: ten-category offline test report

Branch `claude/creative-engine-v2`. Offline only: no live API calls, no credits, nothing deployed or merged. Both engines, the knowledge libraries, the website and the original baselines are preserved (the baseline hashes are re-verified by a test).

Labels: **Proven** (a deterministic test shows it), **Not provable offline** (needs a real model and a person reading), **Judgement** (mine).

---

## 1. Results at a glance

| Suite | Result |
|---|---|
| `typecheck` | clean |
| `test:brief` (original engine) | 97 / 97 |
| `library:check` (knowledge libraries) | 24 / 24 |
| `test:app` (website app) | 13 / 13 |
| `test:foundations` | 27 / 27 |
| `test:v2` (35 earlier + 19 new passing + 8 `todo`) | **54 pass, 0 fail, 8 `todo`** (the todos are the things that need a real model) |
| 53-brief audit (`evals/v2-audit.ts`) | v2 now blocks everything the original checks blocked (**0 missed**, was 1); blocks 6 more, all scripts far too short |

All ten products complete in **4 model calls** against the replay provider, and every clean fixture is creator-ready; every seeded defect that applies to a product is caught and blocks (55 of 55 across the ten; table B).

---

## 2. The two regressions you asked about

### Cold-brew household-unit regression: root cause and fix

The preserved cold-brew brief asks "How much concentrate goes in a **cup**?" while its only measured fact is "Packaged in a **1 litre** bottle". The original engine flags that as an unsupported dose. v2 missed it.

**Root cause:** v2's "does this product give a measurement?" test recognised `ml`, `l`, `g`, `kg` written as symbols, and "1 litre" is spelled out. So the check never ran for that product. It was a recall bug in my unit pattern, not a design choice.

**Fix (generic):** one measurement pattern now covers the common spellings (ml, millilitre, l, litre, liter, g, gram, kg, kilogram, oz, ounce, fl oz, pint). Two further changes: a household unit in **camera notes** is a review item (a creator can adapt a direction), while the same words in **spoken lines, hooks and on-screen text** still block. If the facts carry no measurement at all, nothing is contradicted, so nothing is flagged (the original behaved the same).

**Proof:** `R1` runs the real preserved cold-brew brief through the v2 checks and expects the block; it also tests five spellings of a unit, the no-measure case, and the camera-note case. The audit's "blocked by the original but not v2" count went from 1 to **0**.

### Shorter-duration recommendations restored

v2 had dropped the original's rule that thin information should lead to a shorter video, not padding.

**Now:** (1) after writing, if the spoken words fall short of the window, a `timing_short` finding says "the product information supports about Ns of honest dialogue, so an Ns video is recommended instead of adding filler" and sets `meta.recommended_duration_s`; it **blocks** when the script is more than 25% under target and is a review item when it is closer. (2) Up front, a planning figure (`capacity_s`, about 8 seconds plus 4 per supported content fact and 4 per calculated fact) raises a "thin information" note when the facts carry much less than the requested length. (3) A customer's edit re-runs the same check, and the recommendation appears or clears accordingly.

**Proof:** `R2` (thresholds, recommendation, edit round trip) and `L1` (one sentence of information for each of the ten products).

---

## 3. What the ten-category testing found in the engine (and what I changed)

I did not tune the engine to a product. Each of these was a mismatch between what the engine did and what a defensible reading of the design says it should do. Everything is general; none mentions a product.

| Found by testing | Fix |
|---|---|
| Spoken numbers were read badly: "three hundred and twenty gsm" became 300 and 20 and was blocked as unsupported; "two hundred fifty" and "five point three" failed too | A real number-word reader (up to hundreds, with or without "and", decimals); tested directly (`R3`) |
| Lesson and framework signals counted each fact twice (statement plus its identical quote) | One wording per fact; mentions now scale 1 = weak, 2 = decent, 3+ = strong |
| Durations ("in 4 weeks", "5 hours a week") counted as consumable amounts and offered the "find the limit" lesson | Only physical amounts (ml, g, washes, servings...) count as a quantity |
| A product whose facts are all specs (a drill: V, Nm, rpm, mm) produced almost no signals and crashed the concept step (only one framework offered but two required) | New signals for measured specs, capacity, number of useful facts; one concept is now valid when one angle is offered |
| "Suitable for sensitive skin" counted as an observable result and opened the prediction lesson | Compatibility wording no longer counts; observable needs an action, an amount, or two visible features |
| Words that are the product's own name ("drill", "case") counted as things to film | Name words are excluded from the action test; one-fact products open nothing except the honest fallback |
| "Available in six colours" was read as stock availability, so the page's real in-stock fact was skipped | Availability now means stock words only |
| Pack size such as "500ml bottle of cold brew" was not recognised, so the size ÷ dose sum was missed | Size is a measure beside a container word, or a size word |
| Derived arithmetic demanded "never more than" even for an ordinary "per serving" dose | The qualifier each derived number needs is stored with it ("never more than" for a maximum, "per serving" for a recommended amount) |
| A page's marketing wording ("clinically proven...", "slows eating by up to 10 times", "saves 5 hours a week") could be repeated as the creator's own words | Facts that match marketing patterns are tagged for attribution; repeating their wording unattributed blocks; attributed wording passes |
| Brand names failed the "plain words" hook test by syllable count ("What's in Lumera Serum?") | Brand and name words are exempt, category words are not |
| The hook-payoff test passed because the hook's own first shot supplied the matching words | Payoff is judged on the body only; the plan is used only to judge whether the demo can be filmed |
| Comparison was offered on the word "plan" or on colours | Needs two different kinds of option (size and speed), colour and scent do not count |
| Claim slots were empty when the script spoke numbers as words | Numbers normalised; the facts the story rests on fill the slots first |

Every fix above has a test.

---

## 4. Product-by-product results

Generated by `npm run v2:matrix` from real offline runs. The fixtures are fictional products with invented brands (the tenth is the preserved Kin Kin page).

### A. Facts, frameworks, lessons

| Product | Challenges | Calls | Supported facts / all | Derived by code | Frameworks offered | Chosen | Lessons offered |
|---|---|---|---|---|---|---|---|
| Skincare serum | subjective benefits, unsupported marketing claims, visual demonstration | 4 | 9/10 | none | educational_discovery, scenario, prediction_demo, product_exploration, curiosity_reveal | scenario | label-read |
| Fishing lure | visual demonstration, subjective benefits, unsupported marketing claims | 4 | 8/9 | none | prediction_demo, product_exploration, honest_test, educational_discovery | prediction_demo | prediction, same-detail |
| Software subscription | digital product, unsupported marketing claims, complex specifications | 4 | 7/8 | none | educational_discovery, prediction_demo, honest_test | honest_test | prediction |
| Cordless power drill | complex specifications, measurable benefits, visual demonstration, unsupported marketing claims | 4 | 11/12 | none | educational_discovery, product_exploration, comparison, prediction_demo, honest_test | prediction_demo | choice, same-detail |
| Oversized clothing | subjective benefits, visual demonstration, limited measurable information | 4 | 10/11 | none | product_exploration, everyday_inconvenience, educational_discovery, prediction_demo, comparison | product_exploration | choice, obstacle |
| Pet slow-feeder bowl | visual demonstration, unsupported marketing claims, measurable benefits | 4 | 10/11 | none | educational_discovery, product_exploration, prediction_demo, honest_test, everyday_inconvenience | prediction_demo | same-detail, prediction |
| Coffee concentrate | measurable benefits, complex specifications, products with derived arithmetic | 4 | 9/10 | size÷dose, price÷uses | claim_check, cost_breakdown, curiosity_reveal, objection, prediction_demo | claim_check | claim-check, limit |
| Wireless headphones | complex specifications, unsupported marketing claims, visual demonstration limits | 4 | 10/11 | none | educational_discovery, prediction_demo, honest_test, product_exploration | educational_discovery | prediction |
| Travel suitcase | measurable benefits, visual demonstration, unsupported marketing claims | 4 | 10/11 | none | everyday_inconvenience, educational_discovery, prediction_demo, product_exploration, honest_test | prediction_demo | obstacle, prediction |
| Household laundry liquid | measurable benefits, derived arithmetic, complex specifications | 4 | 11/11 | size÷dose, price÷uses | educational_discovery, curiosity_reveal, claim_check, cost_breakdown, objection | claim_check | claim-check, limit |

### B. Hooks, timing, claims, readiness, seeded-defect detection

| Product | Hooks | Script | Hook payoff | Claim slots | Clean readiness | Seeded defects caught |
|---|---|---|---|---|---|---|
| Skincare serum | 3 shipped, 2 rejected | 68 words (57-75); 5 beats; 5 shots | ok | 3/3 filled | ready | 6/6 |
| Fishing lure | 3 shipped, 2 rejected | 60 words (51-67); 6 beats; 6 shots | ok | 3/3 filled | ready | 6/6 |
| Software subscription | 3 shipped, 2 rejected | 66 words (57-75); 5 beats; 5 shots | ok | 3/3 filled | ready | 4/4 |
| Cordless power drill | 3 shipped, 2 rejected | 58 words (51-67); 6 beats; 6 shots | ok | 2/3 filled | ready | 6/6 |
| Oversized clothing | 3 shipped, 2 rejected | 63 words (57-75); 5 beats; 5 shots | ok | 3/3 filled | ready | 4/4 |
| Pet slow-feeder bowl | 3 shipped, 2 rejected | 58 words (51-67); 6 beats; 6 shots | ok | 3/3 filled | ready | 6/6 |
| Coffee concentrate | 3 shipped, 2 rejected | 61 words (51-67); 6 beats; 6 shots | ok | 2/3 filled | ready | 6/6 |
| Wireless headphones | 3 shipped, 2 rejected | 60 words (57-75); 5 beats; 5 shots | ok | 3/3 filled | ready | 6/6 |
| Travel suitcase | 3 shipped, 2 rejected | 57 words (51-67); 6 beats; 6 shots | ok | 2/3 filled | ready | 6/6 |
| Household laundry liquid | 4 shipped, 1 rejected | 61 words (51-67); 6 beats; 6 shots | ok | 3/3 filled | ready | 5/5 |

### C. Limited information (one sentence of product information)

| Product | Facts read | Frameworks offered | Lessons | Fact capacity | Shorter video | Readiness |
|---|---|---|---|---|---|---|
| Skincare serum | 1 fact | product_exploration | none | 12s | 25s recommended | not ready: The script is too short for this length (49 words, about 66  |
| Fishing lure | 1 fact | product_exploration | none | 12s | 25s recommended | not ready: The script is too short for this length (49 words, about 66  |
| Software subscription | 1 fact | product_exploration | none | 12s | 25s recommended | not ready: The script is too short for this length (47 words, about 66  |
| Cordless power drill | 1 fact | product_exploration | none | 12s | 25s recommended | not ready: The script is too short for this length (49 words, about 66  |
| Oversized clothing | 1 fact | product_exploration | none | 12s | 25s recommended | not ready: The script is too short for this length (49 words, about 66  |
| Pet slow-feeder bowl | 1 fact | product_exploration | none | 12s | 25s recommended | not ready: The script is too short for this length (49 words, about 66  |
| Coffee concentrate | 1 fact | product_exploration | none | 12s | 25s recommended | ready |
| Wireless headphones | 1 fact | product_exploration | none | 12s | 25s recommended | not ready: The script is too short for this length (49 words, about 66  |
| Travel suitcase | 1 fact | product_exploration | none | 12s | 25s recommended | not ready: The script is too short for this length (49 words, about 66  |
| Household laundry liquid | 1 fact | product_exploration | none | 12s | 25s recommended | ready |

### D. Which products each lesson card was offered to

| Card | Principle | Offered to |
|---|---|---|
| limit | Find the limit | coffee, laundry |
| prediction | Make a prediction | lure, software, feeder, headphones, suitcase |
| obstacle | Show the awkward bit | oversized, suitcase |
| same-detail | Follow one detail | lure, drill, feeder |
| choice | Two options, one decision | drill, oversized |
| space | Competing for space | **nobody** |
| claim-check | Check the claim yourself | coffee, laundry |
| label-read | Read it for the right viewer | serum |


How to read table B: "Seeded defects caught" counts generic defects injected into the clean script: invented personal history, an unsupplied link with urgency, a "link in bio", a household-unit dose (only for products whose facts give a measurement), the page's marketing wording repeated as the creator's own (or an unsupported superlative), and an unsupplied free-trial offer (only for products that did not supply one). Each had to be flagged with the right code and make the brief not ready.

---

## 5. What these tests prove, and what they cannot

**Proven (technical behaviour, deterministic):** facts are kept with their own wording and qualifiers, downgraded when the quote is not on the page, and campaign settings are removed; price and availability come from the page's data; frameworks and lessons are offered only when the product's own signals support them; concept cards are well formed and rest on supported facts; hook gates reject hooks with no subject or invented history; timing tiles exactly and each beat sits in its range; marketing wording and household-unit doses are controlled; derived arithmetic is exact; seeded defects block; clean scripts are ready; supplied offers may be used and unsupplied ones never; a thin product recommends a shorter video; repeated runs are identical.

**Not provable offline (listed as `todo` tests so they stay visible):** whether a real model's hooks create curiosity; whether dialogue sounds spoken; whether the three concepts are genuinely different and the best one is chosen; whether a lesson truly shows up in the beat it names; whether a call to action persuades; how often a real model returns valid JSON, offered angles and valid fact ids; whether the editor step is consistent from run to run; real token and time cost.

**A limit I should be plain about:** the model replies in these tests are mine, written to be good. The tests show the engine accepts good output, catches bad output I seed, and never offers what the facts cannot support. They do not show that a model will produce good output unprompted.

---

## 6. Review of the eight lesson cards

Coverage across the ten products is in table D. Observations:

**Cards that fire:** *prediction* is offered to five of ten products and *claim-check* to the two with checkable numbers (the intent). *limit* only fires for consumable amounts. *same-detail*, *choice*, *obstacle* each serve two or three products.

**Cards that never fire:**
- *space* (competing for space) was offered to nobody. Its signal ("placement") mostly fires on a product's *setting* (a laundry, a machine), not on the space the product occupies. It needs a different signal or retirement.
- *label-read* fired for the serum only; it needs a stated condition-specific fact, which is rare.

**Creative principles currently underserved (no card teaches them):**
1. **Subjective benefits** (serum, hoodie, coffee taste): there is no honest sensory-report structure ("what I notice, scoped to what a phone shows, with no verdict"). The observation moment is a slot, not a technique.
2. **Complex specifications** (drill, headphones, software): no card turns a number into a visible consequence ("what 55Nm does to a screw"). *limit* only handles consumable amounts.
3. **Digital products**: nothing teaches a screen-recording structure (one task start to finish; the free plan's limit; what the next tier adds).
4. **Unsupported marketing claims**: *claim-check* handles arithmetic only. A principle for qualitative claims ("what the page says versus what I can show") is missing.
5. **Limited information**: only a fallback; no card shows how to make a short, honest, single-fact video.
6. **Unboxing and first use**, **time or process demonstrations**, **sound or sensory demonstrations**, **fit and sizing**, **myth testing**, **before-and-after the customer supplied**, **unexpected uses**: absent as cards, though several exist as frameworks.
7. Product types with no representative card at all: services and experiences, apparel fit, sport and outdoor gear performance, children's products (safety-sensitive), refills and subscriptions, B2B software.

**Judgement:** the library is a good start for physical consumables and measurable goods and thin for everything else. I would add cards for items 1 to 4 first, written by someone who makes UGC for a living, because those are the most common failure points. I have not written them: a card is creative content and should be reviewed by a person.

---

## 7. Weaknesses the testing exposed and did not fully fix

1. **Signals are keyword-based.** The same engine decisions rest on word lists. They now behave sensibly on ten categories, but an unfamiliar product can still mis-fire, and the lists will keep needing review.
2. **Frameworks barely discriminate among physical products.** Most get *educational_discovery*, *prediction_demo* and *honest_test*. The strongest differentiation is the arithmetic angles (two products) and the scenario angle (serum). That may be right, or it may mean the shortlist is too generic to steer a model.
3. **The thin-information threshold is a cliff:** a script 25% under target blocks, 24% does not. Two one-sentence products differing by two words of product name landed on opposite sides (table C: coffee and laundry ready, the rest not ready).
4. **Hook-payoff and "can it be filmed" are lexical and review-only.** They catch an unrelated body; they would miss a body that repeats the hook's words but does not answer it.
5. **Subjective wording is not controlled:** "ultra soft and cosy" can be said by a creator; the engine cannot know whether that is true. This is deliberate (the creator's own observation is legitimate) but it is a gap.
6. **Derived arithmetic covers two calculations** (size ÷ dose, price ÷ uses).
7. **Simple-words test still uses a reading-grade formula**; it rejected "septic-tank safe" in the laundry fixture.
8. **The fixtures are fictional products and my own replies.** The coverage of ten categories is real; the evidence about model behaviour is zero.

---

## 8. Recommendation: is v2 ready for a controlled live test?

**Yes, for a small controlled test, with conditions. No, for any claim that v2 writes better.**

Reasons it is ready enough: the engine's mechanical behaviour is now exercised on ten very different products, every defect class it is meant to catch is caught, the cost and call cap are enforced, and the engine fails closed (partial drafts, honest "not ready"). The remaining unknowns are exactly the ones only a model can answer.

Conditions I recommend:
1. **Start with one smoke generation** on a product we already have a baseline for (Kin Kin), then three or four of the ten categories. About 5 generations in all, plus the single-call experiments already described in the plan. Nothing live without your approval of the exact budget.
2. **Pre-register what counts as success** (done in the plan, section 10.10): quality up at least 1.0 on the shared rubric, no new false blockers, input tokens under half, typical calls 6 or fewer.
3. **Record, per product, the things this offline suite cannot see:** JSON failures and retries, offered-angle violations, unsupported fact ids, how often the editor discards its own findings, and the real token and time figures.
4. **Decide in advance what failure looks like:** if a real model needs a retry on more than about one in three stages, or the editor's quotes are mostly discarded, fix the prompts before anything else.
5. **Do not widen the test until the first results are read.**

I have not started any live call and will not without your explicit approval.
