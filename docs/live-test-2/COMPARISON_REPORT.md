 Briefcraft before and after: live generation comparison Before and after: one live generation each, same product

 Kin Kin Eucalyptus Laundry Liquid. Baseline run: branch claude/briefcraft-working-app. New run: claude/engine-foundations, market Australia selected. One generation each. Nothing was repaired afterwards. Both outputs are preserved in the repo.

 Verdict. The foundations fixed the factual and compliance problems we targeted. The writing is not meaningfully better, and in some respects worse. The new brief is slower (120s against 85s), uses 2.1 times the input tokens, makes 14 model calls against 9, ships a hook that fails the engine's own 4 S's check, runs 2.7 seconds over the target length, and is marked not ready because of a false flag. Mean score 5.14 before, 5.25 after. A professional agency would still not send it without rewriting.

 7. Was the same product information available?

 Yes. The engine reads the first 15,000 characters of the page. For both runs that text has the same length and an identical SHA-256 prefix (897a9f108943). The structured product data is identical: description hash, price $10.00 AUD, in stock, title. The full HTML differs by 585 bytes (454,826 against 454,241), all outside what the engine reads. Typed input was identical, character for character, apart from the added market (AU). No change to the retailer's page was found.

 1. Scripts side by side
 # Original (baseline) New (foundations) 
 1 0–3s “Does one bottle last for loads?”
 Creator holds the 1050ml Kin Kin bottle and pours 35ml of liquid into a measuring cap in the laundry. 0–3s “Can one small pour wash a load?”
 Creator stands at the washing machine holding the 1050ml bottle and pours liquid up to the 35 millilitre line on a measuring cup. 
 2 3–9s “This bottle is ultra concentrated, so I'm pouring just one cap into the machine.”
 Creator holds up the bottle with the label visible, then sets it down beside the measuring cap. 3–8s “That's the most one load ever needs. The listing says approximately 30 washes from this bottle.”
 Creator holds the bottle and measuring cup side by side, then sets the cup down. 
 3 9–15s “I'm pouring a plant-based dose this small into a full wash.”
 Creator pours the measured liquid into a front or top loader and closes the door or lid. 8–14s “It's plant-based, with organic eucalyptus and lemon myrtle oils, and grey water and septic safe.”
 Creator gestures to the bottle label while speaking. 
 4 15–21s “It's vegan, all natural, ultra concentrated, and grey water safe.”
 Creator starts the wash cycle, machine running in frame. 14–22s “Now I'm pouring this measured dose into the drawer to see if it gets through the cycle.”
 Creator pours the measured liquid into the detergent drawer or drum. 
 5 21–27s “Eucalyptus and lemon myrtle essential oils for the scent.”
 Creator holds the bottle near the machine so the label stays visible. 22–30s “Check the listing for the Kin Kin 1050ml bottle to see if it's right for your wash.”
 Creator looks at camera, bottle and measuring cup still visible. 
 6 27–30s “Check the bottle size and dosage on the product page.”
 Creator points down toward the caption area, bottle still in frame. 

 Spoken words: original 60 (about 27s at 2.2 words a second), new 72 (about 33s against a 30s target). Beat 2 of the new script is 16 words in 5 seconds (3.2 words a second).

 2. Hooks side by side
 # Original New 
 1 “Does one bottle last for loads?”
 demonstration “Can one small pour wash a load?”
 demonstration 
 2 “Does your laundry liquid go too fast?”
 problem “Too much liquid runs out fast.”
 problem 
 3 “Kin Kin dose or big pour?”
 comparison “Kin Kin pour versus big glug.”
 comparison 
 4 “How big is this bottle?”
 curiosity “How many washes in this bottle?”
 curiosity 
 5 “Does Kin Kin clean a full load?”
 social_proof_or_question “Is one small cup enough?”
 social_proof_or_question 
 fails Subject on the engine's own check 

 3. What the library retrieved, and why

 Writing lessons ( meta.retrieval ; no category lesson exists for laundry, so both are transferred):

 food (transfer, principle "limit", score 10): the product's facts and worries show a measurable amount or limit to show (strength 4); the "food" lesson teaches that principle (limit); shared traits: consumable, liquid, dose, quantity, everyday, measure
 pets (transfer, principle "prediction", score 6): the product's facts and worries show an open question about whether it works that footage can answer (strength 4); the "pets" lesson teaches that principle (prediction); shared traits: everyday, consumable

 Characteristics found in the product's facts and worries: {"measurable":4,"uncertain":4,"obstacle":4,"decision":2,"placement":4}. The baseline got the general fallback: no spoken example.

 Techniques: lead-objection (lead-objection: space, cost, body, software, care, goal consideration); one-real-task (one-real-task: task, software, care, space, goal consideration). Closing move: check-your-own. Not a fallback. The baseline selected the same techniques.

 What the lessons say: "food" (limit): "Pick one quantity or physical limit. Give it a visible reference point. Hold on the actual result, even if the attempt falls short." Its spoken example: "How far will one spoonful of jam go? ... I want to see how far one spoonful goes before I go back for more." "pets" (prediction): "Invite a guess, show a fair attempt, then leave space to compare the guess with what actually happened." Example: "If you had to bet, which one's getting the first sniff? I'm going with the box."

 4. Are the lessons reflected in the dialogue?

 Only weakly. 
 "limit" structure: yes in the picture. One measured 35ml dose with a visible line on a cup is the plan, but the baseline already had that from the facts, so it is not evidence the lesson did anything.
 "limit" voice: barely. Beat 4 ("to see if it gets through the cycle") echoes the jam example's "I want to see how far". The rest of the dialogue is still a recited fact list ("It's plant-based, with organic eucalyptus and lemon myrtle oils, and grey water and septic safe").
 "prediction": not reflected. There is no guess, bet or comparison.
 "lead with an objection": the strategy names the doubt ("will a small dose be enough") but no line says "the thing I'd check before buying is".
 "check-your-own" closing: not followed. The pattern is to check a measurement against your own thing. The CTA is "Check the listing ... to see if it's right for your wash".
 "The listing says approximately 30 washes" is the ledger's attribution wording used verbatim. It is correct and it sounds like a document, not a person.

 5. Every previously identified problem
 Problem Original New Result 
 Fact status contradiction ("30 washes" verified and also "needs confirmation") Present in flags and in a "don't" that forbade the figure Gone. The figure is attributed ("The listing says approximately 30 washes"), and the guidance carries the attribution rule Fixed 
 Wrong shot reference ("Shot 2 ... a different bottle" was hook 2's camera note) Present No wrong shot reference. But the new flags still use zero-based beat numbers: "Beat 1 original..." is really beat 2, "Beat 4 original CTA" is beat 5. Flags with no quoted wording can't be checked Partly fixed 
 Flag that the CTA implies a link when the customer supplied the URL Present Dropped from the review flags. A different false flag appeared: "Beat 5 needs a person: Names a destination the customer did not supply." The CTA says "the listing" and no destination. It comes from a rejected review fix, which the new audit does not cover Moved, not fixed. Causes the readiness result below 
 Unsupported dosage assumption ("just one cap") Present in beat 2 Not in the script. Hook 5 (not the lead) asks "Is one small cup enough?", a household unit. The engine's interpretation check reported 0 issues, so it either doesn't cover hooks or didn't catch it Fixed in the script, open for hooks 
 Unsupported performance results None in script ("a full wash" implied) Beat 2 "the most one load ever needs" restates the listing's "never more than 35ml" as the creator's own absolute. Mild. The checks didn't flag it Not worse, not fixed 
 Price on the page left "needs confirmation" Left unconfirmed Verified: "Listed price: 10.00 AUD" with the quote. Availability also read. The script never uses the price Fixed in research, unused in copy 
 Market and disclosure US; FTC advice; "available in the US" assumption Australia chosen; ACCC and Ad Standards guidance; the US assumption is gone. A new assumption says it is available in Australia at the listed price, which the page supports Fixed 
 Readiness reporting Said ready (true) despite "one cap"; flags ignored Says not ready, but because of the false flag above. The brief is not ready, for creative reasons the checks don't see Honest outcome, wrong reason 
 Internal language reaching the customer None noticed "Opening hook fixes require human review per instructions." leaked from the prompt into the flags. Creator-facing dos and don'ts now start with internal ids ("c3:", "c12:") and duplicate model lines Regression 
 [object HTMLDivElement] in the app Present Not present Fixed 

 6. Performance

 Original New Change 

 Total generation time 85s 120s +41% 

 Input tokens 37,034 78,577 +112% 

 Output tokens 8,572 11,974 +40% 

 Model calls (stage attempts) 9 14 +5 

 Repair or retry calls 4 (hooks 2, script 1, review 1) 9 (hooks 2, script 2, review 2, polish 2, rewrite 1) +5 

 Stages that ran 5 7 (polish and rewrite added) 

 Errors none none 

 Creator ready (engine) true false (false-positive blocker) 

 The average prompt grew from about 4,100 to 5,600 tokens (the ledger and market block added roughly 1,500 per stage, as predicted). The rest of the rise is more calls. Hooks, script and review each needed three attempts. No reliable per-token price is available to me, so no cost is estimated.

 New run, per stage 
 Stage Attempts Time In Out 
 research 1 12s 5861 1234 
 strategy 1 5s 4435 424 
 hooks 3 30s 18528 2923 
 script 3 33s 20903 3907 
 polish 2 11s 7008 659 
 review 3 23s 18497 2497 
 repair 1 3s 3345 330 

 Original run, per stage 
 Stage Attempts Time In Out 
 research 1 14s 5861 1249 
 strategy 1 4s 2626 395 
 hooks 3 22s 12163 2250 
 script 2 30s 8351 3064 
 review 2 16s 8033 1614 

 New run: engine warnings
 technique: lead-objection, one-real-task; closing check-your-own
 hooks: Hook 5 ("Is one small cup enough?") fails the 4 S's. SUBJECT: never names the product or what is being tested, so the viewer can't tell what the video is about. Rewrite it, keeping it to 5-7 words (never more than 8).
 hooks: Hook 5 ("Is one small cup enough?") fails the 4 S's. SUBJECT: never names the product or what is being tested, so the viewer can't tell what the video is about. Rewrite it, keeping it to 5-7 words (never more than 8).
 script: Beat 2 has 18 words in 5s, which is too fast to say naturally.
 writing: No question after the hook, so nothing keeps the viewer guessing through the middle.
 review: Beat 5 fix has 13 words; a 8s beat carries 14-24.
 Review flagged the opening hook: The question assumes a viewer habit and implies a result the footage cannot prove on camera. Consider choosing a different lead hook.
 repair: the rewrite was no better, so the earlier lines were kept and flagged.
 review note on the opening hook (honest question or test, so not a blocker): The question assumes a viewer habit and implies a result the footage cannot prove on camera.

 New run: blockers
 Beat 5 needs a person: "Names a destination the customer did not supply." The suggested rewrite was not used (Beat 5 fix has 13 words; a 8s beat carries 14-24.)

 Scores (same criteria, same reviewer)

 Subjective, me reading both briefs from the four seats used before (agency, creator, TikTok viewer, brand), averaged. The original scores are unchanged from the first report. One sample each, so differences under about 0.5 are within what run-to-run variation could produce.

 Criterion Original New Change 
 Product understanding 7.75 8 +0.25 
 Research accuracy 6.5 7.5 +1.00 
 Hook strength 3.75 4.5 +0.75 
 4 S's application 5.75 5 -0.75 regression 
 Natural dialogue 3.75 3.5 -0.25 regression 
 Storytelling 3.75 4.5 +0.75 
 Retention potential 3.25 3.5 +0.25 
 Product demonstration 6.75 7 +0.25 
 Claim accuracy 6.75 7 +0.25 
 CTA effectiveness 3 3 0.00 
 Filming practicality 6.75 6.5 -0.25 regression 
 Script timing 5.75 4.5 -1.25 regression 
 Creator handoff 4.75 5 +0.25 
 Overall commercial usefulness 3.75 4 +0.25 
 Mean 5.14 5.25 0.11 

 Regressions
 Hook 5 ("Is one small cup enough?") fails the engine's own Subject check and still shipped; all five original hooks passed it.
 Script timing: 72 words is about 33 seconds of speech for a 30-second video and beat 2 is 16 words in 5 seconds. The accepted word range (57 to 75) allows this.
 Dialogue: "The listing says approximately 30 washes from this bottle" and "to see if it's right for your wash" read like a document. The creator would have to rewrite them.
 Cost and speed: 41% slower, 2.1 times the input tokens, five more model calls.
 A false-positive blocker ("names a destination") flipped readiness to false for the wrong reason.
 Review flags still use zero-based beat numbers and narrate fixes ("original ... replacement ..."). One leaks prompt language ("per instructions").
 Creator-facing guidance now contains internal ids ("c3:", "c12:") and near-duplicate lines.
 The lessons added tokens but their voice did not reach the dialogue.

 Did anything improve?
 Fact consistency: no contradictions between ledger, flags and guidance.
 Dosage: no household-unit conversion in the script.
 Price and availability are now verified and quoted. Market, spelling and disclosure follow the chosen market. The US availability assumption is gone.
 Story shape: question, measured dose, attributed listing figure, an honest on-camera test whose result stays open, then a close. The old script wandered through attributes. This is a real but modest gain.
 The lead hook is slightly clearer, and the "30 washes" number is now attributed instead of stated as a fact.

 Would an agency send it?
 No. The new brief is safer and more consistent, and the hook and middle are still the parts an agency would rewrite. The call to action is as weak as before. The honest summary: the foundations work reduced factual risk, and did not touch writing quality. The extra input and calls mean the cost of a brief rose without a visible quality return.

 Caveats
 One generation per version. The model is not deterministic, so some differences are run-to-run noise. I can't separate engine effects from variation with n=1.
 The two runs differ in more than the lessons: the ledger, the market block and the structured price fact all changed at once.
 Scores are mine, not audience data.

 Screenshots

 