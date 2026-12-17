# Brief engine eval report

Generated 2026-12-16T01:16:57.971Z · 6 products · model nvidia/nemotron-3.5-super-vl-120b-a12b
**73/79 checks passed.** Automated checks can't judge whether a script sounds like a person; read each brief aloud.


## Reliability and cost

Completion is reported on its own. A brief that did not finish counts as a failure in every quality check below.

| Product | Completed | Words (need range) | In range | JSON failure | Empty-reply failure | Unsupported claims | Repair calls | Time | Tokens in/out |
|---|---|---|---|---|---|---|---|---|---|
| headphones | yes | 47 (85-113) | NO | no | no | 0 | 5 | 86s | 28496/8178 |
| minimal | yes | 42 (57-75) | NO | no | no | 0 | 7 | 75s | 28953/7970 |
| saas | yes | 70 (57-75) | yes | no | no | 0 | 5 | 81s | 30044/8923 |
| serum | yes | 54 (75-101) | NO | no | no | 0 | 7 | 83s | 36576/9570 |
| tote | yes | 46 (75-101) | NO | no | no | 0 | 7 | 83s | 32355/8891 |
| travel-mug | yes | 52 (66-88) | NO | no | no | 0 | 5 | 75s | 29058/7808 |

**Completion rate: 6/6.** Words in range: 1/6. Unresolved JSON failures: 0. Empty-reply failures: 0. Briefs with unsupported claims: 0. Mean time 81s. Mean tokens 30914 in / 8557 out.

### Time per stage (seconds)

| Product | research | strategy | hooks | script | review |
|---|---|---|---|---|---|
| headphones | 7 | 10 | 4 | 39 | 17 |
| minimal | 5 | 3 | 4 | 29 | 18 |
| saas | 5 | 10 | 4 | 36 | 27 |
| serum | 6 | 7 | 6 | 31 | 26 |
| tote | 5 | 4 | 9 | 27 | 27 |
| travel-mug | 6 | 5 | 4 | 34 | 17 |

## Side by side

| Product | Concept | Lead hook | Words | Time | Tokens in/out |
|---|---|---|---|---|---|
| headphones | The creator sits at a kitchen table with a roommate running the blender and talking loudly nearby. They put on the Aero ANC headphones, toggle ANC on, and show how the room noise drops away. Then they switch to transparency mode to hear a roommate call their name without taking the headphones off. | "Can headphones block loud roommates?" | 47 | 86s | 28496/8178 |
| minimal | home cook tests whether a bamboo cutting board slides on a countertop while chopping vegetables | "Does this board stay put?" | 42 | 75s | 28953/7970 |
| saas | A creator films themselves at their actual kitchen table with a laptop open, showing a messy spreadsheet of client names on one side and Tallyo on the other. They enter one client once, save the details, generate and send an invoice with card payment through Stripe, and toggle on automatic payment reminder emails. On-screen text shows the free plan covers up to three clients. | "Send an invoice in two taps" | 70 | 81s | 30044/8923 |
| serum | A creator applies one drop of the serum to clean skin and rubs it in to show the water-gel texture absorbing without residue before moisturiser | "Watch this serum sink in." | 54 | 83s | 36576/9570 |
| tote | Packing a yellow canvas tote with everyday essentials and showing how easily items can be accessed from the open top | "Watch what fits in this tote." | 46 | 83s | 32355/8891 |
| travel-mug | A commuter fills the mug at home, locks the flip lid, places it in the car cup holder, and drives while the camera stays inside the car to show the mug remaining sealed and upright | "Lock the lid and go." | 52 | 75s | 29058/7808 |

## Automated checks

### headphones

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 47 spoken words; for 45s it must be 85-113 (aim for 99). Add at least 38 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 5/13, beat 3 12/18, beat 4 7/26, beat 5 10/18, beat 6 8/18.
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
- Note: stages needing repair attempts: strategy x2, script x3, polish x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 47 spoken words; for 45s it must be 85-113 (aim for 99). Add at least 38 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 5/13, beat 3 12/18, beat 4 7/26, beat 5 10/18, beat 6 8/18. / polish: Return only beats 1 and up, using real zero-based indexes. Beat 0 is the hook and must not change. / polish: the rewrite was not better than the original script, so the original lines were kept. / Review flagged the opening hook: Unsupported claim that headphones can block loud roommates. Consider choosing a different lead hook. / after review: Script has only 47 spoken words; for 45s it must be 85-113 (aim for 99). Add at least 38 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 5/13, beat 3 12/18, beat 4 7/26, beat 5 10/18, beat 6 8/18.

### minimal

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 42 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 15 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 9/11, beat 3 12/13, beat 4 8/22, beat 5 8/13.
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
- Note: stages needing repair attempts: research x2, script x3, polish x3, review x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 42 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 15 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 9/11, beat 3 12/13, beat 4 8/22, beat 5 8/13. / polish: Return only beats 1 and up, using real zero-based indexes. Beat 0 is the hook and must not change. / polish: the rewrite was not better than the original script, so the original lines were kept. / review: Beat 2 fix leaves the script at 39 spoken words; it must stay within 57-75. Keep the replacement close to the original length. / review: Beat 3 fix leaves the script at 40 spoken words; it must stay within 57-75. Keep the replacement close to the original length. / review: Beat 4 fix leaves the script at 41 spoken words; it must stay within 57-75. Keep the replacement close to the original length. / review: Beat 5 fix leaves the script at 39 spoken words; it must stay within 57-75. Keep the replacement close to the original length. / Review flagged the opening hook: The line 'Does this board stay put?' implies a stability claim that is not supported by supplied facts. Consider choosing a different lead hook.

