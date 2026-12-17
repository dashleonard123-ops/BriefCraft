# Complete generated output of the five live V2 generations

Every field below is copied from the stored `brief.json` and `calls.json` of each run, unedited. Raw JSON, raw model replies and SHA-256 hashes are in each product's folder. Formatting only (labels and line breaks) was added by `dump.py`; no wording was changed.



---

## Phase 1: Kin Kin (REAL retailer page, preserved copy)

```text
# kinkin
Source: REAL retailer page (The Well Store), preserved copy from the earlier live tests
Input: {"platform": "TikTok", "duration_s": 30, "creator_style": "Natural and conversational", "url": "https://www.thewellstore.com.au/products/kin-kin-eucalyptus-ultra-concentrated-laundry-liquid-1050ml", "product_info": "A plant-based, ultra concentrated laundry liquid with a eucalyptus scent, for households wanting a more natural wash without using lots of product. 1050ml bottle.", "audience": "Australian households doing regular laundry who want a plant-based option", "objective": "Consideration", "market": "AU"}
Wall 74.851s, calls 5, in 8431, out 5546, completed True, ready False
Stages: {"research": {"attempts": 1, "ok": true, "prompt_tokens": 2223, "completion_tokens": 725, "ms": 7981, "error": null}, "strategy": {"attempts": 2, "ok": true, "prompt_tokens": 3900, "completion_tokens": 3580, "ms": 52022, "error": null}, "script": {"attempts": 1, "ok": true, "prompt_tokens": 1324, "completion_tokens": 680, "ms": 7595, "error": null}, "review": {"attempts": 1, "ok": true, "prompt_tokens": 984, "completion_tokens": 561, "ms": 7183, "error": null}, "hooks": {"attempts": 0, "ok": true, "prompt_tokens": 0, "completion_tokens": 0, "ms": 0, "error": null}}
PRODUCT: {"name": "Kin Kin - Ultra Concentrated Laundry Liquid - Eucalyptus (1050ml)", "brand": "Kin Kin", "category": "Laundry liquid", "summary": "Kin Kin offers a vegan-friendly, all-natural, ultra-concentrated laundry liquid. It is plant-based, non-toxic, and infused with organic eucalyptus and lemon myrtle essential oils."}
EVIDENCE:
  e1 [verified] Vegan friendly, all natural and ultra concentrated laundry liquid  | "Kin Kin have created a vegan friendly, all natural and ultra concentrated laundry liquid."
  e2 [verified] Ultra concentrated formula never requires more than 35ml per load  | "never requiring more than 35ml per load"
  e3 [verified] Provides approximately 30 washes per bottle  | "giving you approximately 30 washes"
  e4 [verified] Completely non toxic plant based product safe for people and the planet  | "This completely non toxic plant based product is safe for both people and the planet"
  e5 [verified] Infused with organic Eucalyptus and Lemon Myrtle essential oils  | "Infused with organic Eucalyptus and Lemon Myrtle essential oils"
  e6 [verified] Leaves clothes beautifully fresh and clean  | "leave your clothes beautifully fresh and clean"
  e7 [verified] Suitable for both front and top loaders  | "Suitable for both front and top loaders"
  e8 [verified] Grey water safe and septic safe  | "It is grey water safe and septic safe"
  e9 [verified] Contains no phosphorus  | "Contains no phosphorus"
  e10 [customer_supplied] Bottle size is 1050ml  | "1050ml bottle."
  e11 [customer_supplied] Plant-based, ultra concentrated laundry liquid with a eucalyptus scent  | "A plant-based, ultra concentrated laundry liquid with a eucalyptus scent"
  e12 [verified] Listed price: 10.00 AUD  | ""price": "10.00""
  e13 [verified] Listed availability at this shop: in stock  | ""availability" : "https://schema.org/InStock""
ASSUMPTIONS: ["Assumed the product is available for purchase in Australia based on the store's Australian address and currency."]
SIGNALS: {"quantity": 4, "capacity": 2, "measured": 2, "rich_facts": 4, "derivable": 4, "price": 3, "condition": 4, "placement": 3, "observable_result": 3, "ingredients": 2, "surprising": 4}
FRAMEWORKS OFFERED: ["educational_discovery", "curiosity_reveal", "claim_check", "cost_breakdown", "objection"]
LESSONS OFFERED: [{"id": "claim-check", "reasons": ["derivable 4", "quantity 4"]}, {"id": "limit", "reasons": ["quantity 4"]}]
DERIVED: [["1050ml ÷ 35ml = 30", ["35ml is the most the listing says a load needs, so this is the number of loads if every load uses that maximum"]], ["10.00 AUD ÷ 30 = 0.33 AUD (rounded to the nearest cent)", ["The listed price can change", "It assumes all 30 uses are achieved, which the listing gives only as approximate", "It is not a comparison and does not make the product cheap, a deal or better value"]]]
CONCEPTS:
  [SELECTED] {"id": "C", "angle": "claim_check", "viewer": "Australian households doing regular laundry", "motivation": "verify the listing's own numbers before switching", "objection": "not sure if the bottle really lasts as long as claimed", "basis": ["c10", "c2", "c3", "d1"], "interesting_because": "1050ml divided by 35ml equals 30 loads if every load uses the maximum the listing allows", "tension": "listing's own numbers may not match real use", "technique": "check the listing's own numbers against each other and invite the viewer to repeat it", "opening_visual": "Creator holds the 1050ml bottle and a measuring cup", "hook_promise": "check if the bottle's own numbers add up", "story": ["hook", "setup", "proof", "observation", "next_step"], "product_entry": "Creator holds the bottle then pours into a measuring cup", "demo": "measure 35ml into the cup and explain the listing says approximately 30 washes", "left_open": "whether the viewer's actual loads use more or less than 35ml", "payoff": "viewer can repeat the calculation with their own bottle", "cta_reason": "the calculation ends in a check the viewer can do themselves", "may_not_claim": ["guarantees 30 washes", "works for every load", "best value", "cheapest option", "safe for babies"], "lesson_use": {"lesson": "claim-check", "principle": "show one calculation the viewer can repeat", "applies_as": "show 1050ml divided by 35ml equals 30, then say it is approximate and not a promise", "shown_in_beat": 3}}
  {"id": "A", "angle": "educational_discovery", "viewer": "Australian households wanting a plant-based wash", "motivation": "natural ingredients without complicated chemistry", "objection": "not sure if plant-based means actually clean", "basis": ["c1", "c4", "c5", "c8", "c9"], "interesting_because": "a non toxic plant based laundry liquid that is grey water safe and septic safe, and contains no phosphorus", "tension": "natural ingredients versus effective cleaning", "technique": "read useful facts at the source", "opening_visual": "Creator stands in a laundry holding the 1050ml bottle", "hook_promise": "show what is actually inside a plant-based laundry liquid", "story": ["hook", "setup", "proof", "observation", "next_step"], "product_entry": "Creator holds the bottle at chest height while listing facts", "demo": "pour liquid into the cap and show the eucalyptus and lemon myrtle label", "left_open": "whether the scent and clean result suit the viewer's household", "payoff": "viewer can decide if a plant-based option fits their wash", "cta_reason": "the facts invite the viewer to check the label themselves", "may_not_claim": ["safe for children", "safe for pets", "gentle on skin", "medical benefit", "kills germs", "removes stains"], "lesson_use": {"lesson": "none", "principle": "state the source's figure once, attributed", "applies_as": "read the plant-based and non toxic claims from the listing without extending them", "shown_in_beat": 2}}
  {"id": "B", "angle": "curiosity_reveal", "viewer": "Australian households doing regular laundry", "motivation": "want a more natural wash without using lots of product", "objection": "ultra concentrated sounds like it might be too strong or hard to dose", "basis": ["c2", "c10", "c3", "d1"], "interesting_because": "the listing says never more than 35ml per load and approximately 30 washes from a 1050ml bottle", "tension": "small dose versus full bottle of washes", "technique": "one specific, surprising detail withheld then shown", "opening_visual": "Creator holds the 1050ml bottle and the cap side by side", "hook_promise": "reveal how much laundry liquid one load actually needs", "story": ["hook", "setup", "proof", "observation", "next_step"], "product_entry": "Creator holds the bottle, then pours into the cap", "demo": "pour liquid up to the 35ml mark in the cap", "left_open": "whether 35ml is enough for the viewer's machine and load size", "payoff": "viewer sees the small measured dose for themselves", "cta_reason": "the measured pour lets the viewer test the dose at home", "may_not_claim": ["35ml works for every load", "exactly 30 washes", "better value", "cheaper than other brands", "safe for sensitive skin"], "lesson_use": {"lesson": "limit", "principle": "turn an amount into a challenge with a visible finish line", "applies_as": "use the 35ml cap as the visible reference for one load", "shown_in_beat": 3}}
HOOKS SHIPPED:
  1. See if your loads use more or less  | camera: Creator looks at camera and gestures to their laundry | on-screen: Try it at home | angle measure
  2. Check if the bottle's own numbers add up  | camera: Creator holds the 1050ml bottle and a measuring cup | on-screen: 1050ml bottle | angle claim_check
  3. Measure 35ml for one load  | camera: Close-up of liquid poured into a measuring cup | on-screen: Listing says 35ml per load | angle test
  4. 1050ml divided by 35ml equals 30  | camera: Creator holds the measuring cup up to the camera | on-screen: 1050 ÷ 35 = 30 | angle detail
HOOKS REJECTED: [{"says": "The listing says approximately 30 washes", "reasons": ["words are not plain enough"]}]
SCRIPT:
  0-3s [hook/to_camera] SAYS: 'See if your loads use more or less' | CAMERA: Creator looks at camera and gestures to their laundry | ON-SCREEN: Try it at home | NOTES: Conversational, direct to camera.
  3-11s [setup/to_camera] SAYS: 'This is the 1050ml plant-based laundry liquid with eucalyptus scent.' | CAMERA: Creator holds bottle up to camera. | ON-SCREEN: Per the product page | NOTES: Natural and conversational tone.
  11-22s [proof/to_camera] SAYS: 'The listing says it never needs more than 35ml per load, giving approximately 30 washes.' | CAMERA: Creator unscrews cap and prepares to pour. | ON-SCREEN: Per the product page | NOTES: Clear, measured pace.
  22-25s [observation/creator_observation] SAYS: '' | CAMERA: Close-up of 35ml being poured into measuring cup. | ON-SCREEN: 1050ml ÷ 35ml = 30 | NOTES: Informative, observational.
  25-30s [next_step/to_camera] SAYS: 'Try that same maths with your own bottle.' | CAMERA: Creator holds bottle and measuring cup. | ON-SCREEN:  | NOTES: Inviting and open-ended.
SHOTS:
  1 0-3s hook | Medium shot | Creator looks at camera and gestures to their laundry | place: Centre-left | props ['1050ml bottle'] | audio Natural room tone
  2 3-11s setup | Medium shot | Creator holds bottle up slightly. | place: Centre-left | props ['1050ml bottle'] | audio Natural room tone
  3 11-22s proof | Medium shot | Creator unscrews cap. | place: Centre-left | props ['1050ml bottle'] | audio Natural room tone
  4 22-25s observation | Close-up | Creator pours liquid into measuring cup. | place: Bottom centre | props ['1050ml bottle', 'Measuring cup'] | audio Sound of pouring liquid
  5 25-30s next step | Medium shot | Creator holds bottle and cup, gestures to camera. | place: Centre-left | props ['1050ml bottle', 'Measuring cup'] | audio Natural room tone
CHECKLIST: ["Verify 35ml measurement is accurate", "Ensure bottle stays out of bottom fifth of frame", "Confirm on-screen text 'Per the product page' appears during fact beats", "Use en-AU spelling in all on-screen text", "Lens wiped", "Quiet room for voice recording", "Text and product kept out of the bottom fifth", "Say only what you actually see in the observation moment"]
CLAIMS: [{"wording": "The listing says: \"never requiring more than 35ml per load\"", "evidence_ids": ["e2"], "status": "verified", "qualification": "Keep the qualifier: never, never requiring more than."}, {"wording": "The listing says: \"giving you approximately 30 washes\"", "evidence_ids": ["e3"], "status": "verified", "qualification": "Keep the qualifier: approximately."}, {"wording": "The listing says: \"1050ml bottle.\"", "evidence_ids": ["e10"], "status": "customer_supplied", "qualification": ""}]
GUIDANCE: {
 "dos": [
  "measure 35ml into the cup and explain the listing says approximately 30 washes, in one continuous take.",
  "Have ready: 1050ml bottle, Measuring cup.",
  "Keep the product label facing the camera when you mention the product.",
  "Speak in your own natural voice (natural and conversational). Use contractions and let a short line sit next to a longer one.",
  "In the observation moment, say one short, true sentence about what you actually see. Say only what you can see.",
  "Where a number is calculated on screen, show the calculation and say where each figure comes from.",
  "Show a clear paid-partnership disclosure if this is paid or gifted."
 ],
 "donts": [
  "Don't claim guarantees 30 washes.",
  "Don't claim works for every load.",
  "Don't claim best value.",
  "Don't claim cheapest option.",
  "Don't claim safe for babies.",
  "Read label wording as wording. Don't extend it to children, pets, skin, allergies or health.",
  "Say the measured amount as the listing gives it. Do not turn it into a cap, scoop, spoon or cup, and do not say it works for every load.",
  "Say the listing's figure as the listing's own, lightly attributed. Don't promise it to the viewer.",
  "Show what you do. Leave the result to the footage."
 ],
 "can_adapt": [
  "setup line: say the same idea in your own words. Keep every figure and its attribution exact.",
  "proof line: say the same idea in your own words. Keep every figure and its attribution exact.",
  "next step line: say the same idea in your own words. Keep every figure and its attribution exact."
 ],
 "must_say_exact": []
}
COMPLIANCE: {"disclosure": "Make any paid or gifted relationship clear at the start of the video, for example \"#ad\" or \"paid partnership with <brand>\". Australian guidance comes from the ACCC and Ad Standards (AANA Code of Ethics): advertising must be clearly identifiable as advertising. Guidance, not legal advice.", "flags": ["The script states a calculated figure (\"1050ml ÷ 35ml = 30\") without the condition it depends on.", "The script is too short for this length (41 words, about 59 needed; the product information supports about 25s of honest dialogue, so a 25s video is recommended instead of adding filler)."]}
STRATEGY/AUDIENCE: {"audience": {"primary_viewer": "Australian households doing regular laundry", "situation": "Creator holds the 1050ml bottle and a measuring cup", "pain_point": "listing's own numbers may not match real use", "desired_outcome": "viewer can repeat the calculation with their own bottle", "main_objection": "not sure if the bottle really lasts as long as claimed"}, "strategy": {"concept": "check if the bottle's own numbers add up", "supporting_feature": "Bottle size is 1050ml", "visual_proof": "measure 35ml into the cup and explain the listing says approximately 30 washes", "emotional_motivation": "verify the listing's own numbers before switching", "angle": "Claim check", "test_variation": "educational_discovery: natural ingredients versus effective cleaning", "rationale": "1050ml divided by 35ml equals 30 loads if every load uses the maximum the listing allows. Viewer and motivation are hypotheses to test, not facts about customers.", "cta": "the calculation ends in a check the viewer can do themselves"}, "tests": ["Test the \"educational_discovery\" concept against this one: natural ingredients versus effective cleaning", "Test the \"curiosity_reveal\" concept against this one: small dose versus full bottle of washes", "Test hook 1 against hook 2 on the same body.", "Test the next step in the final beat against a plain question."]}
FLAGS: [["derived_unqualified", "block", "brief", "The script states a calculated figure (\"1050ml ÷ 35ml = 30\") without the condition it depends on."], ["timing_short", "block", "brief", "The script is too short for this length (41 words, about 59 needed; the product information supports about 25s of honest dialogue, so a 25s video is recommended instead of adding filler)."], ["critic_weak", "note", "B2", "Creative review: The phrasing is formal and sounds like a product description rather than natural speech. (“This is the 1050ml plant-based laundry liquid with eucalyptus scent.”)"], ["critic_weak", "note", "B2", "Creative review: The scent detail does not contribute to the claim-check lesson. (“This is the 1050ml plant-based laundry liquid with eucalyptus scent.”)"], ["speech_note", "note", "brief", "No contractions: it may read stiffly aloud."]]
CRITIC: {"fail": 0, "weak": 2, "pass": 8, "band": "usable_with_edits", "verdicts": [{"criterion": "hook_curiosity", "verdict": "pass", "quote": "", "reason": "The hook challenges the viewer to verify a product claim themselves.", "fix_hint": ""}, {"criterion": "promise_delivered", "verdict": "pass", "quote": "", "reason": "The calculation in B4 directly answers the hook's promise to check if the numbers add up.", "fix_hint": ""}, {"criterion": "beat_logic", "verdict": "pass", "quote": "", "reason": "The beats progress logically from hook to product setup, claim, math, and viewer application.", "fix_hint": ""}, {"criterion": "sounds_spoken", "verdict": "weak", "quote": "This is the 1050ml plant-based laundry liquid with eucalyptus scent.", "reason": "The phrasing is formal and sounds like a product description rather than natural speech.", "fix_hint": "Use more conversational language for the product introduction.", "target": "B2"}, {"criterion": "product_natural", "verdict": "pass", "quote": "", "reason": "The product is central to the demonstration of measuring and calculating washes.", "fix_hint": ""}, {"criterion": "filmable", "verdict": "pass", "quote": "", "reason": "Measuring liquid and showing a calculation on screen can be easily filmed on a phone.", "fix_hint": ""}, {"criterion": "earns_place", "verdict": "weak", "quote": "This is the 1050ml plant-based laundry liquid with eucalyptus scent.", "reason": "The scent detail does not contribute to the claim-check lesson.", "fix_hint": "Remove the scent mention to keep focus on the volume and wash count.", "target": "B2"}, {"criterion": "benefits_supported", "verdict": "pass", "quote": "", "reason": "The claim of approximately 30 washes is supported by the provided volume and per-load usage.", "fix_hint": ""}, {"criterion": "cta_reason", "verdict": "pass", "quote": "", "reason": "The final beat encourages the viewer to apply the same math to their own bottle.", "fix_hint": ""}, {"criterion": "lesson_applied", "verdict": "pass", "quote": "", "reason": "Beat B4 shows the calculation 1050ml divided by 35ml equals 30, illustrating the claim-check principle.", "fix_hint": ""}], "discarded": 0}
READY: False BLOCKERS: ["The script states a calculated figure (\"1050ml ÷ 35ml = 30\") without the condition it depends on.", "The script is too short for this length (41 words, about 59 needed; the product information supports about 25s of honest dialogue, so a 25s video is recommended instead of adding filler)."] RECOMMENDED: 25
WARNINGS: ["hooks: \"The listing says approximately 30 washes\" was not used (words are not plain enough)."]
```


