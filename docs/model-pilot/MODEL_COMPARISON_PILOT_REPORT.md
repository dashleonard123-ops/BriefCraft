# Model comparison pilot: report

**Status:** exploratory pilot, one product (Kin Kin laundry liquid), one scorer, 7 scripts. It cannot name a winner. All 15 approved requests were used, no more. Production model, default engine, homepage, billing and accounts were not touched; nothing was deployed or merged.

## 1. What was run

**Models (from the live NVIDIA catalogue, same key, same endpoint, no other provider, nothing purchased).** The catalogue listing is a free GET that returns no tokens; I do not count it as a model request.

| Role | Model | Why chosen | What I could and could not verify |
|---|---|---|---|
| Control | `nvidia/nemotron-3.5-super-vl-120b-a12b` | The current production model | Catalogue gives no metadata for it |
| Creative writing + instruction following | `moonshotai/kimi-k3.1-pro` | The only listed model with public creative-writing and instruction-following leaderboard placements (Arena: ranked 43rd of 424 on creative writing, about 20th on instruction following; the one commenter I found called the creative benchmark unreliable). Moonshot itself markets coding and agent skills, not writing | Catalogue: vision-language, 1,048,576-token context, supports thinking, structured output and tools |
| Reasoning + language + storytelling | `qwen/qwen4-35b-a3b` | A different family from the control, with four reasoning-effort levels including "off" (Alibaba's model card via a third-party summary), so thinking can be matched to the control's thinking-off setting. Small (about 3B active parameters), so the pilot tests "bigger is better" rather than assuming it. Independent testers report it is very verbose when reasoning is on | Same catalogue flags as Kimi. I found no multilingual or storytelling benchmark for it, so "storytelling" is my inference, not evidence |

Models I did not pick: `nvidia/nemotron-3-ultra-550b-a55b` (same family, tests size not style; I preferred a different family), `z-ai/glm-5.3-flash` and `minimaxai/minimax-m3.1-flash` (aimed at coding and agent work by their own documentation), Gemma 3 12B (smaller, older), `stepfun-ai/step-5-preview` and the Inkling models (no information I could verify).

**Held identical:** product page, verified facts, audience, market (AU), platform, 30 s, the frozen prompts (`docs/model-pilot/prompts/`, sha256 recorded), the hand-written concept and hook, lesson cards, temperatures (DIRECT 0.8, WRITE 0.7, EDIT 0.2), `max_tokens` 8000, JSON mode on, one request per job, **no retries, no fallbacks**.
**Settings differences:** all three accepted `temperature`, `max_tokens` and `response_format: json_object`. The control got `chat_template_kwargs {enable_thinking:false}` (production setting); Kimi and Qwen got `{enable_thinking:false, thinking:false}` because I did not know which flag each uses. Every reply reported 0 reasoning tokens and no reasoning text, which is consistent with thinking being off, but I cannot prove the flag was honoured. I also cannot prove temperature was honoured: no error is not evidence.

## 2. Request ledger (15 of 15 used)

| # | Model | Job | Result | Time |
|---|---|---|---|---|
| 1 | Control | DIRECT | ok | 19.9 s |
| 2 | Kimi | WRITE 1 | **503** "router queue wait limit reached" (server load, not a request fault) | 15.4 s |
| 3 | Qwen | WRITE 1 | ok | 17.4 s |
| 4 | Kimi | WRITE 1 (retry after 45 s) | ok | 53.3 s |
| 5 | Qwen | DIRECT | ok at HTTP level, **failed the engine's schema** (see 4.2) | 32.0 s |
| 6 | Kimi | DIRECT | **no answer within my 240 s limit** | 240.0 s |
| 7–10 | Control | WRITE 1, WRITE 2, WRITE from own concept, CRITIC | all ok | 9.3, 6.8, 6.0, 11.3 s |
| 11 | Qwen | WRITE 2 | ok | 13.4 s |
| 12 | Qwen | CRITIC | ok | 7.4 s |
| 13 | Qwen | WRITE from own concept | ok (needed a format-only fix to build the prompt, see 4.2) | 17.2 s |
| 14 | Kimi | DIRECT (retry, 420 s limit) | **503** | 15.4 s |
| 15 | Kimi | WRITE 2 | **503** | 15.6 s |

Control 5/5 and Qwen 5/5 requests succeeded. **Kimi: 1 of 5.** Because the cap was a hard 15, Kimi's failures consumed its budget: it has one script, **no strategy output, no own-concept script, no second script and no review.** Qwen's fifth request was not "saved"; every Qwen job ran. Every raw response, including the failures, is in `docs/model-pilot/raw/`.
Arm shortfalls to keep in mind: **7 scripts exist, not 9.** The two missing are Kimi's second oracle-concept script (request 15, HTTP 503) and Kimi's own-concept script (no usable strategy because request 6 timed out and request 14 returned 503).

## 3. Blind creative scores

Scripts were shuffled and labelled A–G; the key was written to a file I did not open until scores were committed (`SCORES_BLIND.md`, commit `f1c7f87`). The blinding was imperfect: A and B had a different beat structure from the rest (I guessed they were the own-concept arm; I was right), and verbose camera notes are a style tell. Scores are one scorer's judgement. **Five scripts (C–G) use the identical frozen hook, so hook strength is capped at the same 6 for them and tells nothing about the models.**

| Script | Model | Arm | Mean of 14 | Readiness |
|---|---|---|---|---|
| E | **Kimi** | oracle concept | **7.1** | 8 |
| B | Qwen | own concept | 6.3 | 6 |
| D | Qwen | oracle concept | 6.2 | 7 |
| F | Qwen | oracle concept | 5.7 | 5 |
| C | Control | oracle concept | 5.1 | 5 |
| G | Control | oracle concept | 5.1 | 5 |
| A | Control | own concept | 4.3 | 4 |

By arm: **oracle concept** Control 5.1 (n=2, spread 0.0), Qwen 5.95 (n=2, spread 0.5), Kimi 7.1 (n=1). **Own concept** Control 4.3, Qwen 6.3 (n=1 each).
Full 14-criterion table with reasons per script: `SCORES_BLIND.md`. In short:
- **E (Kimi)** is the most natural: "So I'm pouring thirty-five ml into this jug. Ten fifty divided by thirty-five is thirty." It attributes the figure once, carries the qualification on screen ("if every load uses the maximum"), keeps the observation beat open ("What comes out? I'll say what I actually see.") and closes by echoing the hook ("…and see if it stacks up").
- **B (Qwen, own concept)** has the one genuinely original line in the set, "That's the ceiling, not the average.", but also a past-tense claim before filming ("I did the maths"), an inference beyond the listing ("could last more than thirty times"), a CTA about other products, and over-directed delivery notes.
- **F (Qwen)** says "the bottle's fifteen-fifty" aloud (should be ten-fifty) and then "Ten-fifty" in the next beat: a real spoken error.
- **C and G (Control)** are accurate and fully filmable but flat: spec lines ("It's a 1050 millilitre bottle of plant-based eucalyptus laundry liquid."), fragments ("1050 divided by 35 equals 30."), generic CTAs, and G attributes "the listing says" twice. G's shot list has no phone in the props, so the calculator beat cannot be filmed as listed.
- **A (Control, own concept)** reads like a printout and omits the calculator and the wash; its CTA says the same thing twice.
- Everyone scored low on **emotional relevance (3–5)**. That is not a model difference; the concept is about checking arithmetic and none of the scripts gave the viewer a reason to care beyond "is the label honest".

**Editor reviews** (same preserved script, same facts, blind): I scored the editor that turned out to be **Qwen 8/10 and the Control 6/10.** Qwen found that the sum is only on screen and never spoken (so "promise delivered in the words" is genuinely weak), the dangling "that same maths", the near-zero contraction rate and the weak B2, with reasons tied to quotes or measured numbers. The control found the dangling reference and the weak B2 but passed `promise_delivered`, `sounds_spoken` and `lesson_applied`. Neither invented a factual objection, which is the failure the fixed engine was built to stop. One review each; Kimi has none.

## 4. Technical comparison

### 4.1 Measured

| | Control | Kimi | Qwen |
|---|---|---|---|
| Requests that succeeded | 5 / 5 | **1 / 5** (3 × HTTP 503, 1 timeout at 240 s) | 5 / 5 |
| Valid JSON as first reply (parses with no repair, no code fences) | 5 / 5 | 1 / 1 | 5 / 5 |
| Passed the engine's schema and concept checks on the first reply | WRITE yes ×3; **DIRECT no** (wrote lesson id `claim_check`; offered id is `claim-check`) | WRITE yes; DIRECT not measured | WRITE yes ×3; **DIRECT no** (every concept's `story` list used sentences like "hook: Coconut what?" instead of the bare beat names) |
| Input tokens (successful requests) | 8,272 | 1,519 | 8,693 |
| Output tokens | 4,530 | 1,469 | 9,106 |
| WRITE reply time (oracle arm) | 9.3 s, 6.8 s | 53.3 s | 17.4 s, 13.4 s |
| WRITE output tokens | 897, 747 | 1,469 | 1,671, 1,635 |
| Approx. output speed | about 96 tokens/s | about 28 tokens/s (includes any queue wait) | about 96 tokens/s |
| Estimated cost | not computed | not computed | not computed |

