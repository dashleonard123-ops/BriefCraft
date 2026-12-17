# Brief engine eval report

Generated 2026-12-16T01:12:51.696Z · 6 products · model nvidia/nemotron-3.5-super-vl-120b-a12b
**64/79 checks passed.** Automated checks can't judge whether a script sounds like a person; read each brief aloud.


## Reliability and cost

Completion is reported on its own. A brief that did not finish counts as a failure in every quality check below.

| Product | Completed | Words (need range) | In range | JSON failure | Empty-reply failure | Unsupported claims | Repair calls | Time | Tokens in/out |
|---|---|---|---|---|---|---|---|---|---|
| headphones | yes | 64 (85-113) | NO | no | no | 0 | 7 | 84s | 36889/10047 |
| minimal | yes | 33 (57-75) | NO | no | no | 0 | 7 | 69s | 27763/7768 |
| saas | yes | 53 (57-75) | NO | no | no | 0 | 7 | 77s | 36658/9970 |
| serum | NO | - | NO | no | no | - | 2 | 17s | 7548/2151 |
| tote | yes | 76 (75-101) | yes | no | no | 0 | 7 | 93s | 34708/10303 |
| travel-mug | yes | 68 (66-88) | yes | no | no | 0 | 4 | 79s | 29428/9523 |

**Completion rate: 5/6.** Words in range: 2/6. Unresolved JSON failures: 0. Empty-reply failures: 0. Briefs with unsupported claims: 1. Mean time 70s. Mean tokens 28832 in / 8294 out.

### Time per stage (seconds)

| Product | research | strategy | hooks | script | review |
|---|---|---|---|---|---|
| headphones | 7 | 10 | 5 | 35 | 20 |
| minimal | 2 | 7 | 8 | 33 | 14 |
| saas | 6 | 10 | 6 | 26 | 19 |
| serum | 6 | 11 | - | - | - |
| tote | 3 | 9 | 5 | 36 | 33 |
| travel-mug | 6 | 5 | 5 | 39 | 25 |

## Side by side

| Product | Concept | Lead hook | Words | Time | Tokens in/out |
|---|---|---|---|---|---|
| headphones | The creator films one continuous take at their kitchen table with the roommate talking on a speakerphone behind them. They put on the Aero ANC headphones, toggle ANC on, then off, then on again, while the roommate keeps talking at the same volume. The video ends with the creator typing and nodding, then a quick cut to the foldable headphones snapping into the hard case. | "Can this block my roommate?" | 64 | 84s | 36889/10047 |
| minimal | A home cook demonstrates the bamboo cutting board's stability by chopping vegetables directly on it while it sits on a kitchen countertop | "Does this board stay still?" | 33 | 69s | 27763/7768 |
| saas | A creator films themselves at their actual desk on a Sunday evening, enters one client name into Tallyo, generates an invoice with Stripe card payment, and sends it—showing the saved client detail and automatic reminder handling the follow-up without them typing another email. | "One client name, one invoice sent." | 53 | 77s | 36658/9970 |
| serum | - | - | - | 17s | 7548/2151 |
| tote | A student packs their daily essentials into the yellow canvas tote to show everything fits in one bag | "Can all this fit in one tote?" | 76 | 93s | 34708/10303 |
| travel-mug | The creator pours hot coffee into the mug at home, locks the flip lid, places it in a car cup holder, drives a short route, then opens it to show the coffee is still hot and the lid is sealed. | "Lock the lid and drive." | 68 | 79s | 29428/9523 |

## Automated checks