---

## Fishing lure (FIXTURE)

```text
# lure
Source: FIXTURE product: fictional brand, page written for testing, NOT a real retailer listing
Input: {"platform": "TikTok", "duration_s": 30, "creator_style": "Natural and conversational", "objective": "Consideration", "market": "AU", "product_name": "Ripple Minnow Lure", "product_info": "A 70mm sinking minnow lure for casting from shore or boat.", "audience": "Anglers choosing a lure for local waters", "url": "https://shop.example.test/products/lure"}
Wall 47.115s, calls 6, in 11299, out 3831, completed True, ready True
Stages: {"research": {"attempts": 2, "ok": true, "prompt_tokens": 7009, "completion_tokens": 1180, "ms": 15557, "error": null}, "strategy": {"attempts": 1, "ok": true, "prompt_tokens": 1483, "completion_tokens": 1379, "ms": 14038, "error": null}, "script": {"attempts": 1, "ok": true, "prompt_tokens": 1233, "completion_tokens": 737, "ms": 12230, "error": null}, "review": {"attempts": 1, "ok": true, "prompt_tokens": 1023, "completion_tokens": 500, "ms": 4595, "error": null}, "rewrite": {"attempts": 1, "ok": true, "prompt_tokens": 551, "completion_tokens": 35, "ms": 629, "error": null}, "hooks": {"attempts": 0, "ok": true, "prompt_tokens": 0, "completion_tokens": 0, "ms": 0, "error": null}}
PRODUCT: {"name": "Ripple Minnow 70mm Sinking Lure", "brand": "Ripple", "category": "Fishing Lure", "summary": "The Ripple Minnow is a 70mm sinking lure weighing 7g with three treble hooks. It features a holographic scale finish and is weighted for long casts."}
EVIDENCE:
  e1 [verified] Product name is Ripple Minnow 70mm Sinking Lure  | "Ripple Minnow 70mm Sinking Lure"
  e2 [verified] Length is 70mm  | "70mm long and 7g."
  e3 [verified] Weight is 7g  | "70mm long and 7g."
  e4 [verified] It is a sinking lure  | "Sinking lure with three treble hooks."
  e5 [verified] It has three treble hooks  | "Sinking lure with three treble hooks."
  e6 [verified] Available in six colours  | "Available in six colours."
  e7 [verified] Features a holographic scale finish  | "Holographic scale finish."
  e8 [verified] Weighted for long casts  | "Weighted for long casts."
  e9 [verified] Price is 12.50 AUD  | ""price":"12.50","priceCurrency":"AUD""
  e10 [verified] Availability is in stock  | ""availability":"https://schema.org/InStock""
  e11 [customer_supplied] Suitable for casting from shore or boat  | "A 70mm sinking minnow lure for casting from shore or boat."
ASSUMPTIONS: ["The product falls under the fishing lure category."]
SIGNALS: {"measured": 4, "rich_facts": 4, "price": 3, "visual": 3, "observable_result": 3, "surprising": 4}
FRAMEWORKS OFFERED: ["educational_discovery", "curiosity_reveal", "prediction_demo", "product_exploration", "honest_test"]
LESSONS OFFERED: [{"id": "prediction", "reasons": ["observable_result 3"]}, {"id": "same-detail", "reasons": ["visual 3"]}]
DERIVED: []
CONCEPTS:
  [SELECTED] {"id": "A", "angle": "educational_discovery", "viewer": "Anglers choosing a lure for local waters", "motivation": "Want to know if the lure suits shore and boat casting", "objection": "Unsure if a sinking minnow is worth trying", "basis": ["c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8"], "interesting_because": "A 70mm sinking lure at 7g carries three treble hooks and a holographic scale finish, weighted for long casts", "tension": "Small size versus casting distance", "technique": "Read facts from the product page while showing close-ups", "opening_visual": "Creator holds the Ripple Minnow 70mm Sinking Lure in palm", "hook_promise": "Seven facts about the Ripple Minnow 70mm Sinking Lure", "story": ["hook", "setup", "proof", "turn", "observation", "payoff", "next_step"], "product_entry": "Creator holds the lure up to the lens in natural light", "demo": "Creator turns the lure to show the holographic scale finish and three treble hooks", "left_open": "Whether the viewer finds the facts useful", "payoff": "Creator lists the size, weight, sink type, hooks, colours and finish", "cta_reason": "The facts give the viewer enough to consider the lure", "may_not_claim": ["catches fish", "best for local waters", "guaranteed results"], "lesson_use": {"lesson": "none", "principle": "Read verified facts aloud while showing the product", "applies_as": "The creator shares only page facts about the Ripple Minnow", "shown_in_beat": 2}}
  {"id": "B", "angle": "curiosity_reveal", "viewer": "Anglers choosing a lure for local waters", "motivation": "Curious about what makes this sinking minnow different", "objection": "Thinks all 70mm lures are the same", "basis": ["c2", "c3", "c7", "c8"], "interesting_because": "It is 70mm long, weighs 7g, sinks, and is weighted for long casts", "tension": "A light lure that casts far", "technique": "Withhold the weight until the reveal", "opening_visual": "Creator holds the lure without showing the packaging", "hook_promise": "One detail about this sinking lure surprises most anglers", "story": ["hook", "setup", "proof", "turn", "observation", "payoff", "next_step"], "product_entry": "Lure appears in the creator's hand at the hook", "demo": "Creator shows the lure, then states the 7g weight and long-cast weighting", "left_open": "Whether the reveal changes the viewer's mind", "payoff": "Creator reveals the holographic scale finish and three treble hooks", "cta_reason": "The surprising detail makes the lure worth a closer look", "may_not_claim": ["casts further than other lures", "works in all conditions", "guaranteed catch"], "lesson_use": {"lesson": "none", "principle": "Hold one detail back, then show it", "applies_as": "The 7g weight is withheld until the middle of the video", "shown_in_beat": 3}}
  {"id": "C", "angle": "product_exploration", "viewer": "Anglers choosing a lure for local waters", "motivation": "Wants to see the lure's features before deciding", "objection": "Photos do not show the real finish or hooks", "basis": ["c1", "c4", "c5", "c6", "c7"], "interesting_because": "Six colours and a holographic scale finish are visible features", "tension": "Online listing versus real-life look", "technique": "Show two or more visible features in one take", "opening_visual": "Creator places the lure on a flat surface in daylight", "hook_promise": "A close look at the Ripple Minnow 70mm Sinking Lure", "story": ["hook", "setup", "proof", "turn", "observation", "payoff", "next_step"], "product_entry": "Lure is placed on a surface in natural light", "demo": "Creator tilts the lure to show the holographic finish and points to the three treble hooks", "left_open": "Which colour the viewer prefers", "payoff": "Creator mentions six colours are available", "cta_reason": "Seeing the features helps the viewer decide", "may_not_claim": ["best colour", "most popular colour", "fish prefer this finish"], "lesson_use": {"lesson": "none", "principle": "Keep one detail in frame while showing another feature", "applies_as": "The lure stays in frame while the finish and hooks are shown", "shown_in_beat": 4}}
HOOKS SHIPPED:
  1. Does this lure suit shore or boat casting?  | camera: Creator holds lure outdoors | on-screen: Shore or boat | angle check
  2. Seven facts about this 70mm sinking lure  | camera: Static close-up of lure in hand | on-screen: 70mm, 7g, sinking | angle test
  3. Ripple Minnow 70mm Sinking Lure facts  | camera: Lure on flat surface | on-screen: Product page facts | angle label
HOOKS REJECTED: [{"says": "Three treble hooks and holographic scales", "reasons": ["words are not plain enough"]}, {"says": "70 millimetres long and 7 grams", "reasons": ["words are not plain enough"]}]
SCRIPT:
  0-3s [hook/to_camera] SAYS: 'Does this lure suit shore or boat casting?' | CAMERA: Creator holds lure outdoors | ON-SCREEN: Shore or boat | NOTES: Conversational, direct to camera
  3-7s [setup/to_camera] SAYS: "The listing says it's 70mm long and 7g." | CAMERA: Turn the lure to show its size and weight. | ON-SCREEN: 70mm long and 7g | NOTES: Natural and conversational
  7-13s [proof/to_camera] SAYS: "It's a sinking lure with three treble hooks." | CAMERA: Close-up on the three treble hooks. | ON-SCREEN: Sinking lure with three treble hooks | NOTES: Clear and factual
  13-17s [turn/to_camera] SAYS: 'Weighted for long casts.' | CAMERA: Show the weighted body of the lure. | ON-SCREEN: Weighted for long casts | NOTES: Informative
  17-20s [observation/creator_observation] SAYS: '' | CAMERA: Hold the lure steady in natural light. | ON-SCREEN:  | NOTES: Pause to let the viewer look at the product
  20-25s [payoff/to_camera] SAYS: 'Six colours and a holographic scale finish.' | CAMERA: Tilt the lure to catch the light on the finish. | ON-SCREEN: Available in six colours | NOTES: Conversational
  25-30s [next_step/to_camera] SAYS: 'Check the product page to see if it fits your local waters.' | CAMERA: Creator holds the lure and looks at the lens. | ON-SCREEN: Check the product page | NOTES: Helpful suggestion
SHOTS:
  1 0-3s hook | Close-up selfie style | Creator holds lure outdoors | place: Centre-left of frame | props ['Ripple Minnow Lure'] | audio Natural ambient sound
  2 3-7s setup | Extreme close-up | Turn the lure in hand to show its body and weight. | place: Centre-left of frame | props ['Ripple Minnow Lure'] | audio Natural ambient sound
  3 7-13s proof | Macro close-up | Angle the lure to clearly display the three treble hooks. | place: Centre-left of frame | props ['Ripple Minnow Lure'] | audio Natural ambient sound
  4 13-17s turn | Extreme close-up | Turn the lure in hand to show its body and weight. | place: Centre-left of frame | props ['Ripple Minnow Lure'] | audio Natural ambient sound
  5 17-20s observation | Close-up selfie style | Hold the lure up to the lens in natural light, then keep it steady. | place: Centre-left of frame | props ['Ripple Minnow Lure'] | audio Natural ambient sound
  6 20-30s payoff | Medium close-up | Tilt the lure to show the holographic scale finish, then hold it while speaking. | place: Centre-left of frame | props ['Ripple Minnow Lure'] | audio Natural ambient sound
CHECKLIST: ["Film in natural daylight", "Ensure product stays out of bottom fifth and right edge", "Verify en-AU spelling and vocabulary", "Confirm no results or availability claims are made", "Lens wiped", "Quiet room for voice recording", "Text and product kept out of the bottom fifth", "Say only what you actually see in the observation moment"]
CLAIMS: [{"wording": "The listing says: \"Sinking lure with three treble hooks.\"", "evidence_ids": ["e4"], "status": "verified", "qualification": ""}, {"wording": "The listing says: \"Sinking lure with three treble hooks.\"", "evidence_ids": ["e5"], "status": "verified", "qualification": ""}, {"wording": "The listing says: \"Ripple Minnow 70mm Sinking Lure\"", "evidence_ids": ["e1"], "status": "verified", "qualification": ""}]
GUIDANCE: {
 "dos": [
  "Creator turns the lure to show the holographic scale finish and three treble hooks, in one continuous take.",
  "Have ready: Ripple Minnow Lure.",
  "Keep the product label facing the camera when you mention the product.",
  "Speak in your own natural voice (natural and conversational). Use contractions and let a short line sit next to a longer one.",
  "In the observation moment, say one short, true sentence about what you actually see. Say only what you can see.",
  "Show a clear paid-partnership disclosure if this is paid or gifted."
 ],
 "donts": [
  "Don't claim catches fish.",
  "Don't claim best for local waters.",
  "Don't claim guaranteed results.",
  "Don't say where else the product can be bought.",
  "Quote the listed price and currency only. It can change. Don't call it cheap or a deal.",
  "Don't invent a history with the product, a customer's words, or a result you haven't filmed.",
  "Don't edit inside a test or show a result that isn't the real one.",
  "Don't use another brand's logo or product in frame."
 ],
 "can_adapt": [
  "setup line: say the same idea in your own words. Keep every figure and its attribution exact.",
  "proof line: say the same idea in your own words. Keep every figure and its attribution exact.",
  "turn line: say the same idea in your own words. Keep every figure and its attribution exact.",
  "payoff line: say the same idea in your own words. Keep every figure and its attribution exact.",
  "next step line: say the same idea in your own words. Keep every figure and its attribution exact."
 ],
 "must_say_exact": []
}
COMPLIANCE: {"disclosure": "Make any paid or gifted relationship clear at the start of the video, for example \"#ad\" or \"paid partnership with <brand>\". Australian guidance comes from the ACCC and Ad Standards (AANA Code of Ethics): advertising must be clearly identifiable as advertising. Guidance, not legal advice.", "flags": ["The script is too short for this length (47 words, about 59 needed; the product information supports about 25s of honest dialogue, so a 25s video is recommended instead of adding filler).", "Creative review: This is a fragment, not a natural spoken sentence. (“Weighted for long casts.”)"]}
STRATEGY/AUDIENCE: {"audience": {"primary_viewer": "Anglers choosing a lure for local waters", "situation": "Creator holds the Ripple Minnow 70mm Sinking Lure in palm", "pain_point": "Small size versus casting distance", "desired_outcome": "Creator lists the size, weight, sink type, hooks, colours and finish", "main_objection": "Unsure if a sinking minnow is worth trying"}, "strategy": {"concept": "Seven facts about the Ripple Minnow 70mm Sinking Lure", "supporting_feature": "Product name is Ripple Minnow 70mm Sinking Lure", "visual_proof": "Creator turns the lure to show the holographic scale finish and three treble hooks", "emotional_motivation": "Want to know if the lure suits shore and boat casting", "angle": "Educational discovery", "test_variation": "curiosity_reveal: A light lure that casts far", "rationale": "A 70mm sinking lure at 7g carries three treble hooks and a holographic scale finish, weighted for long casts. Viewer and motivation are hypotheses to test, not facts about customers.", "cta": "The facts give the viewer enough to consider the lure"}, "tests": ["Test the \"curiosity_reveal\" concept against this one: A light lure that casts far", "Test the \"product_exploration\" concept against this one: Online listing versus real-life look", "Test hook 1 against hook 2 on the same body.", "Test the next step in the final beat against a plain question."]}
FLAGS: [["timing_short", "review", "brief", "The script is too short for this length (47 words, about 59 needed; the product information supports about 25s of honest dialogue, so a 25s video is recommended instead of adding filler)."], ["critic_fail", "review", "B4", "Creative review: This is a fragment, not a natural spoken sentence. (“Weighted for long casts.”)"]]
CRITIC: {"fail": 1, "weak": 0, "pass": 8, "band": "usable_with_edits", "verdicts": [{"criterion": "hook_curiosity", "verdict": "pass", "quote": "", "reason": "The question about shore or boat casting targets a specific viewer decision.", "fix_hint": ""}, {"criterion": "promise_delivered", "verdict": "pass", "quote": "", "reason": "All seven facts are listed across beats B2 through B6 before the final beat.", "fix_hint": ""}, {"criterion": "beat_logic", "verdict": "pass", "quote": "", "reason": "The sequence moves logically from hook to specs, features, and payoff.", "fix_hint": ""}, {"criterion": "sounds_spoken", "verdict": "fail", "quote": "Weighted for long casts.", "reason": "This is a fragment, not a natural spoken sentence.", "fix_hint": "Change to a complete sentence like It is weighted for long casts.", "target": "B4"}, {"criterion": "product_natural", "verdict": "pass", "quote": "", "reason": "The creator physically turns the lure to show the finish and hooks.", "fix_hint": ""}, {"criterion": "filmable", "verdict": "pass", "quote": "", "reason": "Showing a small lure and speaking facts is easily filmed on a phone within the time.", "fix_hint": ""}, {"criterion": "benefits_supported", "verdict": "pass", "quote": "", "reason": "The long cast benefit is supported by the stated 7g weight.", "fix_hint": ""}, {"criterion": "cta_reason", "verdict": "pass", "quote": "", "reason": "Checking the page follows from presenting facts about local water fit.", "fix_hint": ""}, {"criterion": "lesson_applied", "verdict": "pass", "quote": "", "reason": "Beat B2 shares only page facts about the product while showing it.", "fix_hint": ""}], "discarded": 1}
READY: True BLOCKERS: [] RECOMMENDED: 25
WARNINGS: ["edit: the suggested rewrite did not improve the script, so the original lines were kept.", "hooks: \"Three treble hooks and holographic scales\" was not used (words are not plain enough).", "hooks: \"70 millimetres long and 7 grams\" was not used (words are not plain enough)."]
```


