# Creative engine v2: small live evaluation (exploratory)

Branch `claude/creative-engine-v2`, engine unchanged during testing. Model for every run: `nvidia/nemotron-3.5-super-vl-120b-a12b` (the repo default, the same model as both earlier Kin Kin runs). Settings for every run: TikTok, 30 seconds, "Natural and conversational", market Australia, objective Consideration.

**Read this first**
- **This is five attempts and four finished briefs.** It shows what happened in these runs. It does not establish general production quality.
- **Kin Kin uses real retailer information** (the preserved copy of The Well Store's page that both earlier live tests read). **The other four are fixtures:** fictional brands and pages I wrote for testing. They are not real listings, and their facts are only as good as what I wrote. Their pages and inputs, not my earlier hand-written model replies, were given to the model.
- **One fixture needs a caution:** the serum's page lists its price in USD while the market was set to Australia, as instructed.
- **Scores are mine**, one reviewer, 1 to 10, with evidence. Earlier Kin Kin scores came from a four-perspective average, so differences under about 1 point are not meaningful.
- **Nothing was manually improved.** The complete unedited output of every run is in `V2_LIVE_OUTPUTS.md`; raw model replies, inputs and SHA-256 hashes are in each product's folder.
- **Limits kept:** 5 generation attempts (maximum 5), 24 model calls in total (maximum 30), no run above 6 calls, no reruns, no engine changes, no deployment or merge.
- **Cost:** no reliable pricing is available to me, so none is estimated.

---

## 1. Results at a glance

| | Kin Kin (real) | Fishing lure | Skincare serum | Software | Cordless drill |
|---|---|---|---|---|---|
| Completed | yes | yes | **no (failed at the first step)** | yes | yes |
| Model calls (cap 6) | 5 | 6 | 2 | 6 | 5 |
| Wall time | 74.9s | 47.1s | 11.3s | 44.4s | 35.3s |
| Input tokens | 8,431 | 11,299 | 7,035 | 8,046 | 7,681 |
| Output tokens | 5,546 | 3,831 | 1,180 | 3,259 | 3,328 |
| Spoken words (window about 51 to 75) | 41 | 47 | n/a | 43 | 56 |
| Engine verdict | **not ready** | ready | n/a | **not ready** | ready |
| My verdict: send to a creator unedited? | no | **no** | n/a | no (closest) | **no** |
| My mean score (14 criteria) | 4.5 | 4.4 | not scored | 5.7 | 4.5 |

**Headline:** V2 is much cheaper and faster than V1 and its claims are cleaner, but in these runs the writing was no better, and two of the four finished briefs were marked "ready" by the engine when I would not send them.

---

## 2. Phase 1: Kin Kin smoke test against both earlier live runs

Same product, same description, same settings, market Australia. Differences you should know: V2 read the **preserved copy** of the page (the page was verified unchanged before the second run); the first live run used the app's default market (US).

| | First live run (original engine) | Second live run (foundations) | **V2** |
|---|---|---|---|
| Time | 85s | 120s | **74.9s** |
| Calls | 9 | 14 | **5** |
| Input tokens | 37,034 | 78,577 | **8,431** (-89% vs second) |
| Output tokens | 8,572 | 11,974 | **5,546** (-54%) |
| Completed | yes | yes | yes |
| Engine verdict | ready (wrongly) | not ready (false blocker) | not ready (one false and one true blocker) |
| Spoken words | 60 | 72 | **41** |
| My mean score | 5.1 | 5.25 | **4.5** |

**Scripts side by side (unedited)**

| | First run | Second run | **V2** |
|---|---|---|---|
| Lead hook | Does one bottle last for loads? | Can one small pour wash a load? | **See if your loads use more or less** |
| Beat 2 | This bottle is ultra concentrated, so I'm pouring just one cap into the machine. | That's the most one load ever needs. The listing says approximately 30 washes from this bottle. | **This is the 1050ml plant-based laundry liquid with eucalyptus scent.** |
| Beat 3 | I'm pouring a plant-based dose this small into a full wash. | It's plant-based, with organic eucalyptus and lemon myrtle oils, and grey water and septic safe. | **The listing says it never needs more than 35ml per load, giving approximately 30 washes.** |
| Beat 4 | It's vegan, all natural, ultra concentrated, and grey water safe. | Now I'm pouring this measured dose into the drawer to see if it gets through the cycle. | **(creator observation, empty; on-screen "1050ml ÷ 35ml = 30")** |
| Beat 5 | Eucalyptus and lemon myrtle essential oils for the scent. | Check the listing for the Kin Kin 1050ml bottle to see if it's right for your wash. | **Try that same maths with your own bottle.** |
| Beat 6 | Check the bottle size and dosage on the product page. | | |

**Problems from the earlier runs: what happened now**

| Earlier problem | V2 |
|---|---|
| "one cap" unsupported dose | **Gone** (no household unit anywhere) |
| "30 washes" both verified and flagged | **Gone**, attributed once ("The listing says...") |
| US market and FTC | **Gone** (ACCC and Ad Standards) |
| Price left unconfirmed | **Fixed** (e12 "Listed price: 10.00 AUD", verified) |
| Internal ids and prompt text in creator text | **Gone** |
| False "names a destination" blocker | **Gone**, but **a new false blocker appeared** (below) |
| Spec-list dialogue | **Still present**, worse: no sentence uses a contraction |
| Hook never resolved | **Still present** |
| Weak CTA | **Still present** ("Try that same maths..." refers to maths nobody says) |
| Script timing | **Worse**: 41 words, 1.4 words per second in an 11-second beat |

**Where V2 was clearly better:** cost and calls (5 against 14), facts (13 facts, every one correctly labelled, price and availability read from the page's own data), claim safety, no internal ids, a clear concept card, the arithmetic available as a derived fact.

**Where it was worse:** timing (blocker), hook (the engine ranked the weakest of its four shipped hooks first), and the maths idea never gets spoken. Its second hook, "Check if the bottle's own numbers add up", and fourth, "1050ml divided by 35ml equals 30", would have been better leads.

**Did Phase 1 meet the stop conditions?** The generation completed, the output was valid, it used 5 calls (cap 6), and I did not see a regression serious enough to stop. I judged the false blocker and the short script as defects to measure, not reasons to halt, and continued as approved. You can disagree with that call; the outputs are all preserved.

---

## 3. Per-brief results (Phases 3 and 4)

Full dumps (product information, every concept card, all hooks, dialogue, shots, handoff, flags) are in `V2_LIVE_OUTPUTS.md`. Below is the evidence for the scores.

### 3.1 Scores (1 to 10)

| Criterion | Kin Kin | Lure | Software | Drill |
|---|---|---|---|---|
| 1 Product understanding | 7 | 6 | 7 | 5 |
| 2 Research accuracy | 8 | 7 | 7 | 8 |
| 3 Hook strength | 3 | 4 | 6 | 4 |
| 4 4 S's application | 4 | 5 | 7 | 5 |
| 5 Natural dialogue | 3 | 2 | 4 | 4 |
| 6 Storytelling | 3 | 2 | 6 | 3 |
| 7 Retention potential | 3 | 2 | 5 | 3 |
| 8 Product demonstration | 4 | 3 | 6 | 3 |
| 9 Claim accuracy | 8 | 9 | 7 | 8 |
| 10 CTA effectiveness | 3 | 3 | 6 | 3 |
| 11 Filming practicality | 6 | 6 | 6 | 4 |
| 12 Script timing | 3 | 4 | 3 | 6 |
| 13 Creator handoff | 4 | 5 | 5 | 4 |
| 14 Overall commercial usefulness | 4 | 3 | 5 | 3 |
| **Mean** | **4.5** | **4.4** | **5.7** | **4.5** |

The serum produced no brief, so it is not scored.

### 3.2 Evidence for the scores

**Kin Kin (4.5)**
- *Hook 3:* "See if your loads use more or less" is an instruction, not a question or test, with no product named in it (it passed the engine's subject check only because "loads" appears in the facts). It is not resolved anywhere in the script. Better hooks sat unused: #2 "Check if the bottle's own numbers add up".
- *Dialogue 3:* "This is the 1050ml plant-based laundry liquid with eucalyptus scent." and "The listing says it never needs more than 35ml per load, giving approximately 30 washes." read like a product page. The engine itself noted zero contractions. The editor flagged the first line weak, and also said the scent detail "does not contribute", which is right.
- *Storytelling and demonstration 3 and 4:* the idea is the claim-check (1050 ÷ 35 = 30), but the maths appears only as on-screen text inside a silent "observation" beat. The shot list has the pour (shot 4), but nothing in the dialogue goes with it.
- *Timing 3:* 41 words against about 59 needed; the 11-second proof beat carries 15 words.
- *Claims 8:* everything stated is attributed; one small slip: the on-screen "Per the product page" sits under a line that includes the customer's own word "plant-based".
- *Filming 6:* easy actions, but shot 4 is placed "Bottom centre" while the checklist says to keep product out of the bottom fifth.
- *Handoff 4:* a false blocker, a generic dos line copied from the model's text in lowercase ("measure 35ml into the cup..."), and a template slip ("Don't claim guarantees 30 washes").

**Lure (4.4)**
- *Hook 4:* "Does this lure suit shore or boat casting?" asks something the body never answers. The page says nothing about suitability, and the script moves on to listing specs. The editor passed "promise delivered" because it read the hook as "seven facts".
- *Dialogue 2:* "Weighted for long casts." (four words as a whole beat), "Six colours and a holographic scale finish." The editor itself failed the first as "a fragment, not a natural spoken sentence", and the rewrite call did not fix it.
- *Demonstration 3:* a lure's selling point is how it sinks and swims. No cast, no water, no retrieve appears in the script or shots. The shot list repeats the same instruction ("Turn the lure in hand to show its body and weight") in shots 2 and 4.
- *Claims 9:* every figure is attributed to the listing; nothing unsupported. This is the best claim hygiene of the set.
- *Handoff 5:* the checklist contains notes that are instructions to a reviewer, not to a creator ("Verify en-AU spelling and vocabulary", "Confirm no results or availability claims are made").
- *Engine said ready.* It had a short script (review only), an unanswered hook and fragments. I disagree.

**Software (5.7, the best)**
- *Hook 6:* "How many projects does TaskLoop Free allow?" is specific, names the product and is answered in the next 7 seconds ("up to 3 projects").
- *Story 6:* question, test, "Let's see what happens at four", the limit, what Pro adds, the free trial. A real arc in about 40 words.
- *Dialogue 4:* "I'm testing the free plan right now." and "Let's see what happens at four." sound spoken. "The listing says TaskLoop Free includes up to 3 projects." and "Pro includes unlimited projects." do not.
- *CTA 6:* "Try TaskLoop Pro free and see if it fits." follows from the test and uses the supplied trial (on-screen "14-day free trial of Pro").
- *Claims 7:* the on-screen text "Limit reached" scripts an outcome nobody supplied; the app's behaviour at four projects is not in the facts.
- *Timing 3:* 43 words, a true blocker.
- *Handoff 5:* template leakage: "Keep the product label facing the camera" and "Have ready: Smartphone" for a software product; checklist item "Ensure 'says' is empty in B5" is a note to a developer.
- *Engine said not ready, correctly* (too short). I would send it after lengthening the middle and fixing the template lines, which still counts as rewriting.

**Drill (4.5)**
- *Understanding 5:* the engine's three concepts were product-exploration (weight and light), educational discovery (the clutch and torque) and curiosity (the chuck). The model's recommended concept was the least important feature: weight and the LED light. Torque, clutch settings and speeds, the real decision points for a first drill, are left out.
- *Hook 4:* "Can you hold a drill one-handed?" is generic (the editor said so) and the answer, "1.4 kilograms without the battery", is true but misleading because the drill is used with a battery.
- *Demonstration 3:* nobody drives a screw or drills a hole. The "payoff" is "Let's see if the beam lands on a dark spot." The camera note then states the result in advance ("the beam lands on the surface").
- *Filming 4:* the shot list is **a single 0 to 30 second shot** covering all six beats. The prompt asked for 4 to 7 shots; the engine accepted one.
- *CTA 3:* "Check if this drill fits your first DIY projects." does not follow from a light demo (the editor flagged this twice).
- *Timing 6:* 56 words is inside the window, but beat 2 has 18 words in 6 seconds.
- *Engine said ready.* It had a single-shot plan, a trivial demo and a mismatched CTA. I disagree.

**Serum:** no brief. Details in section 5.

### 3.3 Would a professional UGC agency send these to a creator without rewriting?

**No, none of them.**
- Kin Kin: the hook, the middle and the call to action all need rewriting; the engine already says not ready.
- Lure: fragments instead of sentences and no demonstration of what the product does.
- Drill: weak concept, no real demo, a single-shot plan.
- Software: closest. It needs more words in the middle and the template lines removed.

---

## 4. Phase 4: knowledge application

| | Lessons offered and why | Used by the model? | Sentence that shows it | Hook resolved? | Three concepts distinct? |
|---|---|---|---|---|---|
| **Kin Kin** | *claim-check* (two verified numbers can be combined) and *limit* (a consumable amount) | **Yes, partly.** The selected concept named claim-check; another named limit; the third said none | "Try that same maths with your own bottle." and the on-screen "1050ml ÷ 35ml = 30" (the maths is never spoken) | **No** | **Partly.** B (curiosity) and C (claim-check) both centre on 35ml and 30 washes; A (ingredients) is different |
| **Lure** | *prediction* (an observable action) and *same-detail* (visual attributes) | **No.** All three concepts answered "none" ("page facts only") | none | **No** (shore or boat is never addressed) | **No.** A ("seven facts") and C (finish and hooks) both list features |
| **Software** | *prediction* | **No** (none in all three concepts), although "Let's see what happens at four" is a prediction-and-test structure the model arrived at on its own | "Let's see what happens at four." (accidental alignment, not an application) | **Yes** | **Yes**, the most distinct set (limit wall, what is included, price reveal) |
| **Drill** | *choice* (variants) and *same-detail* (visual) | **No** (none in all three) | none | **Partly.** The one-handed hold is shown, never answered; the brightness promise is only "tested" | **Moderately.** Different angles, but all three are "show a feature" |

Across the four finished briefs the model declined a lesson in **10 of 12 concepts**. The lessons are offered as one-line principles, and the model usually ignores them.

---

## 5. Phase 5: technical performance (measured)

| Measure | Result |
|---|---|
| Generation attempts | 5 (limit 5); **4 completed, 1 failed** |
| Model calls | 24 in total (limit 30); none above 6 per generation |
| Wall time, finished briefs | 74.9s, 47.1s, 44.4s, 35.3s (mean 50.4s); failed run 11.3s |
| Input tokens (all runs) | 42,492 in total; mean 8,864 per finished brief |
| Output tokens (all runs) | 17,144 in total; mean 3,991 per finished brief |
| **Invalid model replies (JSON or schema failures)** | **4 of 24 calls (17%)**: Kin Kin DIRECT (four concepts, the schema allows three), lure READ (nested `evidence`), serum READ twice (the same nesting error again) |
| Retry rate by stage (runs needing a second try) | READ **2 of 5** (40%); DIRECT 1 of 4 (25%); WRITE 0 of 4; EDIT 0 of 4 |
| Repair attempts | 4 calls: one hook replacement (software, replaced the rejected hooks) and three rewrites (lure, software, drill); **one rewrite adopted**, two not. The rewrite replies were 35 to 49 tokens, so they changed almost nothing |
| Editor findings discarded | **7** of about 40 verdicts. Several were wrong in a way that matters: the editor said "calendar sync is not mentioned in the provided facts" and "14-day trial is not a supported fact" because **it is not shown the facts**; the quote check discarded those by luck |
| False blockers | **1**: Kin Kin "states a calculated figure without the condition it depends on". The script only quoted the listing ("never needs more than 35ml per load, giving approximately 30 washes"); my qualifier pattern wanted the exact words "never more than" |
| False review findings | 1: the drill editor said "B4 is empty", misreading the intentional observation slot |
| Unsupported or unflagged claims missed | 3 minor: software on-screen "Limit reached"; drill camera note "the beam lands on the surface"; Kin Kin "Per the product page" over a customer-supplied word |
| False "ready" verdicts | **2 of 4** finished briefs (lure, drill) |
| True blockers | 2 (software and Kin Kin timing) |
| Completion | **4 of 5 (80%)** |

**Serum failure (not rerun, as instructed):** the READ reply nested `evidence` inside `product` instead of beside it. The retry message was only "evidence: Required", and the model repeated the same shape (6 seconds later). The same shape error appeared once on the lure's first try, so it is a **systematic misreading of the READ prompt's JSON layout**, not a random failure. The original engine had a richer repair message for this exact slip.

**Prompt sizes:** the offline estimate was about 5.8k input tokens; the clean-run actual for Kin Kin was 8.4k with one extra DIRECT call. Per-call input tokens were 1.0k to 3.5k.

**Speed:** the model took 14 to 26 seconds for a DIRECT call (1.3k to 2.1k output tokens), about 10 to 14 ms per output token.

---

## 6. Phase 6: findings

### Best and worst

- **Best:** the software brief (5.7): specific hook, answered in 7 seconds, a short test, a supplied trial in the CTA.
- **Worst:** the lure (3 overall): fragments, no demonstration of the one thing a lure does, an unanswered hook, marked ready by the engine.
- **Runner-up for worst:** the drill, for the single-shot plan and a demo that avoids drilling.

### Common creative weaknesses

1. **Scripts come out short.** Four of four finished scripts were under the target (41, 47, 43 and 56 words against about 59 to 66; the drill fell inside the window). The prompt gives each beat a word range; the model mostly ignores it.
2. **Spec-list dialogue.** "The listing says..." appears in all four. The only contractions that sound natural are in the software brief.
3. **No real story.** Three of four read as a list of facts with a question on top.
4. **The product's actual action is missing.** The lure never swims, the drill never drills, the detergent is never poured in the dialogue.
5. **Generic calls to action** ("Check if this ... fits your ...", "Check the product page to see if...").
6. **The observation slot is misused.** It is placed mid-script, empty, and sometimes before the payoff; in two briefs the real demonstration lives only inside it.
7. **Lessons were ignored** (10 of 12 concepts said none).
8. **Concept diversity is shallow.** Often one genuine idea and two reworded ones.

### Repetitive patterns across industries

- "The listing says ..." in every script; "Per the product page" in every on-screen overlay.
- CTAs of the form "Check if ... fits your ..." (lure, drill, Kin Kin's earlier runs).
- Hooks of the form "Can/Does/Is ... ?" with an on-screen label.
- Identical shot template text: "Centre-left of frame", "Natural room tone", "Keep product and text out of bottom fifth and right edge".
- A closing note in the checklist addressed to a reviewer, not a creator.

### Remaining architecture problems (found, not fixed)

1. **READ prompt's JSON layout is misread** (3 of 7 replies). The repair message is too thin.
2. **Hook ranking** puts a gate-passing but weak hook first. The gate decides pass or fail, not which is best.
3. **The editor sees no facts** but is asked "are benefits supported?", so it invents objections. Quote checking hides most of them by accident.
4. **Rewrite calls are nearly useless** in these runs (3 calls, 1 adopted) and cost a call each.
5. **Shots:** the schema accepts a single shot for 30 seconds, the prompt asks for 4 to 7.
6. **The derived-figure qualifier check** over-fires on an attributed quote (the one false blocker).
7. **"Ready" is too generous:** two of four. Readiness lacks a hook-resolved check and a shot-count check.
8. **Template leakage** into creator guidance (product label for software, reviewer notes in the checklist).
9. **The model undershoots length**, and the engine's answer (recommend a shorter video) is honest but does not make the video better.

### Evidence of possible NVIDIA model limitations (suggestive, not proof)

- It repeated the same wrong JSON layout on an identical retry, and ignored a clear "at most three concepts".
- It undershot the per-beat word ranges in all four finished scripts.
- It declined lessons almost every time and wrote the hook-promise gap (shore or boat) without noticing.
- As editor, it passed scripts a human sees as broken (Kin Kin's "promise delivered" because it read the on-screen maths as an answer) and invented fact objections.
- Against that: the model did produce one good, specific hook and a coherent mini-story (software), so it is capable of it. The next step that can separate model limits from prompt limits is the oracle-concept test in the plan (my hand-written concept card given to the model). I did not run it (no additional live experiments).

### Is more creative knowledge needed?

Yes, and in a different form. The one-line principle cards were ignored. What is likely missing: **full worked example scripts** (not fragments) for each shape (a limit test, a spec-to-action translation, a screen walk-through, a claim check, a "what the page says versus what I can show" check), **examples of weak versus strong hooks that are not questions**, **CTA patterns that follow from the demonstration**, and **category knowledge of what the signature action is** (cast and retrieve, drive a screw, pour and measure). My offline review already listed underserved principles (sensory reports, specs to consequences, digital walkthroughs, qualitative claims); this run supports that list.

### Should V2 eventually replace V1?

**Not yet; probably yes after targeted fixes.**
- V2's measured advantages: about 5 calls against 14 and about 8k input tokens against about 79k on the same product, no household-unit doses, attributed numbers, price and availability from the page, structured concepts, the arithmetic available in code.
- V2's measured disadvantages: no better writing (my Kin Kin mean 4.5 against 5.1 and 5.25), a 20% failure rate in this tiny sample (READ layout), a false blocker, two false "ready" verdicts.
- I would **keep V1 as the default** and fix the nine problems above first, then repeat a similarly small evaluation (new approval) before deciding.

### Direct V1 versus V2 comparison

Only Kin Kin has equivalent baseline inputs, so only Kin Kin is compared (section 2). For the other four products no V1 run exists, so nothing is claimed.

---

## 7. What this evaluation can and cannot tell you

**Can:** that V2 runs end to end on a real model, how many calls and tokens it uses, which failure modes appear first, and how the writing looks on four products.

**Cannot:** that these results generalise. Four finished briefs and one failure, one model, one run each, no repeat to estimate run-to-run variation, one scorer, and four of five products are fixtures I wrote.

I stopped after the fifth attempt, as agreed. Nothing was rerun, repaired, edited, deployed or merged.
