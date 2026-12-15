# Briefcraft

AI-powered UGC creator briefs: a product page or a few details in, a ready-to-film brief out (research, strategy, five hooks, timed script, shot list, creator guidance, claims and usage terms).

The full product spec and build plan are in [`docs/briefcraft-build-prompt.md`](docs/briefcraft-build-prompt.md). What works today is in [`docs/STATUS.md`](docs/STATUS.md).

## Phase 1: the brief engine (command line)

Requires Node 20+ and an NVIDIA API key from build.nvidia.com.

```bash
npm install
cp .env.example .env   # then put your key in .env (never commit it)
```

Generate one brief:

```bash
npm run generate -- --info "Yellow canvas tote, open top, two straps" --name "Canvas tote" --seconds 40
npm run generate -- --url https://example.com/products/thing
```

Run the six test products and write `evals/REPORT.md`:

```bash
npm run evals
```

Load `.env` first, e.g. `set -a; source .env; set +a`, or run with `node --env-file=.env`.

## Layout

- `src/engine/schema.ts`: versioned brief schema (zod)
- `src/engine/prompts.ts`: creative director and stage prompts
- `src/engine/pipeline.ts`: staged generation with validation and per-stage repair
- `src/engine/checks.ts`: deterministic quality checks (hooks, timing, word count, banned phrases, shot coverage)
- `src/engine/fetchProduct.ts`: SSRF-safe product page fetching
- `src/engine/llm.ts`: provider interface (NVIDIA wired up; OpenAI-compatible)
- `evals/`: test products, runner and report