---

## Skincare serum (FIXTURE) - generation FAILED

```text
# serum
Source: FIXTURE product: fictional brand, page written for testing, NOT a real retailer listing
Input: {"platform": "TikTok", "duration_s": 30, "creator_style": "Natural and conversational", "objective": "Consideration", "market": "AU", "product_name": "Lumera Niacinamide Serum", "product_info": "A fragrance free niacinamide serum in a 30ml glass bottle with a dropper.", "audience": "Adults with sensitive skin building a simple routine", "url": "https://shop.example.test/products/serum"}
Wall 11.261s, calls 2, in 7035, out 1180, completed False, ready None
Stages: {"research": {"attempts": 2, "ok": false, "prompt_tokens": 7035, "completion_tokens": 1180, "ms": 11255, "error": "evidence: Required"}}
EVIDENCE:
ASSUMPTIONS: null
SIGNALS: null
FRAMEWORKS OFFERED: null
LESSONS OFFERED: null
DERIVED: []
HOOKS SHIPPED:
HOOKS REJECTED: null
STRATEGY/AUDIENCE: {"audience": null, "strategy": null, "tests": null}
FLAGS: []
CRITIC: null
READY: None BLOCKERS: null RECOMMENDED: None
WARNINGS: ["Generation stopped early: research could not produce a valid result: evidence: Required Completed sections are kept; retry to finish the rest."]
```


