# Creative director review of the six example briefs

These scores are **subjective judgements** by a reviewer reading the saved briefs in `evals/output`. They are not test results. The automated checks (typecheck, `test:brief`, `check`) are reported separately in `docs/STATUS.md`.

The six briefs were generated before the new craft checks existed. I have not regenerated them, because live generation needs `NVIDIA_API_KEY` and network access that this environment doesn't have.

Scale: 10 is film-ready agency work, 7 is solid with small fixes, 5 needs a rewrite of some beats, 3 or below would waste a creator's shoot.

| Brief | Hook | Psychology | Dialogue | Specificity | Retention | Conversion | Filmability | Handoff | Total /80 |
|---|---|---|---|---|---|---|---|---|---|
| saas (Tallyo) | 8 | 7 | 7 | 8 | 6 | 5 | 7 | 6 | **54** |
| serum | 7 | 6 | 6 | 8 | 5 | 4 | 8 | 6 | **50** |
| travel-mug | 8 | 8 | 6 | 7 | 5 | 2 | 7 | 6 | **49** |
| tote | 6 | 5 | 5 | 5 | 5 | 3 | 8 | 6 | **43** |
| headphones | 6 | 6 | 4 | 6 | 4 | 3 | 4 | 6 | **39** |
| minimal (bamboo board) | 7 | 5 | 4 | 4 | 4 | 2 | 8 | 5 | **39** |

## saas (Tallyo), 54
- **Hook 8:** "Send an invoice before coffee cools" is concrete and visible. −2 because the countdown is invented and nothing in the supplied facts says how fast sending is. Fix: "Watch me send an invoice from my phone", then show the clock honestly.
- **Psychology 7:** Chasing clients for money is a real fear. −3 because the script moves to the product before the viewer feels the cost of not being paid. Fix: one beat on the awkward follow-up email, then the reminder.
- **Dialogue 7:** "Now I open Tallyo, pick a saved client, and send" sounds spoken. −3 for "so I never have to chase clients or follow up myself", which overstates "sends automatic reminder emails". Fix: "It sends the reminder emails for me."
- **Specificity 8:** Saved clients, reminders and plan limits are all this product's own. −2 because the card-payment/Stripe fact is never used. Fix: show the pay link in the invoice.
- **Retention 6:** The flow builds, but the price and plan lines sit before the CTA like a spec sheet. −4. Fix: move plan limits to the on-screen text and end the voice on the free-start step.
- **Conversion 5:** The free-plan offer matches the sign-up objective. −5 because "link in bio" was never supplied. Fix: "Try the free plan with one client."
- **Filmability 7:** A phone screen recording with demo data is easy. −3 because hook 4 is a static messy desk with no action, and 30s may be tight for the whole flow. Fix: film the screen in one take and cut hook 4.
- **Handoff 6:** The flags are useful. −4 because `must_say_exact` locks in "Start free in the link in bio". Fix: only lock the plan limits.

## serum, 50
- **Hook 7:** "Does this serum soak in fast?" is a clear question with a visible answer. −3 because it is a generic serum question with no skin detail. Fix: "Does one drop cover my whole face?" only if the creator can show it.
- **Psychology 6:** Sticky layers are a real objection. −4 because there is no first-moment context (cold morning, makeup on top). Fix: name the moment, such as before moisturiser.
- **Dialogue 6:** "I pat it in and it's gone—no sticky layer" is natural. −4 for "Water-gel texture, fragrance-free, with hyaluronic acid and 4% niacinamide", which reads like a label. Fix: pick one fact and say it like a person.
- **Specificity 8:** Dropper, hand test, one drop. −2 for the all-skin-types claim sitting unconfirmed. Fix: leave it out of dialogue.
- **Retention 5:** The demo is strong, then a recited spec list, then "Morning and night, it fits". −5. Fix: end on the finished skin and the next step.
- **Conversion 4:** The price is stated. −6 for an unsupplied "link in bio". Fix: "It's $28 for 30ml. Search Lumen Daily Hydrating Serum."
- **Filmability 8:** One hand, one dropper, easy close-ups. −2 because "gone" within seconds can't be guaranteed on camera. Fix: film in real time and say what happened.
- **Handoff 6:** Strong flag on skin types. −4 because `must_say_exact` locks two long spec sentences. Fix: lock the price and the name only.