**Cost:** I found no verified NVIDIA per-token price for these models on this access path, so I report tokens and seconds only. Qwen wrote about twice as many tokens per script as the control (about 1,650 vs about 800) and took about 1.5 to 2.5 times as long; the control was the cheapest and fastest in tokens and time.

### 4.2 Instruction following and engine acceptance

| Check | Control | Kimi | Qwen |
|---|---|---|---|
| Exact hook used (oracle arm) | 2/2 | 1/1 | 2/2 |
| Observation beat left empty (oracle arm) | 2/2 | 1/1 | 2/2 |
| Every beat covered by exactly one shot | 3/3 | 1/1 | 3/3 |
| Beats inside the word range (oracle arm) | 7/8 (B4 = 6, range 7–12) | 3/4 (B6 = 14, range 8–13) | 8/8 |
| Own-concept arm: words inside range | 3/4 (B6 = 7) | n/a | 2/5 (B3 = 16, B6 = 15, B7 = 16 over) |
| Own-concept arm: observation beat left empty | **no** (filled with a sentence) | n/a | **no** (17 words) |
| Shots 4–7 | all | all | all |

**Qwen's strategy reply was unusable by the engine as written** (story format). I recorded that as a failure, then continued the experiment by making a format-only change to its story list (wording untouched, stored as `qwen-direct-normalised.json`) so its concept could be used for the own-concept WRITE. In production the engine's own retry would probably have repaired it with one more call; I did not test that. The control's DIRECT also needed a retry in the real pipeline (lesson id).

### 4.3 Unsupported claims

Code-detected "unsupported" flags were mostly false positives, which is an engine finding rather than a model one:
- "Ten fifty divided by thirty-five" and "One thousand fifty divided by 35" were flagged as saying "50" (5 of 7 scripts). That is the normal way to say 1050. **Not changed in the engine**; recommended fix.
- Kimi's on-screen text "if every load uses the maximum" was flagged as a result claim, but it is the qualification the engine itself requires.
- Real issues I found by reading: F's "fifteen-fifty"; B's "could last more than thirty times" (hedged inference) and "I did the maths" (past act); D's "Most loads might need less" (speculation) and a camera note that the "clean eucalyptus scent" is noticeable. No script invented a result, testimonial or price. Control scripts were the most conservative.

