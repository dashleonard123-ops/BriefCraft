# Research library

Reviewed-ad research that BriefCraft can offer to its strategy and writing steps. It is **opt-in** (`generateBriefV2(..., { research: true })` or `BRIEFCRAFT_RESEARCH=on` for the app) and never changes the default engine.

The research is hypotheses drawn from observing paid creatives. It is not proof that anything works, and every entry says so. Nothing here may add a fact, claim, result, offer, link or customer experience to a brief.

## Four kinds of file, kept apart on purpose

| Folder / file | What it is | Who edits it | Edited after delivery? |
|---|---|---|---|
| `batches/BC-BATCH-NNN.json` | One research batch exactly as delivered: sources with evidence grades, and technique entries | The researcher | **Never.** Corrections arrive as a new batch |
| `bindings/BC-BATCH-NNN.json` | When each entry is worth offering: the fact signals it needs, its story shape, motivations, product kinds, CTA policy | Engineering | Yes |
| `reviews.json` | Human review status per entry (`approved`, `needs_changes`, `rejected`) | A reviewer | Yes |
| `exemplars/BC-BATCH-NNN.json` | The fictional example scripts from the batch, for tests and benchmarks | Engineering | No |

Source documents and checksums live in `docs/research/batch-NNN/`.

## What happens at generation time

1. The registry loads every batch, validates it, and applies bindings and reviews.
2. After the product facts are read, the engine computes the same fact signals it already uses (quantity, steps, variants, choice options, instructions, and so on). A technique is offered only if one of its binding's rules is satisfied, the product's risk class (health, children, cleaning, beauty, food) does not block it, and its score reaches a minimum. A passing mention does not count; a weak match leaves a slot empty.
3. Up to three techniques are offered, each from a different category **and** a different story shape, plus at most one *closing* technique that takes no slot. Objective, recent use, evidence grade, tag matches and overlap with an angle already on offer adjust the ranking. See `docs/research/batch-001/BINDING_REVIEW.md`.
4. The strategy prompt shows each technique's idea, steps, one example shape, a "do not borrow" word list, and its restrictions. Exemplar scripts and their brand names are never shown to a model.
5. A concept may name the technique it builds on (`technique_use`). The writer then gets the steps and restrictions. If the technique's CTA policy is "continue the demonstration", the closing step is guided, and may name only a destination the customer supplied.
6. A script that reuses three or more of a card's own example words that the product's facts do not contain gets a `borrowed_example` review flag.
7. Everything offered is recorded in `meta.v2.research` (id, batch, review status, best evidence grade, score, reasons, and which one was chosen).

Review status gate: **production offers `approved` entries only.** Entries still `draft_pending_human_review` are offered only in the explicit experimental mode (`research: { experimental: true }` or `BRIEFCRAFT_RESEARCH=experimental`), and a brief generated that way carries a warning. `rejected` and `needs_changes` are never offered. Nothing is approved automatically: approval is a line in `reviews.json` written by a person. Until the first approval, production research offers nothing.

If the library cannot load, the brief still generates, with no techniques and the error recorded.

## Add a new batch (for example batch 002)

1. Save the delivered file unchanged as `batches/BC-BATCH-002.json`. The file must start with its batch id. Entry ids must be new (`BC-CP-101`, not a reused id); unknown extra columns are allowed and kept. Put the PDFs and a `SHA256SUMS` file in `docs/research/batch-002/`.
2. Run `npm run research:check`. It lists every problem at once: invalid fields, duplicate ids, a source an entry cites that the batch does not contain, a schema major version this reader does not know, bindings or reviews that point at nothing.
3. Add one binding per new entry to `bindings/BC-BATCH-002.json`. An entry with no binding loads with a warning and is offered under default rules (no signal needed, ranked lower); write a binding before relying on it. Choose signals from `SIGNALS` in `schema.ts`; if a batch needs a signal the engine does not compute, add the signal first, with a test.
4. If the batch includes fictional scripts, transcribe them to `exemplars/BC-BATCH-002.json`.
5. Record each human decision in `reviews.json`. Do not edit `reviewStatus` inside the batch file.
6. Run `npm run test:research`, `npm run test:v2` and `npm run typecheck`.

A new schema major version needs a reader change, which is deliberate: an unknown format is rejected rather than guessed.

## Commands

```bash
npm run research:check   # validate every batch, binding, review and exemplar
npm run test:research    # library and integration tests (offline)
```

## Preparing for research batch 002

Batch 002 is expected to bring natural dialogue principles, emotional storytelling, feature-to-benefit translation, hook-to-payoff relationships, worked teaching examples and creator performance techniques. The architecture is ready; **no batch-002 content exists**. See `docs/research/BATCH_002_ARCHITECTURE.md`. In short: `categories.json` maps categories to stages; bindings have `stages`; `teaching/` holds original worked examples (origin `manual` or a named preserved excerpt); `benchmarks/` holds evaluation examples that must declare `neverShownToModels: true` and may not share text with a teaching example; a source needs a real locator and an access date.

## Batch 002 additions (experimental)

Batch 002 added three more kinds of file, all read by the same registry and all kept apart from the knowledge entries:

| File | What it is | Edited by |
|---|---|---|
| `teaching/BC-BATCH-NNN.json` | Worked teaching examples in the researcher's shape (`weakScript`, `improvedScript`, reasons, restrictions). Never benchmarks | The researcher |
| `links/BC-BATCH-NNN.json` | Engineering links: which shared creative **challenge** each worked example teaches (pattern, techniques, specific product signals, its own words). Selection is by challenge, never by industry | Engineering |
| `hookpayoff/BC-BATCH-NNN.json` | Hook-to-payoff rules and scenarios used by the experimental payoff checks | The researcher |

Bindings gained `role: "craft"` (writer/filming aids), `needs` (offer, destination), `lessonOverlap` (a V2 lesson card the technique stands in for) and `stages`. See `docs/research/batch-002/REPORT.md`, `BINDING_REVIEW.md` and `LIVE_EXPERIMENT_PLAN.md`. The runtime pieces live in `src/engine/research/examples.ts` and `src/engine/intelligence/`, and switch on only with `V2Options.intelligence` (or `BRIEFCRAFT_INTELLIGENCE=experimental`) together with the research option.
