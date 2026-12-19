# Research batch 002: architecture (no research content yet)

**No batch-002 research exists and none is invented here.** This document and the code behind it prepare a place for it. The repository contains no `BC-BATCH-002` file, no placeholder entries, no fake sources; a test asserts that.

## What batch 002 is expected to carry

Natural dialogue principles; emotional storytelling; feature-to-benefit translation; hook-to-payoff relationships; original worked teaching examples; authentic creator performance techniques.

## What is ready

| Need | How the library supports it now |
|---|---|
| New kinds of knowledge | `categories.json` names five new categories (Natural dialogue, Emotional storytelling, Feature-to-benefit translation, Hook-to-payoff, Creator performance), each mapped to the stages that may use it. An unknown category still loads with a warning, so a batch is never blocked, but it is not offered until a binding gives it stages |
| Different consumers of knowledge | A binding now has `stages` (`direct`, `write`, `edit`). Dialogue and performance principles are bound to the writer, hook-to-payoff to the strategy step and the editor. Retrieval accepts a `stage` and offers only entries bound to it |
| Worked teaching examples | `teaching/BC-BATCH-NNN.json`: original writing, each tied to entry ids, each declaring `origin` as `manual` or `model_generated_excerpt` (the latter must name its preserved source file). Nothing else is accepted |
| Independent evaluation benchmarks | `benchmarks/BC-BATCH-NNN.json`: must declare `neverShownToModels: true`. The loader refuses a benchmark file without it |
| Keeping the two apart | The loader refuses a batch in which a benchmark line also appears in a teaching example. The writer sees at most one teaching pair at a time; benchmarks never reach a prompt (tested against a real run with every experimental mode on) |
| No invented sources | A source must have an http(s) locator that is not a placeholder host (example, test, invalid, localhost) or a placeholder title, and an access date. Entries must cite sources that exist in the batch. Batch files are stored exactly as delivered, with checksums |
| Human approval | Entries arrive as drafts; approval is a line in `reviews.json` written by a person; production offers approved entries only |
| Expanding signals | Bindings gate on fact signals; a batch that needs a signal the engine lacks adds the signal first, with a test (as `choice_options` and `instruction` were added for batch 001) |

## How each new kind of knowledge would be used (proposed, not built)

- **Natural dialogue principles** become writer-stage entries; the voice block already carries seven core principles, and approved entries could extend them (one or two extra lines, chosen by voice and story shape) without growing the prompt much.
- **Emotional storytelling** entries are strategy-stage and writer-stage: they inform the viewer moment and the payoff type, never an invented feeling or history.
- **Feature-to-benefit translation** is the most claim-sensitive. Entries must be bound so they translate a feature into *what the creator does or what the viewer will see*, not a benefit the facts do not state; a guardrail is required on every such binding and the retrieval test set must include negative cases for health, cleaning, beauty, children and food.
- **Hook-to-payoff relationships** feed the strategy step (what a hook may promise) and the editor's `hook_payoff` question.
- **Creator performance techniques** (delivery, pacing, camera presence) are writer-stage and filming-stage guidance; they should appear in delivery notes and the checklist, not in the spoken words.

## Intake checklist for batch 002 (what a person does)

1. Receive the batch file; store it unchanged as `batches/BC-BATCH-002.json` with its PDFs and a `SHA256SUMS` file under `docs/research/batch-002/`.
2. `npm run research:check`: fix nothing in the batch; if it fails, the batch goes back to the researcher.
3. Check every source locator by hand (the code refuses placeholders but cannot prove a link is genuine).
4. Write bindings, with `stages` and guardrails, and a rationale a reviewer can read; add retrieval tests with positive and negative cases across at least twenty product categories.
5. Put teaching examples in `teaching/`, benchmark examples in `benchmarks/`; run `npm run test:research` to confirm they share no text.
6. Record human decisions in `reviews.json`. Leave anything undecided as a draft.
7. Run `npm run test:all`.

## What is not built

Writer-stage retrieval (offering approved principles to the writer, not only techniques to the strategy step); a stage-aware prompt for the editor; feature-to-benefit guardrail templates; a reviewer view that shows a binding beside its research entry. Each needs approved research to be worth building.
