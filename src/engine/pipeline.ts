import type { ZodTypeAny, z } from "zod";
import { extractJson, ProviderError, type ChatMessage, type Provider } from "./llm.js";
import { fetchProductPage } from "./fetchProduct.js";
import * as P from "./prompts.js";
import {
  BriefInput, HooksOut, ResearchOut, ReviewOut, ScriptOut, StrategyOut,
  SCHEMA_VERSION, defaultUsageRights, type Brief,
} from "./schema.js";
import { checkHooks, checkScript, checkShots, type Issue } from "./checks.js";

/** User-facing progress labels, each tied to a real stage below. */
export type Progress = (label: string) => void;

const MAX_ATTEMPTS = 3; // 1 call + up to 2 repairs per stage

class StageFailed extends Error {}

async function runStage<S extends ZodTypeAny>(
  brief: Brief,
  provider: Provider,
  name: string,
  prompt: string,
  schema: S,
  opts: { temperature: number; thinking?: boolean; quality?: (v: z.infer<S>) => Issue[] },
): Promise<z.infer<S>> {
  const messages: ChatMessage[] = [
    { role: "system", content: P.CREATIVE_DIRECTOR },
    { role: "user", content: prompt },
  ];
  let best: { value: z.infer<S>; issues: Issue[] } | undefined;
  let lastError = "";
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    brief.meta.stages[name] = { attempts: attempt, ok: false };
    let reply;
    try {
      reply = await provider.chat(messages, { temperature: opts.temperature, thinking: opts.thinking });
    } catch (e) {
      if (e instanceof ProviderError) {
        brief.meta.stages[name].error = e.message;
        throw new StageFailed(e.message);
      }
      throw e;
    }
    brief.meta.usage.prompt_tokens += reply.usage.prompt_tokens;
    brief.meta.usage.completion_tokens += reply.usage.completion_tokens;

    let problems: string[] = [];
    let parsed: unknown;
    try {
      parsed = extractJson(reply.text);
    } catch (e: any) {
      problems = [`The reply was not valid JSON: ${e.message}`];
    }
    if (parsed !== undefined) {
      const res = schema.safeParse(parsed);
      if (!res.success) {
        problems = res.error.issues.slice(0, 12).map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`);
      } else {
        const issues = opts.quality?.(res.data) ?? [];
        if (!best || issues.length < best.issues.length) best = { value: res.data, issues };
        if (!issues.length) {
          brief.meta.stages[name].ok = true;
          return res.data;
        }
        problems = issues.map((i) => i.message);
      }
    }
    lastError = problems.join(" | ");
    messages.push({ role: "assistant", content: reply.text.slice(0, 12000) }, { role: "user", content: P.repairPrompt(problems) });
  }
  // Out of repair attempts. Keep a schema-valid result with its remaining quality warnings rather than failing.
  if (best) {
    brief.meta.stages[name].ok = true;
    brief.meta.warnings.push(...best.issues.map((i) => `${name}: ${i.message}`));
    return best.value;
  }
  brief.meta.stages[name].error = lastError;
  throw new StageFailed(`${name} could not produce a valid result: ${lastError}`);
}

export async function generateBrief(rawInput: unknown, provider: Provider, onProgress: Progress = () => {}): Promise<Brief> {
  const t0 = Date.now();
  const input = BriefInput.parse(rawInput);
  if (!input.url && !input.product_info?.trim() && !input.product_name)
    throw new Error("Add a product URL or paste some product information.");

  const brief: Brief = {
    schema_version: SCHEMA_VERSION,
    meta: {
      provider: provider.name, model: provider.model, generated_at: new Date().toISOString(),
      sources_mode: "supplied_only", elapsed_s: 0, usage: { prompt_tokens: 0, completion_tokens: 0 }, stages: {}, warnings: [],
    },
    input,
    lead_hook_index: 0,
    usage_rights: defaultUsageRights(),
  };

  try {
    onProgress("Reading your product");
    let page: Awaited<ReturnType<typeof fetchProductPage>> | undefined;
    if (input.url) {
      onProgress("Checking the source");
      try {
        page = await fetchProductPage(input.url);
        brief.meta.sources_mode = "url";
        brief.meta.source_url = page.url;
      } catch (e: any) {
        brief.meta.sources_mode = "url_failed_supplied_only";
        brief.meta.warnings.push(`Couldn't read the product page: ${e.message} The brief uses the information you supplied only.`);
        if (!input.product_info?.trim() && !input.product_name)
          throw new Error(`Couldn't read the product page (${e.message}). Paste the product details instead; your other settings are kept.`);
      }
    }
    if (brief.meta.sources_mode !== "url")
      brief.meta.warnings.push("Web research is not enabled. This draft is built from the information supplied only.");
    const ctx = P.describeInput(input, page);

    const research = await runStage(brief, provider, "research", P.researchPrompt(ctx), ResearchOut, {
      temperature: 0.2,
      thinking: false,
      quality: (r) =>
        page ? [] : r.evidence.filter((e) => e.label === "verified").map((e) => ({ code: "label", message: `Fact ${e.id} is labelled "verified" but there is no official page source; label it customer_supplied instead.` })),
    });
    Object.assign(brief, research);

    onProgress("Researching the audience");
    onProgress("Finding creative angles");
    const strategy = await runStage(brief, provider, "strategy", P.strategyPrompt(ctx, research), StrategyOut, { temperature: 0.7 });
    Object.assign(brief, strategy);

    onProgress("Writing hooks");
    const hooks = await runStage(brief, provider, "hooks", P.hooksPrompt(ctx, research, strategy), HooksOut, {
      temperature: 0.8,
      quality: (h) => checkHooks(h.hooks),
    });
    brief.hooks = hooks.hooks;

    onProgress("Building the script");
    onProgress("Planning the shots");
    const lead = hooks.hooks[brief.lead_hook_index];
    const script = await runStage(brief, provider, "script", P.scriptPrompt(ctx, research, strategy, lead, input.duration_s), ScriptOut, {
      temperature: 0.7,
      quality: (s) => [
        ...(s.beats[0]?.says.trim() !== lead.says.trim() ? [{ code: "hook_mismatch", message: `Beat 1 "says" must be exactly the chosen hook: "${lead.says}".` }] : []),
        ...checkScript(s.beats, input.duration_s),
        ...checkShots(s.shots, s.beats),
      ],
    });
    script.beats[0].says = lead.says; // the lead hook always opens the script
    brief.script = { target_seconds: input.duration_s, beats: script.beats };
    brief.shots = script.shots;
    brief.filming_checklist = script.filming_checklist;

    onProgress("Checking the claims");
    const review = await runStage(brief, provider, "review", P.reviewPrompt(ctx, research, script.beats, input.market), ReviewOut, { temperature: 0.2, thinking: false });
    const applied = review.script_fixes.filter((f) => f.beat_index > 0 && f.beat_index < script.beats.length); // never rewrite the chosen hook silently
    for (const f of applied) brief.script.beats[f.beat_index].says = f.replacement_says;
    for (const f of review.script_fixes.filter((f) => f.beat_index === 0))
      brief.meta.warnings.push(`Review flagged the opening hook: ${f.problem} Consider choosing a different lead hook.`);
    brief.applied_fixes = applied;
    brief.claims = review.claims;
    brief.creator_guidance = review.creator_guidance;
    brief.compliance = review.compliance;
    if (applied.length) brief.meta.warnings.push(...checkScript(brief.script.beats, input.duration_s).map((i) => `after review: ${i.message}`));

    onProgress("Preparing your brief");
  } catch (e) {
    if (!(e instanceof StageFailed)) throw e;
    // Keep every section that did succeed so the user can continue from a partial draft.
    brief.meta.warnings.push(`Generation stopped early: ${e.message} Completed sections are kept; retry to finish the rest.`);
  }
  brief.meta.elapsed_s = Math.round((Date.now() - t0) / 1000);
  return brief;
}

export const isComplete = (b: Brief) => ["research", "strategy", "hooks", "script", "review"].every((s) => b.meta.stages[s]?.ok);
