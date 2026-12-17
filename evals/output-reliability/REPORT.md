# Brief engine eval report

Generated 2026-12-16T01:08:15.654Z · 6 products · model nvidia/nemotron-3.5-super-vl-120b-a12b
**73/79 checks passed.** Automated checks can't judge whether a script sounds like a person; read each brief aloud.


## Reliability and cost

Completion is reported on its own. A brief that did not finish counts as a failure in every quality check below.

| Product | Completed | Words (need range) | In range | JSON failure | Empty-reply failure | Unsupported claims | Repair calls | Time | Tokens in/out |
|---|---|---|---|---|---|---|---|---|---|
| headphones | yes | 52 (85-113) | NO | no | no | 0 | 4 | 78s | 28956/8485 |
| minimal | yes | 51 (57-75) | NO | no | no | 0 | 5 | 73s | 25595/7852 |
| saas | yes | 47 (57-75) | NO | no | no | 0 | 6 | 106s | 31832/8769 |
| serum | yes | 54 (75-101) | NO | no | no | 0 | 5 | 74s | 29195/8359 |
| tote | yes | 49 (75-101) | NO | no | no | 0 | 4 | 68s | 24770/7811 |
| travel-mug | yes | 43 (66-88) | NO | no | no | 0 | 5 | 85s | 30193/8766 |

**Completion rate: 6/6.** Words in range: 0/6. Unresolved JSON failures: 0. Empty-reply failures: 0. Briefs with unsupported claims: 0. Mean time 81s. Mean tokens 28424 in / 8340 out.

### Time per stage (seconds)

| Product | research | strategy | hooks | script | review |
|---|---|---|---|---|---|
| headphones | 6 | 5 | 4 | 40 | 22 |
| minimal | 6 | 5 | 6 | 33 | 23 |
| saas | 5 | 10 | 9 | 61 | 21 |
| serum | 6 | 8 | 6 | 35 | 20 |
| tote | 3 | 6 | 5 | 36 | 18 |
| travel-mug | 7 | 12 | 6 | 40 | 20 |

## Side by side

| Product | Concept | Lead hook | Words | Time | Tokens in/out |
|---|---|---|---|---|---|
| headphones | The creator films a split-screen or continuous side-by-side test in their noisy apartment: one side with ANC off, one side with ANC on, while talking to the camera about whether they can hear their roommate in the other room | "Does this block the noise?" | 52 | 78s | 28956/8485 |
| minimal | One continuous handheld shot of a creator chopping vegetables on the bamboo board in their kitchen, showing the board staying in place and then lifting it to show its thickness and edge | "Does this board slide while chopping?" | 51 | 73s | 25595/7852 |
| saas | A creator films themselves at their desk after a shoot, showing how they create and send an invoice in Tallyo in under a minute, then point out that automatic reminder emails handle the follow-up so they don't have to chase clients manually | "I send invoices in under a minute." | 47 | 106s | 31832/8769 |
| serum | A real-time texture and absorption check at the bathroom sink | "Does this serum absorb fast?" | 54 | 74s | 29195/8359 |
| tote | The creator packs their everyday essentials into the yellow canvas tote at home, walks to a campus building, and pulls items out one by one without stopping or unzipping anything. | "Can my books fit in this tote?" | 49 | 68s | 24770/7811 |
| travel-mug | One continuous take showing the mug being filled, locked, placed in a car cup holder, and driven with | "Watch this lid lock tight." | 43 | 85s | 30193/8766 |

## Automated checks

### headphones

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 52 spoken words; for 45s it must be 85-113 (aim for 99). Add at least 33 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 10/15, beat 3 9/20, beat 4 12/24, beat 5 8/20, beat 6 8/13.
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
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 52 spoken words; for 45s it must be 85-113 (aim for 99). Add at least 33 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 10/15, beat 3 9/20, beat 4 12/24, beat 5 8/20, beat 6 8/13. / review: Beat 2 fix doesn't change the wording that was flagged. / review: Beat 3 fix doesn't change the wording that was flagged. / review: Beat 4 fix doesn't change the wording that was flagged. / review: Beat 5 fix doesn't change the wording that was flagged. / review: Beat 6 fix leaves the script at 50 spoken words; it must stay within 85-113. Keep the replacement close to the original length. / Review flagged the opening hook: Scripted test result implies proven noise blocking without evidence Consider choosing a different lead hook.

