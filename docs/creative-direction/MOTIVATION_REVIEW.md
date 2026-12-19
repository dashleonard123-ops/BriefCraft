# Consumer motivation review (15 motivations)

**Status: review draft. No motivation is approved.** Every entry in `src/engine/direction/motivations.json` carries `reviewStatus: draft_pending_human_review`, and a test enforces that none is approved. Direction mode that uses them is experimental. A motivation is a *hypothesis about a kind of viewer*, never a fact about a person; every example below is original, uses invented products, and states no customer experience or result.

How the code uses a motivation: it is offered only when the product's facts can honestly pay it off (or when it can be an open experiment whose result is left to the footage), is blocked by product risk class where it would imply a claim, and appears in a menu of at most eight, at most two per family. Evidence figures below come from running the real eligibility code over 29 invented products in 28 categories (`npm run direction:audit`).

## 1. Saving money (`saving_money`)

**Review status:** draft, not approved. **Eligible for 2 of 29 test products; in the menu for 2.**

- **What it means:** The viewer wants to know what something really costs to use, not only what it costs to buy.
- **Why it might influence a purchase:** A price feels different once it is divided by the number of uses. People often weigh a purchase by cost per use, and a clear on-paper figure lowers the effort of that sum.
- **Product characteristics that support it:** A listed price plus a stated count of uses, servings, sessions or months; a plan with a stated price per period. In the code: price together with a derived or quantity figure, or a price with stated plans for software and services.
- **Audiences it might suit:** Households managing a weekly spend, students, freelancers choosing a subscription, anyone buying something consumable or repeat-use.
- **When it should not be used:** When the count of uses is unstated, when a comparison with another brand would be needed, for anything where cheapness would be a claim, and where the price changes often (always say it can change).
- **Evidence required:** The listed price and the listed count, both supported; the calculation done by code, with its qualifications (approximate count, price can change, not a comparison).
- **Complementary frameworks and techniques:** cost_breakdown, claim_check; shapes guess_then_reveal, explain_to_a_friend; research cards BC-HP-002 (outcome first, when a derived price exists).
- **Hooks that could express it:** "Guess what one use costs." · "What does one scoop actually cost?" (both pass the revised hook gate when the product or situation is named)
- **In natural dialogue:** "It says twelve dollars and about forty uses. Twelve divided by forty is thirty cents a use, if you get all forty, and prices can change."
- **Shown visually:** A phone calculator or notes screen showing the guess first, then the sum; the price tag or page in frame.
- **Effect on the CTA:** "Type your own guess, then check it against the sum." The next step is the viewer's own sum; never an offer or a deal.
- **Original cross-industry examples:**
  - *Coffee beans* (invented): Price per cup from the bag weight and the stated dose, with the dose said as the listing gives it.
  - *Software plan* (invented): Monthly price against the stated number of projects or seats on each plan, within the same product.
  - *Cat litter* (invented): Price per week from the stated weeks-per-bag, said as the label's own figure.

## 2. Saving time (`saving_time`)

**Review status:** draft, not approved. **Eligible for 6 of 29 test products; in the menu for 6.**

- **What it means:** The viewer cares how long a task takes and wonders whether this changes it.
- **Why it might influence a purchase:** Time is a scarce resource people trade against money; a task that can be seen taking a certain time is concrete in a way a promise is not.
- **Product characteristics that support it:** Software or physical products with a stated sequence of steps or directions; anything where the real task can be filmed with a visible clock.
- **Audiences it might suit:** Busy households, freelancers and small teams, commuters, people who dislike repetitive chores.
- **When it should not be used:** When the only evidence is a marketing time-saved figure ("teams save 5 hours a week"), for health or children's products, and never as a promise. Never state a time that is not shown or stated.
- **Evidence required:** Stated steps or directions, or a task the camera can run; for any figure, an attributable source. Otherwise an open test: the clock on screen decides.
- **Complementary frameworks and techniques:** honest_test, prediction_demo; shapes moment_first, guess_then_reveal; research cards BC-AF-001 (follow one object through the task), BC-HP-002.
- **Hooks that could express it:** "How long does this actually take?" · "Let's time the import." (both pass the revised hook gate when the product or situation is named)
- **In natural dialogue:** "Stopwatch on. Drag the file in, and... that's the clock. That's the number, nothing else." (the number is read from the footage, never scripted)
- **Shown visually:** A visible stopwatch or on-screen clock, the whole task in one take.
- **Effect on the CTA:** "Time your own, then see what yours says."
- **Original cross-industry examples:**
  - *Meal kit* (invented): Film the real cooking time against the time the menu states, saying only what the clock shows.
  - *Label printer* (invented): Time one batch of ten labels from first tap to last, on a visible timer.
  - *Tax app* (invented): Time importing a sample bank file, with sample data on screen.

