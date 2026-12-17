# Briefcraft

AI-powered UGC creator briefs: a product page or a few details in, a ready-to-film brief out (research, strategy, five hooks, timed script, shot list, creator guidance, claims and usage terms).

The full product spec and build plan are in [`docs/briefcraft-build-prompt.md`](docs/briefcraft-build-prompt.md). What works today is in [`docs/STATUS.md`](docs/STATUS.md).

## Use the BriefCraft skill in Claude Code

From a checkout of this branch, open Claude Code in the repository root. For a quick creative draft, replace the example link and sentence with a product URL and a short explanation.

```text
/briefcraft draft https://example.com/product A yellow canvas tote for students who carry a large sketchbook.
```

To see how to improve a saved brief without calling the generation provider, use `/briefcraft audit evals/output/saas.json`. For a code change, use a focused request such as `/briefcraft improve the checks for missing CTAs after review`.

The [project skill](.claude/skills/briefcraft/SKILL.md) guides Claude Code. The [worked example](.claude/skills/briefcraft/example.md) shows a complete 30-second brief. The application runs the TypeScript pipeline and its own [runtime prompts](src/engine/prompts.ts). A manual Claude Code draft can differ from a live provider result.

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

With a configured provider, generate from both subscriber inputs and include a local script-first preview for brand review. The example URL is a placeholder.

```sh
npx tsx src/cli.ts --url "https://example.com/product" --info "An open-top tote for art students" --preview yes
```

The CLI keeps the JSON and internal Markdown as before. The optional `.preview.md` is an internal draft. It grants no approval or sharing rights. For the editor, call `studioSections(brief)` from [studio.ts](src/engine/studio.ts) after generation and after edits. It returns product and research (including strategy and review notes), five hooks, script, shot list and creator handoff. Only the handoff's `read_aloud` field belongs in a teleprompter. The handoff is null on partial generation. Check review notes and get human approval before release. Never send the entire internal object to a public creator page.

Run the offline regression suite with `npm run test:brief`. It uses a simulated provider and local page fixtures. Run `npm run typecheck` for static checks.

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


## Local app (working branch)
`npm run app` starts a local-only web app (marketing site at `/`, app at `/app/`) around the real generation pipeline. Default is an offline sample provider; see `docs/APP_SETUP_WINDOWS.md` and `docs/APP_REPORT.md`. Tests: `npm run test:app`.
