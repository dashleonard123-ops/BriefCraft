# Brief engine eval report

Generated 2026-12-16T01:24:51.833Z · 6 products · model nvidia/nemotron-3.5-super-vl-120b-a12b
**64/79 checks passed.** Automated checks can't judge whether a script sounds like a person; read each brief aloud.


## Reliability and cost

Completion is reported on its own. A brief that did not finish counts as a failure in every quality check below.

| Product | Completed | Words (need range) | In range | JSON failure | Empty-reply failure | Unsupported claims | Repair calls | Time | Tokens in/out |
|---|---|---|---|---|---|---|---|---|---|
| headphones | NO | - | NO | no | no | - | 2 | 24s | 7949/2508 |
| minimal | yes | 45 (57-75) | NO | no | no | 0 | 8 | 81s | 30879/8410 |
| saas | yes | 55 (57-75) | NO | no | no | 1 | 7 | 89s | 35309/9500 |
| serum | yes | 77 (75-101) | yes | no | no | 0 | 6 | 91s | 33964/9464 |
| tote | yes | 73 (75-101) | NO | no | no | 0 | 7 | 85s | 33256/9079 |
| travel-mug | yes | 70 (66-88) | yes | no | no | 0 | 5 | 85s | 30476/8624 |

**Completion rate: 5/6.** Words in range: 2/6. Unresolved JSON failures: 0. Empty-reply failures: 0. Briefs with unsupported claims: 2. Mean time 76s. Mean tokens 28639 in / 7931 out.

### Time per stage (seconds)

| Product | research | strategy | hooks | script | review |
|---|---|---|---|---|---|
| headphones | 6 | 18 | - | - | - |
| minimal | 5 | 11 | 4 | 37 | 18 |
| saas | 7 | 8 | 6 | 34 | 19 |
| serum | 5 | 5 | 6 | 41 | 25 |
| tote | 5 | 8 | 6 | 34 | 23 |
| travel-mug | 7 | 5 | 12 | 40 | 21 |

## Side by side

| Product | Concept | Lead hook | Words | Time | Tokens in/out |
|---|---|---|---|---|---|
| headphones | - | - | - | 24s | 7949/2508 |
| minimal | A creator places the bamboo cutting board on a standard kitchen countertop, presses down on the corners to show it does not shift, then chops carrots continuously while the board stays in place | "Does this board stay put?" | 45 | 81s | 30879/8410 |
| saas | A creator films themselves at their desk, opens Tallyo on a laptop, selects a saved client, creates a recurring invoice, enables automatic payment reminders, and shows the card payment option through Stripe | "Send this invoice in ten seconds." | 55 | 89s | 35309/9500 |
| serum | A real-time texture and absorption demo: the creator applies one dropper of Lumen Daily Hydrating Serum to clean skin, rubs it in, and immediately layers moisturizer over it to show there is no pilling, stickiness, or wait time. | "Does this serum absorb fast?" | 77 | 91s | 33964/9464 |
| tote | A student packs their daily essentials into the yellow canvas tote to show exactly what fits inside | "Will my books fit in this tote?" | 73 | 85s | 33256/9079 |
| travel-mug | A commuter pours coffee at home, locks the flip lid, shakes the mug upside down over a sink to prove it is leak-proof, then places it in a car cup holder for the drive | "Does this lid lock shut?" | 70 | 85s | 30476/8624 |

## Automated checks

### headphones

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
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / Generation stopped early: strategy could not produce a valid result: strategy.test_variation is missing. Add it to the object with a real, non-empty value and keep every other field. Completed sections are kept; retry to finish the rest.

### minimal

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 45 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 12 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 9/9, beat 3 11/15, beat 4 12/22, beat 5 8/13.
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
- Note: stages needing repair attempts: research x2, strategy x2, script x3, polish x3, review x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 38 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 19 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 8/9, beat 3 8/15, beat 4 10/22, beat 5 7/13. / polish: Script has only 45 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 12 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 9/9, beat 3 11/15, beat 4 12/22, beat 5 8/13. / polish: Beat 3 (7-14s) has 11 words. Write 15-18 words for it. / polish: Beat 4 (14-24s) has 12 words. Write 21-26 words for it. / polish: Beat 5 (24-30s) has 8 words. Write 13-16 words for it. / review: Beat 2 fix leaves the script at 42 spoken words; it must stay within 57-75. Keep the replacement close to the original length. / review: Beat 4 fix leaves the script at 43 spoken words; it must stay within 57-75. Keep the replacement close to the original length. / Review flagged the opening hook: Scripted test result ('it does not shift') presented as fact without proof. Consider choosing a different lead hook.