### saas

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- PASS Script timing and length
- PASS Opening beat = lead hook
- PASS Continuous shot coverage and matching durations
- PASS No repeated or paraphrased dialogue
- PASS Closing CTA is supported and clean
- FAIL Every hook can be shown and paid off: Hook 3's first frame shows no action the creator can perform ("Split screen: messy spreadsheet on left, Tallyo client list on right."). Describe what the hands or body do.
- PASS Script is specific to this product
- PASS No unsupported product claims in the dialogue
- PASS Claims cite supported evidence with accurate labels
- PASS No 'verified' facts without a source page
- PASS No banned phrases anywhere
- Note: stages needing repair attempts: strategy x2, script x3, review x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Beat 1 "says" must be exactly the chosen hook: "Send an invoice in two taps". / script: Hook 3's first frame shows no action the creator can perform ("Split screen: messy spreadsheet on left, Tallyo client list on right."). Describe what the hands or body do. / review: Beat 2 fix changes length by more than 3 words, which breaks the timing. / review: Beat 3 fix changes length by more than 3 words, which breaks the timing. / review: Beat 4 fix changes length by more than 3 words, which breaks the timing. / Review flagged the opening hook: Unsupported claim 'two taps' and 'Send' button may not match the web app interface. Consider choosing a different lead hook. / craft: Hook 3's first frame shows no action the creator can perform ("Split screen: messy spreadsheet on left, Tallyo client list on right."). Describe what the hands or body do.

### serum

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 54 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 21 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 11/15, beat 3 10/15, beat 4 11/22, beat 5 17/29.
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
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 54 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 21 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 11/15, beat 3 10/15, beat 4 11/22, beat 5 17/29. / polish: Script has only 58 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 17 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 12/15, beat 3 10/15, beat 4 14/22, beat 5 17/29. / polish: Beat 2 says "always", which no supplied fact supports. Say what the creator does or sees instead, or ask a question. / polish: Beat 3 (10-17s) has 10 words. Write 12-19 words for it. / polish: Beat 4 (17-27s) has 14 words. Write 18-28 words for it. / polish: Beat 5 (27-40s) has 17 words. Write 23-36 words for it. / polish: the rewrite was not better than the original script, so the original lines were kept. / review: Beat 5 fix changes length by more than 3 words, which breaks the timing. / review: Beat 5 fix leaves the script at 50 spoken words; it must stay within 75-101. Keep the replacement close to the original length. / Review flagged the opening hook: Claiming the serum sinks in is an unsupported result; 'disappears into skin' implies absorption without proof. Consider choosing a different lead hook.

### tote

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 46 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 29 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 6/7, beat 2 11/13, beat 3 12/18, beat 4 9/29, beat 5 8/22.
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
- Note: stages needing repair attempts: hooks x2, script x3, polish x3, review x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 43 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 32 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 6/7, beat 2 8/13, beat 3 12/18, beat 4 9/29, beat 5 8/22. / polish: Script has only 46 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 29 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 6/7, beat 2 11/13, beat 3 12/18, beat 4 9/29, beat 5 8/22. / polish: Beat 3 (9-17s) has 12 words. Write 14-22 words for it. / polish: Beat 4 (17-30s) has 9 words. Write 23-36 words for it. / polish: Beat 5 (30-40s) has 8 words. Write 18-28 words for it. / review: Beat 2 fix leaves the script at 44 spoken words; it must stay within 75-101. Keep the replacement close to the original length. / review: Beat 5 fix leaves the script at 44 spoken words; it must stay within 75-101. Keep the replacement close to the original length. / Review flagged the opening hook: Scripted test result implies the items fit without footage proof. Consider choosing a different lead hook.

### travel-mug

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 52 spoken words; for 35s it must be 66-88 (aim for 77). Add at least 14 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 8/11, beat 3 11/13, beat 4 9/18, beat 5 11/15, beat 6 8/13.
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
- Note: stages needing repair attempts: script x3, polish x3, review x2
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 46 spoken words; for 35s it must be 66-88 (aim for 77). Add at least 20 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 8/11, beat 3 11/13, beat 4 9/18, beat 5 8/15, beat 6 5/13. / polish: Script has only 52 spoken words; for 35s it must be 66-88 (aim for 77). Add at least 14 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 8/11, beat 3 11/13, beat 4 9/18, beat 5 11/15, beat 6 8/13. / polish: Beat 2 (3-8s) has 8 words. Write 9-14 words for it. / polish: Beat 4 (14-22s) has 9 words. Write 14-22 words for it. / polish: Beat 5 (22-29s) has 11 words. Write 12-19 words for it. / polish: Beat 6 (29-35s) has 8 words. Write 11-17 words for it. / Review flagged the opening hook: Unsupported destination in CTA Consider choosing a different lead hook.

## Are the briefs genuinely different?

Word overlap (Jaccard) between products' concepts + hooks. Above 0.35 suggests a recycled template.

PASS: no pair above 0.35.
