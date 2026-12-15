# Briefcraft status

_Last updated: Phase 1 (brief engine)_

## Creator quality branch

- The project skill `/briefcraft` can draft from a link and a sentence, audit saved output or work on engine improvements. See the [example brief](../.claude/skills/briefcraft/example.md).
- The runtime still uses five stages. Only extraction receives the full fetched page. Later calls get labelled evidence and customer context. Confirmed evidence must have a matching excerpt. Claim status follows the least certain supporting fact. A matching quote alone cannot prove that an interpretation is true.
- All openings should lead into one body. The review stage also sees the hooks and shot actions. It can request repairs for bad claim references and edits that introduce pacing problems or repeated dialogue. A flagged lead still needs a brand decision.
- The new read-only projection groups the results into the five subscriber sections. The optional CLI preview separates the read-aloud text from filming notes. This is an internal review tool. There is no approved public export or live creator page yet.
- The saved six examples and original report predate these changes. Rechecking those originals found 15 claims marked verified that cited customer-supplied facts. Three scripts (headphones, tote and travel mug) fall below the specified 85% word-count threshold. The old files were preserved for comparison.
- `npm run test:brief` exercises offline fixtures. Live generation quality, latency and provider behaviour still require a fresh run with credentials. Read the generated script aloud, check each claim against its source and verify every shot is practical before treating it as ready.

## Stack decision
The repo started empty. The engine is TypeScript on Node 20+, so it drops straight into the planned Next.js + Supabase app in Phase 3. Schema validation uses zod.

## Working
- **Staged generation pipeline** (`src/engine/pipeline.ts`): research → strategy → hooks → script + shots → compliance review. Each stage is a separate model call, validated against the schema and the quality checks.
- **Per-stage repair:** if a stage returns invalid JSON or fails a check (hook too long, script over or under length, dialogue containing camera notes, uncovered beats), only that stage is retried with the specific problems listed, at most 2 repairs. A stage that still has quality issues after that is kept, with warnings.
- **Partial drafts:** if the provider fails mid-way, completed sections are kept and the brief says which stage stopped.
- **Evidence labels** on every fact; claims only cite verified or customer-supplied facts; the lead hook always opens the script.
- **Compliance review** rewrites only unsupported product claims in dialogue and records each edit.
- **Safe URL fetching** (`src/engine/fetchProduct.ts`): http/https only, blocks private and internal IPs, re-checks every redirect, enforces size and time limits, and treats page text as untrusted data.
- **Provider layer:** NVIDIA (OpenAI-compatible) is wired up. Thinking is turned off for factual stages and on for creative ones.
- **Evals:** `npm run evals` runs 6 test products and writes `evals/REPORT.md`.

## Not built yet / limitations
- **Web research (Tavily):** not wired up. Research uses the customer input and any readable product page. Independent web research is unavailable.
- **Product URLs:** the code works, but the current cloud dev environment only allows listed hosts, so most shop URLs are blocked here. Production URL coverage remains unverified.
- **Speed:** a full brief takes several minutes on NVIDIA's hosted model. Phase 3 runs generation as a background job with live progress.
- **No subscriber editor, auth, billing or approved document exports yet** (Phases 2–5).
- Automated checks can't tell whether a script sounds human; read the eval briefs aloud.

## Config
- `NVIDIA_API_KEY` (required, server-side only)
- `BRIEFCRAFT_MODEL` (default `nvidia/nemotron-3.5-super-vl-120b-a12b`)
