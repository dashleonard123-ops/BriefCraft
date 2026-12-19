# Importing Batch 003 without touching retrieval code, and growing past 500 examples

## 1. Importing, step by step
1. **Validate in a throwaway copy:** `npm run research:import-examples -- path/to/BC-BATCH-003.json --expect-batch-003`. The file is checked by the same registry that loads the real library, inside a temporary copy, so a bad file cannot reach the real one. It prints what the file would change: examples per challenge tag, per universal technique, per technique id and per kind of product, which of the five required entries are still without an example, and every problem with the example id and the rule it broke. Exit code 1 on any problem.
2. **Install:** the same command with `--install`, only after a clean check. It copies the file to `src/engine/research/teaching/BC-BATCH-003.json` and records its checksum. **A delivered batch is never overwritten**; corrections arrive as a new batch with new ids.
3. **Confirm:** `npm run research:check`, then `npm run research:reference` (regenerates the technique-id reference and the retrieval spec so they list the new examples), then `npm run test:all`. A test fails if the committed reference documents have drifted from the library.
4. **Nothing else.** There is no step that edits retrieval, scoring, thresholds, links or bindings.

## 2. Why no retrieval logic needs rewriting
Retrieval reads data, not example-specific code. For an example with a `retrieval` block the registry **derives its link** from that block: its technique ids, product signals, challenge tags, universal technique, kinds, `notFor`, `needs` and `ownWords`. The selector scores every candidate with the same fixed formula (see `RETRIEVAL_SPEC.md`) and applies the gates the example declares.

| To add... | What changes | Code change |
|---|---|---|
| Examples (any number, any batch) | One new teaching file | none |
| A knowledge entry for them to cite | A new knowledge batch (existing process) | none |
| A challenge tag | One entry in `vocab/challenge-tags.json` | none |
| A forbidden brand name | One line in the same file | none |
| A new product signal | A reading in `signals.ts` and its name in the signal list | a few lines, once, by engineering; the examples then declare it |
| Explicit ids for the first twenty | A separate links file with `techniqueSource: researcher_declared` | none |

The original twenty keep their separate links file (labelled as engineering inference). The original retrieval is preserved as configuration D, pinned to those twenty by a test and a recorded snapshot.

## 3. What the importer rejects (so retrieval never has to guess)
A missing retrieval block; a technique id or challenge tag that does not exist; only generic product signals; a kind of product none of the named techniques is bound for; a technique that needs an offer or destination without the example declaring it; an unreviewed status other than draft; a real brand name; `ownWords` that do not appear in the example; weak and improved scripts that are the same or too short; any six-word run copied from another example, a knowledge entry, a creator handoff script, a benchmark or the voice teaching lines; a wrong id range for Batch 003; and, with `--expect-batch-003`, any deviation from fifty examples, the group counts and the five required entries.

## 4. Scaling to 500+ examples
* **The library is never sent to a model.** A brief gets at most two worked examples (about 100 to 160 tokens each, shortened) or one general lesson, whatever the library size. Measured with synthetic fixtures (not research): the example block was **247 tokens at 120, 620 and 2,020 examples**.
* **Candidates come from an index.** An example can qualify only through a specific signal it declares, so selection looks only at examples indexed under a specific signal the product has. Measured: **0.4 ms per selection at 120 examples, 0.6 ms at 620, 1.8 ms at 2,020**, against a standard brief that takes seconds of model time.
* **Load.** The registry validates every example including the originality check. Measured: **30 ms at 120, 200 ms at 620, 1.3 s at 2,020 examples** (once per server start). Memory stayed under 60 MB heap at 2,020.
* **Diversity at scale.** Two examples with the same `pattern` are never shown together, a recently used example is penalised, and the weakest example is dropped first under the token budget.
* **The explanation list is bounded.** The per-brief record of considered and declined examples is complete for libraries up to 200 examples and covers only the candidates beyond that.
* **What does not scale automatically:** (a) the product signals are word-based, so more examples will not help products whose facts match no declared signal; (b) the originality check compares every example with every other, which is comfortable to a few thousand and would need an index beyond that; (c) human review of 500 examples is the real cost, which is why every import is `draft_pending_human_review`.
* **Planned for later, inactive now:** challenge tags are stored on every example so that a future READ step can emit tags for the product and match on them directly. That would reduce dependence on word-based signals. It is not built and would need live testing.

## 5. The one design choice to be aware of
Gates (`kinds`, `notFor`, `needs`) can only remove an example from consideration. Declaring more of them can never make retrieval more permissive, so a researcher's caution cannot loosen anything.
