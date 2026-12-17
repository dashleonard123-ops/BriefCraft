# Measurement plan (nothing is installed)

No analytics or tracking software is on the page. Key elements already carry `data-evt` attributes so a privacy-respecting tool can be added later without a rewrite. They do nothing today.

## Principles
Count events, not people, until a privacy policy and consent approach exist. No session replay. No third-party scripts without a decision from you. Never report improvement without real visitor data.

## Event map
| Question | Event | Where |
|---|---|---|
| Does the primary CTA work? | `cta_hero_try_example`, `cta_nav_try_example`, `cta_mobilebar`, `cta_pricing_try_example`, `cta_start_try_example`, `cta_final_try_example` | `data-evt` on each link |
| Do people use the examples? | product tab change, section tab change, `hook_select` | examples panel |
| Do they reach the phone? | phone tab change, `teleprompter_toggle` | creator view |
| Do they see pricing? | `pricing_view` (section ≥50% visible for 2s) | #pricing |
| Do they read the trust material? | `claims_step` (step number), `claims_view` | #claims |
| Do they want in? | `early_access_submit`, `early_access_confirmed` | future form |
| Do they finish the product loop? | `first_brief_started`, `first_brief_completed` | future app |
| Do they pay? | `subscription_started`, `subscription_cancelled` | future billing |

## Funnel
visit → example interaction (any tab or hook) → phone or teleprompter use → pricing view → early-access submit → confirmed → first brief completed → paid.

## Five A/B tests (run only with enough traffic and a stated sample size)
1. **Hero CTA wording.** Hypothesis: "Try an example brief" gets more first interactions than "See a complete brief" because it is more concrete. Metric: share of visitors who click a hero CTA and then interact with an example.
2. **Hero headline.** Hypothesis: the value-first line ("Give creators a brief they can actually film") beats the current line for visitors who scroll past the hero. Metric: example-interaction rate; guardrail: bounce.
3. **Pricing breakdown.** Hypothesis: showing cost per brief at several usage levels increases time on pricing and early-access clicks versus a plain price card. Metric: pricing-to-sign-up rate; guardrail: FAQ price questions.
4. **Example order and default.** Hypothesis: opening on the product the visitor's referrer or category matches, versus Skincare always, raises hook selections per visitor. Metric: hook selections per example session.
5. **Early-access placement.** Hypothesis: a sign-up card after the examples converts better than one after pricing. Metric: confirmed sign-ups per 100 visitors who interact with an example. Needs the working sign-up first.

## Before any test
A written sample-size estimate, one primary metric, one guardrail, and a minimum run time covering full weeks.
