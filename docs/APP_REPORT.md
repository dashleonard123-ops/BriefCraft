# Working app: report

Branch `claude/briefcraft-working-app`. Built from `claude/homepage-conversion` (latest website) merged with `claude/starter-libraries-dev` (latest engine). Both original branches are untouched. Not merged to main, not deployed.

## What was integrated
- Merge was clean. The engine branch descends from the same commit (`a0e168f`) as the website branches, so no engine file changed.
- The engine (`src/engine/*`) is unmodified. The app calls `generateBrief` with the real stage order, 4 S's ranking, writing coach, technique and knowledge libraries, claim grounding, compliance review, per-beat timing validation and the creator-readiness gate.

## What works
- **Local app** at `/app/`, served with the marketing site by `npm run app` (`src/server/`). Windows: `start-app.bat`, see `APP_SETUP_WINDOWS.md`.
- **Form**: product link and description up front. Audience, duration, platform, creative tone, campaign objective, required talking points and call to action sit under a collapsed Advanced options section. A requested call to action is passed to the engine as customer-supplied text, so it is treated as supplied rather than invented.
- **Progress**: the stage labels come from the pipeline's own progress callback, with per-stage seconds. Optional stages (source check, polish, rewrite) appear only if they ran.
- **Results workspace** (research, five hooks, script, shot list, creator handoff): evidence labels, claims, a review panel with blockers, claims needing confirmation, compliance flags and disclosure.
- **Editing**: spoken lines and on-screen text; choosing a different lead hook (the opening beat and shot follow); reset to the generated version. Every save re-runs the engine's readiness checks, so an edit that adds an invented claim or a link is flagged immediately.
- **Creator preview**: the teleprompter reads the current spoken lines, the film tab shows the real shots, and the checklist is the generated one (ticks are remembered in your browser). Copy dialogue, copy handoff and Markdown download.
- **Failure handling**: provider errors become plain messages (key, rate limit, timeout, overloaded, empty). A run with no research is a failure; a run that stops later keeps its finished sections as a partial draft and says why.
- **Safety**: binds to 127.0.0.1; Host and Origin checks; HttpOnly SameSite=Strict workspace cookie; one workspace per browser with ids validated and paths built only from validated ids; request size limits; URL validation using the engine's private-network guard before any fetch (the engine re-checks redirects); one running generation per workspace, identical resubmits reuse it, different ones get 409, plus global and hourly limits; strict CSP on the app page; secrets are redacted before anything is written to disk or sent to the browser; the key is read only on the server and never logged.

## Tests
| Check | Result |
|---|---|
| `npm run typecheck` | passes |
| `npm run test:brief` (existing engine suite) | 97 of 97 pass |
| `npm run test:app` (new) | 10 of 10 pass |
| Mock provider through the real pipeline at 15, 20, 30, 40, 60s | complete, no blockers |
| Homepage: 30 example combinations at 1440 and 390px | pass |
| Axe on homepage (1440 to 360px) and on every app view, light and dark | no violations |
| Overflow at 1440, 1280, 1100, 768, 390, 360px | none |
| Double-click on Generate | one brief created |
| Failed and partial generations in the browser | clear messages, partial keeps its sections |
| Lighthouse mobile / desktop, homepage | performance 95 / 100; accessibility, best practices, SEO 100 |
| Lighthouse app | performance 100; accessibility and best practices 100; SEO 60 by design (the page is `noindex`) |

## What remains incomplete
- **No live generation was run.** By instruction, nothing called NVIDIA. The live provider path is the existing one, but it has not been exercised through this server. First live run should be one product, watched.
- **Offline sample mode ignores your product.** The mock writes a fixed canvas-tote brief. It proves the pipeline, workspace and checks, not writing quality.
- **Product links in the app** use the engine's fetcher but were not tested here against real shop pages (the sandbox blocks most hosts).
- **Windows**: written and reviewed, not run on a Windows machine.
- **Progress is stage-level.** There is no percentage and no cancel button, and a closed server loses a running job (it is marked interrupted on restart).
- **Changing the lead hook** swaps the opening beat and shot only. The body was written for the original opening, so the app says to re-read it. It does not rewrite the script.
- **Editing scope**: spoken lines, on-screen text and lead hook. Shots, claims and the checklist are not editable yet, and approving claims is not built.
- **Storage** is plain files on this computer. There are no accounts, no sharing links, no Word/PDF export (Markdown only) and no deletion button in the UI (the endpoint exists).
- **Not implemented, as requested**: payments, authentication, email collection, deployment.