### headphones

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 64 spoken words; for 45s it must be 85-113 (aim for 99). Add at least 21 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 14/13, beat 3 10/18, beat 4 16/29, beat 5 12/18, beat 6 7/15.
- PASS Opening beat = lead hook
- PASS Continuous shot coverage and matching durations
- PASS No repeated or paraphrased dialogue
- PASS Closing CTA is supported and clean
- PASS Every hook can be shown and paid off
- PASS Script is specific to this product
- PASS No unsupported product claims in the dialogue
- PASS Claims cite supported evidence with accurate labels
- PASS No 'verified' facts without a source page
- PASS No banned phrases anywhere
- Note: stages needing repair attempts: strategy x2, script x3, polish x3, review x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 64 spoken words; for 45s it must be 85-113 (aim for 99). Add at least 21 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 14/13, beat 3 10/18, beat 4 16/29, beat 5 12/18, beat 6 7/15. / polish: Script has only 64 spoken words; for 45s it must be 85-113 (aim for 99). Add at least 21 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 14/13, beat 3 10/18, beat 4 16/29, beat 5 12/18, beat 6 7/15. / review: Beat 2 fix doesn't change the wording that was flagged. / review: Beat 3 fix doesn't change the wording that was flagged. / review: Beat 4 fix changes length by more than 3 words, which breaks the timing. / review: Beat 4 fix leaves the script at 57 spoken words; it must stay within 85-113. Keep the replacement close to the original length. / review: Beat 5 fix doesn't change the wording that was flagged. / review: Beat 6 fix leaves the script at 63 spoken words; it must stay within 85-113. Keep the replacement close to the original length. / Review flagged the opening hook: Unsupported claim that headphones can block a specific person's voice; 'block' implies total silence. Consider choosing a different lead hook.

### minimal

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 33 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 24 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 7/11, beat 3 7/13, beat 4 7/18, beat 5 7/18.
- PASS Opening beat = lead hook
- PASS Continuous shot coverage and matching durations
- PASS No repeated or paraphrased dialogue
- PASS Closing CTA is supported and clean
- PASS Every hook can be shown and paid off
- PASS Script is specific to this product
- PASS No unsupported product claims in the dialogue
- PASS Claims cite supported evidence with accurate labels
- PASS No 'verified' facts without a source page
- PASS No banned phrases anywhere
- Note: stages needing repair attempts: strategy x2, script x3, polish x3, review x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 33 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 24 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 7/11, beat 3 7/13, beat 4 7/18, beat 5 7/18. / polish: Script has only 33 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 24 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 7/11, beat 3 7/13, beat 4 7/18, beat 5 7/18. / review: Use a real zero-based beat index and at most one fix per beat. / Review flagged the opening hook: Unsupported claim that bamboo should hold up Consider choosing a different lead hook.

### saas

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 53 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 4 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 6/7, beat 2 7/13, beat 3 13/13, beat 4 13/18, beat 5 14/15.
- PASS Opening beat = lead hook
- PASS Continuous shot coverage and matching durations
- PASS No repeated or paraphrased dialogue
- PASS Closing CTA is supported and clean
- PASS Every hook can be shown and paid off
- PASS Script is specific to this product
- PASS No unsupported product claims in the dialogue
- PASS Claims cite supported evidence with accurate labels
- PASS No 'verified' facts without a source page
- PASS No banned phrases anywhere
- Note: stages needing repair attempts: strategy x2, script x3, polish x3, review x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 41 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 16 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 6/7, beat 2 7/13, beat 3 10/13, beat 4 9/18, beat 5 9/15. / polish: Script has only 53 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 4 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 6/7, beat 2 7/13, beat 3 13/13, beat 4 13/18, beat 5 14/15. / review: Beat 2 fix leaves the script at 51 spoken words; it must stay within 57-75. Keep the replacement close to the original length. / review: Beat 3 fix changes length by more than 3 words, which breaks the timing. / review: Beat 3 fix leaves the script at 49 spoken words; it must stay within 57-75. Keep the replacement close to the original length. / review: Beat 4 fix leaves the script at 52 spoken words; it must stay within 57-75. Keep the replacement close to the original length. / review: Beat 5 fix doesn't change the wording that was flagged. / Review flagged the opening hook: The line 'One client name, one invoice sent' implies a single-action send that is not supported by the supplied facts. Consider choosing a different lead hook.

### serum

- FAIL All stages completed: failed: strategy, hooks, script, review
- FAIL 5 distinct hooks, short, no directions: not generated
- FAIL Script timing and length: not generated
- FAIL Opening beat = lead hook: not generated
- FAIL Continuous shot coverage and matching durations: not generated
- FAIL No repeated or paraphrased dialogue: not generated
- FAIL Closing CTA is supported and clean: not generated
- FAIL Every hook can be shown and paid off: not generated
- FAIL Script is specific to this product: not generated
- FAIL No unsupported product claims in the dialogue: not generated
- FAIL Claims cite supported evidence with accurate labels: not generated
- PASS No 'verified' facts without a source page
- PASS No banned phrases anywhere
- Note: stages needing repair attempts: strategy x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / Generation stopped early: strategy could not produce a valid result: strategy.test_variation: Required Completed sections are kept; retry to finish the rest.

