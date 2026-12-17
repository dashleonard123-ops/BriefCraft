# Conversion review

Branch `claude/homepage-conversion`, from `claude/homepage-trust`. No visitor data exists, so nothing here claims a measured improvement. "Estimated" means my judgement.

## Customer motivations (hypotheses, not validated)
| Hypothesis | Where the page shows it |
|---|---|
| Spend less time writing briefs | Hero, "one complete brief" tiles, curated examples |
| Less repetitive admin | Brief anatomy; planned library and exports |
| More creative concepts | Five concepts per product, each rewriting the whole brief |
| Clearer instructions for creators | Spoken lines kept apart from directions; phone view |
| Manage several products and campaigns | Six products in the examples; library is planned, labelled as such |
| Fewer revisions | Claims for approval, shot list, filming checklist |
| Consistency across creators | One structure for every brief (labelled hypothesis) |
| Overcome creative blocks | Five distinct concepts |
Validation needed: interviews with agency owners and creators, then the tests in `conversion/MEASUREMENT_PLAN.md`. The page labels these benefits as hypotheses.

## Journey, now
1. **What is it?** Hero: value line, one dominant CTA, an animated example.
2. **What problem?** "Vague direction gets filmed twice" interactive comparison.
3. **How?** Three steps and the fact-label legend.
4. **Can I try it?** Six products x five concepts, creator phone and teleprompter.
5. **How good is the output?** "One complete brief" tiles with live counts for the selected example.
6. **Can I trust it?** Claim check from saved engine output, saved test-run table, "where things stand".
7. **What does it cost?** Pricing breakdown, proposed versus undecided, four objections.
8. **What happens next?** Planned path, and a plain statement that there is no sign-up yet.
Then FAQ and a single closing CTA.

## Changes
- Removed every unavailable registration button ("Start free", "Sign in", "Free brief at launch") and the dialog behind them. The nav CTA, hero CTA, pricing CTA, getting-started CTA, closing CTA and mobile bar all lead to the working examples.
- Hero secondary action is now "See what your creator gets", which also works.
- The "behind every brief" section became "Everything a creator needs", driven by the selected example's real counts.
- Pricing: $9.99 and 30 briefs unchanged. Added a breakdown (about $0.33 per brief at 30 used, $0.67 at 15, $2.00 at 5), stated that $0.33 assumes full use, and separated "proposed" from "not decided". No time-saving percentages, savings or competitor comparisons are used anywhere.
- Moved the trust material ahead of pricing; merged repeated "works today / at launch" lists into one section.
- Early access: designed and prototyped separately, not on the page, because there is no backend.

## Estimated effect
Conversion potential was rated 5/10. My estimate is about 6 to 6.5: the journey is clearer and every button works, but there is still no way to convert. That is a judgement, not a result. The real ceiling is set by items below.

## Remaining barriers (honest)
1. **No way to sign up or buy.** The only conversion is "interact with examples". Biggest barrier.
2. **No real output from the visitor's own product.** The examples are curated. Generation from a link isn't public.
3. **No named company, contact or legal pages.** Needs your information.
4. **No outside proof.** No pilot, case study or independent test. None will be invented.
5. **Output quality is a strong draft, not finished.** The test-run table is honest about it.
6. **$9.99 unvalidated.** Price versus value perception has not been tested.
7. **Long page.** Sixteen sections. A visitor who only wants pricing finds it through the nav, but the page has not been tested for length.

## Prioritised next steps
1. Decide and build the early-access sign-up (`conversion/EARLY_ACCESS_PLAN.md`).
2. Supply business details and publish privacy, terms, contact (`BUSINESS_INFO_NEEDED.md`).
3. Open a limited real generation (one product link to a brief) so visitors can try their own product.
4. Run five to ten customer interviews to validate the motivation hypotheses.
5. Add privacy-respecting analytics and run the first test (CTA wording).
6. Decide the open pricing questions: free first brief, rollover, overage, refunds.
7. Add one genuine external proof point when it exists.
8. Test page length: consider a shorter variant after interview findings.

## Verification
Lighthouse mobile 97, desktop 100; accessibility, best practices and SEO 100. Axe clean at 1440, 1280, 1100, 768, 390, 360 (light and dark, new sections included). No horizontal overflow. 30 example combinations pass at desktop and mobile. All in-page links resolve. No tracking installed.
