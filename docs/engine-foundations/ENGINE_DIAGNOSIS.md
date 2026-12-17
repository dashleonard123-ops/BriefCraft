# Engine diagnosis: where each live-test weakness comes from

Method: read every stage of `src/engine` against the saved live brief (`docs/live-test/stored-original.json`) and the 51 saved briefs in `evals/output-*`. No live calls. "Fixed" means fixed in this branch; "open" means left for the creative-writing phase.

| Stage | Weakness seen | Root cause (file) | Status |
|---|---|---|---|
| Research extraction | Price on the page left as "needs confirmation" | Nothing reads the page's structured data. `groundFacts` only validates what the model chose to extract (`evidence.ts`, `pipeline.ts`). The page text is also capped at 15,000 characters with boilerplate first and JSON-LD sliced to 4,000 (`fetchProduct.ts`) | Fixed for price and availability (read directly from the JSON-LD text the model sees). Cap is open |
| Research extraction | "Product is available in the US despite the source being an Australian store" | The model invented an assumption, and `input.market` defaulted to "US" (`schema.ts`, and `market: "US"` hard-coded in `src/server/validate.ts`) | Fixed |
| Product understanding | One fact held a dose and a count: "never requiring more than 35ml per load, giving approximately 30 washes" | Facts are free text. Nothing separates the source's wording from interpretations of it, so no stage knew "approximately 30" must be attributed | Fixed (fact ledger) |
| Knowledge retrieval | Laundry got the empty `general` lesson, so the script stage had **no spoken example** | `selectLesson` (`writing.ts`) matches exact tag words from 12 category lessons. Laundry, detergent and cleaning are not tags. The fallback has no `spoken`, so `voiceExample()` returned only a one-line principle | Fixed (principle-based transfer) |
| Knowledge retrieval | Could not tell why techniques were chosen | The pipeline logged only technique ids (`pipeline.ts`) | Fixed (`meta.retrieval`) |
| Strategy | Sound. It chose a measured-dose demonstration from the verified facts | n/a | none needed |
| Hook generation | Awkward lead hook ("Does one bottle last for loads?"), five hooks all about dose or size, three attempts needed | The model. The 4 S's check is lexical and passes grammar it cannot judge. Ranking ties keep the model's own order (`craft.ts: rankHooks`) | Open |
| Script generation | Spec-list dialogue, no payoff, hook question never answered | Partly the missing voice example above. Mostly open: no check that a hook's question is answered in the script | Partly fixed (example restored). Open |
| Script generation | "just one cap" | No check converted a measured dose into a household unit. `unsupportedClaims` handled numbers and a few result phrases only | Fixed (`interpretationIssues`) |
| Shot generation | Fine. The review later mislabelled which shot it meant | see Compliance review | n/a |
| Compliance review | Contradictory and misattributed output | One model call writes the claims, fixes, guidance **and** free-text flags (`prompts.ts: reviewPrompt`). It sees evidence labels but nothing forces its prose to agree with them; hooks and shots are numbered separately and it mixed them up (it quoted hook 2's camera note as "Shot 2"); it numbered "can adapt" lines from 1 while the prompt says beats are indexed from 0; the disclosure text followed `market` = US | Fixed deterministically (`reconcileReview`) |
| Repair logic | Bounded and working. Risk: review fixes use zero-based beat indexes while everything else the customer sees is one-based. A saved serum run attached a fix to the wrong beat | `reviewPrompt`, `evaluateFixes` | Open |
| Creator readiness | "No blockers" beside five flags; missed the dosage conversion | `computeReadiness` ignored review flags and had no interpretation checks (`studio.ts`) | Fixed |
| Application rendering | `[object HTMLDivElement]` | `h()` flattened one level only; a list inside a list became text (`site/app/app.js`) | Fixed (`dom.js`) |
| Application | Edits could add "removes every stain" | The edit re-check only used the old claim checks | Fixed through the same checks |
| Application | Market always US | `validate.ts` | Fixed (customer chooses; link only suggests) |

## What this says about the model
See section 7 of `ENGINE_FOUNDATIONS_REPORT.md`.