## 3. Convenience (`convenience`)

**Review status:** draft, not approved. **Eligible for 10 of 29 test products; in the menu for 10.**

- **What it means:** The viewer wants the easy version of a step they have to do anyway.
- **Why it might influence a purchase:** Friction at the moment of use is felt more than a benefit later; a visibly effortless step is believable because it is shown.
- **Product characteristics that support it:** Stated formats or features that cut a step: portable, foldable, rechargeable, tool-free, quick-release; stated placement or steps.
- **Audiences it might suit:** Commuters, parents, travellers, anyone who does the task often or in a hurry.
- **When it should not be used:** Never claim "easiest" or "effortless" unless a fact says so; not where the convenient step has a stated trade-off the video would hide.
- **Evidence required:** The stated feature, shown working once on camera; any limit (size, weight, compatibility) said with it.
- **Complementary frameworks and techniques:** everyday_inconvenience, product_exploration; shapes moment_first, visual_first; research cards BC-AF-001, BC-VS-001.
- **Hooks that could express it:** "Can you fit the strap one-handed?" · "Does it really need no tools?" (both pass the revised hook gate when the product or situation is named)
- **In natural dialogue:** "Clip on, no tools. That's the whole install. Now the one limit: it says desks up to five centimetres, so measure yours."
- **Shown visually:** One continuous take of the step, the limit shown last.
- **Effect on the CTA:** "Check your own against that limit first."
- **Original cross-industry examples:**
  - *Camera strap* (invented): Quick-release attach and detach, filmed once, with the stated weight rating.
  - *Folding step stool* (invented): Open and fold in one motion, with the stated folded size.
  - *Phone mount* (invented): Attach without tools, with the stated width range read out.

## 4. Frustration avoidance (`frustration_avoidance`)

**Review status:** draft, not approved. **Eligible for 13 of 29 test products; in the menu for 11.**

- **What it means:** The viewer wants a small, familiar annoyance to stop happening.
- **Why it might influence a purchase:** A named annoyance is recognised instantly and gets attention; the viewer fills in their own memory, so no story has to be invented for them.
- **Product characteristics that support it:** A stated dose, size, fit, compatibility, condition or step that exists because of a familiar snag.
- **Audiences it might suit:** Anyone doing a recurring task: households, tradespeople, students.
- **When it should not be used:** Never state that the viewer suffers it, never promise it goes away, and not for health or children's products. The annoyance is a question, not a claim.
- **Evidence required:** The stated fact that addresses the snag (a dose, a size limit, a compatibility line); no performance claim.
- **Complementary frameworks and techniques:** everyday_inconvenience, objection; shapes moment_first, objection_then_evidence; research cards BC-CP-002, BC-CV-001.
- **Hooks that could express it:** "Ever not sure how much to pour?" · "Which cable is this one again?" (both pass the revised hook gate when the product or situation is named)
- **In natural dialogue:** "Okay, how much do you actually use? It says never more than thirty-five mil a load, so that's the line I'm drawing on the jug."
- **Shown visually:** The task in progress, hands already working, the annoyance visible before the fact appears.
- **Effect on the CTA:** "Draw your own line on a jug."
- **Original cross-industry examples:**
  - *Cable labels* (invented): Three similar cables on a desk: which is the monitor? Show the label system.
  - *Paint tin opener* (invented): The lid that will not shift: show the stated lever length.
  - *Spice jars* (invented): Which jar is which? Show the stated label sizes.

## 5. Curiosity (`curiosity`)

**Review status:** draft, not approved. **Eligible for 17 of 29 test products; in the menu for 17.**

