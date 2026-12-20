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

## Batch 003 integration (this branch)
| File | What |
|---|---|
| `BATCH_003_INTEGRATION_REPORT.md` | The full report: import, library, creative review, before/after, wrong selections, gaps, tokens, readiness |
| `IMPORT_VALIDATION_REPORT.md` | Phase 1: the official dry run, the requirements, the links cross-check |
| `CREATIVE_QUALITY_AUDIT.md` / `creative-audit.json` | Phase 2: all 50 examples, status, question-ending analysis, proposed changes |
| `COMPARISON_SUMMARY.md`, `COMPARISON_20_VS_70.md/.json`, `COMPARISON_20_VS_70_INITIAL.*`, `WRONG_SELECTIONS.json` | Phase 4: the 38-product before/after, per product |
| `SEALED_EVAL_PREPARATION.md`, `FREEZE_MANIFEST.json` | Phase 5: frozen configurations, label suitability, how to run |
| `delivered/` | The delivered Batch 003 files, byte-for-byte, with checksums |