## travel-mug, 49
- **Hook 8:** "Will this mug leak upside down?" is the best question in the set. −2 because the first frame is a person holding a mug, with no stakes. Fix: start with the lid already locked over a white cloth.
- **Psychology 8:** Fear of coffee in a bag is real and right for commuters. −2 because the brief never says what happens if it does leak. Fix: give the creator a failed-test line.
- **Dialogue 6:** "Lock the lid, turn it over, nothing spills" is clean. −4 for "It fits my car cup holder perfectly" (the source says "most") and "Shirt stays dry" (a result before the footage). Fix: "It fit my cup holder. Most do."
- **Specificity 7:** Lid, 16oz, cup holder. −3 because the 6/12-hour claim is unused. Fix: one beat on the brand's hot-hours claim, labelled as the brand's.
- **Retention 5:** The leak test pays off, then the story drifts to colours. −5, and the script is 61 words against about 77 needed. Fix: add the cup-holder and lid-wash beat, then the CTA.
- **Conversion 2:** It ends on "Available in sage, black, and sand". −8. Fix: end on one next step.
- **Filmability 7:** Easy at home. −3 because a coffee-filled upside-down mug over a shirt is risky, and the first take may leak. Fix: use water and film it twice.
- **Handoff 6:** The brand-claim flag is good. −4 because `must_say_exact` includes "Tap to shop". Fix: remove it.

## tote, 43
- **Hook 6:** "Can I pack this tote?" is vague. −4. Fix: "Will my sketchbook fit?" with the real item in the first frame.
- **Psychology 5:** "Mornings are rushed" fits anyone. −5. Fix: one specific object the creator really carries.
- **Dialogue 5:** "I need one bag that opens wide" sounds like copy. −5. Fix: "My last bag had a zip I fought every morning."
- **Specificity 5:** Yellow, open top, two straps. −5 because nothing here couldn't be said about any tote. Fix: pack three real objects and name them.
- **Retention 5:** Review removed "stays put", so the walk to the door has no payoff. −5. Fix: end on the packed bag and the real result, even if it's "it slid once".
- **Conversion 3:** "Tap to shop" and "Link in bio" were never supplied. −7. Fix: a plain next step.
- **Filmability 8:** Pack, shoulder, walk. −2 for filming the strap test hands-free. Fix: prop the phone.
- **Handoff 6:** The flags correctly warn about unconfirmed dimensions. −4 because there is no `must_say` and no fail-case direction. Fix: add one.

## headphones, 39
- **Hook 6:** "I turned noise cancelling on the train" is past tense with no question. −4. Fix: "Do $149 headphones silence a train?"
- **Psychology 6:** The $149 doubt is real. −4 because the proof can't answer it. Fix: use the creator's reaction, not a recording.
- **Dialogue 4:** "I couldn't focus at all" is a stock line, "Thirty hours with ANC on" appears twice, and the end is a spec. −6. Fix: one detail only this train has.
- **Specificity 6:** ANC, transparency and charge numbers are all real. −4 because they are listed, not used. Fix: pick one and show it.
- **Retention 4:** ANC, case, battery and colours don't build. The brief is 69 of about 99 words. −6. Fix: one idea, one payoff.
- **Conversion 3:** It ends on a repeated spec and has no next step. −7. Fix: a plain next step.
- **Filmability 4:** A phone mic outside the ear cups can't capture what the wearer hears, and the lighting jumps between train and indoor shots. −6. Fix: film the creator wearing them and say what they hear.
- **Handoff 6:** Flags are honest. −4 because one flag says "go days without plugging in" should be removed while the dialogue is still unclear. Fix: reconcile flags with the final script.

## minimal (bamboo board), 39
- **Hook 7:** "Watch me chop on this board." has a visible demo. −3 because "watch me" is generic. Fix: "Does your cutting board slide?" (hook 2).
- **Psychology 5:** A sliding plate is relatable. −5 because the supplied facts say nothing about grip, so the pain has no answer. Fix: ask for one more fact (feet, weight, groove).
- **Dialogue 4:** "So I switched to this bamboo board" appears twice with one extra clause. −6. Fix: delete the repeat and add a new action.
- **Specificity 4:** Only "bamboo" is product-specific. −6, though the input is thin. Fix: ask for one more detail.
- **Retention 4:** The repeat stalls the middle, and the ending is a drying claim with no payoff. −6. Fix: end on the rinse and shake.
- **Conversion 2:** There is no CTA. −8. Fix: a plain next step.
- **Filmability 8:** Chop, rinse, shake. −2 for raw meat, which the flags correctly raise. Fix: stay with vegetables.
- **Handoff 5:** `must_say_exact` includes "Bamboo board." −5 because that isn't approved wording. Fix: drop it.

## What the pattern says
- **Conversion is the weakest score everywhere (2 to 5).** The closing line is either a feature or an unsupplied "link in bio".
- **Hooks are the strongest score.** The question hooks (leak, soak, slide) are good because the camera can answer them.
- **Thin inputs cap specificity.** Minimal got 4 because the customer supplied one line. The fix is a single follow-up question, not a longer prompt.
