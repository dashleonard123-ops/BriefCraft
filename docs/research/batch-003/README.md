# Batch 003 preparation

| File | For | Audience |
|---|---|---|
| `BATCH_003_RESEARCHER_SPEC.md` | What to write: nine groups, fifty examples, technique ids, quality bar, delivery checklist | The advertising research process |
| `TECHNIQUE_ID_REFERENCE.md` / `technique-ids.json` | The only ids an example may name; the five universal techniques; the challenge tags | The researcher and the importer |
| `EXAMPLE_SCHEMA.md` / `bc-te-batch-003.schema.json` / `batch-003-example.template.json` | The exact JSON, every rule the importer applies, a blank example | The researcher |
| `RETRIEVAL_SPEC.md` | How an example is selected: signals, formula, floors, requirements, the current twenty links | The researcher and engineering |
| `IMPORT_AND_SCALING.md` | Import process; why no retrieval code changes; scale to 500+ | Engineering |
| `LINK_BINDING_INVESTIGATION.md` | Adding explicit ids to the first twenty through a separate file | Engineering |
| `COVERAGE_VERIFICATION.md` / `.json` | The corrected coverage figures | Engineering |
| `KIND_AND_NO_SIGNAL_REPORT.md` | Product-kind classifier (physical, software, service; digital products as software) and the no-signal fallback, with measured accuracy | Engineering |
| `SEALED_EVAL_SET.md` | The unused, independent evaluation set | Engineering |

The reference files are generated: `npm run research:reference`. A test fails if they drift from the library.
