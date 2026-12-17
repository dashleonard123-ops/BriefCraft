# Model comparison: recommendation

Written after inspecting the provider code. **No model was called.** Everything below is a plan for a later, separately approved test.

## 1. What the provider architecture looks like today (measured)

- `src/engine/llm.ts` defines a small `Provider` interface (`name`, `model`, `chat(messages, options)`). `openAICompatible(config)` speaks the OpenAI chat-completions protocol, so **any OpenAI-compatible endpoint can be a provider** without engine changes.
- `providerFromEnv()` is the only factory and it is **NVIDIA-specific**: one key (`NVIDIA_API_KEY`), one base URL, one model (`BRIEFCRAFT_MODEL`, default `nvidia/nemotron-3.5-super-vl-120b-a12b`). The key is injected by the sandbox proxy and never appears in code.
- Per call the engine passes `temperature`, `json: true` and `thinking: false`. The provider maps `thinking` to `chat_template_kwargs.enable_thinking` (an NVIDIA/Nemotron convention that other models may reject or ignore) and `json` to `response_format: json_object`, switching JSON mode off for good if the API rejects it. It retries and enlarges `max_tokens` if a reasoning model returns nothing.
- Usage is read from the response (`prompt_tokens`, `completion_tokens`, optional reasoning tokens), and every v2 call is recorded in `meta.v2.calls`.
- `generateBriefV2(input, provider, …)` takes **one provider for every step**. There is no per-step model, no seed, no `top_p`, and no price table.
- Already in place: a **replay provider** (deterministic, no network), a **recording wrapper** used by the live evaluation (`docs/live-test-3/run-live-eval.mts`), and now **frozen prompt bundles**.

## 2. What a fair comparison needs, and what must change

The aim is to vary **only the model** while holding the facts, concept, prompts and scoring fixed, without touching the rest of the engine.

| Need | Today | What to add (small, outside the pipeline's logic) |
|---|---|---|
| Same verified facts | READ is a model step, so facts differ per model | **Freeze READ**: start every arm from the same stored READ output (the preserved live ones, or hand-checked) |
| Same concept card | DIRECT is a model step | **Oracle concept** arm: a hand-written card; plus a **model-chosen concept** arm to compare strategy separately |
| Same prompts | built by the engine | **Frozen bundles** (done offline: `docs/model-comparison/bundles/*.json`, 18 files with prompt hashes) |
| Per-step model | one provider | a **stage-to-provider map** option on `generateBriefV2` (default: one provider, so nothing changes) |
| Provider registry | env only | a small **registry** file: name, base URL, key variable name (never the key), model id, JSON-mode support, thinking-toggle support |
| Comparable settings | temperature per step in code | record the exact options sent; add an optional `seed` where the endpoint supports one |
| Real cost | none | an optional **price table** (only where prices are known and current); otherwise report tokens and time only |
| Blind scoring | ad hoc | a script that **shuffles and labels** outputs A, B, C and stores the key separately |
| Capture | wrapper in a scratch file | keep the recording wrapper (already stores raw prompts, replies, tokens, time, errors) |

Nothing above changes the engine's behaviour for the default engine or for a single-provider run.

## 3. Proposed experiment design

**Arms (each uses the same bundles):**
1. **Oracle-concept WRITE.** Give each model the frozen WRITE prompt built from my hand-written concept. This isolates *writing*. If a model writes badly even with a good concept, it is a writing limit.
2. **Live-facts DIRECT.** Give each model the frozen DIRECT prompt built from the live READ output. This isolates *strategy*: which concept it picks, how distinct, whether it uses lessons.
3. **Editor.** Give each model the same script and the same fact card; compare how often its findings survive verification and whether they match a human's.
4. **READ.** Give each model the same page; compare structure validity and fact accuracy (the cheapest and most objective arm).

**Products:** the five already bundled (Kin Kin real; lure, software, drill, serum fixtures). **Repeats:** 2 per cell to see run-to-run noise, 3 if cheap. **Settings:** the same temperature per step, thinking off, JSON mode on; record where a model cannot honour them.

**Candidate models (to be chosen from the provider's catalogue at test time; I have not looked, so I name none):** the current NVIDIA Nemotron model as the control; one or two larger or instruction-tuned models from the same provider (same key, same endpoint, so the only change is the model id); optionally one model from another provider if you supply a key. Choose models of clearly different size so a pattern, if any, is visible.

**Scoring:** the same 14 criteria, **blind** (labels A to D, shuffled), by me **and** by you, reported separately with disagreements. Plus the measurable things: valid JSON on the first try, retries, whether the word ranges were honoured, whether the offered lesson was used, hook ranking agreement, tokens, time.

**Rough size (an estimate):** 5 products × 3 models × 2 repeats × 2 stages (DIRECT, WRITE) = 60 calls, plus READ and EDIT arms about 60 more. Roughly 120 calls, all small (1 to 2.5k input tokens each). Run in two stages: **a 15-call pilot** on one product first.

## 4. How to tell whether the NVIDIA model is the limit

| Observation | Reading |
|---|---|
| Good script from my concept (arm 1) in every model, poor script from its own concept (arm 2) | **Strategy** is the limit, so improve DIRECT (examples, constraints), not the model |
| Poor script even from my concept, in the current model only; better in a larger model | **The model** limits the writing |
| Poor in every model | the **prompt, the pacing rule or the task itself** is the limit |
| Valid JSON failures concentrate in one model | a **format-following** limit; fix with a stricter layout or provider JSON schema, or avoid the model for that step |
| Lessons used by larger models but declined by the small one | the model struggles to **transfer** a principle; give worked examples |
| Differences between repeats are as large as differences between models | no conclusion; too few repeats |

I would not call the model "the limit" from fewer than two repeats per cell.

## 5. Risks and limits

- Different models respond to the same prompt differently; a prompt tuned on one may disadvantage another. Treat the first comparison as exploratory.
- A larger model may be slower and cost more; compare quality per second and per token, not quality alone.
- `thinking` is an NVIDIA/Nemotron request option. Other models may ignore or reject it; the provider already falls back, but record it.
- Keys: each provider needs its own key held by the sandbox proxy. I have none for any other provider.
- Scoring is subjective; the blind two-scorer design is there to keep it honest.

## 6. Recommended next steps (all offline until you approve)

1. Add the stage-to-provider map and the provider registry (small, default-off).
2. Add the blind-labelling script and a result recorder (reuse the live evaluation's wrapper).
3. Run the bundles through the replay provider to check the harness end to end.
4. Then ask you to approve a 15-call pilot.

Nothing live has been run, and nothing live will be without your approval.