---

## Software subscription (FIXTURE)

```text
# software
Source: FIXTURE product: fictional brand, page written for testing, NOT a real retailer listing
Input: {"platform": "TikTok", "duration_s": 30, "creator_style": "Natural and conversational", "objective": "Consideration", "market": "AU", "product_name": "TaskLoop", "product_info": "A project planner for small teams with a free plan and a Pro plan.", "offer": "14-day free trial of Pro", "audience": "Freelancers and small teams who track work in spreadsheets", "url": "https://shop.example.test/products/software"}
Wall 44.414s, calls 6, in 8046, out 3259, completed True, ready False
Stages: {"research": {"attempts": 1, "ok": true, "prompt_tokens": 3460, "completion_tokens": 471, "ms": 4473, "error": null}, "strategy": {"attempts": 1, "ok": true, "prompt_tokens": 1402, "completion_tokens": 1273, "ms": 14159, "error": null}, "hook_fix": {"attempts": 1, "ok": true, "prompt_tokens": 611, "completion_tokens": 160, "ms": 2001, "error": null}, "script": {"attempts": 1, "ok": true, "prompt_tokens": 1100, "completion_tokens": 776, "ms": 11837, "error": null}, "review": {"attempts": 1, "ok": true, "prompt_tokens": 1021, "completion_tokens": 530, "ms": 11132, "error": null}, "rewrite": {"attempts": 1, "ok": true, "prompt_tokens": 452, "completion_tokens": 49, "ms": 744, "error": null}, "hooks": {"attempts": 0, "ok": true, "prompt_tokens": 0, "completion_tokens": 0, "ms": 0, "error": null}}
PRODUCT: {"name": "TaskLoop Project Planner", "brand": "TaskLoop", "category": "Project planner software", "summary": "TaskLoop is a project planner for small teams with a free plan and a Pro plan. The free plan includes up to 3 projects, while Pro costs $12 per month and includes unlimited projects and calendar sync."}
EVIDENCE:
  e1 [verified] TaskLoop Free includes up to 3 projects.  | "TaskLoop Free includes up to 3 projects."
  e2 [verified] TaskLoop Pro costs $12 per month.  | "TaskLoop Pro costs $12 per month."
  e3 [verified] Pro includes unlimited projects and calendar sync.  | "Pro includes unlimited projects and calendar sync."
  e4 [verified] TaskLoop works in the browser and on iOS.  | "Works in the browser and on iOS."
  e5 [verified] Users can import tasks from a CSV file.  | "Import tasks from a CSV file."
  e6 [verified] Teams save 5 hours a week.  | "Teams save 5 hours a week."
  e7 [customer_supplied] TaskLoop is a project planner for small teams with a free plan and a Pro plan.  | "A project planner for small teams with a free plan and a Pro plan."
ASSUMPTIONS: ["The product category is project planner software based on the product name and description."]
SIGNALS: {"measured": 1, "rich_facts": 3, "price": 3, "constraint": 2, "observable_result": 3, "surprising": 2}
FRAMEWORKS OFFERED: ["educational_discovery", "curiosity_reveal", "prediction_demo", "honest_test", "everyday_inconvenience"]
LESSONS OFFERED: [{"id": "prediction", "reasons": ["observable_result 3"]}]
DERIVED: []
CONCEPTS:
  [SELECTED] {"id": "C", "angle": "everyday_inconvenience", "viewer": "Freelancers and small teams using spreadsheets", "motivation": "Remove the limit that stops them adding more projects", "objection": "Free tools are enough for now", "basis": ["c1", "c3"], "interesting_because": "TaskLoop Free is capped at three projects, while Pro removes that limit", "tension": "Hitting the three-project wall and needing more", "technique": "A constraint the facts actually state", "opening_visual": "Creator trying to add a fourth project in TaskLoop Free", "hook_promise": "What happens when you need a fourth project", "story": ["hook", "setup", "proof", "turn", "observation", "payoff", "next_step"], "product_entry": "Creator attempts to add a fourth project in TaskLoop Free, then switches to Pro", "demo": "Tap 'add project' until the limit appears, then open Pro to show unlimited projects", "left_open": "Whether the viewer regularly exceeds three projects", "payoff": "Creator notes the listing says Pro includes unlimited projects", "cta_reason": "The viewer can see if the three-project cap affects their workflow", "may_not_claim": ["Teams save five hours a week", "TaskLoop is cheaper than spreadsheets", "Available for purchase in Australia"], "lesson_use": {"lesson": "none", "principle": "", "applies_as": "", "shown_in_beat": 2}}
  {"id": "A", "angle": "educational_discovery", "viewer": "Freelancers and small teams using spreadsheets", "motivation": "Find a simpler way to manage projects without upgrading immediately", "objection": "Current spreadsheets are good enough", "basis": ["c1", "c3", "c4", "c5"], "interesting_because": "The free plan includes three projects and CSV import, while Pro adds unlimited projects and calendar sync across browser and iOS", "tension": "Discovering what is actually included before paying", "technique": "Read useful facts from the listing at the source", "opening_visual": "Creator looking at a messy spreadsheet on a phone", "hook_promise": "Three things about TaskLoop you might not know", "story": ["hook", "setup", "proof", "turn", "observation", "payoff", "next_step"], "product_entry": "Creator opens TaskLoop in the browser and on iOS to show project limits and calendar sync", "demo": "Scroll through TaskLoop Free to show the three-project cap, then tap Pro to show unlimited projects and calendar sync", "left_open": "Whether the viewer needs Pro or can stay on Free", "payoff": "Creator states the listing's details without promising the viewer will save time", "cta_reason": "The viewer now knows the difference and can decide if Pro fits their team", "may_not_claim": ["Teams save five hours a week", "TaskLoop is cheaper than spreadsheets", "TaskLoop is available in a specific shop"], "lesson_use": {"lesson": "none", "principle": "", "applies_as": "", "shown_in_beat": 2}}
  {"id": "B", "angle": "curiosity_reveal", "viewer": "Small teams who track work in spreadsheets", "motivation": "Learn a specific detail that changes which plan they need", "objection": "All planners are basically the same", "basis": ["c2", "c3"], "interesting_because": "Pro costs $12 per month and includes unlimited projects and calendar sync", "tension": "Withholding the price and Pro features until the reveal", "technique": "One specific, surprising detail from the facts, withheld then shown", "opening_visual": "Creator holding a phone with a blank screen", "hook_promise": "One detail about TaskLoop Pro before you pay", "story": ["hook", "setup", "proof", "turn", "observation", "payoff", "next_step"], "product_entry": "Creator opens TaskLoop Pro on iOS to reveal the price and features", "demo": "Tap through Pro settings to show calendar sync and unlimited projects", "left_open": "Whether the viewer thinks the features are worth the price", "payoff": "Creator says Pro costs $12 per month per the listing", "cta_reason": "The viewer can now decide if the Pro features match their needs", "may_not_claim": ["Cheap", "Deal", "Teams save five hours a week", "Available in Australia"], "lesson_use": {"lesson": "none", "principle": "", "applies_as": "", "shown_in_beat": 2}}
HOOKS SHIPPED:
  1. How many projects does TaskLoop Free allow?  | camera: Close-up of the project list screen | on-screen: Free plan project cap | angle check
  2. Is three projects enough for your team?  | camera: Creator looks at their current project list | on-screen: Project count check | angle measure
  3. Does TaskLoop Free stop at three projects?  | camera: Creator taps the add-project button inside TaskLoop Free. | on-screen: Does TaskLoop Free stop at three projects? | angle Feature test
  4. Can TaskLoop Pro add a fourth project?  | camera: Creator upgrades to Pro and adds a fourth project. | on-screen: Can TaskLoop Pro add a fourth project? | angle Upgrade benefit
HOOKS REJECTED: [{"says": "Can you add a fourth project on the free plan?", "reasons": ["longer than eight words", "carries more than one idea"]}, {"says": "The three-project wall explained", "reasons": ["does not name what is being tested", "words are not plain enough"]}, {"says": "Pro includes unlimited projects per the listing", "reasons": ["words are not plain enough"]}, {"says": "TaskLoop Pro allows unlimited projects.", "reasons": ["words are not plain enough"]}]
SCRIPT:
  0-3s [hook/to_camera] SAYS: 'How many projects does TaskLoop Free allow?' | CAMERA: Close-up of the project list screen | ON-SCREEN: Free plan project cap | NOTES: Casual, questioning tone.
  3-7s [setup/to_camera] SAYS: "I'm testing the free plan right now." | CAMERA: Static phone shot of screen held in hand. | ON-SCREEN: Testing TaskLoop Free | NOTES: Natural, conversational.
  7-13s [proof/to_camera] SAYS: 'The listing says TaskLoop Free includes up to 3 projects.' | CAMERA: Close-up of the screen showing the project list. | ON-SCREEN: Per the product page: Up to 3 projects | NOTES: Clear and factual.
  13-17s [turn/to_camera] SAYS: "Let's see what happens at four." | CAMERA: Creator's finger taps the 'add project' button. | ON-SCREEN: Adding project four | NOTES: Curious tone.
  17-20s [observation/creator_observation] SAYS: '' | CAMERA: Creator looks at the screen, then back at the lens. | ON-SCREEN: Limit reached | NOTES: Matter-of-fact.
  20-25s [payoff/to_camera] SAYS: 'Pro includes unlimited projects.' | CAMERA: Screen showing the Pro plan details. | ON-SCREEN: Per the product page: Unlimited projects | NOTES: Informative.
  25-30s [next_step/to_camera] SAYS: 'Try TaskLoop Pro free and see if it fits.' | CAMERA: Creator back in selfie mode, smiling slightly. | ON-SCREEN: 14-day free trial of Pro | NOTES: Friendly invitation.
SHOTS:
  1 0-7s hook | Medium close-up, selfie angle. | Close-up of the project list screen | place: Keep product and text out of bottom fifth and right edge. | props ['Smartphone'] | audio Voiceover
  2 7-17s proof | Close-up of phone screen. | Creator taps the screen to add a project. | place: Keep product and text out of bottom fifth and right edge. | props ['Smartphone'] | audio Screen tap sounds
  3 17-25s observation | Split screen: creator reaction and screen capture. | Creator reacts to the limit, then navigates to Pro plan. | place: Keep product and text out of bottom fifth and right edge. | props ['Smartphone'] | audio Voiceover
  4 25-30s next step | Medium close-up, selfie angle. | Creator speaks directly to the lens. | place: Keep product and text out of bottom fifth and right edge. | props ['Smartphone'] | audio Voiceover
CHECKLIST: ["Verify on-screen text uses en-AU spelling.", "Confirm no purchase location is mentioned.", "Ensure 'says' is empty in B5.", "Check that only two spec items are used (3 projects, unlimited projects).", "Confirm the 14-day free trial is the only offer mentioned.", "Lens wiped", "Quiet room for voice recording", "Text and product kept out of the bottom fifth"]
CLAIMS: [{"wording": "The listing says: \"Pro includes unlimited projects and calendar sync.\"", "evidence_ids": ["e3"], "status": "verified", "qualification": ""}, {"wording": "The listing says: \"TaskLoop Free includes up to 3 projects.\"", "evidence_ids": ["e1"], "status": "verified", "qualification": "Keep the qualifier: up to."}, {"wording": "The listing says: \"A project planner for small teams with a free plan and a Pro plan.\"", "evidence_ids": ["e7"], "status": "customer_supplied", "qualification": ""}]
GUIDANCE: {
 "dos": [
  "Tap 'add project' until the limit appears, then open Pro to show unlimited projects, in one continuous take.",
  "Have ready: Smartphone.",
  "Keep the product label facing the camera when you mention the product.",
  "Speak in your own natural voice (natural and conversational). Use contractions and let a short line sit next to a longer one.",
  "In the observation moment, say one short, true sentence about what you actually see. Say only what you can see.",
  "Show a clear paid-partnership disclosure if this is paid or gifted."
 ],
 "donts": [
  "Don't claim Teams save five hours a week.",
  "Don't claim TaskLoop is cheaper than spreadsheets.",
  "Don't claim Available for purchase in Australia.",
  "Quote the listed price and currency only. It can change. Don't call it cheap or a deal.",
  "Show what you do. Leave the result to the footage.",
  "Say the listing's figure as the listing's own, lightly attributed. Don't promise it to the viewer.",
  "Don't invent a history with the product, a customer's words, or a result you haven't filmed.",
  "Don't edit inside a test or show a result that isn't the real one.",
  "Don't use another brand's logo or product in frame."
 ],
 "can_adapt": [
  "setup line: say the same idea in your own words. Keep every figure and its attribution exact.",
  "proof line: say the same idea in your own words. Keep every figure and its attribution exact.",
  "turn line: say the same idea in your own words. Keep every figure and its attribution exact.",
  "payoff line: say the same idea in your own words. Keep every figure and its attribution exact.",
  "next step line: say the same idea in your own words. Keep every figure and its attribution exact."
 ],
 "must_say_exact": []
}
COMPLIANCE: {"disclosure": "Make any paid or gifted relationship clear at the start of the video, for example \"#ad\" or \"paid partnership with <brand>\". Australian guidance comes from the ACCC and Ad Standards (AANA Code of Ethics): advertising must be clearly identifiable as advertising. Guidance, not legal advice.", "flags": ["The script is too short for this length (43 words, about 59 needed; the product information supports about 25s of honest dialogue, so a 25s video is recommended instead of adding filler)."]}
STRATEGY/AUDIENCE: {"audience": {"primary_viewer": "Freelancers and small teams using spreadsheets", "situation": "Creator trying to add a fourth project in TaskLoop Free", "pain_point": "Hitting the three-project wall and needing more", "desired_outcome": "Creator notes the listing says Pro includes unlimited projects", "main_objection": "Free tools are enough for now"}, "strategy": {"concept": "What happens when you need a fourth project", "supporting_feature": "TaskLoop Free includes up to 3 projects.", "visual_proof": "Tap 'add project' until the limit appears, then open Pro to show unlimited projects", "emotional_motivation": "Remove the limit that stops them adding more projects", "angle": "Everyday inconvenience", "test_variation": "educational_discovery: Discovering what is actually included before paying", "rationale": "TaskLoop Free is capped at three projects, while Pro removes that limit. Viewer and motivation are hypotheses to test, not facts about customers.", "cta": "The viewer can see if the three-project cap affects their workflow"}, "tests": ["Test the \"educational_discovery\" concept against this one: Discovering what is actually included before paying", "Test the \"curiosity_reveal\" concept against this one: Withholding the price and Pro features until the reveal", "Test hook 1 against hook 2 on the same body.", "Test the next step in the final beat against a plain question."]}
FLAGS: [["timing_short", "block", "brief", "The script is too short for this length (43 words, about 59 needed; the product information supports about 25s of honest dialogue, so a 25s video is recommended instead of adding filler)."]]
CRITIC: {"fail": 0, "weak": 0, "pass": 6, "band": "strong", "verdicts": [{"criterion": "hook_curiosity", "verdict": "pass", "quote": "How many projects does TaskLoop Free allow?", "reason": "Directly targets a specific user limitation.", "fix_hint": ""}, {"criterion": "promise_delivered", "verdict": "pass", "quote": "Pro includes unlimited projects and calendar sync.", "reason": "The payoff beat answers the hook's question.", "fix_hint": ""}, {"criterion": "beat_logic", "verdict": "pass", "quote": "Let's see what happens at four.", "reason": "Sequence moves logically from cap to test to result.", "fix_hint": ""}, {"criterion": "sounds_spoken", "verdict": "pass", "quote": "I'm testing the free plan right now.", "reason": "Dialogue is conversational and natural.", "fix_hint": ""}, {"criterion": "product_natural", "verdict": "pass", "quote": "The listing says TaskLoop Free includes up to 3 projects.", "reason": "Product is central to the demonstration.", "fix_hint": ""}, {"criterion": "filmable", "verdict": "pass", "quote": "Tap 'add project' until the limit appears", "reason": "Simple screen recording on a phone.", "fix_hint": ""}], "discarded": 4}
READY: False BLOCKERS: ["The script is too short for this length (43 words, about 59 needed; the product information supports about 25s of honest dialogue, so a 25s video is recommended instead of adding filler)."] RECOMMENDED: 25
WARNINGS: ["hooks: \"Can you add a fourth project on the free plan?\" was not used (longer than eight words; carries more than one idea).", "hooks: \"The three-project wall explained\" was not used (does not name what is being tested; words are not plain enough).", "hooks: \"Pro includes unlimited projects per the listing\" was not used (words are not plain enough).", "hooks: \"TaskLoop Pro allows unlimited projects.\" was not used (words are not plain enough)."]
```