### saas

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 55 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 2 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 6/7, beat 2 9/9, beat 3 13/11, beat 4 12/15, beat 5 8/11, beat 6 7/13.
- PASS Opening beat = lead hook
- PASS Continuous shot coverage and matching durations
- PASS No repeated or paraphrased dialogue
- PASS Closing CTA is supported and clean
- PASS Every hook can be shown and paid off
- PASS Script is specific to this product
- FAIL No unsupported product claims in the dialogue: Beat 1 says "10 seconds", which no supplied fact supports. Say what the creator does or sees instead, or ask a question.
- PASS Claims cite supported evidence with accurate labels
- PASS No 'verified' facts without a source page
- PASS No banned phrases anywhere
- Note: stages needing repair attempts: strategy x2, script x3, polish x3, review x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Beat 1 "says" must be exactly the chosen hook: "Send this invoice in ten seconds.". / script: Script has only 51 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 6 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 9/9, beat 3 13/11, beat 4 11/15, beat 5 7/11, beat 6 6/13. / polish: Return a line for every beat from 2 to 6, numbered from 1. Beat 1 is the hook and must not change. / review: Beat 5 fix leaves the script at 54 spoken words; it must stay within 57-75. Keep the replacement close to the original length. / Review flagged the opening hook: Unsupported time claim 'ten seconds'. Consider choosing a different lead hook. / craft: Beat 1 says "10 seconds", which no supplied fact supports. Say what the creator does or sees instead, or ask a question.

### serum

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
- Note: stages needing repair attempts: script x3, polish x3, review x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 62 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 13 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 17/13, beat 3 9/18, beat 4 18/22, beat 5 13/29. / polish: Beat 5 (27-40s) has 18 words. Write 27-34 words for it. / review: Beat 5 fix changes length by more than 3 words, which breaks the timing. / review: Beat 5 says "Link in bio", but no such destination, code or offer was supplied. Use a plain next step (for example "Search the product name") and flag the destination for the brand. / review: Beat 5 fix leaves the script at 68 spoken words; it must stay within 75-101. Keep the replacement close to the original length. / Review flagged the opening hook: The question 'Does this serum absorb fast?' invites an unsupported result claim; the shot shows a test but cannot guarantee an outcome. Consider choosing a different lead hook.

### tote

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 73 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 2 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 7/7, beat 2 13/13, beat 3 12/13, beat 4 15/20, beat 5 14/15, beat 6 12/20.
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
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 64 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 11 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 7/7, beat 2 12/13, beat 3 12/13, beat 4 13/20, beat 5 9/15, beat 6 11/20. / polish: Script has only 73 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 2 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 7/7, beat 2 13/13, beat 3 12/13, beat 4 15/20, beat 5 14/15, beat 6 12/20. / polish: Beat 3 (9-15s) has 12 words. Write 13-16 words for it. / polish: Beat 4 (15-24s) has 15 words. Write 19-24 words for it. / polish: Beat 5 (24-31s) has 14 words. Write 15-18 words for it. / polish: Beat 6 (31-40s) has 12 words. Write 19-24 words for it. / review: Beat 2 fix leaves the script at 70 spoken words; it must stay within 75-101. Keep the replacement close to the original length. / review: Beat 6 fix leaves the script at 72 spoken words; it must stay within 75-101. Keep the replacement close to the original length. / Review flagged the opening hook: The question 'Will my books fit?' references books, but the only items shown are a laptop, notebook, and water bottle. This invents a test item not in the source. Consider choosing a different lead hook.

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
- Note: stages needing repair attempts: hooks x2, script x3, review x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / review: Beat 4 fix changes length by more than 3 words, which breaks the timing. / review: Beat 4 fix leaves the script at 64 spoken words; it must stay within 66-88. Keep the replacement close to the original length. / review: Beat 5 fix changes length by more than 3 words, which breaks the timing. / review: Beat 5 fix leaves the script at 65 spoken words; it must stay within 66-88. Keep the replacement close to the original length. / Review flagged the opening hook: Scripted test result 'No drips' is presented as proof without footage evidence. Consider choosing a different lead hook.

## Are the briefs genuinely different?

Word overlap (Jaccard) between products' concepts + hooks. Above 0.35 suggests a recycled template.

PASS: no pair above 0.35.
