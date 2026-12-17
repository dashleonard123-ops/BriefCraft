# Brief engine eval report

Generated 2026-12-16T01:21:18.765Z · 6 products · model nvidia/nemotron-3.5-super-vl-120b-a12b
**71/79 checks passed.** Automated checks can't judge whether a script sounds like a person; read each brief aloud.


## Reliability and cost

Completion is reported on its own. A brief that did not finish counts as a failure in every quality check below.

| Product | Completed | Words (need range) | In range | JSON failure | Empty-reply failure | Unsupported claims | Repair calls | Time | Tokens in/out |
|---|---|---|---|---|---|---|---|---|---|
| headphones | yes | 72 (85-113) | NO | no | no | 0 | 6 | 90s | 35841/9690 |
| minimal | yes | 49 (57-75) | NO | no | no | 0 | 7 | 92s | 28936/7684 |
| saas | yes | 54 (57-75) | NO | no | no | 1 | 7 | 88s | 35141/9024 |
| serum | yes | 63 (75-101) | NO | no | no | 0 | 7 | 98s | 37094/10342 |
| tote | yes | 68 (75-101) | NO | no | no | 1 | 6 | 86s | 30844/8962 |
| travel-mug | yes | 51 (66-88) | NO | no | no | 0 | 6 | 74s | 32232/8231 |

**Completion rate: 6/6.** Words in range: 0/6. Unresolved JSON failures: 0. Empty-reply failures: 0. Briefs with unsupported claims: 2. Mean time 88s. Mean tokens 33348 in / 8989 out.

### Time per stage (seconds)

| Product | research | strategy | hooks | script | review |
|---|---|---|---|---|---|
| headphones | 6 | 7 | 5 | 44 | 24 |
| minimal | 5 | 11 | 16 | 36 | 18 |
| saas | 7 | 8 | 10 | 36 | 21 |
| serum | 5 | 8 | 6 | 43 | 24 |
| tote | 6 | 5 | 5 | 39 | 22 |
| travel-mug | 6 | 4 | 5 | 32 | 20 |

## Side by side

| Product | Concept | Lead hook | Words | Time | Tokens in/out |
|---|---|---|---|---|---|
| headphones | A creator films their real morning commute, toggling ANC on and off on the platform to show the difference, then shows the headphones folded into the hard case before boarding. | "Loud train. Quiet headphones." | 72 | 90s | 35841/9690 |
| minimal | A creator chops vegetables on the bamboo board on a kitchen counter to show whether it stays in place or slides around during normal use | "Does this board stay put?" | 49 | 92s | 28936/7684 |
| saas | A creator invoices a real client in under 30 seconds using saved details and automatic reminders | "Send an invoice in ten seconds." | 54 | 88s | 35141/9024 |
| serum | The creator applies Lumen Daily Hydrating Serum to the back of one hand and compares the texture and absorption speed against their usual serum on the other hand, focusing on the water-gel feel and lack of scent. | "Does this serum absorb fast?" | 63 | 98s | 37094/10342 |
| tote | A student packs their tote and shows how fast they can grab items from the open top compared to fumbling with a zipper. | "Grab everything fast." | 68 | 86s | 30844/8962 |
| travel-mug | Fill the mug at home, seal it, and show it staying hot through a real commute | "Can coffee stay hot in this?" | 51 | 74s | 32232/8231 |

## Automated checks

### headphones

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 72 spoken words; for 45s it must be 85-113 (aim for 99). Add at least 13 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 4/7, beat 2 11/11, beat 3 12/13, beat 4 14/20, beat 5 12/20, beat 6 11/20, beat 7 8/9.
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
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 58 spoken words; for 45s it must be 85-113 (aim for 99). Add at least 27 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 4/7, beat 2 8/11, beat 3 9/13, beat 4 12/20, beat 5 11/20, beat 6 6/20, beat 7 8/9. / polish: Script has only 72 spoken words; for 45s it must be 85-113 (aim for 99). Add at least 13 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 4/7, beat 2 11/11, beat 3 12/13, beat 4 14/20, beat 5 12/20, beat 6 11/20, beat 7 8/9. / polish: Beat 4 (14-23s) has 14 words. Write 16-25 words for it. / polish: Beat 5 (23-32s) has 12 words. Write 16-25 words for it. / polish: Beat 6 (32-41s) has 11 words. Write 16-25 words for it. / review: Beat 3 fix leaves the script at 71 spoken words; it must stay within 85-113. Keep the replacement close to the original length. / review: Beat 5 fix doesn't change the wording that was flagged. / review: Beat 5 fix leaves the script at 71 spoken words; it must stay within 85-113. Keep the replacement close to the original length. / review: Use a real zero-based beat index and at most one fix per beat. / Review flagged the opening hook: Unsupported comparative claim 'Quiet headphones' implies a guaranteed noise-blocking result that cannot be proven on camera. Consider choosing a different lead hook.

### minimal

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 49 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 8 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 11/11, beat 3 12/15, beat 4 12/20, beat 5 9/13.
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
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 44 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 13 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 11/11, beat 3 12/15, beat 4 9/20, beat 5 7/13. / polish: Script has only 47 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 10 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 11/11, beat 3 12/15, beat 4 12/20, beat 5 7/13. / polish: Beat 4 (15-24s) has 12 words. Write 16-25 words for it. / polish: Beat 5 (24-30s) has 7 words. Write 11-17 words for it. / after review: Script has only 49 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 8 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 11/11, beat 3 12/15, beat 4 12/20, beat 5 9/13.

