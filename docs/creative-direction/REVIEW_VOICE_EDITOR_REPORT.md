# Review, voice, editor, direction cards and batch-002 architecture: implementation report

Branch `claude/voice-and-creative-editor` (from `claude/bindings-and-direction`). Nothing was deployed or merged. **No live NVIDIA call, no Firecrawl credit, no research approval, and no change to the default engine.** Every new behaviour is opt-in and experimental, and a test compares prompts and output with every option off.

## What was done, by phase

| Phase | Result | Where |
|---|---|---|
| 1. Consumer psychology review | All 15 motivations reviewed one by one (meaning, influence, supporting product characteristics, audiences, when not to use, evidence, frameworks, hooks, dialogue, visual, CTA, three original cross-industry examples each); overlaps, gaps and restrictive rules measured on 29 products; five eligibility rules tightened, one family split; every motivation now carries a draft status and none is approved | `MOTIVATION_REVIEW.md`, `motivations.json` |
| 2. Binding review | All 12 techniques tabulated (principle, evidence, eligibility, suitable and unsuitable example, risks, decision, reason); why AF-002, HP-002 and CW-002 stay pending and HP-001 is restricted; one binding changed (CV-001 now blocked for children's products); nothing approved | `docs/research/batch-001/BINDING_REVIEW_V2.md` |
| 3. Writing voice | Eight selectable voices, a selector that follows the customer's style wording, a seven-principle teaching block, six voice checks, twelve manual weak-versus-improved pairs and six real model lines (labelled), teaching kept apart from benchmarks | `src/engine/voice/`, `VOICE_AND_EDITOR_REPORT.md` |
| 4. Creative editor | Same single review call; twelve creative questions and one factual one; every criticism must quote two or more words of dialogue or a filming instruction; factual and creative separated by code; the editor's wording never shown to the customer | `prompts.ts`, `critic.ts`, `pipeline.ts` |
| 5. Direction selection | Direction cards built with no extra call (tested), `chooseDirection`, and a full implementation plan with no website change | `direction/choices.ts`, `DIRECTION_SELECTION_PLAN.md` |
| 6. Batch 002 architecture | Categories mapped to stages, per-binding stages, teaching and benchmark folders with enforced separation, source-locator checks; no batch-002 content created | `categories.json`, `registry.ts`, `BATCH_002_ARCHITECTURE.md` |
| 7. Validation | All regression suites pass; 57 new tests; weak-versus-improved dialogue for twelve industries | below |

## Verification (all offline)

`npm run test:all`: typecheck clean; `test:brief` 97; `library:check` 24; `test:app` 13; `test:foundations` 27; `test:v2` 102 pass (8 todo, unchanged); `test:research` 68 (library 23, retrieval 38, batch-002 architecture 7); `test:direction` 40 (direction 23, voice and editor 17). Call budget: the four-call standard run is asserted with the default engine and with voice on; every experimental mode together is asserted to stay between four and six. Research source files are unchanged (`SHA256SUMS`).

Targeted tests for the new behaviour: voice selection by style wording, shape, motivation, objective and audience, with risk blocking and an explicit override; the voice block carries every principle and no quoted attribution phrase; improved teaching lines contain only their own facts and no invented past; teaching and benchmarks share no text and no benchmark line reaches any prompt; each voice check; the editor prompt carries the shots and the quoting rule; vague, one-word and invented quotes are discarded; factual and creative are split; the editor's wording does not reach the customer; the cards carry every display field and cost no extra call; batch-002 source, category, stage, teaching and benchmark rules.

## Remaining limitations

1. **Nothing has met a real model.** The voice block, the new editor questions and the direction-mode strategy prompt are untested against NVIDIA models. The pilot's lesson applies: a model may ignore a block or fail a layout rule, and a retry costs a call.
2. **Heuristics, not judgement.** The voice checks and the creative editor's code verification find stock language, hype, slang and unquoted criticism. They do not decide whether dialogue is good.
3. **The motivations, voices and bindings are my judgement and are all drafts.** A person has to read them.
4. **A longer prompt.** Estimates only: strategy +600 to 900 input tokens in direction mode, writer +400 to 600 for a voice, editor +150 with the shots.
5. **Thin products get less.** Two of 29 test products get no motivation menu; seven get no research technique. That is intended, but it means these features help rich briefs most.
6. **Not built:** the website feature, the phase split of the pipeline, writer-stage research retrieval, and the editor questions for batch-002 categories.
7. **The pilot findings still hold.** Nothing here shows that a different model or a better prompt is the limit; that needs the approved live comparison, which has not been run.
