# Trust audit: before and after

Branch `claude/homepage-trust` (from `claude/homepage-scripts`). Scores are my subjective estimates on a 10-point scale, against the independent 6/10 rating. They are not user-research results. Nothing was tested with real visitors.

## Before: what made each visitor hesitate

| Visitor | Main hesitations on the previous page |
|---|---|
| Sceptical UGC agency owner | "Checks the facts" and "source-checked claims" with no proof. Examples looked like product output. No evidence the engine works. No company or contact details. |
| Ecommerce owner | Unclear what exists versus what is planned. A fake-looking app address in the demo chrome. "Cancel any time" stated as if live. |
| Marketing manager | No view of failure modes: what happens when the AI is wrong, how much editing is needed, how long it takes. |
| Independent creator | Fine on the creator view, but nothing said who runs this or where to go with a problem. |
| Person about to enter payment details | A price, a Stripe mention and a guarantee-like "cancel any time", with no terms, no company and no way to buy anyway. |

Specific overclaims found and removed: "checks the facts", "Source-checked product claims", "Nothing reaches the creator's script without one [label]", "Reads ... public sources" (web research is not built), "Edit anything" (no editor yet), "Every claim is verified..." wording, and an `app.briefcraft.com` address in the demo window.

## What changed

- **New Claim check section** built from saved engine output (the serum run of 16 Dec 2026). Six steps: the product information, the raw AI sentence, the unsupported claim highlighted, why it needs confirmation, a safer line, and the human review. Four provenance labels: raw AI output, engine review, human review (illustration), curated example. No new API calls were made.
- **Honest evidence**: a table of all seven saved test runs, including the weak ones (scripts in range in 3 of 6 at best, one run finishing 3 of 6 briefs), and the engine's own finding that the review's recorded fix landed on the wrong line in the saved run.
- **"Where things stand"** section: works today, built but not public, planned. A list of what the AI can't do. A note that business pages are still being prepared.
- **Pricing** relabelled "Planned pricing", with no guarantee language.
- **FAQ** rewritten to 17 answers covering the questions in the brief, each marked as available or planned.
- **Footer** rebuilt with no dead links and a plain statement of what is not live.
- **Buttons** that went nowhere relabelled ("Free brief at launch", "Sign in (soon)") and the dialog explains why there is no waitlist.
- Hero, How it works and Features copy corrected to match what the engine does today.

## After: estimated trust by visitor

| Visitor | Before | After | What still holds it back |
|---|---|---|---|
| Sceptical agency owner | 5 | 7 | No named company, no contact, no customer evidence |
| Ecommerce owner | 6 | 7.5 | Cannot try the real product yet |
| Marketing manager | 5.5 | 7.5 | Same |
| Independent creator | 6.5 | 7.5 | No named people or support route |
| About to enter payment details | 4 | 5 | Nothing to buy, no terms, no company, no support |

The ceiling without real business information is about 7. The remaining gap is things only the owner can supply: see `BUSINESS_INFO_NEEDED.md`.

## Measured
Lighthouse mobile 97 performance, desktop 100; accessibility, best practices and SEO 100. Axe clean in light and dark across the new sections. No overflow at 1440, 1280, 768, 390 or 360px. All 30 example combinations still pass.

## Limits
Saved test runs are small (six products, seven runs) and ran only on supplied information. The claim check is one example, chosen because it showed the review step both working and failing. It is not a representative sample.