### 4.4 Knowledge application (DIRECT arm, 3 concepts each)

| | Control | Qwen |
|---|---|---|
| Lesson used in the recommended concept | yes (`claim_check`, with a clear "applies as" sketch; id slightly wrong) | yes (`claim-check`, exact id, with the "what it proves and does not prove" move) |
| Other concepts | `none` ×2, but each still wrote a principle text, an inconsistent answer | `limit` ×1 (an offered lesson), `none` ×1 with a real reason |
| Both models picked the same angle (`claim_check`) as the hand-written concept | yes | yes |
| Visible in the script | A: states the sum, then "approximate, not a promise" (the move, thinly) | B: "That's the ceiling" and the "run it on other products" close extend the move |

Kimi: not measured.

## 5. Business recommendation (exploratory; one product, one scorer)

| Question | Tentative answer | Confidence |
|---|---|---|
| Strongest for creative writing | **Kimi** wrote the best single script (7.1), but only one of five requests worked, so it is **not usable on this access path today**. Of models that worked reliably, **Qwen** scored higher than the control (5.95 vs 5.1 with the same concept; 6.3 vs 4.3 with their own) | Low. n of 1 to 2 per cell; the gap Qwen-vs-control (0.85) is larger than the within-model spread I saw (0.0 and 0.5) but not by enough to be proven |
| Creative strategy | Qwen's concept was more original ("ceiling, not average"), the control's more conventional; both chose the same angle. Kimi unmeasured | Low |
| Reviewing scripts | Qwen's review was better than the control's in my reading | Very low (one review each) |
| Cost efficiency | The control, on tokens and seconds. No verified prices, so no cost claim | Medium for tokens and time, none for money |
| Overall for BriefCraft | **Keep the control as default.** Nothing here justifies a switch. **Qwen is the candidate worth a larger test**; Kimi is worth a retry only when the endpoint is not queueing | |

**Is the model the limit?** Partly, but not mainly. My reading of the evidence:
1. **The model contributes.** With identical prompt, facts, concept and hook, the same prompt produced scripts from 5.1 to 7.1. The control's recurring habits (spec lines, fragments, doubled attribution, generic CTAs) were less frequent in the other two models' scripts.
2. **The prompt and structure cap quality.** The best script is still 7.1; the engine's own checks flagged fragment and generic-CTA problems in the best scripts too, and every script scored 3–5 on emotional relevance. The frozen hook and concept bound five scripts to the same opening.
3. **Strategy and the angle list.** All models chose the arithmetic claim-check, the same as the hand-written concept. The offered angles/lessons steer all models to one idea; a better model did not escape it.
4. **Knowledge library.** Lessons were applied by both models in the recommended concept but with id slips and one inconsistent "none". The effect on script quality is visible only weakly (B). I cannot separate library effect from model effect.
5. **Reliability is a separate limit.** Kimi was unusable under this load (3 overload errors, one 240 s non-answer). Qwen followed the structured layout less strictly (story format, word ranges, observation beat) than the control, which is the engine-side cost of a creative model.

**Would a multi-model architecture be worth exploring?** Yes, as a controlled next step, not a decision. The evidence is weak but points one way: the fastest, most obedient model (the control) is good at READ and layout work, and a differently-styled model scored higher on WRITE and EDIT. The engine already has the right seam (a per-stage provider map is a small change, default off). A split would add latency (Qwen about 2× the control per call) and a second set of failure modes (format slips needing retries). Cost cannot be judged without prices.

**Suggested next pilot (not run; needs your approval):** about 30 requests. Control vs Qwen (and Kimi only if its endpoint is healthy at test time, with one retry allowed per job), 3 products × 2 repeats × WRITE from the oracle concept, plus 3 own-concept WRITEs and 3 critic runs per model; both of us score blind. Add a retry-with-feedback arm for DIRECT format slips so the format failure is measured as the engine would see it.

## 6. Limits and honesty notes
- One product, one run per cell, one scorer. I am a language model, not a creator audience. Nothing here measures whether any script would convert.
- Kimi's failures are about the NVIDIA endpoint's load during this window, not necessarily the model.
- Temperature and thinking settings were accepted but not shown to be honoured.
- No automatic retries were made. The only deliberate repeats were my manual retries of Kimi's failed requests, each counted.
- The engine was not changed. Engine findings (spoken-number flags; "every load" inside a qualification) are recommendations.
- Preserved in the repo: every raw request body and reply (including failures and the 503 bodies), the request ledger, the frozen prompts, the key, the blind copies, the blind scores written before the reveal, and the analysis script outputs.

## Files
`docs/model-pilot/`: `raw/` (all responses), `raw/ledger.json`, `prompts/`, `blind/scripts.md`, `blind/reviews.md`, `KEY.json`, `SCORES_BLIND.md`, `analysis.json`; scripts in `evals/model-pilot-*.ts|mts`.

## Appendix: the seven complete unedited scripts (labels revealed)

## Script A (revealed: control-writeown)

**Beats**

- **B1** says: "Does 1050 millilitres really give 30 washes?"
  - camera: Medium shot, creator standing at laundry bench facing phone
  - on-screen text: "Per the product page"
  - delivery: Direct to camera, natural tone
- **B2** says: "The listing says never more than 35 millilitres per load."
  - camera: Creator holds 1050ml bottle beside empty measuring cup
  - on-screen text: "Per the product page"
  - delivery: Conversational, matter-of-fact
