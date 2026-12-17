# Script thinking: off vs on

Same inputs, one run per mode, every other stage in direct-answer mode. Real generated output, not summaries.

## fold-bottle

Input: {"product_name":"FlatSip Collapsible Water Bottle","product_info":"Collapsible silicone water bottle. Folds flat. 600ml.","duration_s":30}

| | thinking OFF | thinking ON |
|---|---|---|
| Completed | yes | yes |
| Spoken words (need) | 59 (57-75) in range | 66 (57-75) in range |
| Total time | 74s | 112s |
| Script stage time | 34s (3 attempts) | 79s (1 attempts) |
| Polish stage | 5 attempts, 12s | not needed |
| Tokens in / out / reasoning | 32712 / 7761 / 0 | 17505 / 13341 / 7679 |
| Provider recoveries | none | none |
| Creator-ready | NO | NO |
| Checks passed | 16/16 | 16/16 |
| Failed checks | none | none |
| Blockers | The opening hook was flagged: Unsupported destination in CTA | Beat 6 needs a person: "The CTA 'Search FlatSip Collapsible Water Bottle to see if it fits your bag' names a search destination not supplied by the customer." The suggested rewrite was not used (Beat 6 fix changes length by more than 3 words, which breaks the timing.) / The opening hook was flagged: The line 'Will this flat bottle fit my bag?' is an honest question and acceptable, but the accompanying shot attempts to slide the bottle into a side pocket without proof it will fit, which risks implying a guaranteed result. |

### Hooks (ranked strongest first)

| # | thinking OFF | thinking ON |
|---|---|---|
| 1 | Will this bottle fit in my bag? | Will this flat bottle fit my bag? |
| 2 | Can it fold flat enough? | Can it fold flat in a pocket? |
| 3 | Rigid bottle or flat bottle? | Full bottle vs folded bottle |
| 4 | Does it actually stay flat? | Does 600ml fit my day? |
| 5 | Can 600ml fold this flat? | How flat does it go? |

### Script, beat by beat

| Beat | thinking OFF | thinking ON |
|---|---|---|
| 1 | **0-3s** (7w) Will this bottle fit in my bag? | **0-3s** (7w) Will this flat bottle fit my bag? |
| 2 | **3-9s** (15w) This empty bottle already takes up half the pocket. I pull it out to show. | **3-10s** (16w) I'm walking out the door, and my bag is already packed tight with keys and wallet. |
| 3 | **9-15s** (13w) This one collapses flat and still holds 600 milliliters. I press it down. | **10-14s** (10w) This FlatSip holds six hundred milliliters, and it folds flat. |
| 4 | **15-24s** (16w) Watch it slide into the same pocket. It fits beside my keys and wallet without bulging. | **14-19s** (11w) I drink the water, then squeeze the silicone flat by hand. |
| 5 | **24-30s** (8w) Search FlatSip Collapsible Water Bottle to see more. | **19-24s** (10w) Let's see if it stays flat inside my coat pocket. |
| 6 | - | **24-30s** (12w) Search FlatSip Collapsible Water Bottle to see if it fits your bag. |

## budget-app

Input: {"product_name":"PocketPlan","product_info":"Budgeting app that sorts spending into categories. Free to download.","duration_s":30}

| | thinking OFF | thinking ON |
|---|---|---|
| Completed | yes | yes |
| Spoken words (need) | 58 (57-75) in range | 61 (57-75) in range |
| Total time | 94s | 255s |
| Script stage time | 47s (3 attempts) | 177s (3 attempts) |
| Polish stage | 5 attempts, 12s | 5 attempts, 16s |
| Tokens in / out / reasoning | 36073 / 8341 / 0 | 47258 / 27922 / 15940 |
| Provider recoveries | none | none |
| Creator-ready | NO | NO |
| Checks passed | 16/16 | 16/16 |
| Failed checks | none | none |
| Blockers | The opening hook was flagged: The question 'Can PocketPlan sort my spending?' implies a test result before the footage shows it. | Beat 5 needs a person: "States a specific test result ('sorted into Food', 'went to Groceries') without supplied proof." The suggested rewrite was not used (Beat 5 fix changes length by more than 3 words, which breaks the timing.) |

### Hooks (ranked strongest first)

| # | thinking OFF | thinking ON |
|---|---|---|
| 1 | Can PocketPlan sort my spending? | Where does my spending go? |
| 2 | Where did my spending go? | Can PocketPlan sort my spending? |
| 3 | My bank app or PocketPlan? | Does PocketPlan sort both receipts? |
| 4 | Does PocketPlan sort my spending? | Can a free app track categories? |
| 5 | What does PocketPlan do with my spending? | Can this app sort spending? |