- **What it means:** The viewer wants to find out one specific thing they do not know yet.
- **Why it might influence a purchase:** A gap between what someone knows and what they sense they could know is hard to ignore, and a gap closed within seconds feels honest.
- **Product characteristics that support it:** An unusual detail in the facts: an ingredient, a spec, a derived figure, a visible feature; or at least six to eight rich facts.
- **Audiences it might suit:** Almost anyone; strongest with people who like to read labels or know how things work.
- **When it should not be used:** When the detail would need a benefit to be interesting; never say what the detail does or means for results.
- **Evidence required:** The detail as the source states it, in the source's order or wording.
- **Complementary frameworks and techniques:** curiosity_reveal, educational_discovery; shapes list_read, unexpected_detail; research card BC-HP-002 where a baseline exists.
- **Hooks that could express it:** "What's the strangest thing on this list?" · "What's the one line people skip?" (both pass the revised hook gate when the product or situation is named)
- **In natural dialogue:** "Third thing down: rain water. That's what it says. I'm not saying what it does, I'm just reading the list."
- **Shown visually:** A finger moving down a label or list and stopping on one line.
- **Effect on the CTA:** "Flip over whatever you've got and read the list."
- **Original cross-industry examples:**
  - *Granola* (invented): Read the ingredient list and stop on the one unusual item.
  - *Power drill* (invented): Read the spec plate and stop on the one number most people skip.
  - *Notebook* (invented): Read the paper weight and binding line as printed.

## 6. Confidence (`confidence`)

**Review status:** draft, not approved. **Eligible for 18 of 29 test products; in the menu for 17.**

- **What it means:** The viewer wants to be sure a label or page really says what they need it to say.
- **Why it might influence a purchase:** Reading the exact wording removes the gap between a vague impression and a specific line, which makes a choice feel safer.
- **Product characteristics that support it:** Stated conditions, compatibility, ingredient or material lists, measurements.
- **Audiences it might suit:** Careful shoppers, people with a particular setup or requirement, people choosing on behalf of others.
- **When it should not be used:** Never turn the wording into a safety, medical or performance statement; always say it is the brand's wording.
- **Evidence required:** Label or page wording, attributed once; the creator also says what the label does not say.
- **Complementary frameworks and techniques:** educational_discovery, objection; shapes list_read, checklist, explain_to_a_friend; research cards BC-CV-001, BC-VS-001.
- **Hooks that could express it:** "What does the label say about my setup?" · "Septic or top loader: what does it say?" (both pass the revised hook gate when the product or situation is named)
- **In natural dialogue:** "It says suitable for front and top loaders. That's the wording. I'm not testing that, I'm just reading it to you."
- **Shown visually:** The label in close-up with a finger under the line being read.
- **Effect on the CTA:** "Read the line for your own setup before you buy."
- **Original cross-industry examples:**
  - *Water filter* (invented): Read the stated compatible tap types.
  - *Baby-free home appliance* (invented): Read the stated voltage and plug type.
  - *Garden fertiliser* (invented): Read the stated suitable plants, as the label words it.

## 7. Identity and self-expression (`identity`)

**Review status:** draft, not approved. **Eligible for 15 of 29 test products; in the menu for 15.**

- **What it means:** The viewer wants what they own to say something about them or fit a value they hold.
- **Why it might influence a purchase:** Choices that express a value feel more satisfying and are easier to justify; naming the value the customer stated makes the product feel considered, not generic.
- **Product characteristics that support it:** Visible choices (colours, fonts, materials) or ingredients and conditions that match a value the customer stated about their audience.
- **Audiences it might suit:** Only the audience the customer described, in the customer's own words (for example "plant-based households").
- **When it should not be used:** Never "people like you", stereotypes or claims about who someone is; blocked for health and children's products.
- **Evidence required:** The customer's own audience wording plus a matching fact on the page.
- **Complementary frameworks and techniques:** product_exploration, scenario; shapes decision_helper, visual_first; research cards BC-CP-001, BC-CP-002.
- **Hooks that could express it:** "Which of these looks like yours?" · "Would you want your name on this?" (both pass the revised hook gate when the product or situation is named)
- **In natural dialogue:** "Four fonts. Twelve colours. The name goes on the strap, so I'm picking the one I'd want to see every day."
- **Shown visually:** The options laid out together, one chosen on camera.
- **Effect on the CTA:** "Pick your combination before you look at anything else."
- **Original cross-industry examples:**
  - *Dog collar* (invented): Choose font and colour for a name; read the stated widths.
  - *Reusable tote* (invented): Pick a colourway from the stated six; say the stated materials.
  - *Phone case* (invented): Compare the stated eight colours under the same light.