- **B3** says: "One thousand fifty millilitres divided by 35 millilitres equals 30."
  - camera: Creator pours liquid into measuring cup
  - on-screen text: "1050ml ÷ 35ml = 30"
  - delivery: Steady, clear pacing
- **B4** says: "This is approximate, not a promise for every load."
  - camera: Close-up of measuring cup showing the 35 millilitre line
  - on-screen text: "Approximate only"
  - delivery: Honest, relaxed delivery
- **B5** says: "You can repeat the sum yourself with your own loads."
  - camera: Creator places cup down, holds bottle beside it
  - on-screen text: "Check it yourself"
  - delivery: Friendly invitation
- **B6** says: "Try the maths on your next wash."
  - camera: Creator gestures to measuring cup and bottle
  - on-screen text: "Try the maths"
  - delivery: Simple close

**Shots**

1. covers ["B1","B2"] · framing: Medium shot at laundry bench · action: Holds bottle beside empty measuring cup · placement: Bench surface · props: ["1050ml bottle","measuring cup"] · audio: Creator voice
2. covers ["B3"] · framing: Medium close-up on bench · action: Pours liquid into measuring cup · placement: Bench surface · props: ["1050ml bottle","measuring cup"] · audio: Creator voice
3. covers ["B4"] · framing: Close-up · action: Holds measuring cup steady at eye level · placement: Bench surface · props: ["measuring cup"] · audio: Creator voice
4. covers ["B5","B6"] · framing: Medium shot · action: Places cup down, gestures to bottle and cup · placement: Bench surface · props: ["1050ml bottle","measuring cup"] · audio: Creator voice

**Checklist**

- Charge phone and clear bench space near a sink
- Have the 1050ml bottle and a millilitre measuring cup ready
- Set phone to record in vertical 9:16
- Check natural light on the bench before filming

## Script B (revealed: qwen-writeown)

**Beats**

- **B1** says: "I did the maths on this laundry liquid."
  - camera: Medium shot, chest up. Creator holds bottle at shoulder height, label angled toward camera. Laundromat or utility bench setting.
  - on-screen text: ""
  - delivery: Direct, level tone. No smile — this is someone who's been working through a number and wants to share it. Slight head tilt as if confirming something to the viewer.
- **B2** says: "The listing says never more than thirty-five millilitres per load."
  - camera: Cut to close-up of the bottle label. One hand holds steady, other index finger traces the 1050 ml marking.
  - on-screen text: "Per the product page"
  - delivery: Measured, factual. 'The listing says' is said once, lightly — attributing without hedging. Finger lands on the size clearly.
- **B3** says: "It also says approximately thirty washes. So I typed ten-fifty divided by thirty-five into my calculator."
  - camera: Phone calculator held to camera, large font. Fingers type 1050 ÷ 35. Result '30' fills the screen.
  - on-screen text: "1050 ÷ 35 = 30"
  - delivery: Pace quickens slightly as the action happens — this is the doing beat. Natural self-talk energy, not performed excitement.
- **B4** says: "That's the ceiling, not the average."
  - camera: Back to medium shot. Creator holds bottle in one hand, phone in the other, looks at camera.
  - on-screen text: ""
  - delivery: Slow down. Slight pause before 'the ceiling.' This is the insight landing — deliver it plainly, let it sit.
- **B5** says: "So if your loads use less than thirty-five millilitres, the bottle could last more than thirty times."
  - camera: Same framing. Creator gestures with free hand, open palm, as if weighing the possibility.
  - on-screen text: ""
  - delivery: Conversational, thinking aloud. The word 'could' carries weight — this is an honest observation, not a promise.
- **B6** says: "The numbers on the listing are internally consistent — they check out against each other."
  - camera: Creator sets bottle down on bench beside them, leans slightly toward camera. Confident but not salesy.
  - on-screen text: ""
  - delivery: Slightly slower. The word 'consistent' is the payoff — make sure it lands clearly. This is the answer to the hook.
- **B7** says: "Next time you see 'ultra concentrated', divide the bottle size by the maximum per load yourself."
  - camera: Creator picks bottle back up, gives it a small turn showing the label one more time. Relaxed stance.
  - on-screen text: "Bottle size ÷ max per load = ? "
  - delivery: Casual hand-off energy. Not a hard sell — more like 'alright, your turn.' End on a natural breath, not a freeze frame.

**Shots**

1. covers ["B1"] · framing: Medium close-up, chest up, eye level · action: Creator holds bottle at shoulder height with right hand, label facing camera, speaks directly to lens · placement: Bottle positioned upper-left of frame, label legible, away from bottom fifth · props: ["Kin Kin laundry liquid bottle (1050 ml)"] · audio: Natural room tone, creator's voice only
2. covers ["B2"] · framing: Close-up on bottle label, slightly angled · action: Left hand holds bottle steady; right index finger points to the 1050 ml marking on the label · placement: Label fills centre frame, text readable, bottle not touching bottom edge · props: ["Kin Kin laundry liquid bottle (1050 ml)"] · audio: Creator's voice continues over the shot
3. covers ["B3"] · framing: Close-up on phone screen held in right hand, left hand visible holding bottle at edge of frame · action: Fingers type 1050 ÷ 35 into phone calculator; result 30 appears on screen; phone held steady for two seconds · placement: Phone screen centred in frame, large enough to read, bottle partially visible at left edge for context · props: ["Phone with calculator app open","Kin Kin laundry liquid bottle (1050 ml)"] · audio: Keystroke taps audible, creator's voice narrating
4. covers ["B4","B5"] · framing: Medium shot, chest up, eye level · action: Creator holds bottle in left hand at chest height, right hand gestures openly while explaining; slight head movement for emphasis · placement: Bottle held left of centre, clear of bottom fifth and right edge · props: ["Kin Kin laundry liquid bottle (1050 ml)"] · audio: Natural room tone, creator's voice
5. covers ["B6"] · framing: Medium shot, slightly tighter than B4/B5 · action: Creator sets bottle down on bench surface to their left, leans toward camera with both hands free, open gesture · placement: Bottle resting on bench at left edge of frame, not obscuring creator's face · props: ["Kin Kin laundry liquid bottle (1050 ml)","Bench or flat surface"] · audio: Natural room tone, creator's voice
6. covers ["B7"] · framing: Medium shot, relaxed stance · action: Creator picks bottle back up with right hand, turns it slowly so label is visible one final time, left hand relaxed at side · placement: Bottle held right of centre but not at right edge, label facing camera, clear of bottom fifth · props: ["Kin Kin laundry liquid bottle (1050 ml)"] · audio: Natural room tone, creator's voice trails off naturally

