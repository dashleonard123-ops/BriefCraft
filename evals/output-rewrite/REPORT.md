# Fresh-product run (thinking off)

Wall time for the three in parallel: 110s.

## book-light

Input: `{"product_name":"ClipLight Book Light","product_info":"Clip-on LED reading light. USB rechargeable.","duration_s":30}`

- Completed: yes; spoken words 64 (need 57-75): in range
- Time 76s; tokens in/out 35993/9099
- Stages: research 2s/1x, strategy 3s/1x, hooks 13s/2x, script 37s/3x, polish 8s/4x, review 14s/2x
- Checks passed: 16/16; failed: none
- **Creator-ready: YES**

Hooks (ranked):
1. Can I read without waking him up?
2. Will it stay clipped to my book?
3. Book light or room light?
4. Will the book light clip hold?
5. Can it light one page?

Script:

- **0-3s** Can I read without waking him up?
- **3-8s** Clip it onto the paperback cover and turn it on.
- **8-14s** Turn the page and watch the light stay clipped to the book cover.
- **14-20s** Hold the book at a reading angle and check the page is lit.
- **20-26s** It's USB rechargeable, so open the port and plug in a charging cable.
- **26-30s** Search ClipLight Book Light and have a look.

Warnings: review note on the opening hook (honest question or test, so not a blocker): The phrase "waking him up" invents a personal history and a specific person for the creator.

## slow-feeder

Input: `{"product_name":"PawPal Slow Feeder Bowl","product_info":"Slow feeder dog bowl with a raised maze pattern. Dishwasher safe.","duration_s":30}`

- Completed: yes; spoken words 54 (need 57-75): OUT OF RANGE
- Time 88s; tokens in/out 53043/9754
- Stages: research 7s/1x, strategy 5s/1x, hooks 11s/2x, script 26s/3x, polish 9s/5x, review 23s/3x, repair 6s/4x
- Checks passed: 14/16; failed: Script timing and length (Script has only 54 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 3 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 7/7, beat 2 8/9, beat 3 10/11, beat 4 13/22, beat 5 16/18.); Creator-ready: nothing unsupported or unresolved (The script has 54 words; 30s needs 57-75. The product information supports about 25s of honest dialogue, so a 25s video is recommended instead of adding filler.)
- **Creator-ready: NO**
- Blockers:
  - The script has 54 words; 30s needs 57-75. The product information supports about 25s of honest dialogue, so a 25s video is recommended instead of adding filler.

Hooks (ranked):
1. Will this maze bowl slow him down?
2. PawPal bowl vs a plain bowl.
3. Does this bowl stop fast eating?
4. Can a maze bowl stop the gulping?
5. Will he eat slower from this bowl?

Script:

- **0-3s** Will this maze bowl slow him down?
- **3-7s** He usually gulps his kibble in seconds flat.
- **7-12s** Same amount of kibble goes right into the raised maze.
- **12-22s** Watch how he has to work around each ridge to get every piece.
- **22-30s** It's dishwasher safe too. Search PawPal Slow Feeder Bowl and have a look at the size.

Warnings: polish: Script has only 50 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 7 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 7/7, beat 2 9/9, beat 3 10/11, beat 4 12/22, beat 5 12/18. | polish: Line 2 ("He gulps his kibble in seconds flat every time.") has a made-up personal experience ("every time") that the customer never supplied. Say what the creator does on camera instead, or ask a question. | polish: Beat 4 (12-22s) has 12 words. Write 21-26 words for it. | polish: Beat 5 (22-30s) has 12 words. Write 17-21 words for it. | polish: the rewrite was not better than the original script, so the original lines were kept. | repair: Script has only 54 spoken words; for 30s it must be 57-75 (aim for 66). Add at least 3 words by giving the thinnest beats a concrete on-camera action or a fact from the supplied details. Do not repeat a line or add filler. Words per beat now vs about: beat 1 7/7, beat 2 8/9, beat 3 10/11, beat 4 13/22, beat 5 16/18. | repair: Beat 4 (12-22s) has 13 words. Write 21-26 words for it. | repair: Beat 5 (22-30s) has 16 words. Write 17-21 words for it. | repair: flagged lines were rewritten and re-checked against the full script. | review note on the opening hook (honest question or test, so not a blocker): The line 'Will this maze bowl slow him down?' implies a result that is not supported by supplied facts.

## hot-sauce

Input: `{"product_name":"Spiceberry Hot Sauce","product_info":"Small-batch habanero hot sauce in a 150ml bottle.","duration_s":30}`

- Completed: yes; spoken words 57 (need 57-75): in range
- Time 110s; tokens in/out 36406/9301
- Stages: research 8s/1x, strategy 5s/1x, hooks 12s/2x, script 56s/2x, review 19s/3x, repair 10s/4x
- Checks passed: 15/16; failed: Creator-ready: nothing unsupported or unresolved (Beat 4 needs a person: "The phrase 'without splashing' states a result that is not supported by supplied facts." The suggested rewrite was not used (Beat 4 fix has 7 words; a 6s beat carries 11-18. Beat 4 fix leaves the script at 52 spoken words; it must stay within 57-75. Keep the replacement close to the original length.))
- **Creator-ready: NO**
- Blockers:
  - Beat 4 needs a person: "The phrase 'without splashing' states a result that is not supported by supplied facts." The suggested rewrite was not used (Beat 4 fix has 7 words; a 6s beat carries 11-18. Beat 4 fix leaves the script at 52 spoken words; it must stay within 57-75. Keep the replacement close to the original length.)

Hooks (ranked):
1. Does this bottle pour clean?
2. Is this bottle easy to drizzle?
3. Does Spiceberry pour on both?
4. How much sauce comes out?
5. What does small-batch pour like?

Script:

- **0-3s** Does this bottle pour clean?
- **3-9s** Finishing tacos and they need more heat. This is small-batch habanero sauce in a 150 millilitre bottle.
- **9-15s** Let's see if the stream stays controlled while I hold the plate.
- **15-21s** It comes out in a steady line without splashing on the plate.
- **21-30s** Search Spiceberry Hot Sauce and have a look at the size.

Warnings: repair: Beat 4 (15-21s) has 10 words. Write 13-16 words for it. | repair: the rewrite was no better, so the earlier lines were kept and flagged. | review note on the opening hook (honest question or test, so not a blocker): The phrase 'pour clean' implies a specific result (no drips/mess) that is not supported by supplied facts.
