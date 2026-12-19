# Creative direction selection: implementation plan

**Plan only. The website, the API and the default engine are unchanged.** The engine already produces what the feature needs (`meta.v2.direction.cards`, built with no extra model call; tested), and `chooseDirection` is a tested pure function. Everything else below is a proposal for approval.

## 1. What the customer sees

After the brief is read and the strategy step has run, the customer sees three cards (or fewer when the product's facts honestly support fewer) and a fourth choice, "Let BriefCraft choose".

| Field on each card | Source (already produced) |
|---|---|
| Concept title | the concept's `title` (four to six words, asked for in direction mode); falls back to "motivation: story shape" |
| Example opening hook | that concept's own best hook that passes the revised hook gate |
| Target viewer | the concept's `viewer` plus its `viewer_moment` question, always labelled as a hypothesis |
| Consumer motivation | the motivation's plain name (for example "Purchase uncertainty") |
| Storytelling approach | the story shape in one plain sentence |
| Planned demonstration | the concept's `demo` |
| Intended payoff | the concept's `payoff` |
| Recommended creator style | the writing voice `selectVoice` would pick for that concept (for example "Honest product testing") |

The recommended card is marked, with the reasons ("chosen by BriefCraft's scoring over the model's own pick"). Nothing on a card states a fact about a person or a result: the viewer line is a hypothesis, the demonstration is what the creator does, and the payoff is what the facts support or "left to the footage".

## 2. How the pipeline splits without adding a call

Today: READ → DIRECT → (hooks, code) → WRITE → EDIT in one run, four calls. The choice goes between DIRECT and WRITE, so the run pauses once and resumes; the number of model calls does not change (READ, DIRECT, WRITE, EDIT), and the six-call cap is untouched.

1. **Phase A** (READ, DIRECT, code): ends with state `awaiting_direction`. The job stores what Phase B needs: the validated READ output and ledger, the DIRECT reply (concepts and tagged hooks), the code-derived facts and signals, the settings, the research and voice picks.
2. **The choice** arrives as `{ direction: "B" }` or `{ direction: "auto" }`.
3. **Phase B** (WRITE, EDIT, rewrite if needed, code) runs from that concept. The brief records `direction_chosen_by: customer | briefcraft`.
4. **Auto path** (default for API users and for anyone who does not want a choice): Phase A and B run back to back, exactly as today.

Re-running DIRECT for "show me different directions" costs one more call and is a separate, opt-in step (the six-call cap allows it once). The two other directions are not thrown away: the other cards' concepts are stored on the brief as alternates, which is how the engine already behaves.

## 3. Engineering tasks, in order

| # | Task | Notes and tests |
|---|---|---|
| 1 | Split `generateBriefV2` into `phaseA(input, provider)` and `phaseB(state, choice, provider)` with a serialisable `state`; keep `generateBriefV2` as the two chained | Equality test: chained output equals the current output on every fixture and on the five preserved live replays; call counts identical |
| 2 | Add job status `awaiting_direction` and persist `state` in the job file | Restart test: a job left awaiting survives a server restart; a job awaiting longer than a stated time expires with a clear message |
| 3 | API: `GET /api/briefs/:id` returns `direction_cards` while awaiting; `POST /api/briefs/:id/direction` with `{ direction }`; idempotent; rejects an unknown id with the recommended fallback and a note; 409 when not awaiting | Reuse `chooseDirection`; tests for all four cases |
| 4 | Customer setting "Ask me to choose a direction" (default off) and an account-level default | Off keeps today's one-step flow |
| 5 | Front end: card view in the existing polling screen (a new state beside `running`/`complete`), keyboard and screen-reader support, mobile layout, a visible "recommended" tag and the "let BriefCraft choose" button | Accessibility check; no change to the generate button when the setting is off |
| 6 | Metrics: how often customers choose the recommended card, change their mind, abandon at the choice screen, and the time spent choosing | Product analytics only; no prompt content logged |
| 7 | Copy: label every viewer line as a hypothesis; explain the recommendation in one line | Review by a person; no invented testimonials or results anywhere on a card |

## 4. Edge cases decided in advance

- **Fewer than three directions** (a thin product): show what exists, with a line explaining that this product's facts support fewer genuinely different ideas; never pad with a restatement.
- **Direction mode off or failing validation after its one retry:** no cards; the run continues automatically as today.
- **Hook gate rejects every hook for a concept:** that card is dropped, not shown with an invalid hook.
- **The customer closes the page:** the job stays awaiting for a limited time, then completes automatically with the recommendation if the customer has asked for that, otherwise expires.
- **Two directions that score the same:** the recommended one is the one with the human moment (a feeling or knowledge motivation), as the scoring already prefers.
- **Credits:** no extra model call on the choice path; "show me different directions" is one extra call and is shown to the customer before it is spent.

## 5. How to know it works (before and after launch)

Offline, before any website change: the chained-equality tests above; a test that every card field is non-empty and free of layout placeholders (exists); a test that a card never repeats another card's motivation, story shape or payoff (exists). After a live test is approved: whether a real model fills the new concept fields correctly in one retry, how often the diversity rules fail, and how often the recommended direction differs from the model's own pick. After launch: the choice metrics above, and a person reading a sample of chosen briefs against unchosen ones.

## 6. Risks

- **More decisions for the customer.** Some will not want to choose; the "let BriefCraft choose" button and an off-by-default setting are the answer.
- **A weak third card.** If only two of three are good, the diversity rules may force a poor third. Showing fewer is acceptable.
- **State storage and privacy.** The paused job holds product facts and the strategy reply; it should follow the same retention rules as a finished brief.
- **Recommendation trust.** The recommendation is a transparent score, not a prediction of performance, and must not be presented as one.