**Checklist**

- Phone calculator app open and set to large font or landscape mode before filming starts
- Kin Kin Ultra Concentrated Laundry Liquid Eucalyptus 1050 ml bottle — label unobstructed and readable on camera
- Flat bench or table surface available to set the bottle down and pick it back up during the shoot
- Good natural or soft front lighting on the label side of the bottle (avoid overhead-only light that shadows label text)
- Quiet space with minimal background noise so calculator tap sounds are audible and voice stays clear

## Script C (revealed: control-write2)

**Beats**

- **B1** says: "Do Kin Kin's thirty washes add up?"
  - camera: Selfie, medium shot, creator holding bottle.
  - on-screen text: "Do Kin Kin's thirty washes add up?"
  - delivery: Direct to camera, natural tone.
- **B2** says: "It's a 1050 millilitre bottle of plant-based eucalyptus laundry liquid."
  - camera: Close-up of bottle label, then creator holding bottle.
  - on-screen text: "1050ml bottle"
  - delivery: Conversational, clear enunciation.
- **B3** says: "The listing says it never requires more than 35 millilitres per load."
  - camera: Creator pouring 35ml into a clear jug.
  - on-screen text: "Per product page: 35ml max per load"
  - delivery: Focus on the measurement action.
- **B4** says: "1050 divided by 35 equals 30."
  - camera: Over-the-shoulder shot of phone calculator screen.
  - on-screen text: "1050 ÷ 35 = 30"
  - delivery: Matter-of-fact delivery.
- **B5** says: ""
  - camera: Creator pouring measured liquid into washing machine and starting cycle.
  - on-screen text: ""
  - delivery: Creator speaks their own observation here.
- **B6** says: "Check the sum yourself on the product page."
  - camera: Selfie shot, creator looking at camera.
  - on-screen text: "Check the product page"
  - delivery: Calm, inviting call to action.

**Shots**

1. covers ["B1","B2"] · framing: Medium selfie shot · action: Hold the bottle and present it to the camera · placement: Laundry area · props: ["Kin Kin bottle"] · audio: Voiceover
2. covers ["B3"] · framing: Close-up · action: Pour liquid into a clear measuring jug · placement: Laundry bench · props: ["Clear jug","Kin Kin bottle"] · audio: Voiceover
3. covers ["B4"] · framing: Over-the-shoulder · action: Tap numbers into a phone calculator · placement: Laundry bench · props: ["Smartphone"] · audio: Voiceover
4. covers ["B5"] · framing: Medium shot · action: Pour measured liquid into washing machine and press start · placement: Laundry area · props: ["Washing machine"] · audio: Ambient sound
5. covers ["B6"] · framing: Medium selfie shot · action: Look directly at the camera · placement: Laundry area · props: [] · audio: Voiceover

**Checklist**

- Have the 1050ml Kin Kin bottle ready
- Prepare a clear measuring jug
- Charge a smartphone for the calculator demo
- Ensure good lighting in the laundry area
- Have access to the product page for reference

## Script D (revealed: qwen-write1)

**Beats**

- **B1** says: "Do Kin Kin's thirty washes add up?"
  - camera: Medium close-up, creator at a kitchen bench. Holds the 1050 ml bottle up at chest height, label turned to camera. Natural kitchen light, no props yet on the bench.
  - on-screen text: "Do the thirty washes add up?"
  - delivery: Direct to camera, conversational and genuinely curious — not a challenge. Slight head tilt, as if thinking out loud.
- **B2** says: "The listing says 1050ml, up to 35ml per load, about 30 washes."
  - camera: Bottle stays in frame on the bench, label facing camera. Creator's hand taps the label when mentioning each number. Keep bottle and text out of the bottom fifth and right edge.
  - on-screen text: "Per the product page"
  - delivery: Slightly quicker pace, listing facts off. A natural 'so let's check' energy — laying out the numbers, not selling them.
- **B3** says: "One thousand fifty divided by 35 is 30. The listing's numbers check out."
  - camera: Overhead or high angle looking down at a clear measuring jug on the bench. Creator pours to the 35 ml line, then picks up phone and types the division into a calculator, screen angled to camera.
  - on-screen text: "1050 ÷ 35 = 30"
  - delivery: Confident but not showy. The 'check out' lands as a quiet confirmation — a nod, not a victory lap.
- **B4** says: "That's the maximum. Most loads might need less."
  - camera: Medium shot, creator holds the filled measuring jug up beside the bottle. A light shrug or open-palm gesture to signal the caveat.
  - on-screen text: "35 ml = maximum per load"
  - delivery: Honest qualifier, delivered matter-of-factly. Not apologetic — just the real nuance.