## 8. Comfort (`comfort`)

**Review status:** draft, not approved. **Eligible for 2 of 29 test products; in the menu for 2.**

- **What it means:** The viewer wants to know what something will be like to wear, hold or have around.
- **Why it might influence a purchase:** Physical comfort is felt, not read, so a creator's own first impression of a stated comfort feature stands in for it.
- **Product characteristics that support it:** Stated comfort features: padded, cushioned, lightweight, breathable, adjustable, soft, quiet.
- **Audiences it might suit:** Commuters, travellers, people who carry or wear things for hours.
- **When it should not be used:** Never claim softness, gentleness, skin or health effects; blocked for health and children's products. The creator reports a first impression, not an outcome.
- **Evidence required:** The stated feature, shown on camera; the creator's own words for the impression, unscripted.
- **Complementary frameworks and techniques:** product_exploration, honest_test; shape first_impression; research card BC-VS-001.
- **Hooks that could express it:** "What does padded actually feel like?" · "Can you feel the strap?" (both pass the revised hook gate when the product or situation is named)
- **In natural dialogue:** (creator's own words after trying it on, unscripted) then: "It says padded strap, so I'm checking that one thing and nothing else."
- **Shown visually:** The strap or surface on the creator's shoulder or hand, in close-up.
- **Effect on the CTA:** "Tell me which strap you'd pick."
- **Original cross-industry examples:**
  - *Backpack* (invented): A first impression of the stated padded back panel.
  - *Headphones* (invented): Hold the stated 250 g in the hand, say what it feels like to you.
  - *Desk chair cushion* (invented): Sit on the stated foam thickness and report only what is felt.

## 9. Organisation (`organisation`)

**Review status:** draft, not approved. **Eligible for 14 of 29 test products; in the menu for 10.**

- **What it means:** The viewer wants everything to have a place, and wants to see whether this gives it one.
- **Why it might influence a purchase:** Order is easier to believe when the items are laid out and counted, so a visible before-and-after-style count of the same items persuades without a claim.
- **Product characteristics that support it:** Stated capacity, compartments, sizes, placement; wording such as storage, pocket, tidy, fold, stack.
- **Audiences it might suit:** Renters, small-space households, travellers, people sharing a workspace.
- **When it should not be used:** Never claim it creates space; not where capacity is unstated.
- **Evidence required:** Stated size or capacity, and the real items counted on camera.
- **Complementary frameworks and techniques:** everyday_inconvenience, product_exploration; shapes moment_first, checklist; research cards BC-AF-001, BC-HP-002 with a customer-supplied before and after.
- **Hooks that could express it:** "Where does the laptop actually go?" · "Does the tallest jar fit?" (both pass the revised hook gate when the product or situation is named)
- **In natural dialogue:** "Laptop, charger, bottle. The sleeve says sixteen inch and the side pocket says one litre. So let's see where each one goes."
- **Shown visually:** Items laid out first, then placed one by one.
- **Effect on the CTA:** "Lay out your own and check it against the sizes."
- **Original cross-industry examples:**
  - *Drawer dividers* (invented): Count the same items in and out, with the stated widths.
  - *Tackle wallet* (invented): Place the longest case against the stated inside width.
  - *Cable box* (invented): Show the stated slot count against real cables.

## 10. Enjoyment (`enjoyment`)

**Review status:** draft, not approved. **Eligible for 6 of 29 test products; in the menu for 6.**

- **What it means:** The viewer wants the pleasure of the sensory side of something they use anyway.
- **Why it might influence a purchase:** Scent, flavour, sound and look are experienced, not argued; a person's honest first reaction is the persuasion.
- **Product characteristics that support it:** Stated scent, flavour, finish, texture, sound or colour.
- **Audiences it might suit:** Gift buyers, people choosing between similar products on feel, anyone who treats a chore as a small ritual.
- **When it should not be used:** Never "fresh", "clean", "long-lasting" or any performance claim; blocked for health and children's products.
- **Evidence required:** The stated sensory feature; the creator's unscripted reaction is the payoff.
- **Complementary frameworks and techniques:** curiosity_reveal, honest_test; shapes first_impression, visual_first; research card BC-VS-001 for the framing.
- **Hooks that could express it:** "What does it actually smell like?" · "First sniff. What's the verdict?" (both pass the revised hook gate when the product or situation is named)
- **In natural dialogue:** "The listing says cedar and fig. (unscripted: what the creator smells.) That's one nose, one sniff, and scent's personal."
- **Shown visually:** Extreme close-up of the object, the creator's face at the moment of reaction.
- **Effect on the CTA:** "Tell me what you'd pick."
- **Original cross-industry examples:**
  - *Candle* (invented): First impression of the stated scent, said in the creator's words.
  - *Tea* (invented): A first sip of a stated flavour, unscripted.
  - *Keyboard* (invented): The stated switch type: what it sounds like, in the creator's words.

## 11. Simplicity (`simplicity`)

**Review status:** draft, not approved. **Eligible for 8 of 29 test products; in the menu for 8.**

- **What it means:** The viewer wants one number or one step to remember instead of a decision every time.
- **Why it might influence a purchase:** A repeated decision is wearing; one visible reference removes it. A single fact is easy to repeat and easy to check.
- **Product characteristics that support it:** A stated quantity, a one-line instruction, or a short list of steps.
- **Audiences it might suit:** Beginners, busy people, anyone doing the task regularly.
- **When it should not be used:** Never "works for every use" or that it removes the need for judgement; not where the fact has several qualifications.
- **Evidence required:** The single stated fact, said as written, with its limit.
- **Complementary frameworks and techniques:** everyday_inconvenience, honest_test; shapes moment_first, explain_to_a_friend; lesson card limit.
- **Hooks that could express it:** "How much do you actually pour?" · "Is there just one step?" (both pass the revised hook gate when the product or situation is named)
- **In natural dialogue:** "Thirty-five mil, tops. So one line on a jug. That's the whole decision."
- **Shown visually:** The single fact placed on a visible reference (a mark, a line, a slot).
- **Effect on the CTA:** "Mark your own line."
- **Original cross-industry examples:**
  - *Cold brew bags* (invented): One bag per litre, shown on a marked jug.
  - *Dosing cap* (invented): The stated amount on a measuring cup.
  - *Kettle* (invented): The stated fill line, shown.

## 12. Social connection (`social_connection`)

**Review status:** draft, not approved. **Eligible for 6 of 29 test products; in the menu for 5.**

- **What it means:** The viewer wants something to talk about, share or compare with another person.
- **Why it might influence a purchase:** A question that invites an answer turns a view into a conversation, which is itself a reason to stay and return.
- **Product characteristics that support it:** Any product; strongest with preference choices, shareable details and household decisions.
- **Audiences it might suit:** Gift buyers, households deciding together, communities around a hobby.
- **When it should not be used:** Never social proof, popularity or what other people do; blocked for children's products; only with an engagement, awareness or discovery objective.
- **Evidence required:** None beyond the product's facts. It is an invitation, not a claim.
- **Complementary frameworks and techniques:** product_exploration, scenario; shapes decision_helper, first_impression; research card BC-CP-001.
- **Hooks that could express it:** "Which colour would you pick?" · "What would you put on it?" (both pass the revised hook gate when the product or situation is named)
- **In natural dialogue:** "Two colours I can't choose between. Tell me which you'd pick, I'll use the most-voted in the next one." (only if the customer approves that follow-up)
- **Shown visually:** Two options side by side under the same light.
- **Effect on the CTA:** "Tell me which one in the comments."
- **Original cross-industry examples:**
  - *Plant pots* (invented): Three stated sizes: which for a windowsill?
  - *Board game* (invented): Two stated expansions: which first?
  - *Hiking socks* (invented): Two stated colourways: which for a trail?

## 13. Problem solving (`problem_solving`)

**Review status:** draft, not approved. **Eligible for 9 of 29 test products; in the menu for 8.**

- **What it means:** The viewer has a specific obstacle and wants to see whether a stated feature gets past it.
- **Why it might influence a purchase:** An obstacle shown first gives the feature a job; the viewer judges the result themselves.
- **Product characteristics that support it:** A stated constraint or condition plus a visible action the camera can run.
- **Audiences it might suit:** Practical buyers with a particular constraint (small space, odd shape, specific machine).
- **When it should not be used:** Blocked wherever solving would be a result claim: health, children, cleaning, beauty, food. Never claim it solves anything the facts do not state.
- **Evidence required:** The stated constraint and feature; the attempt filmed once and reported as it happened, including failure.
- **Complementary frameworks and techniques:** prediction_demo, honest_test, objection; shapes guess_then_reveal, objection_then_evidence; research cards BC-HP-001 (restricted), BC-CV-001.
- **Hooks that could express it:** "Will it get past this corner?" · "Can a long case go in sideways?" (both pass the revised hook gate when the product or situation is named)
- **In natural dialogue:** "Case against the corner. It says the opening is twenty-two centimetres, so let's see. If it sticks, you'll see that too."
- **Shown visually:** The obstacle in frame before the product moves.
- **Effect on the CTA:** "Measure your own against that number first."
- **Original cross-industry examples:**
  - *Tackle wallet* (invented): A long float case against the inside width.
  - *Suitcase* (invented): A laptop against the stated front-pocket size.
  - *Shelf divider* (invented): The tallest jar against the stated height range.

## 14. Personal preferences (`personal_preferences`)

**Review status:** draft, not approved. **Eligible for 11 of 29 test products; in the menu for 9.**

- **What it means:** The viewer wants the option that suits their taste or situation.
- **Why it might influence a purchase:** Choosing among real options feels like control, and a clearly framed choice is easier than an open catalogue.
- **Product characteristics that support it:** Stated colours, fonts, sizes, flavours, plans or models; or customer-supplied comparison options.
- **Audiences it might suit:** Taste-led shoppers, gift buyers, people customising something personal.
- **When it should not be used:** Never recommend one as better; do not imply availability or ordering unless supplied; give any price difference.
- **Evidence required:** The stated options and any price difference; matched conditions for any comparison.
- **Complementary frameworks and techniques:** comparison, product_exploration; shapes decision_helper, side_by_side; research cards BC-CP-001, BC-VS-002.
- **Hooks that could express it:** "Which width would you pick?" · "Which side would you want the pocket on?" (both pass the revised hook gate when the product or situation is named)
- **In natural dialogue:** "Same strap, three widths. Say the width and the colour you'd want, and look at the buckle on this one."
- **Shown visually:** Options held steady and side by side, one named variable changing.
- **Effect on the CTA:** "Pick one before you look at the others."
- **Original cross-industry examples:**
  - *Water bottles* (invented): Two stated sizes under one cup holder.
  - *Mattress* (invented): Three stated sizes against a room outline on the floor.
  - *Notebook* (invented): Two stated paper weights held to the light.

## 15. Purchase uncertainty (`purchase_uncertainty`)

**Review status:** draft, not approved. **Eligible for 20 of 29 test products; in the menu for 20.**

- **What it means:** The viewer is unsure a product will suit them and wants to know what to check before buying.
- **Why it might influence a purchase:** Uncertainty about a mismatch is a common reason not to buy; a short list of checks turns a vague worry into a few answerable questions.
- **Product characteristics that support it:** Stated conditions, constraints, measurements, variants or options.
- **Audiences it might suit:** First-time buyers of the category, careful shoppers, anyone with a specific setup.
- **When it should not be used:** Never guarantees, returns or policies the facts do not state; always label wording as the brand's.
- **Evidence required:** The stated facts that answer each check, attributed once.
- **Complementary frameworks and techniques:** objection, educational_discovery; shapes checklist, objection_then_evidence, decision_helper; research cards BC-CV-001, BC-CP-002.
- **Hooks that could express it:** "What should you check before buying?" · "Will it fit your machine?" (both pass the revised hook gate when the product or situation is named)
- **In natural dialogue:** "Three boxes: machine type, water setup, size. I'm ticking them against what it says, one at a time."
- **Shown visually:** A handwritten checklist ticked in frame.
- **Effect on the CTA:** "Write your own three boxes before you buy anything."
- **Original cross-industry examples:**
  - *Dishwasher tablets* (invented): Machine type and water-hardness settings, ticked against the label.
  - *Bike rack* (invented): Car roof type and weight limit against the stated limits.
  - *Desk lamp* (invented): Desk thickness against the stated clamp range.

## Overlaps, gaps and restrictive rules

### Measured with the real eligibility code (29 products)

| Finding | Before this review | After the changes made in this review |
|---|---|---|
| Overlapping pairs (eligible together for at least 70% of the products where either appears, at least 5 products) | 6: confidence+simplicity (0.89), convenience+organisation (0.79), curiosity+purchase_uncertainty (0.79), confidence+organisation (0.79), confidence+purchase_uncertainty (0.75), frustration_avoidance+confidence (0.72) | **2** remain: confidence+purchase_uncertainty (0.81) and frustration_avoidance+confidence (0.72) |
| Too broad | curiosity eligible for 26 of 29 (any product with a few facts); purchase_uncertainty 24 of 29 (a bare price counted) | curiosity 17 (needs an unusual detail, or eight or more rich facts); purchase_uncertainty 20 (needs a condition, constraint, measurement or options) |
| Crowded out of the menu | the "ease" family held five motivations but a menu takes two per family, so simplicity was eligible for 16 products and shown for 5 | the family was split: ease (convenience, simplicity) and task (frustration avoidance, problem solving, organisation); simplicity now shown for 8 of its 8 |
| Rare because the rule is strict | saving_money 2, comfort 2, enjoyment 6, saving_time 6, social_connection 6 | saving_money gained a second route (a price plus stated plans, for software and services); the others stay rare on purpose (see below) |
| Products with no menu | one | two (a cleaning service and a meal-box subscription have too few stated facts) |

### Overlapping motivations

- **Confidence and purchase uncertainty** share their evidence (a stated condition or constraint) and differ in framing: confidence reads a label for the viewer's situation; purchase uncertainty ticks a checklist before buying. The honest reading is that they are one motivation seen from two angles. Recommendation: keep both for now, because they lead to different story shapes (list-read versus checklist), but a reviewer may merge them.
- **Frustration avoidance and confidence** both lean on constraint and condition facts. The difference is the viewer's mood (an annoyance versus a doubt).
- **Convenience, simplicity and saving time** are neighbours (less effort). They are separated by evidence: convenience needs a stated format or placement, simplicity a single number or step, saving time a task with a clock.
- **Curiosity and enjoyment** both reward a small sensory or informational discovery; enjoyment is bounded to stated sensory facts.

### Missing motivations (not added; listed for the reviewer)

1. **Learning or skill** ("I want to get better at this"): the educational and tutorial shape is currently served only indirectly by confidence and simplicity. The safest form teaches one stated step.
2. **Values and sustainability** (plant-based, recycled, ethically made): currently reachable only through identity, which needs audience wording. It carries a greenwashing risk, so it would need a "state exactly what the label says, nothing more" rule.
3. **Gifting** (choosing for someone else): a distinct decision with its own worries (will they like it, will it fit). It overlaps personal preferences but has a different viewer.
4. **Peace of mind and reliability** (durability, warranty): high claim risk; it would only be safe where a warranty or rating is stated and quoted.
5. **Novelty** ("something new"): overlaps curiosity, but the objective differs (awareness of a new product).
Not recommended: fear of missing out and scarcity, which the claim rules forbid unless the customer supplies a real offer and deadline.

### Overly restrictive eligibility rules

- **Saving money** needs a price and a quantity or derived figure; a price alone cannot be paid off, which is right, but an honest "what do the plans cost?" route needed adding for software (done).
- **Comfort** is eligible for 2 of 29 because its lexicon is narrow (padded, cushion, soft, lightweight, ergonomic, breathable, warm, quiet, smooth, comfortable) and it is blocked for health and children's products. Recommendation: widen the lexicon with a reviewer, not automatically (words such as "soft" invite a claim).
- **Enjoyment** is limited to stated scent, flavour, texture, sound or colour; a product that is visually distinctive but states nothing sensory is excluded.
- **Social connection** requires an engagement, awareness or discovery objective, so a sales or trial campaign never gets it. That is intentional but should be confirmed.
- **Problem solving** is blocked for health, children, cleaning, beauty and food, which removes it for those product classes; the research's own warning about results justifies it.
- **Identity** requires at least three words of audience wording; a one-word audience ("Anglers") gets nothing.

### What changed in this round (all offline)

Eligibility tightened for curiosity, purchase uncertainty, simplicity, organisation and convenience; a second route added for saving money; saving time stopped counting a visible action as a time source for physical products (software keeps it as an open test); the "ease" family was split in two; every motivation now carries `reviewStatus` and none is approved.