### Script, beat by beat

| Beat | thinking OFF | thinking ON |
|---|---|---|
| 1 | **0-3s** (5w) Can PocketPlan sort my spending? | **0-3s** (5w) Where does my spending go? |
| 2 | **3-8s** (13w) I open my bank app and scroll through one long list of transactions. | **3-9s** (13w) I opened my banking app and stared at one long list of charges. |
| 3 | **8-14s** (13w) PocketPlan groups spending into categories so I can see where my money goes. | **9-13s** (9w) No labels. No categories. Just a wall of numbers. |
| 4 | **14-22s** (16w) It’s free to download, so I tap through each category tab to check my own spending. | **13-17s** (8w) So I downloaded PocketPlan. It's free to download. |
| 5 | **22-30s** (11w) Search PocketPlan and download it free to see your own categories. | **17-25s** (20w) I added a coffee receipt, and it sorted into Food. Then I added a grocery receipt. It went to Groceries. |
| 6 | - | **25-30s** (6w) Watch how it labels each one. |

## cold-brew

Input: {"product_name":"NightOwl Cold Brew Concentrate","product_info":"Cold brew coffee concentrate in a 1 litre bottle. Mix with water or milk.","duration_s":30}

| | thinking OFF | thinking ON |
|---|---|---|
| Completed | yes | yes |
| Spoken words (need) | 60 (57-75) in range | 62 (57-75) in range |
| Total time | 93s | 136s |
| Script stage time | 37s (3 attempts) | 87s (1 attempts) |
| Polish stage | 5 attempts, 11s | not needed |
| Tokens in / out / reasoning | 42694 / 10663 / 0 | 24687 / 16077 / 8872 |
| Provider recoveries | none | none |
| Creator-ready | NO | NO |
| Checks passed | 16/16 | 16/16 |
| Failed checks | none | none |
| Blockers | Beat 6 needs a person: "CTA names a destination ('product page') and a link that the customer did not supply." The suggested rewrite was not used (Beat 6 fix changes length by more than 3 words, which breaks the timing. Beat 6 fix leaves the script at 55 spoken words; it must stay within 57-75. Keep the replacement close to the original length.) / The opening hook was flagged: Unsupported question about quantity; no ratio or measurement is provided in source facts. | Beat 4 needs a person: "'No measuring cup required' is an assumption not supported by the supplied facts." The suggested rewrite was not used (Beat 4 fix changes length by more than 3 words, which breaks the timing.) / The opening hook was flagged: The question 'How much NightOwl do I pour?' implies a specific serving size or measurement that is not supported by the supplied facts. |

### Hooks (ranked strongest first)

| # | thinking OFF | thinking ON |
|---|---|---|
| 1 | How much concentrate goes in a cup? | How much NightOwl do I pour? |
| 2 | Can I mix this with milk? | Can I mix NightOwl in a glass? |
| 3 | Water or milk: which mix first? | Water or milk for NightOwl? |
| 4 | Does one bottle last all week? | What goes in first, NightOwl? |
| 5 | What does cold brew concentrate look like? | What can I mix NightOwl with? |

### Script, beat by beat

| Beat | thinking OFF | thinking ON |
|---|---|---|
| 1 | **0-3s** (7w) How much concentrate goes in a cup? | **0-3s** (6w) How much NightOwl do I pour? |
| 2 | **3-8s** (10w) This is a one litre bottle of cold brew concentrate. | **3-8s** (11w) It's cold brew concentrate in a one litre bottle right here. |
| 3 | **8-14s** (13w) I pour concentrate into this glass first, then add water to fill it. | **8-15s** (16w) I'll pour some concentrate into this glass, then top it with water or milk like this. |
| 4 | **14-20s** (9w) Then I top it with water from the pitcher. | **15-22s** (15w) Then I stir it with a spoon. No measuring cup required. Just pour and mix. |
| 5 | **20-26s** (10w) Or I can mix it with milk instead of water. | **22-27s** (9w) That's how you mix it. Simple. One glass, done. |
| 6 | **26-30s** (11w) Check the bottle size and mixing instructions on the product page. | **27-30s** (5w) Search NightOwl Cold Brew Concentrate. |

## Totals across the three products

| | thinking OFF | thinking ON |
|---|---|---|
| Total time (sum) | 261s | 503s |
| Prompt tokens | 111479 | 89450 |
| Completion tokens | 26765 | 57340 |
