# Script-stage thinking: one controlled comparison

One run per mode, three fresh thin-input products (`evals/fresh-products.json`), identical inputs, all other stages direct-answer. Full scripts and hooks side by side: `evals/output-thinking/COMPARE.md`. Raw briefs: `evals/output-thinking/{off,on}/`.

## Measured

| | Thinking OFF | Thinking ON |
|---|---|---|
| Completed | 3/3 | 3/3 |
| Spoken words in 85-115% range | 3/3 | 3/3 |
| Checks passed (eval scorecard) | 16/16 each | 16/16 each |
| Creator-ready | 0/3 | 0/3 |
| Total time (sum) | 261s | 503s |
| Prompt tokens | 111k | 89k |
| Completion tokens | 26.8k | 57.3k (40k of it reasoning) |

## Findings (be honest about what this shows)

- Thinking did not improve any measured gate. Both modes completed and landed in range, so thinking buys no reliability.
- Thinking roughly doubled time and more than doubled output tokens.
- Natural dialogue (subjective): thinking ON wrote more story-like lines, but it also invented more. Examples: "I opened my banking app and stared at one long list of charges" (invented experience) and "I added a coffee receipt, and it sorted into Food. Then I added a grocery receipt. It went to Groceries." (invented product result). OFF was plainer but made fewer invented results. OFF still has one: "It fits beside my keys and wallet without bulging".
- Neither mode is creator-ready on any product. The blockers are real and left as is: unsupported CTA destinations ("product page", "Search ... to see if it fits your bag"), a hook flagged as implying a result, and "No measuring cup required". In several cases the automated rewrite was refused because it broke the timing, so a person has to resolve them.
- Some blockers are hook-review flags on honest questions (e.g. "Will this flat bottle fit my bag?"). The reviewer is stricter than the claims detector. I did not loosen it.

## Recommendation

Keep script thinking OFF by default (`BRIEFCRAFT_SCRIPT_THINKING=on` stays available). One sample per mode is not statistically meaningful, so this is a directional result only.

Open work: the zero-creator-ready outcome is the real problem. The next step is a rewrite that keeps the story and timing while removing the CTA destination and result claims. That needs a decision from the owner, not another live rerun.