### minimal

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 51 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 6 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 6/7, beat 2 11/13, beat 3 13/13, beat 4 13/20, beat 5 8/13.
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
- Note: stages needing repair attempts: research x2, script x3, review x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 51 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 6 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 6/7, beat 2 11/13, beat 3 13/13, beat 4 13/20, beat 5 8/13. / review: Beat 3 restates beat 2 in other words ("I chop through carrots and onions while the board sits on the countertop."). Give it a new job: the next action, the payoff or the CTA. / review: Beat 2 fix leaves the script at 49 spoken words; it must stay within 57-75. Keep the replacement close to the original length. / review: Beat 3 fix changes length by more than 3 words, which breaks the timing. / review: Beat 3 fix leaves the script at 46 spoken words; it must stay within 57-75. Keep the replacement close to the original length. / review: Beat 4 fix changes length by more than 3 words, which breaks the timing. / review: Beat 4 fix leaves the script at 47 spoken words; it must stay within 57-75. Keep the replacement close to the original length. / review: Beat 5 fix leaves the script at 50 spoken words; it must stay within 57-75. Keep the replacement close to the original length. / Review flagged the opening hook: The question implies a sliding test result that is not supported by any supplied fact. Consider choosing a different lead hook.

### saas

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 47 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 10 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 7/7, beat 2 9/11, beat 3 13/15, beat 4 11/20, beat 5 7/13.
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
- Note: stages needing repair attempts: strategy x2, hooks x2, script x3, review x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 47 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 10 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 7/7, beat 2 9/11, beat 3 13/15, beat 4 11/20, beat 5 7/13. / review: Beat 2 fix doesn't change the wording that was flagged. / review: Beat 3 fix doesn't change the wording that was flagged. / review: Beat 4 fix doesn't change the wording that was flagged. / review: Beat 5 fix leaves the script at 44 spoken words; it must stay within 57-75. Keep the replacement close to the original length. / Review flagged the opening hook: Unsupported outcome claim: 'in under a minute' is not a confirmed product fact. Consider choosing a different lead hook.

### serum

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 54 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 21 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 10/13, beat 3 16/18, beat 4 15/24, beat 5 8/26.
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
- Note: stages needing repair attempts: strategy x2, script x3, review x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 54 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 21 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 10/13, beat 3 16/18, beat 4 15/24, beat 5 8/26. / review: Review replaced the closing call to action with "I pat it in after cleansing, before moisturiser.". Keep one clear next step in the last beat. / review: Beat 5 restates beat 4 in other words ("I pat it in after cleansing, before moisturiser."). Give it a new job: the next action, the payoff or the CTA. / review: The closing beat ("I pat it in after cleansing, before moisturiser.") gives the viewer no next step. End on one plain action the viewer can take. / review: Use a real zero-based beat index and at most one fix per beat.

### tote

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 49 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 26 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 7/7, beat 2 9/13, beat 3 9/15, beat 4 8/20, beat 5 9/18, beat 6 7/15.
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
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 49 spoken words; for 40s it must be 75-101 (aim for 88). Add at least 26 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 7/7, beat 2 9/13, beat 3 9/15, beat 4 8/20, beat 5 9/18, beat 6 7/15. / review: Beat 2 fix leaves the script at 48 spoken words; it must stay within 75-101. Keep the replacement close to the original length. / review: Beat 3 fix doesn't change the wording that was flagged. / review: Beat 4 fix doesn't change the wording that was flagged. / review: Beat 5 fix doesn't change the wording that was flagged. / review: Beat 6 fix leaves the script at 48 spoken words; it must stay within 75-101. Keep the replacement close to the original length. / Review flagged the opening hook: Scripted test result ('Can my books fit?') implies a proven outcome without evidence. Consider choosing a different lead hook.

### travel-mug

- PASS All stages completed
- PASS 5 distinct hooks, short, no directions
- FAIL Script timing and length: Script has only 43 spoken words; for 35s it must be 66-88 (aim for 77). Add at least 23 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 7/11, beat 3 11/15, beat 4 8/20, beat 5 7/13, beat 6 5/11.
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
- Note: stages needing repair attempts: strategy x2, script x3, review x3
- Warnings: Web research is not enabled. This draft is built from the information supplied only. / script: Script has only 43 spoken words; for 35s it must be 66-88 (aim for 77). Add at least 23 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 5/7, beat 2 7/11, beat 3 11/15, beat 4 8/20, beat 5 7/13, beat 6 5/11. / review: Beat 4 fix leaves the script at 40 spoken words; it must stay within 66-88. Keep the replacement close to the original length. / review: Beat 6 says "link in bio", but no such destination, code or offer was supplied. Use a plain next step (for example "Search the product name") and flag the destination for the brand. / Review flagged the opening hook: Opening hook is an unsupported test result and a directive; needs human review. Consider choosing a different lead hook.

## Are the briefs genuinely different?

Word overlap (Jaccard) between products' concepts + hooks. Above 0.35 suggests a recycled template.

PASS: no pair above 0.35.
