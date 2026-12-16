# Rewrite and claim-detection pass: offline checks, then one live run

Thinking stays OFF. One live run (three new, minimal products, parallel). Raw output: `evals/output-rewrite/` (REPORT.md has the complete scripts).

## What changed
1. Evaluation and generation share one readiness rule. The review's unresolved items are stored in `meta.review_blockers`, `computeReadiness` always includes them, and the eval also honours a brief generation marked not ready. Re-scoring the earlier thinking comparison now gives 0/6 creator-ready instead of a misleading 16/16.
2. Claims are classified per sentence (`classifyLine`): question, demonstration, verified_fact, unsupported_result, invented_experience. "Will this bottle fit in my bag?" and "Let's see if it fits" pass. "It fits beside my keys without bulging", "it sorted into Food" and "takes up half the pocket" are flagged. A hook flag from the reviewer blocks only when the hook itself states something unsupported.
3. Creator guidance now adds "film the genuine result" notes wherever the script sets up a test.
4. A `repair` stage rewrites the body after review with flexible restructuring and word redistribution, then the whole script is re-validated (word range, hook, closing step, claims). A rewrite is adopted only if it leaves fewer problems.
5. Prompts: situation, question, test, real answer storytelling in the present tense; a natural CTA menu with no invented destination, offer or urgency.
6. After the live run I tightened two gaps I found by reading the output: invented habits ("He usually gulps...") and unmentioned people ("waking him up").

## Offline results (saved examples, no model calls)
65/65 tests pass (the earlier 39 plus 26 new). Re-scored saved sets with the stricter checks are listed in the final report. These are detector results, not creative ratings.

## Live result
See `evals/output-rewrite/REPORT.md`. As generated: 3/3 complete, 2/3 in word range, 1/3 marked creator-ready. After the tightened detector, the saved book-light brief is not creator-ready either (0/3).
