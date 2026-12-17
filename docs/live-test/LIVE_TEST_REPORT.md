 Briefcraft live generation test: baseline report 
 Live generation test: baseline report

 One supervised NVIDIA generation through the web app, 17 Dec 2026. Model nvidia/nemotron-3.5-super-vl-120b-a12b. No engine changes, no further live calls. Weaknesses are reported, not fixed.

 Verdict. The pipeline worked end to end: a real product page was read, all stages finished in 85 seconds with every fact tied to a quote on the page. But a professional agency would not send this brief to a creator without rewriting it. The script is a spec list rather than a video, the lead hook is awkward, the call to action is weak, and the claim and compliance notes contradict themselves. Overall commercial usefulness: 3.8 out of 10.

 1. The test
 Product Kin Kin Ultra Concentrated Laundry Liquid, Eucalyptus 1050ml (The Well Store, Australian shop, $10.00 AUD, in stock). Not in any evaluation dataset. 
 URL https://www.thewellstore.com.au/products/kin-kin-eucalyptus-ultra-concentrated-laundry-liquid-1050ml 
 Why this page Kmart (bot wall), Bunnings (403) and Officeworks (JavaScript-rendered, only title, price and code reached the engine) could not give the engine a product description. The Well Store serves its description in the page. Its wrap products were all out of stock, so I used an in-stock laundry liquid. 
 Typed description (28 words) A plant-based, ultra concentrated laundry liquid with a eucalyptus scent, for households wanting a more natural wash without using lots of product. 1050ml bottle. 
 Settings TikTok, 30s, tone Natural and conversational, objective Consideration (the form's closest option to "consideration and sales"), audience "Australian households doing regular laundry who want a plant-based option". Other advanced fields empty. 
 Market The app sent market = "US" (an app default I wrote, not a user choice). See weaknesses. 

 2. Technical performance
 Total generation time 85s (created 00:57:49, finished 00:59:14 UTC) 
 Product page extraction Succeeded (sources_mode = url). The page text was truncated at 15,000 characters of which the product description sat inside JSON-LD. Price ($10.00) was in the text but the research stage still marked price "needs confirmation". 
 Tokens 37,034 in, 8,572 out (45,606 total) 
 Model calls 9 (sum of stage attempts). 0 provider-level recoveries recorded. Provider HTTP retries inside a call are not separately counted by the engine. 
 Repairs 4 repair attempts: hooks 2, script 1, review 1. The polish stage did not run. 
 Errors None. 
 Knowledge library Techniques selected: one-real-task and lead-objection; closing move check-your-own. Writing lesson: the general fallback (no tag match for this product). Recomputed offline with the engine's selectors from the saved research, since the engine records only the technique line. 
 Cost Not estimated. I have no reliable current price for this hosted model, and the NVIDIA catalogue's pricing and free-credit terms aren't something I can verify here. At 45,606 tokens a brief, multiply by your actual rate. 

 Stage Attempts Time Tokens in Tokens out 
 research 1 13.6s 5861 1249 
 strategy 1 3.7s 2626 395 
 hooks 3 21.7s 12163 2250 
 script 2 29.9s 8351 3064 
 review 2 15.9s 8033 1614 

 Warnings recorded by the engine
 technique: one-real-task, lead-objection; closing check-your-own
 writing: No question after the hook, so nothing keeps the viewer guessing through the middle.
 Review flagged the opening hook: The question assumes a specific bottle duration without a supplied fact about how many loads a bottle lasts. Consider choosing a different lead hook.
 review note on the opening hook (honest question or test, so not a blocker): The question assumes a specific bottle duration without a supplied fact about how many loads a bottle lasts.

 3. Screenshots

 4. The unedited generated brief

 Product and research
 name Kin Kin - Ultra Concentrated Laundry Liquid - Eucalyptus (1050ml) 
 brand Kin Kin 
 category Laundry liquid 
 summary Kin Kin Ultra Concentrated Laundry Liquid is a vegan, plant-based laundry liquid in a 1050ml bottle. It is scented with organic eucalyptus and lemon myrtle essential oils and is suitable for front and top loaders. 

 ID Label Fact Quote from the page 
 e1 verified Product name and size Kin Kin - Ultra Concentrated Laundry Liquid - Eucalyptus (1050ml) 
 e2 verified Brand Kin Kin 
 e3 verified Vegan friendly, all natural, ultra concentrated Kin Kin have created a vegan friendly, all natural and ultra concentrated laundry liquid. 
 e4 verified Dosage and washes per bottle never requiring more than 35ml per load, giving you approximately 30 washes 
 e5 verified Non toxic plant based product safe for people and planet This completely non toxic plant based product is safe for both people and the planet 
 e6 verified Scented with organic eucalyptus and lemon myrtle essential oils Infused with organic Eucalyptus and Lemon Myrtle essential oils to leave your clothes beautifully fresh and clean. 
 e7 verified Suitable for front and top loaders Suitable for both front and top loaders. 
 e8 verified Grey water safe and septic safe It is grey water safe and septic safe. 
 e9 verified Contains no phosphorus Contains no phosphorus 
 e10 verified Key ingredients Ingredients:Coconut-derived anionic and nonionic surfactants (no alcohol ethoxylate, LAS or SLS), rain water, potassium coconut so 
 e11 needs_confirmation Price 
 e12 needs_confirmation Target audience and campaign settings 
 e13 needs_confirmation Platform and duration 

 Assumptions
 The product is available for purchase in the US despite the source being an Australian store.
 The creator will be able to film a laundry load and measure 35ml of liquid on camera.
 The eucalyptus scent is noticeable enough to be described conversationally in a 30-second video.
 Audience
 primary_viewer Australian households doing regular laundry 
 situation Running a load in a front or top loader and wanting a plant-based wash 
 pain_point Feeling they have to pour a lot of liquid to get clothes clean 
 desired_outcome A natural, plant-based laundry liquid that cleans without waste 
 main_objection Whether a concentrated plant-based liquid will actually clean a full load 
 Strategy
 concept Show exactly one measured dose going into the machine and one load running 
 supporting_feature Ultra concentrated, no more than 35ml per load, approximately 30 washes per 1050ml bottle 
 visual_proof Creator pours 35ml of Kin Kin Ultra Concentrated Laundry Liquid into a measuring cap or cup, pours it into a front or top loader, starts the cycle, and shows the bottle with the label visible 
 emotional_motivation Using less product while still doing a full wash 
 angle product demonstration 
 rationale The product is verified as ultra concentrated with a maximum 35ml dose and approximately 30 washes per bottle, which directly answers the objection that natural laundry liquids require large amounts. Filming one measured dose and one load keeps the claim within the supplied facts and lets the footage show the difference. This is a hypothesis to test, not a performance guarantee. 
 cta Check the bottle size and dosage on the product page 
 test_variation Film the same measured pour in a top loader instead of a front loader 
 Suggested tests
 Hook 1: measured pour vs Hook 2: bottle size close-up
 CTA wording: product page vs ingredient list
 Front loader demonstration vs top loader demonstration

 Five hooks (engine order)
 Hook 1 (lead) · demonstration “Does one bottle last for loads?”
 Opening shot: Creator holds the 1050ml Kin Kin bottle and pours 35ml of liquid into a measuring cap in the laundry.
 On screen: 35ml per load
 Why relevant: Shows the exact dose and bottle size in the first second to prove how far the bottle goes.
 Viewer motivation: Wanting value and not wasting product
 Model's 4 S's self-assessment: Subject: Kin Kin bottle and its wash count. Stakes: Whether one bottle goes far enough for regular laundry. Simple: Short words, no jargon. Super clear: One concrete question about one bottle.

 Hook 2 · problem “Does your laundry liquid go too fast?”
 Opening shot: Creator pours a heavy splash of liquid from a different bottle into the cap, then stops and looks at it.
 On screen: Too much liquid
 Why relevant: Matches the frustration of using too much product and sets up the measured dose.
 Viewer motivation: Stopping waste on every wash
 Model's 4 S's self-assessment: Subject: laundry liquid. Stakes: Running out of product too quickly. Simple: Plain everyday words. Super clear: One sentence about one problem.

 Hook 3 · comparison “Kin Kin dose or big pour?”
 Opening shot: Creator pours 35ml into a cap, then holds a second cup with a much larger amount of liquid beside it.
 On screen: 35ml vs more
 Why relevant: Contrasts the verified concentrated dose with a typical over-pour without claiming which cleans better.
 Viewer motivation: Using the right amount
 Model's 4 S's self-assessment: Subject: Kin Kin dose amount. Stakes: Whether they are using more than needed. Simple: Common words only. Super clear: A clear either-or choice.

 Hook 4 · curiosity “How big is this bottle?”
 Opening shot: Creator holds the 1050ml Kin Kin bottle close to the lens so the size is clear.
 On screen: One thousand and fifty ml
 Why relevant: Uses the visible bottle size to lead into the verified wash count.
 Viewer motivation: Curiosity about product size and value
 Model's 4 S's self-assessment: Subject: the bottle. Stakes: What the bottle size actually means for washes. Simple: Simple words a child knows. Super clear: One visible object, one question.

 Hook 5 · social_proof_or_question “Does Kin Kin clean a full load?”
 Opening shot: Creator loads clothes into a front or top loader and prepares to pour the measured dose.
 On screen: Full wash load
 Why relevant: Turns the main objection into an honest question the footage can answer by running the cycle.
 Viewer motivation: Needing clean clothes without harsh chemicals
 Model's 4 S's self-assessment: Subject: Kin Kin and a full load. Stakes: Whether natural ingredients can handle real laundry. Simple: Everyday language. Super clear: One honest question about one task.

 Timed spoken script (60 words, target 66, accepted 57–75)
 Time Says Creator does 
 0–3s “Does one bottle last for loads?” Creator holds the 1050ml Kin Kin bottle and pours 35ml of liquid into a measuring cap in the laundry.
 Conversational, direct to camera, neutral tone 
 On screen: 35ml per load 
 3–9s “This bottle is ultra concentrated, so I'm pouring just one cap into the machine.” Creator holds up the bottle with the label visible, then sets it down beside the measuring cap.
 Calm, informative, no hype 
 9–15s “I'm pouring a plant-based dose this small into a full wash.” Creator pours the measured liquid into a front or top loader and closes the door or lid.
 Thinking aloud, practical 
 15–21s “It's vegan, all natural, ultra concentrated, and grey water safe.” Creator starts the wash cycle, machine running in frame.
 Conversational, steady pace 
 21–27s “Eucalyptus and lemon myrtle essential oils for the scent.” Creator holds the bottle near the machine so the label stays visible.
 Natural, relaxed 
 27–30s “Check the bottle size and dosage on the product page.” Creator points down toward the caption area, bottle still in frame.
 Clear next step, no urgency 

 Review fix applied by the engine
 Beat 3: The line frames the wash as a test with an unverified outcome. Replacement: "I'm pouring a plant-based dose this small into a full wash."

 Shot list
 Shot Action Details 
 1
0-3s Creator holds the 1050ml Kin Kin bottle and pours 35ml of liquid into a measuring cap in the laundry.
 Hook: show bottle size and measured dose 9:16 vertical, medium shot of creator and laundry area; Eye-level, product label facing camera; Natural daylight or soft indoor light; props: Kin Kin 1050ml bottle, Measuring cap or cup; Slow pour, steady hand; audio: Talk to camera, quiet room; edit: Match cut to next shot if needed 
 2
3-9s Creator holds up the bottle with label visible, then places it beside the cap.
 Confirm bottle size and concentrated claim 9:16 vertical, close-up of bottle label; Slight high angle looking down at bottle; Same as shot 1; props: Kin Kin 1050ml bottle; Tilt slightly to show label; audio: Talk to camera; edit: Continuous with shot 1 
 3
9-15s Creator pours measured liquid into front or top loader, closes door or lid.
 Pour dose into machine and start cycle 9:16 vertical, medium shot; Eye-level, side view of machine; Same as shot 1; props: Kin Kin bottle, Measuring cap, Washing machine; Pour then close door/lid; audio: Natural sound of the pour, talk to camera; edit: No jump cuts during pour 
 4
15-21s Creator starts the cycle, machine agitating in frame.
 Machine running, list verified attributes 9:16 vertical, medium shot; Eye-level, creator standing beside running machine; Same as shot 1; props: Kin Kin bottle, Washing machine; Creator presses start, steps back slightly; audio: Talk to camera, quiet background hum; edit: Keep machine in frame 
 5
21-27s Creator holds bottle near machine, tilts slightly to show label.
 Mention scent and ingredients 9:16 vertical, close-up of bottle; Eye-level, label facing camera; Same as shot 1; props: Kin Kin 1050ml bottle; Slow tilt; audio: Talk to camera; edit: Match to shot 2 framing 
 6
27-30s Creator points down toward caption area, bottle still in frame.
 CTA: check product page 9:16 vertical, medium shot; Eye-level, creator facing camera; Same as shot 1; props: Kin Kin 1050ml bottle; Hand gesture down; audio: Talk to camera; edit: End on creator and product 

 Filming checklist
 Lens wiped
 Product label facing camera in shot 2 and 5
 35ml measured before pouring
 Machine door or lid closes fully
 Text and product kept away from bottom fifth and right edge
 Quiet room for voice recording

 Creator handoff
 Do 
 Film in a real laundry with the washing machine visible.
 Hold the 1050ml Kin Kin bottle so the label is readable.
 Pour exactly 35ml into the measuring cap on camera.
 Speak naturally and conversationally, like talking to a friend.
 Show the bottle next to the cap to demonstrate the small dose.
 Start the wash cycle with the machine running in frame.
 Include a clear sponsorship disclosure per FTC guidelines.
 Beat 1 ("Does one bottle last for loads?") sets up a test. Film the genuine result in one take, and if it doesn't work out, say so honestly instead of reshooting until it does.
 Don't 
 Do not claim a specific number of washes per bottle unless confirmed.
 Do not say the product removes specific stains or whitens clothes.
 Do not compare the dose to other brands or show competitor bottles.
 Do not imply medical, financial, or guaranteed cleaning outcomes.
 Do not film with competitor logos visible in the background.
 Do not exaggerate the scent strength or cleaning power.
 Do not create urgency or scarcity around the product.
 Can adapt 
 Beat 1: 'This bottle is ultra concentrated, so I'm pouring just one cap into the machine.'
 Beat 3: 'It's vegan, all natural, ultra concentrated, and grey water safe.'
 Beat 4: 'Eucalyptus and lemon myrtle essential oils for the scent.'
 Beat 5: 'Check the bottle size and dosage on the product page.'
 Must say exactly: (none)
 Disclosure: Include a clear sponsorship disclosure (e.g., #ad or 'paid partnership with Kin Kin') at the start of the video as required by FTC guidelines for US audiences.

 Teleprompter content (what the app reads aloud)
 Does one bottle last for loads?
 This bottle is ultra concentrated, so I'm pouring just one cap into the machine.
 I'm pouring a plant-based dose this small into a full wash.
 It's vegan, all natural, ultra concentrated, and grey water safe.
 Eucalyptus and lemon myrtle essential oils for the scent.
 Check the bottle size and dosage on the product page.

 Claims
 Ultra concentrated plant-based laundry liquid, vegan friendly and all natural [verified; evidence e3]
 Scented with organic eucalyptus and lemon myrtle essential oils [verified; evidence e6]
 Grey water safe and septic safe [verified; evidence e8]

 Compliance flags
 Hook 2 'Does your laundry liquid go too fast?' invents a creator habit or past behavior.
 Hook 3 'Kin Kin dose or big pour?' implies a comparison with another product not supplied.
 Shot 2 shows pouring from 'a different bottle,' which could imply a competitor product.
 The CTA 'Check the bottle size and dosage on the product page' implies a specific link or shop not supplied by the customer.
 Claim '30 washes per bottle' is in the source but marked needs_confirmation; do not state it unless verified.
 Readiness: creator_ready = true, blockers = none.

 5. Independent quality audit
 One reviewer (me) reading the brief from four seats. Subjective. Scores are not audience data.

 Category Agency owner UGC creator TikTok viewer Paying brand Mean 
 Product understanding 8 8 7 8 7.8 
 Research accuracy 7 7 6 6 6.5 
 Hook strength 4 4 3 4 3.8 
 4 S's application 6 6 5 6 5.8 
 Natural dialogue 4 4 3 4 3.8 
 Storytelling 4 4 3 4 3.8 
 Retention potential 3 4 3 3 3.3 
 Product demonstration 7 7 6 7 6.8 
 Claim accuracy 7 7 7 6 6.8 
 CTA effectiveness 3 3 3 3 3.0 
 Filming practicality 7 6 7 7 6.8 
 Script timing 6 5 6 6 5.8 
 Creator handoff 5 5 4 5 4.8 
 Overall commercial usefulness 4 4 3 4 3.8 
 Column mean 5.4 5.3 4.7 5.2 5.1 

 Factual claims checked against the page

 Brief says Page says Verdict 

 Ultra concentrated, vegan, all natural "vegan friendly, all natural and ultra concentrated" Supported 

 Grey water safe "grey water safe and septic safe" Supported 

 Eucalyptus and lemon myrtle essential oils "organic Eucalyptus and Lemon Myrtle essential oils" Supported 

 35ml per load; suits front and top loaders "never requiring more than 35ml per load"; "front and top loaders" Supported 

 "I'm pouring just one cap" Nothing about the cap size Unsupported (a cap may hold more or less than 35ml) 

 "a plant-based dose this small into a full wash" Plant-based yes. "Small" and "full wash" are framing; the page doesn't say it cleans a full load Implied, not stated. Close to an unproven cleaning claim 

 Compliance flag: "30 washes per bottle ... marked needs_confirmation" "approximately 30 washes" is on the page, and the same brief labels it verified (e4) Contradiction : the brief tells creators not to say a fact it verified 

 Assumption: available in the US Australian shop, Australian audience entered Wrong , caused by the app's market default 

 Price "needs confirmation" $10.00 AUD is on the page Missed 

 Invented or unsupported
 "Just one cap" (no cap size on the page).
 Compliance flags cite the wrong objects: "Shot 2 shows pouring from a different bottle" (that is hook 2's camera note, not shot 2); "Hook 3 ... implies a comparison" is fair but sits beside a lead hook flagged for a duration claim the page actually supports.
 The Can adapt list labels lines as Beat 1, 3, 4, 5 when they are beats 2, 4, 5, 6.
 Disclosure cites FTC rules for US audiences for an Australian campaign (market default).
 No fabricated testimonial, result, link or urgency appears in the script.

 Would a professional agency send this without rewriting?
 No. The facts are safe and the filming plan is practical, but: the lead hook is clumsy ("Does one bottle last for loads?") and its answer (about 30 washes) is never said; the dialogue is a spec sheet read aloud ("It's vegan, all natural, ultra concentrated, and grey water safe."); there is no payoff or sensory moment; the CTA is "check the product page"; the handoff tells the creator not to state the number the hook depends on. An agency would rewrite the hook, the middle and the CTA, and would have to resolve the compliance contradictions before a creator saw it. Roughly 30% of the document (research, facts, shot logistics, checklist) is usable as is.

 6. Application test (no further live generations; offline server, saved brief)

 Alternative hooks Hooks 2–5 each selected: opening line, first shot and hook stayed aligned, no blockers raised. Hooks 2 and 3 were flagged by the brief's own compliance notes yet were accepted as ready. 

 Edit dialogue Saved; edited flag set; checks re-ran; still ready. 

 Risky edit "It's the best natural laundry liquid in Australia, and it removes every stain." Re-check flagged only "best". "Removes every stain" and the superlative-in-Australia framing were not blocked. A real gap. 

 Flagged claims Review panel lists compliance flags, disclosure and four review notes. Bug: the research tab's "Claims to approve" list rendered as "[object HTMLDivElement]" (nested array in the UI). 

 Teleprompter Showed the six generated lines, scrolled and highlighted the active line. 

 Checklist Six generated items; 3 ticked; "3 of 6 ready"; persisted across reload. 

 Markdown export Downloaded, 13,944 bytes. 

 Reload Saved brief reloaded intact. Reset restored the original exactly. 

 7. The five biggest weaknesses

 The script is a feature list, not a video. Beats 4 and 5 recite attributes; beats 3 to 5 average 1.5–1.8 words a second, so there is dead air; nothing pays off the hook; no moment a viewer remembers.

 Claim and compliance reasoning contradicts itself. "30 washes" is verified and also "needs confirmation"; the don'ts forbid a fact the hook depends on; flags point at the wrong shots; readiness says "no blockers" while five compliance flags remain; the review flagged the lead hook for assuming something the page supports.

 Weak hooks. The lead hook is ungrammatical; all five hooks circle bottle size or dose; two were flagged by the brief itself; the hooks stage needed three attempts, and each hook's 4 S's self-assessment is generic.

 Wrong market and missed facts. The app default of US produced FTC disclosure advice and a US-availability assumption for an Australian campaign; price was on the page but left "needs confirmation". The first is my app's default; the second is the engine's extraction.

 CTA and handoff are thin. "Check the bottle size and dosage on the product page" gives no reason, store or price; the final beat is 10 words in 3 seconds; the handoff's Can adapt numbering is off by one.

 Also found in the app: the "[object HTMLDivElement]" claims bug, and the re-check missed "removes every stain".

 8. Recommended improvements, in priority order

 Rewrite the script stage's target: require one visible payoff, a story arc and spoken (not listed) product facts. Add a check that the hook's question is answered in the script.

 Make the claim review consistent: one source of truth for fact status, compliance flags tied to the right beat, and no "don't say" rules that contradict verified facts.

 Strengthen hook generation: grammar and question-quality checks, enforce distinct angles, and rank by more than the 4 S's heuristic.

 Pass market from the customer (default to the detected site/country), localise disclosure rules, and extract price and key facts from JSON-LD directly.

 Give the CTA a real next step: store name, price, supplied offer only; flag when none is supplied.

 Extend the absolute-claim detector ("every", "best in", "removes") and add a test for it.

 Fix the app bugs: nested list rendering in Claims to approve; handoff beat numbering.

 Improve extraction: JavaScript-rendered and bot-protected shops (Kmart, Bunnings, Officeworks) returned nothing usable; add a sufficiency check beyond 200 characters and a rendering fallback.

 Run this same test on five to ten different products before judging quality in general. This is one sample.

 