- **B5** says: ""
  - camera: Creator tips the 35 ml dose into the washing machine's detergent drawer, closes it, and starts the cycle. The clean eucalyptus scent is noticeable as they lean in. Machine is running.
  - on-screen text: ""
  - delivery: Creator speaks in their own words — whatever they genuinely notice at this moment. Could be the eucalyptus smell, the pour, anything real. No scripted claim about results.
- **B6** says: "Run your own numbers against whatever's on the listing."
  - camera: Medium close-up back at the bench. The running machine is audible behind. Creator gestures between the bottle and camera — a simple, open-ended sign-off.
  - on-screen text: "Check the numbers yourself"
  - delivery: Warm and genuine, not a hard sell. Empowering — you've got the method, go do your own sum.

**Shots**

1. covers ["B1","B2"] · framing: Medium close-up, waist up, creator standing at a clean kitchen bench · action: Creator picks up the Kin Kin bottle from the bench and holds it at chest height, label turned toward camera. Then places it back on the bench and taps the label twice while listing the numbers. · placement: Bottle held centre-frame, label facing camera. Bench surface visible but uncluttered. · props: ["Kin Kin Ultra Concentrated Laundry Liquid – Eucalyptus 1050 ml bottle"] · audio: Creator speaking to camera; ambient kitchen sound
2. covers ["B3"] · framing: Overhead or high-angle shot looking down at the bench surface · action: Creator picks up a clear measuring jug, pours laundry liquid from the bottle to the 35 ml line, sets the bottle down, then picks up a phone and types '1050 ÷ 35' into the calculator. Holds the phone screen up briefly so the result '30' is visible. · placement: Jug centred on bench. Phone screen tilted toward camera when showing the result. All product text stays above the bottom fifth. · props: ["Clear measuring jug","Smartphone with calculator app open","Kin Kin bottle"] · audio: Creator narrating the sum aloud; liquid pouring sound
3. covers ["B4"] · framing: Medium shot, creator at bench level, jug and bottle both on the bench in frame · action: Creator picks up the filled jug, holds it beside the bottle for a moment, then sets it down with a light open-palm gesture to signal the caveat about maximum dose. · placement: Jug and bottle side by side on the bench, both labels visible. Creator's face and upper body in frame. · props: ["Clear measuring jug filled to 35 ml","Kin Kin bottle"] · audio: Creator speaking to camera
4. covers ["B5"] · framing: Medium shot at the washing machine, creator kneeling or bending beside it · action: Creator opens the detergent drawer, pours the 35 ml from the measuring jug into it, closes the drawer, presses start, and leans in slightly as the eucalyptus scent rises. The machine begins its cycle. · placement: Washing machine door and drawer centred in frame. Creator's hands and the jug are the focus. Product bottle not in this shot. · props: ["Clear measuring jug with 35 ml dose","Front-loading washing machine"] · audio: Machine starting; creator speaking their genuine observation in their own words
5. covers ["B6"] · framing: Medium close-up back at the kitchen bench, running washing machine audible in the background · action: Creator faces camera, gestures once between the Kin Kin bottle on the bench and the camera — an open, 'your turn' motion. Relaxed close. · placement: Bottle on the bench to the creator's left (camera-right but not at the edge). Creator centred. Running machine visible or audible behind. · props: ["Kin Kin bottle on bench"] · audio: Creator speaking to camera; washing machine hum in background

**Checklist**

- Clear measuring jug with visible ml markings (must show a 35 ml line clearly)
- Smartphone with calculator app ready to open on camera
- Kin Kin Ultra Concentrated Laundry Liquid – Eucalyptus 1050 ml bottle (label undamaged and facing front)
- A clean kitchen bench with enough space for the jug, phone, and bottle laid out
- Access to a front-loading washing machine with a visible detergent drawer for the pour shot

## Script E (revealed: kimi-write1)

**Beats**

- **B1** says: "Do Kin Kin's thirty washes add up?"
  - camera: Phone held at chest height in the laundry, creator beside the machine; bottle and clear jug sit on the bench in the upper-left of frame.
  - on-screen text: "Do the 30 washes add up?"
  - delivery: Straight to camera, curious rather than sceptical; slight lift on 'add up'.
- **B2** says: "The listing says about thirty washes, and never more than thirty-five ml a load."
  - camera: Tilt down to a close-up of the 1050ml bottle beside the empty clear jug; creator points to the bottle, then the jug.
  - on-screen text: "Per the product page: 1050ml bottle · max 35ml per load · approx. 30 washes"
  - delivery: Conversational and unhurried; this is the claim being checked, not a recommendation.
- **B3** says: "So I'm pouring thirty-five ml into this jug. Ten fifty divided by thirty-five is thirty."
  - camera: Top-down close-up: pour into the clear jug until the liquid reaches a marked 35ml line, then set the jug down and hold the phone calculator showing 1050 ÷ 35 = 30 beside it.
  - on-screen text: "35ml measured · 1050 ÷ 35 = 30 · if every load uses the maximum"
  - delivery: Say the sum while the calculator is visible; let the number land without selling it.
- **B4** says: "That's the label's own sum checking out. Now this dose goes in."
  - camera: Follow the jug from bench to the open machine; close-up of the measured 35ml being added, then the creator's hand pressing start.
  - on-screen text: "One measured dose, one load"
  - delivery: Matter-of-fact; 'checking out' refers only to the arithmetic, not the wash.
- **B5** says: ""
  - camera: Creator back in frame beside the running machine, jug still visible on the bench; they glance towards the drum, then to camera.
  - on-screen text: "What comes out? I'll say what I actually see."
  - delivery: Creator speaks here in their own words about what they genuinely observe; nothing scripted, no result promised.