### tote

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- PASS Script timing and length
- PASS Opening beat = lead hook
- PASS Continuous shot coverage and matching durations
- FAIL No repeated or paraphrased dialogue: Beat 6 restates beat 1 in other words ("Search Everyday Canvas Tote to see if it fits your day."). Give it a new job: the next action, the payoff or the CTA.
- PASS Closing CTA is supported and clean
- PASS Every hook can be shown and paid off
- PASS Script is specific to this product
- PASS No unsupported product claims in the dialogue
- PASS Claims cite supported evidence with accurate labels
- PASS No 'verified' facts without a source page
- PASS No banned phrases anywhere
- Note: stages needing repair attempts: strategy x2, script x3, polish x3, review x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 70 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 5 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 7/7, beat 2 11/13, beat 3 16/18, beat 4 14/20, beat 5 11/15, beat 6 11/15. / script: Beat 6 restates beat 1 in other words ("Search Everyday Canvas Tote to see if it fits your day."). Give it a new job: the next action, the payoff or the CTA. / polish: Beat 6 restates beat 1 in other words ("Search Everyday Canvas Tote to see if it fits your day."). Give it a new job: the next action, the payoff or the CTA. / review: Beat 2 fix changes length by more than 3 words, which breaks the timing. / review: Beat 2 fix leaves the script at 71 spoken words; it must stay within 75-101. Keep the replacement close to the original length. / review: Beat 3 fix doesn't change the wording that was flagged. / review: Beat 3 fix leaves the script at 73 spoken words; it must stay within 75-101. Keep the replacement close to the original length. / review: Beat 4 fix leaves the script at 73 spoken words; it must stay within 75-101. Keep the replacement close to the original length. / review: Beat 5 fix changes length by more than 3 words, which breaks the timing. / review: Beat 5 fix leaves the script at 72 spoken words; it must stay within 75-101. Keep the replacement close to the original length. / review: Beat 6 fix changes length by more than 3 words, which breaks the timing. / review: Beat 6 fix leaves the script at 71 spoken words; it must stay within 75-101. Keep the replacement close to the original length. / Review flagged the opening hook: The question 'Can all this fit in one tote?' implies a result that cannot be proven without footage confirmation. Consider choosing a different lead hook. / craft: Beat 6 restates beat 1 in other words ("Search Everyday Canvas Tote to see if it fits your day."). Give it a new job: the next action, the payoff or the CTA.

### travel-mug

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- PASS Script timing and length
- PASS Opening beat = lead hook
- PASS Continuous shot coverage and matching durations
- PASS No repeated or paraphrased dialogue
- PASS Closing CTA is supported and clean
- PASS Every hook can be shown and paid off
- PASS Script is specific to this product
- PASS No unsupported product claims in the dialogue
- PASS Claims cite supported evidence with accurate labels
- PASS No 'verified' facts without a source page
- PASS No banned phrases anywhere
- Note: stages needing repair attempts: script x3, review x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / review: Beat 2 fix leaves the script at 65 spoken words; it must stay within 66-88. Keep the replacement close to the original length. / review: Beat 3 fix doesn't change the wording that was flagged. / review: Beat 4 fix doesn't change the wording that was flagged. / review: Beat 5 fix leaves the script at 65 spoken words; it must stay within 66-88. Keep the replacement close to the original length. / review: Beat 6 fix leaves the script at 65 spoken words; it must stay within 66-88. Keep the replacement close to the original length. / Review flagged the opening hook: Unsupported claim: 'Lock the lid and drive' implies a guaranteed leak-proof result during motion without footage proof. Consider choosing a different lead hook.

## Are the briefs genuinely different?

Word overlap (Jaccard) between products' concepts + hooks. Above 0.35 suggests a recycled template.

PASS: no pair above 0.35.
