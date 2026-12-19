# Worked teaching example: exact JSON structure (Batch 003 and later)

This is the structure of the file you deliver and the rules it is checked against. The first twenty examples (BC-TE-001 to BC-TE-020) were delivered without technique ids; **every new example must declare them** in a `retrieval` block, so the system never has to guess what an example teaches.

Companion files: `bc-te-batch-003.schema.json` (machine-readable JSON Schema), `batch-003-example.template.json` (one blank example to copy), `TECHNIQUE_ID_REFERENCE.md` (the ids you may use) and `BATCH_003_RESEARCHER_SPEC.md` (what to write).

## 1. The file

One JSON file for the whole batch, named `BC-BATCH-003.json`:

```json
{
  "schemaVersion": "1.0.0",
  "batchId": "BC-BATCH-003",
  "purpose": "one sentence on what this batch teaches",
  "examples": [ { "...one example, see below..." } ]
}
```

Exactly 50 examples, ids `BC-TE-021` to `BC-TE-070`, each used once. A later batch uses the next free ids and its own `BC-BATCH-NNN`.

## 2. One example

Every field of the original twenty is kept, with the same meaning, plus `retrieval`.

| Field | Type | Rule |
|---|---|---|
| `id` | string | `BC-TE-` and at least three digits. Batch 003: 021 to 070. Unique. |
| `product` | string | A **fictional** product, named by type ("Compact drill", "Photo service"). No real brand or product, ever. |
| `productFacts` | array of strings, at least 1 | The only facts the example may rely on, one per entry, stated plainly. |
| `creativeChallenge` | string | The writing problem, and the unsupported shortcut it avoids, in the form "Show X without relying on this unsupported shortcut: Y." |
| `targetViewer` | string | Who is watching and what they are deciding. |
| `consumerMotivation` | string | What the viewer wants, and the possible emotional reward (labelled as possible). |
| `weakScript` | string, at least 3 words | The weak line(s): generic, unsupported or brochure-like. |
| `improvedScript` | string, at least 6 words, different from the weak script | The stronger line(s), as a person would say them to camera. Original wording. |
| `explanationOfImprovements` | array of strings, at least 1 | Why the stronger version works, one point per entry. |
| `appliedPsychologicalPrinciple` | string | The decision-level principle, as in the first twenty. |
| `appliedStorytellingTechnique` | string | In your words. (The engine reads `retrieval.principleId`, not this sentence.) |
| `appliedVisualTechnique` | string | What the camera shows. |
| `requiredEvidence` | string | What must exist before this can be filmed (a measured value, a record, a consent). |
| `transferRestrictions` | string | What must never be copied or claimed when this idea is used for another product. |
| `featureToBenefit` | object | `feature`, `functionalConsequence`, `relevantCustomerSituation`, `potentialCustomerBenefit`, `emotionalRelevance`, `observableDemonstration` (all strings). A consequence the facts do not state is a hypothesis; say so. |
| `reviewStatus` | string | Always `"draft_pending_human_review"`. The importer rejects anything else. |
| `retrieval` | object | **Required.** See section 3. |

## 3. The `retrieval` block (the explicit declaration)

| Field | Type | Rule |
|---|---|---|
| `techniqueIds` | array of 1 to 4 ids | The knowledge entries this example shows being applied. **Only ids listed in `TECHNIQUE_ID_REFERENCE.md`** (37 today). Name the entry the example teaches most directly first. Use `BC-AF-004`-style ids exactly. |
| `principleId` | one of five | `reference_state`, `prediction_reveal`, `words_direct`, `extend_scene`, `evidence_stop`. The universal storytelling technique the improved script uses (table in the reference). Exactly one. |
| `challengeTags` | array of 1 to 3 tags | From the controlled vocabulary (listed in section 3 of `TECHNIQUE_ID_REFERENCE.md`). **The first tag is the example's group** (one of the nine Batch 003 tags); a second or third tag may add a secondary challenge. |
| `pattern` | snake_case string | A short id for this example's specific challenge (for example `first_cut_on_a_board`). Two examples with the same `pattern` are never shown together; give a different one to each example in a group unless they really are the same challenge. |
| `productSignals` | array of 1 to 6 signals | The facts about a product that make this example relevant to it. **At least one must be a specific signal** (not `visual`, `observable_result`, `rich_facts`, `price`, `steps` or `instruction`). Allowed values and what sets them are in `RETRIEVAL_SPEC.md`; the "recommended product signals" column of the tag table gives the usual choice for each group. |
| `kinds` | array, at least 1 | The kinds of product the lesson transfers to: `physical`, `software`, `service`. Be honest: `service` only if the idea works with nothing to hold. |
| `motivations` | array of strings | Optional. Consumer-motivation ids from the engine's list (saving_money, saving_time, convenience, frustration_avoidance, curiosity, confidence, identity, comfort, organisation, enjoyment, simplicity, social_connection, problem_solving, personal_preferences, purchase_uncertainty). |
| `ownWords` | array of 3 to 12 strings | Words that name **this** example's fictional product and setting. They are blocked in any script for another product. At least one must appear in the example's own text. |
| `notFor` | array | Risk classes for which the example must never be offered: `health`, `cleaning`, `beauty`, `children`, `food`, `security`, `safety`. Add every class that applies. The importer also applies the blocked classes of every technique you name. |
| `needs` | array | `offer`, `destination` or `customer_notes`, if the example assumes the customer supplied one. **Required** whenever a named technique needs it (BC-CV-004 needs `offer`; BC-CV-003 and BC-CV-005 need `destination`). |

No other keys are allowed inside `retrieval`.

## 4. What the importer checks

Any failure rejects the whole file, names the example and the rule, and installs nothing.

1. The file parses and every example has every required field with the right type.
2. Ids are unique, `BC-TE-021` to `BC-TE-070` for Batch 003, and not already in the library.
3. `reviewStatus` is `draft_pending_human_review`.
4. Every `techniqueIds` entry exists in the library; every `challengeTags` entry exists in the vocabulary.
5. At least one `productSignals` entry is specific.
6. The example transfers to a kind of product that at least one of its techniques is bound for.
7. Every `needs` a named technique requires is declared.
8. The weak and improved scripts are different and long enough.
9. No real brand or product name from the forbidden list appears anywhere in the example (the brands named in the research sources, and well-known names such as Nike, Apple, Amazon and TikTok). Use fictional products.
10. At least one `ownWords` entry appears in the example's own text.
11. **Originality**: no six-word run of the weak or improved script appears in another worked example, in any knowledge entry's example text, in the creator handoff scripts, or in the evaluation benchmarks.
12. For Batch 003 only (`--expect-batch-003`): all fifty ids are present; the first challenge tag counts match the plan (5, 5, 5, 5, 10, 5, 5, 5, 5); each of the five entries BC-CW-006, BC-CV-003, BC-CV-004, BC-AF-005 and BC-CW-007 is named by at least one example.

You can run the same check yourself with `npm run research:import-examples -- path/to/BC-BATCH-003.json --expect-batch-003`, or send the file and ask for it to be run.

## 5. What the system does with it (so you know what each field is for)

* `techniqueIds`, `productSignals`, `ownWords` decide **when** the example can be offered and what it may never be copied into.
* `principleId` decides which **general lesson** can be taught from it if the example itself is not a fit.
* `challengeTags` and `pattern` keep the library diverse and are reserved for a future product-tagging step.
* `kinds`, `notFor`, `needs` are **gates**: they only ever remove an example from consideration; they can never add one.
* The runtime never sends the library to a model. A brief gets **at most two** examples (about 100 to 160 tokens each) or one general lesson, however many examples exist.