- **B6** says: "Grab the listing, run the same sum yourself, and see if it stacks up."
  - camera: Hold on creator with the bottle, jug and phone calculator arranged together in the upper half of frame; slow push in.
  - on-screen text: "Your turn: 1050 ÷ 35"
  - delivery: Friendly and open, an invitation to check rather than a push to buy.

**Shots**

1. covers ["B1"] · framing: Medium vertical shot, creator waist-up in the laundry, machine behind them · action: One hand rests on the bench near the bottle; the other gestures once towards camera on the hook question · placement: Creator centred-left; bottle and jug upper-left, clear of the bottom fifth and right edge · props: ["Kin Kin 1050ml bottle","Clear measuring jug"] · audio: Creator voice direct to phone mic; quiet room
2. covers ["B2"] · framing: Close-up tilt down to bench level, bottle and empty jug filling the frame · action: Finger taps the bottle label area, then indicates the jug where the dose will be measured · placement: Bottle and jug in the upper two-thirds; on-screen text top-left, away from the right edge · props: ["Kin Kin 1050ml bottle","Clear measuring jug"] · audio: Creator voice over the close-up
3. covers ["B3"] · framing: Top-down close-up of the jug, then the phone calculator held beside it · action: Hands pour laundry liquid to the 35ml line on the jug, stop, then type 1050 ÷ 35 on the phone calculator and hold the result next to the jug · placement: Jug and phone side by side in the centre-upper frame; calculator overlay top-left · props: ["Clear measuring jug with a 35ml mark","Kin Kin 1050ml bottle","Phone with calculator app"] · audio: Pouring sound under creator voice; no music over the sum
4. covers ["B4"] · framing: Handheld close-up following the jug to the open washing machine · action: Hands tip the measured 35ml into the machine, set the jug aside, close the door and press start · placement: Machine controls and hands in the upper-middle of frame; caption above the bottom fifth · props: ["Clear measuring jug with the measured dose","Washing machine","Laundry load"] · audio: Machine beep and start-up sound under creator voice
5. covers ["B5","B6"] · framing: Return to the medium shot of creator beside the running machine, slight push in for the close · action: Creator sets the jug and phone calculator next to the bottle on the bench, looks towards the machine, then addresses camera with their own observation and the closing invitation · placement: Creator centred-left; bottle, jug and phone grouped in the upper half, clear of the bottom fifth and right edge · props: ["Kin Kin 1050ml bottle","Clear measuring jug","Phone with calculator app"] · audio: Creator's unscripted observation, then closing line; machine hum low in the background

**Checklist**

- A clear measuring jug with a visible 35ml line, plus a fine marker if the line needs marking before filming
- The Kin Kin 1050ml bottle with enough liquid to pour a 35ml dose on camera
- A phone with the calculator app ready, separate from the filming phone or with the sum pre-typed
- A laundry space with the washing machine loaded and ready so the dose can go straight in and the machine can start
- A bench or shelf beside the machine where the bottle, jug and phone can sit in frame without blocking the machine controls

## Script F (revealed: qwen-write2)

**Beats**

- **B1** says: "Do Kin Kin's thirty washes add up?"
  - camera: Medium close-up, creator at a kitchen bench. Holds the 1050 ml bottle up at chest height, label facing camera. Natural light, uncluttered background.
  - on-screen text: "Do Kin Kin's 30 washes add up?"
  - delivery: Direct to camera, conversational and genuinely curious. Not challenging or aggressive — more like a question you'd ask a friend. Slight tilt of the head.
- **B2** says: "So the bottle's fifteen-fifty, and the listing says never more than thirty-five mil per load."
  - camera: Close-up on hands picking up the bottle, turning it so the label text is visible. Then set it down beside a clear measuring jug.
  - on-screen text: "Per the product page"
  - delivery: Slightly faster pace, matter-of-fact. Laying out the two numbers plainly so the viewer can picture them.
- **B3** says: "Ten-fifty divided by thirty-five — that's thirty. So the listing's own numbers work out to the same figure it claims."
  - camera: Overhead shot: hands pour exactly 35 ml from the bottle into the clear jug, then a phone calculator appears on screen showing 1050 ÷ 35 = 30.
  - on-screen text: "1050 ÷ 35 = 30"
  - delivery: Slow down on the result. Slight pause before 'thirty' to let the number land. Tone is 'okay, that checks out', not triumphant.
- **B4** says: "Now, does that actual dose clean a real load?"
  - camera: Medium shot: creator picks up the jug, walks toward the washing machine, pours the 35 ml dose into the machine's detergent drawer.
  - on-screen text: ""
  - delivery: Pivot in tone — genuine curiosity, slightly more energy. This is the open question that carries into the next beat.
- **B5** says: ""
  - camera: Close-up on the washing machine drum or door as it starts. Creator's hand presses start. Brief moment of watching.
  - on-screen text: ""
  - delivery: Creator speaks in their own words — whatever they genuinely notice or wonder about while the load runs. Keep it natural and unscripted.
- **B6** says: "Check the listing yourself and run the same sum."
  - camera: Back to medium close-up at the bench. Creator looks at camera, relaxed. The bottle sits beside the now-empty jug.
  - on-screen text: ""
  - delivery: Light, easy close. Not a hard sell — more a friendly 'your turn'. Slight smile, genuine.

**Shots**

