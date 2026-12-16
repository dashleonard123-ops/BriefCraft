# Reliability pass: what changed, what the real runs show

Every number below comes from real runs of the six example products through the NVIDIA pipeline (one brief per product per run). The folders are in `evals/`: `output-live` is the baseline before these fixes, then `output-reliability` through `output-reliability-6` are the six runs made while fixing. I ran six, not one, because the first run exposed new problems. Each run changed what I fixed next, so the six are not independent samples.

## Why replies came back empty
- The model's default "thinking" mode spent the whole 8,000-token budget on reasoning. The reply had `finish_reason=length`, `reasoning_tokens=8000` and no text. Retrying the same request repeated it.
- Direct answers took 13s for the same call that otherwise ran 68s and failed.
- Fix: every stage now answers directly. If a reply is still empty or cut off, the provider retries once with thinking off and then once with a larger budget. The error message now says the finish reason, reasoning tokens and budget.

## Why JSON was invalid
- JSON mode (`response_format`) is supported by this model and is now requested, with an automatic fallback if the API rejects it.
- Trailing commas are repaired; every other malformed reply still fails and is repaired by the model within three attempts. Schema validation is unchanged.
- The `serum` and `headphones` strategy failures in later runs were a missing `test_variation`. The model sometimes put it beside `strategy` instead of inside it, or left it out. It is now moved if misplaced, listed earlier in the prompt, and asked for by exact location.

## Results: baseline vs final run (`output-reliability-6`)

| Measure | Baseline | Final run | Target | Met |
|---|---|---|---|---|
| Completed briefs | 3/6 | 6/6 | 6/6 | yes |
| Scripts in the 85–115% word range | 1/6 (only tote, which had failed review) | 3/6 | 6/6 | **no** |
| Unresolved JSON failures | 1 | 0 | 0 | yes |
| Empty-reply failures | 2 | 0 | 0 | yes |
| Briefs with a dialogue claim the detector flags as unsupported | 4 of the 4 it could score | 1 (saas, "two minutes") | 0 | **no** |
| Mean generation time | 402s | 97s | lower | yes |
| Mean completion tokens | 25.3k | 9.9k | lower | yes |
| Mean prompt tokens | 20.8k | 40.1k | – | up |

Total tokens did not fall: output dropped by 61%, but the new repair, polish and review-fix steps send the script back to the model with its history, so input roughly doubled.

## All seven runs

| Run | Completed | In word range | Mean time |
|---|---|---|---|
| baseline (`output-live`) | 3/6 | 1/6 | 402s |
| 1 (`output-reliability`) | 6/6 | 0/6 | 81s |
| 2 | 5/6 | 2/6 | 70s |
| 3 | 6/6 | 1/6 | 80s |
| 4 | 6/6 | 0/6 | 88s |
| 5 | 5/6 | 2/6 | 76s |
| 6 | 6/6 | 3/6 | 97s |

Completion and speed improved at once and stayed improved. Length improved slowly and is still the open problem. Runs 2 and 5 each had one brief fail at the strategy stage, which is the issue fixed in run 6.

## What is not fixed
1. **Word count is not reliably in range (3/6 in the last run).** The script stage undershoots, and the polish step (now up to five bounded attempts) still ends short on thin inputs. The `minimal` product, whose whole input is "Bamboo cutting board.", never reached its 57-word minimum in any run. I did not pad: reaching 57 words honestly needs more product facts or a different brief length.
2. **The claim detector is lexical, so it misses things.** It flagged "two minutes" but not "it slides right in, no zipper to fight with" or "it sits steady on my shoulder" in the tote script. "Zero unsupported claims" can't be asserted from this check alone; the review stage and a human still need to read the script.
3. **Dialogue is still thin and sometimes invents the creator's past.** Examples from the last run: "I chop carrots every night on a counter that moves", "I'd rather buy once than replace cheap pairs every year". These aren't product claims, so no check flags them. They need the creator to confirm they're true.
4. **Natural dialogue did not improve.** With thinking off, scripts are shorter and plainer than the baseline's. Whether that is a fair trade for completion and speed is a judgement for you; I read the last run's scripts and would not call all six creator-ready.

## Compliance rewrites
Review fixes are now applied one at a time, and only if they remove the flagged claim without adding another, keep the beat's timing, length (within 3 words), and the closing CTA, and leave the script in range or no further from it. A fix that fails is not applied. The original line stays and is flagged for a person with the reason. Unchanged "fixes" are ignored.

## Reporting
`npm run evals` now writes a reliability table (completion, word range, JSON and empty-reply failures, unsupported claims, repair calls, time, tokens) and time per stage. A brief that didn't finish fails every quality check instead of skipping them.

Time per stage in the last run: research 3–7s, strategy 5–12s, hooks 4–9s, script 33–61s (including repairs), review about 20s, polish 3–10s per attempt. The script stage is the largest cost, then review.