---

## Cordless drill (FIXTURE)

```text
# drill
Source: FIXTURE product: fictional brand, page written for testing, NOT a real retailer listing
Input: {"platform": "TikTok", "duration_s": 30, "creator_style": "Natural and conversational", "objective": "Consideration", "market": "AU", "product_name": "Forge 18V Drill Driver", "product_info": "An 18V cordless drill driver with a 2.0Ah battery and a keyless chuck.", "audience": "Home DIYers choosing a first cordless drill", "url": "https://shop.example.test/products/drill"}
Wall 35.338s, calls 5, in 7681, out 3328, completed True, ready True
Stages: {"research": {"attempts": 1, "ok": true, "prompt_tokens": 3525, "completion_tokens": 668, "ms": 6357, "error": null}, "strategy": {"attempts": 1, "ok": true, "prompt_tokens": 1489, "completion_tokens": 1448, "ms": 15358, "error": null}, "script": {"attempts": 1, "ok": true, "prompt_tokens": 1179, "completion_tokens": 581, "ms": 6390, "error": null}, "review": {"attempts": 1, "ok": true, "prompt_tokens": 941, "completion_tokens": 584, "ms": 6176, "error": null}, "rewrite": {"attempts": 1, "ok": true, "prompt_tokens": 547, "completion_tokens": 47, "ms": 991, "error": null}, "hooks": {"attempts": 0, "ok": true, "prompt_tokens": 0, "completion_tokens": 0, "ms": 0, "error": null}}
PRODUCT: {"name": "Forge 18V Cordless Drill Driver", "brand": "Forge", "category": "Cordless Drill Driver", "summary": "The Forge 18V Cordless Drill Driver is an 18V cordless drill driver with a 2.0Ah lithium-ion battery and a 13mm keyless chuck. It features a two speed gearbox, up to 55Nm of torque, and weighs 1.4kg without the battery."}
EVIDENCE:
  e1 [verified] 18V cordless drill driver  | "18V cordless drill driver."
  e2 [verified] Two speed gearbox: 0-450 and 0-1800 rpm  | "Two speed gearbox: 0-450 and 0-1800 rpm."
  e3 [verified] 13mm keyless chuck  | "13mm keyless chuck."
  e4 [verified] Up to 55Nm of torque  | "Up to 55Nm of torque."
  e5 [verified] 2.0Ah lithium-ion battery  | "2.0Ah lithium-ion battery."
  e6 [verified] Weighs 1.4kg without the battery  | "Weighs 1.4kg without the battery."
  e7 [verified] 21 clutch settings plus a drill mode  | "21 clutch settings plus a drill mode."
  e8 [verified] Built-in LED work light  | "Built-in LED work light."
  e9 [verified] Price is 129.00 AUD  | ""price":"129.00","priceCurrency":"AUD""
  e10 [verified] Availability is in stock  | ""availability":"https://schema.org/InStock""
ASSUMPTIONS: ["The product category is Cordless Drill Driver based on the product name and page description."]
SIGNALS: {"measured": 4, "rich_facts": 4, "price": 3, "visual": 3, "variants": 3, "observable_result": 2, "surprising": 4}
FRAMEWORKS OFFERED: ["educational_discovery", "curiosity_reveal", "product_exploration", "comparison", "prediction_demo"]
LESSONS OFFERED: [{"id": "choice", "reasons": ["price 3", "variants 3"]}, {"id": "same-detail", "reasons": ["visual 3"]}]
DERIVED: []
CONCEPTS:
  [SELECTED] {"id": "C", "angle": "product_exploration", "viewer": "Home DIYers choosing a first cordless drill", "motivation": "Wants to see the physical features before deciding", "objection": "Unsure if the drill is too heavy or awkward for home use", "basis": ["c1", "c3", "c6", "c8"], "interesting_because": "The drill weighs 1.4kg without the battery yet has a built-in LED work light", "tension": "A drill needs to be light enough to hold but bright enough to work in dark corners", "technique": "Show the weight and light in the same handheld shot", "opening_visual": "Creator holds the Forge 18V Drill Driver one-handed at arm’s length", "hook_promise": "Light enough to hold, bright enough to see", "story": ["hook", "setup", "proof", "observation", "payoff", "next_step"], "product_entry": "Creator holds the Forge 18V Drill Driver in frame from the opening shot", "demo": "Hold the drill one-handed, then switch on the built-in LED work light", "left_open": "Whether the creator keeps the light on for the rest of the video", "payoff": "Creator points the LED light at a dark spot and the beam lands on the surface", "cta_reason": "Viewer can judge size and light for their own first drill projects", "may_not_claim": ["lightest drill available", "best for overhead work", "battery lasts all day"], "lesson_use": {"lesson": "none", "principle": "", "applies_as": "", "shown_in_beat": 2}}
  {"id": "A", "angle": "educational_discovery", "viewer": "Home DIYers choosing a first cordless drill", "motivation": "Wants to understand what the specs actually mean for home jobs", "objection": "Not sure if an 18V drill is enough or if torque and speed matter", "basis": ["c1", "c2", "c4", "c7", "c9"], "interesting_because": "Up to 55Nm of torque with 21 clutch settings plus drill mode", "tension": "Too much power can damage small jobs, too little can stall on bigger ones", "technique": "Read facts from the listing while demonstrating each control", "opening_visual": "Creator holds the Forge 18V drill driver and points to the clutch collar", "hook_promise": "What the numbers on this drill actually do", "story": ["hook", "setup", "proof", "observation", "payoff", "next_step"], "product_entry": "Creator holds the Forge 18V Drill Driver in frame from the first second", "demo": "Turn the clutch collar through settings and switch between the two gear speeds", "left_open": "Whether the creator picks drill mode or a clutch setting for the next task", "payoff": "Creator shows the drill in hand with the LED light on", "cta_reason": "Viewer now knows the specs and can decide if it fits their first drill needs", "may_not_claim": ["best for home DIY", "guaranteed to handle any job", "easiest drill to use", "cheapest option"], "lesson_use": {"lesson": "none", "principle": "", "applies_as": "", "shown_in_beat": 2}}
  {"id": "B", "angle": "curiosity_reveal", "viewer": "Home DIYers choosing a first cordless drill", "motivation": "Looking for one drill that handles both delicate and tough jobs", "objection": "Worried one drill cannot do both small screws and larger holes", "basis": ["c2", "c3", "c4", "c5"], "interesting_because": "A 13mm keyless chuck paired with up to 55Nm of torque and two speed ranges", "tension": "One tool must switch between low-speed control and high-speed drilling", "technique": "Withhold the chuck size until the creator shows a bit being inserted without a key", "opening_visual": "Close-up of the drill chuck, creator’s hand approaches with a drill bit", "hook_promise": "One drill, two speeds, no key needed", "story": ["hook", "setup", "proof", "observation", "payoff", "next_step"], "product_entry": "Creator brings the Forge 18V Drill Driver into frame to show the chuck", "demo": "Insert a bit into the 13mm keyless chuck by hand, then toggle between 0-450 and 0-1800 rpm", "left_open": "Which speed the creator selects for the next clip", "payoff": "Creator holds the drill with the bit secured and the LED work light on", "cta_reason": "Viewer sees how quickly the drill adapts and can consider it for their first kit", "may_not_claim": ["fastest chuck on the market", "never needs a key for any bit", "suitable for professional trade work"], "lesson_use": {"lesson": "none", "principle": "", "applies_as": "", "shown_in_beat": 2}}
HOOKS SHIPPED:
  1. Can you hold a drill one-handed?  | camera: Medium shot, creator extends arm holding the drill | on-screen: 1.4kg without battery | angle test
  2. Does the work light actually help?  | camera: Close-up of drill head as creator presses the light button | on-screen: Built-in LED work light | angle check
  3. Is 55Nm enough for home jobs?  | camera: Creator holds the drill and points to the torque collar numbers | on-screen: Up to 55Nm torque | angle measure
  4. Two speeds, one drill.  | camera: Creator slides the speed switch while holding the drill steady | on-screen: 0-450 and 0-1800 rpm | angle detail
HOOKS REJECTED: [{"says": "First drill? Start with the chuck.", "reasons": ["carries more than one idea"]}]
SCRIPT:
  0-3s [hook/to_camera] SAYS: 'Can you hold a drill one-handed?' | CAMERA: Medium shot, creator extends arm holding the drill | ON-SCREEN: 1.4kg without battery | NOTES: Conversational, direct to camera
  3-9s [setup/to_camera] SAYS: 'This is the Forge 18V drill driver. The listing says it weighs 1.4 kilograms without the battery.' | CAMERA: Creator holds the drill one-handed to show the weight. | ON-SCREEN: Per the product page | NOTES: Natural and conversational
  9-16s [proof/to_camera] SAYS: 'It also has a 13 millimetre keyless chuck and a built-in LED work light.' | CAMERA: Creator keeps holding the drill one-handed. | ON-SCREEN: Per the product page | NOTES: Calm and informative
  16-19s [observation/creator_observation] SAYS: '' | CAMERA: Creator switches on the built-in LED work light while holding the drill. | ON-SCREEN:  | NOTES: Creator speaks in their own words
  19-25s [payoff/to_camera] SAYS: "Let's see if the beam lands on a dark spot." | CAMERA: Creator points the LED light at a dark spot and the beam lands on the surface. | ON-SCREEN:  | NOTES: Curious, testing
  25-30s [next_step/to_camera] SAYS: 'Check if this drill fits your first DIY projects.' | CAMERA: Creator holds the drill steady in frame. | ON-SCREEN:  | NOTES: Friendly suggestion
SHOTS:
  1 0-30s hook | Medium close-up, handheld phone shot | Medium shot, creator extends arm holding the drill | place: Centre-left of frame, keeping product and text out of the bottom fifth and right edge | props ['Forge 18V Drill Driver'] | audio Natural room tone, creator voice only
CHECKLIST: ["Confirm 1.4kg weight fact is stated once", "Confirm 13mm keyless chuck fact is stated once", "Confirm built-in LED work light fact is stated once", "Keep product and text out of bottom fifth and right edge", "Do not claim lightest drill, best for overhead work, or all-day battery", "Lens wiped", "Quiet room for voice recording", "Text and product kept out of the bottom fifth"]
CLAIMS: [{"wording": "The listing says: \"Weighs 1.4kg without the battery.\"", "evidence_ids": ["e6"], "status": "verified", "qualification": ""}, {"wording": "The listing says: \"Built-in LED work light.\"", "evidence_ids": ["e8"], "status": "verified", "qualification": ""}, {"wording": "The listing says: \"18V cordless drill driver.\"", "evidence_ids": ["e1"], "status": "verified", "qualification": ""}]
GUIDANCE: {
 "dos": [
  "Hold the drill one-handed, then switch on the built-in LED work light, in one continuous take.",
  "Have ready: Forge 18V Drill Driver.",
  "Keep the product label facing the camera when you mention the product.",
  "Speak in your own natural voice (natural and conversational). Use contractions and let a short line sit next to a longer one.",
  "In the observation moment, say one short, true sentence about what you actually see. Say only what you can see.",
  "Show a clear paid-partnership disclosure if this is paid or gifted."
 ],
 "donts": [
  "Don't claim lightest drill available.",
  "Don't claim best for overhead work.",
  "Don't claim battery lasts all day.",
  "Show what you do. Leave the result to the footage.",
  "Quote the listed price and currency only. It can change. Don't call it cheap or a deal.",
  "Don't say where else the product can be bought.",
  "Don't invent a history with the product, a customer's words, or a result you haven't filmed.",
  "Don't edit inside a test or show a result that isn't the real one.",
  "Don't use another brand's logo or product in frame."
 ],
 "can_adapt": [
  "setup line: say the same idea in your own words. Keep every figure and its attribution exact.",
  "proof line: say the same idea in your own words. Keep every figure and its attribution exact.",
  "payoff line: say the same idea in your own words. Keep every figure and its attribution exact.",
  "next step line: say the same idea in your own words. Keep every figure and its attribution exact."
 ],
 "must_say_exact": []
}
COMPLIANCE: {"disclosure": "Make any paid or gifted relationship clear at the start of the video, for example \"#ad\" or \"paid partnership with <brand>\". Australian guidance comes from the ACCC and Ad Standards (AANA Code of Ethics): advertising must be clearly identifiable as advertising. Guidance, not legal advice.", "flags": ["Beat 2 has 18 words in 6s (about 13), more than its time comfortably allows.", "Creative review: B4 is empty, creating a gap between stating the light exists and testing it. (“Let's see if the beam lands on a dark spot.”)"]}
STRATEGY/AUDIENCE: {"audience": {"primary_viewer": "Home DIYers choosing a first cordless drill", "situation": "Creator holds the Forge 18V Drill Driver one-handed at arm’s length", "pain_point": "A drill needs to be light enough to hold but bright enough to work in dark corners", "desired_outcome": "Creator points the LED light at a dark spot and the beam lands on the surface", "main_objection": "Unsure if the drill is too heavy or awkward for home use"}, "strategy": {"concept": "Light enough to hold, bright enough to see", "supporting_feature": "18V cordless drill driver", "visual_proof": "Hold the drill one-handed, then switch on the built-in LED work light", "emotional_motivation": "Wants to see the physical features before deciding", "angle": "Product exploration", "test_variation": "educational_discovery: Too much power can damage small jobs, too little can stall on bigger ones", "rationale": "The drill weighs 1.4kg without the battery yet has a built-in LED work light. Viewer and motivation are hypotheses to test, not facts about customers.", "cta": "Viewer can judge size and light for their own first drill projects"}, "tests": ["Test the \"educational_discovery\" concept against this one: Too much power can damage small jobs, too little can stall on bigger ones", "Test the \"curiosity_reveal\" concept against this one: One tool must switch between low-speed control and high-speed drilling", "Test hook 1 against hook 2 on the same body.", "Test the next step in the final beat against a plain question."]}
FLAGS: [["beat_over_budget", "review", "B2", "Beat 2 has 18 words in 6s (about 13), more than its time comfortably allows."], ["critic_weak", "note", "B1", "Creative review: Generic question lacks specific stakes or tension for the viewer. (“Can you hold a drill one-handed?”)"], ["critic_fail", "review", "B5", "Creative review: B4 is empty, creating a gap between stating the light exists and testing it. (“Let's see if the beam lands on a dark spot.”)"], ["critic_weak", "note", "B6", "Creative review: B6 is a generic CTA that doesn't follow from the specific light demo. (“Check if this drill fits your first DIY projects.”)"], ["critic_weak", "note", "B6", "Creative review: The video proves weight and light, but the CTA asks about general DIY fit. (“Check if this drill fits your first DIY projects.”)"]]
CRITIC: {"fail": 1, "weak": 3, "pass": 4, "band": "usable_with_edits", "verdicts": [{"criterion": "hook_curiosity", "verdict": "weak", "quote": "Can you hold a drill one-handed?", "reason": "Generic question lacks specific stakes or tension for the viewer.", "fix_hint": "Focus on the tension between weight and brightness.", "target": "B1"}, {"criterion": "beat_logic", "verdict": "fail", "quote": "Let's see if the beam lands on a dark spot.", "reason": "B4 is empty, creating a gap between stating the light exists and testing it.", "fix_hint": "Fill B4 with the action of switching on the LED.", "target": "B5"}, {"criterion": "sounds_spoken", "verdict": "pass", "quote": "", "reason": "Dialogue is simple and conversational.", "fix_hint": ""}, {"criterion": "product_natural", "verdict": "pass", "quote": "", "reason": "The drill is central to the one-handed hold and light demo.", "fix_hint": ""}, {"criterion": "filmable", "verdict": "pass", "quote": "", "reason": "Holding a drill and shining a light is easily filmed on a phone.", "fix_hint": ""}, {"criterion": "earns_place", "verdict": "weak", "quote": "Check if this drill fits your first DIY projects.", "reason": "B6 is a generic CTA that doesn't follow from the specific light demo.", "fix_hint": "Tie the CTA to the drill's weight or light utility.", "target": "B6"}, {"criterion": "benefits_supported", "verdict": "pass", "quote": "", "reason": "Weight and features are attributed to the product page.", "fix_hint": ""}, {"criterion": "cta_reason", "verdict": "weak", "quote": "Check if this drill fits your first DIY projects.", "reason": "The video proves weight and light, but the CTA asks about general DIY fit.", "fix_hint": "Connect the CTA to the demonstrated light or weight.", "target": "B6"}], "discarded": 2}
READY: True BLOCKERS: [] RECOMMENDED: None
WARNINGS: ["edit: the suggested rewrite did not improve the script, so the original lines were kept.", "hooks: \"First drill? Start with the chuck.\" was not used (carries more than one idea)."]
```