1. covers ["B1"] · framing: Medium close-up, waist up, creator facing camera at kitchen bench · action: Creator lifts the 1050 ml bottle into frame with one hand, label toward camera, holds steady · placement: Bottle held at chest height, label centred and clear of bottom fifth and right edge · props: ["Kin Kin Ultra Concentrated Laundry Liquid 1050 ml bottle"] · audio: Creator's voice only, no music
2. covers ["B2"] · framing: Close-up on bench surface, hands and bottle visible · action: Hands set the bottle down next to a clear measuring jug, then tap the bottle to draw attention to the label · placement: Bottle and jug side by side in centre frame, label legible, neither in bottom fifth or right edge · props: ["Kin Kin bottle","Clear measuring jug with ml markings"] · audio: Creator's voice only
3. covers ["B3"] · framing: Overhead or high-angle shot looking down at the bench · action: Hands pour liquid from the bottle precisely to the 35 ml line on the clear jug, then pick up a phone and type 1050 ÷ 35 on a calculator app, screen angled to camera · placement: Jug centred, phone calculator held just above jug so both are in frame; no text or product in bottom fifth · props: ["Kin Kin bottle","Clear measuring jug","Phone with calculator app open"] · audio: Creator's voice only
4. covers ["B4"] · framing: Medium shot, slight follow as creator moves from bench to washing machine · action: Creator carries the jug with the 35 ml dose, opens the washing machine detergent drawer, pours the dose in, slides the drawer shut · placement: Washing machine door and drawer visible; creator's body and hands centred, product not blocking any text area · props: ["Clear measuring jug with 35 ml dose","Washing machine with open detergent drawer"] · audio: Creator's voice only
5. covers ["B5"] · framing: Close-up on the washing machine front — drum or door glass · action: Creator's hand presses the start button; camera holds on the machine beginning its cycle · placement: Machine control panel and door in frame; hands entering from left or bottom-left, never obscuring centre · props: ["Washing machine"] · audio: Creator's voice only, natural ambient machine sound acceptable
6. covers ["B6"] · framing: Medium close-up back at the kitchen bench, matching the opening framing · action: Creator rests one hand near the bottle and the empty jug, looks directly at camera, gives a small nod · placement: Bottle and empty jug visible on bench beside creator but not dominating frame; clear of bottom fifth and right edge · props: ["Kin Kin bottle","Clear measuring jug (now empty)"] · audio: Creator's voice only

**Checklist**

- Clear measuring jug with visible ml markings (must show the 35 ml line clearly on camera)
- Phone with calculator app pre-opened or ready to type 1050 ÷ 35 on the day
- Washing machine with an accessible detergent drawer that can be opened on camera
- Kin Kin Ultra Concentrated Laundry Liquid 1050 ml bottle (unopened or near-full so the pour is visible)
- A clean, well-lit kitchen bench with enough space for the bottle, jug, and a walk to the washing machine

## Script G (revealed: control-write1)

**Beats**

- **B1** says: "Do Kin Kin's thirty washes add up?"
  - camera: Selfie shot, creator looking directly into phone lens.
  - on-screen text: "Do Kin Kin's thirty washes add up?"
  - delivery: Conversational, questioning tone. No smile, just curious.
- **B2** says: "The bottle holds 1050 millilitres. The listing says never more than 35 millilitres per load."
  - camera: Close-up of hands holding the bottle over a clear measuring jug.
  - on-screen text: "Bottle: 1050ml. Max dose: 35ml per load."
  - delivery: Natural pace. Point to the bottle label as you speak.
- **B3** says: "1050 divided by 35 equals 30. The listing says approximately 30 washes."
  - camera: Over-the-shoulder shot of phone screen showing calculator, then back to jug.
  - on-screen text: "1050 ÷ 35 = 30. Listing: approx. 30 washes."
  - delivery: Matter-of-fact. Show the maths clearly on screen.
- **B4** says: "Let's pour 35 millilitres and see what it looks like."
  - camera: Close-up of jug as liquid reaches the 35ml line.
  - on-screen text: "35ml dose"
  - delivery: Neutral, observational. Let the visual do the work.
- **B5** says: ""
  - camera: Medium shot of creator pouring the measured liquid into the washing machine drawer.
  - on-screen text: ""
  - delivery: No voiceover. Just the sound of pouring and the machine starting.
- **B6** says: "Run the same sum yourself on the listing and decide."
  - camera: Creator back to selfie shot, gesturing towards the product page on their phone.
  - on-screen text: "Check the listing yourself"
  - delivery: Open-ended invitation. No pressure, just a suggestion.

**Shots**

1. covers ["B1"] · framing: Medium close-up selfie, creator centred. · action: Creator holds phone, speaks directly to camera. · placement: Laundry room or kitchen bench, natural light. · props: ["Smartphone"] · audio: Creator voice only.
2. covers ["B2","B3","B4"] · framing: Close-up, top-down angle on clear measuring jug. · action: Hands hold bottle, pour liquid slowly into jug until it hits the 35ml line. · placement: Kitchen bench or laundry sink. · props: ["Kin Kin 1050ml bottle","Clear measuring jug with ml markings"] · audio: Creator voiceover, sound of pouring liquid.
3. covers ["B5"] · framing: Medium shot, side angle of washing machine. · action: Hands pour the 35ml dose from the jug into the machine drawer and press start. · placement: In front of washing machine. · props: ["Washing machine","Jug with 35ml liquid"] · audio: Ambient laundry room sounds, machine starting.
4. covers ["B6"] · framing: Medium close-up selfie, creator centred. · action: Creator holds up phone showing product listing, gestures to screen. · placement: Same as shot 1. · props: ["Smartphone"] · audio: Creator voice only.

**Checklist**

- Charge phone fully and clear storage for video recording.
- Have the Kin Kin 1050ml bottle and a clear measuring jug with millilitre markings ready.
- Ensure access to a washing machine and a well-lit bench or sink area.
- Have the product listing open on a phone for the final shot.