### saas

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 54 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 3 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 6/7, beat 2 12/11, beat 3 15/15, beat 4 13/20, beat 5 8/13.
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
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Beat 1 "says" must be exactly the chosen hook: "Send an invoice in ten seconds.". / script: Script has only 56 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 1 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 8/7, beat 2 12/11, beat 3 15/15, beat 4 13/20, beat 5 8/13. / polish: Return a line for every beat from 2 to 5, numbered from 1. Beat 1 is the hook and must not change. / polish: the rewrite was not better than the original script, so the original lines were kept. / review: Beat 2 fix leaves the script at 51 spoken words; it must stay within 57-75. Keep the replacement close to the original length. / Review flagged the opening hook: Claiming 'Send an invoice in ten seconds' is an unsupported speed claim. Consider choosing a different lead hook. / craft: Beat 1 says "10 seconds", which no supplied fact supports. Say what the creator does or sees instead, or ask a question.

### serum

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 63 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 12 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 12/13, beat 3 10/13, beat 4 16/22, beat 5 11/15, beat 6 9/18.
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
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 59 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 16 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 12/13, beat 3 10/13, beat 4 12/22, beat 5 11/15, beat 6 9/18. / polish: Script has only 63 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 12 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 12/13, beat 3 10/13, beat 4 16/22, beat 5 11/15, beat 6 9/18. / polish: Beat 3 (9-15s) has 10 words. Write 11-17 words for it. / polish: Beat 4 (15-25s) has 16 words. Write 18-28 words for it. / polish: Beat 5 (25-32s) has 11 words. Write 12-19 words for it. / polish: Beat 6 (32-40s) has 9 words. Write 14-22 words for it. / review: Beat 2 fix leaves the script at 60 spoken words; it must stay within 75-101. Keep the replacement close to the original length. / review: Use a real zero-based beat index and at most one fix per beat. / Review flagged the opening hook: The question 'Does this serum absorb fast?' implies a result that the footage cannot prove within the beat. Consider choosing a different lead hook.

### tote

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 68 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 7 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 3/7, beat 2 9/11, beat 3 12/13, beat 4 18/22, beat 5 16/20, beat 6 10/15.
- PASS Opening beat = lead hook
- PASS Continuous shot coverage and matching durations
- PASS No repeated or paraphrased dialogue
- PASS Closing CTA is supported and clean
- PASS Every hook can be shown and paid off
- PASS Script is specific to this product
- FAIL No unsupported product claims in the dialogue: Beat 1 says "everything", which no supplied fact supports. Say what the creator does or sees instead, or ask a question.
- PASS Claims cite supported evidence with accurate labels
- PASS No 'verified' facts without a source page
- PASS No banned phrases anywhere
- Note: stages needing repair attempts: script x3, polish x3, review x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 53 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 22 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 3/7, beat 2 9/11, beat 3 12/13, beat 4 12/22, beat 5 10/20, beat 6 7/15. / script: Beat 1 says "everything", which no supplied fact supports. Say what the creator does or sees instead, or ask a question. / polish: Return a line for every beat from 2 to 6, numbered from 1. Beat 1 is the hook and must not change. / review: Beat 2 fix changes length by more than 3 words, which breaks the timing. / review: Beat 2 fix leaves the script at 64 spoken words; it must stay within 75-101. Keep the replacement close to the original length. / review: Beat 4 fix changes length by more than 3 words, which breaks the timing. / review: Beat 4 fix leaves the script at 63 spoken words; it must stay within 75-101. Keep the replacement close to the original length. / review: Beat 6 fix leaves the script at 66 spoken words; it must stay within 75-101. Keep the replacement close to the original length. / Review flagged the opening hook: Unsupported claim that the bag allows grabbing everything fast. Consider choosing a different lead hook. / craft: Beat 1 says "everything", which no supplied fact supports. Say what the creator does or sees instead, or ask a question.

### travel-mug

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 51 spoken words; for 35s it must be 66-88 (aim for 77). Add at least 15 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 6/7, beat 2 9/11, beat 3 11/13, beat 4 14/22, beat 5 11/24.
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
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 47 spoken words; for 35s it must be 66-88 (aim for 77). Add at least 19 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 6/7, beat 2 9/11, beat 3 11/13, beat 4 10/22, beat 5 11/24. / script: Beat 4 says "no leaks", which no supplied fact supports. Say what the creator does or sees instead, or ask a question. / polish: Script has only 51 spoken words; for 35s it must be 66-88 (aim for 77). Add at least 15 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 6/7, beat 2 9/11, beat 3 11/13, beat 4 14/22, beat 5 11/24. / polish: Beat 4 (14-24s) has 14 words. Write 18-28 words for it. / polish: Beat 5 (24-35s) has 11 words. Write 19-30 words for it. / review: Beat 4 fix changes length by more than 3 words, which breaks the timing. / review: Beat 4 fix leaves the script at 46 spoken words; it must stay within 66-88. Keep the replacement close to the original length. / review: Beat 5 fix changes length by more than 3 words, which breaks the timing. / review: Beat 5 fix leaves the script at 46 spoken words; it must stay within 66-88. Keep the replacement close to the original length. / Review flagged the opening hook: Steam rising when opened is presented as proof of heat retention without a time reference or measurement. Consider choosing a different lead hook.

## Are the briefs genuinely different?

Word overlap (Jaccard) between products' concepts + hooks. Above 0.35 suggests a recycled template.

PASS: no pair above 0.35.