---

## Serum: the two raw model replies that failed validation (first 1,500 characters each)

```text
{"product": {"name": "Lumera Niacinamide Serum", "brand": "Lumera", "category": "Serum", "summary": "Lumera Niacinamide Serum is a fragrance-free serum in a 30ml glass bottle with a dropper. It contains 5% niacinamide and 1% zinc and is suitable for sensitive skin.", "evidence": [{"id": "e1", "fact": "Contains 5% niacinamide and 1% zinc.", "label": "verified", "source": "official_page", "excerpt": "Contains 5% niacinamide and 1% zinc."}, {"id": "e2", "fact": "30ml glass bottle with a dropper.", "label": "verified", "source": "official_page", "excerpt": "30ml glass bottle with a dropper."}, {"id": "e3", "fact": "Use 2 to 3 drops morning and night.", "label": "verified", "source": "official_page", "excerpt": "Use 2 to 3 drops morning and night."}, {"id": "e4", "fact": "Fragrance free.", "label": "verified", "source": "official_page", "excerpt": "Fragrance free."}, {"id": "e5", "fact": "Suitable for sensitive skin.", "label": "verified", "source": "official_page", "excerpt": "Suitable for sensitive skin."}, {"id": "e6", "fact": "Clinically proven to reduce wrinkles by 90% in 4 weeks.", "label": "verified", "source": "official_page", "excerpt": "Clinically proven to reduce wrinkles by 90% in 4 weeks."}, {"id": "e7", "fact": "Dermatologist recommended.", "label": "verified", "source": "official_page", "excerpt": "Dermatologist recommended."}, {"id": "e8", "fact": "Price is 38.00 USD.", "label": "verified", "source": "official_page", "excerpt": "\"price\":\"38.00\",\"priceCurrency\

-----
{"product": {"name": "Lumera Niacinamide Serum", "brand": "Lumera", "category": "Serum", "summary": "Lumera Niacinamide Serum is a fragrance-free serum suitable for sensitive skin. It comes in a 30ml glass bottle with a dropper.", "evidence": [{"id": "e1", "fact": "Contains 5% niacinamide and 1% zinc.", "label": "verified", "source": "official_page", "excerpt": "Contains 5% niacinamide and 1% zinc."}, {"id": "e2", "fact": "30ml glass bottle with a dropper.", "label": "verified", "source": "official_page", "excerpt": "30ml glass bottle with a dropper."}, {"id": "e3", "fact": "Use 2 to 3 drops morning and night.", "label": "verified", "source": "official_page", "excerpt": "Use 2 to 3 drops morning and night."}, {"id": "e4", "fact": "Fragrance free.", "label": "verified", "source": "official_page", "excerpt": "Fragrance free."}, {"id": "e5", "fact": "Suitable for sensitive skin.", "label": "verified", "source": "official_page", "excerpt": "Suitable for sensitive skin."}, {"id": "e6", "fact": "Clinically proven to reduce wrinkles by 90% in 4 weeks.", "label": "verified", "source": "official_page", "excerpt": "Clinically proven to reduce wrinkles by 90% in 4 weeks."}, {"id": "e7", "fact": "Dermatologist recommended.", "label": "verified", "source": "official_page", "excerpt": "Dermatologist recommended."}, {"id": "e8", "fact": "Price is 38.00 USD.", "label": "verified", "source": "official_page", "excerpt": "\"price\":\"38.00\",\"priceCurrency\":\"USD\""}, {"id": "e9", "fact": "A 
```
