import type { ZodTypeAny, z } from "zod";
import { extractJson, ProviderError, type ChatMessage, type Provider } from "./llm.js";
import { fetchProductPage } from "./fetchProduct.js";
import * as P from "./prompts.js";
import { groundClaims, groundFacts } from "./evidence.js";
import { checkFourS, craftIssues, evaluateFixes, productVocabulary, rankHooks, type Specifics } from "./craft.js";
import { computeReadiness } from "./studio.js";
import {
  BriefInput, HooksOut, ResearchOut, ReviewOut, ScriptOut, StrategyOut,
  SCHEMA_VERSION, defaultUsageRights, type Brief,
} from "./schema.js";
import { checkHooks, checkScript, checkShots, scriptWords, wordRange, type Issue } from "./checks.js";
import { z as zod } from "zod";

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
  opts: { temperature: number; thinking?: boolean; maxTokens?: number; timeoutMs?: number; maxAttempts?: number; normalize?: (raw: any) => unknown; quality?: (v: z.infer<S>) => Issue[] },
): Promise<z.infer<S>> {
  const messages: ChatMessage[] = [
    { role: "system", content: P.CREATIVE_DIRECTOR },
    { role: "user", content: prompt },
  ];
  let best: { value: z.infer<S>; issues: Issue[] } | undefined;
  let lastError = "";
  let providerRetried = false;
  const stage = (brief.meta.stages[name] = { attempts: 0, ok: false, ms: 0, prompt_tokens: 0, completion_tokens: 0, reasoning_tokens: 0, recovered: [] as string[] } as Required<Brief["meta"]["stages"][string]>);
  const limit = opts.maxAttempts ?? MAX_ATTEMPTS;
  for (let attempt = 1; attempt <= limit; attempt++) {
    stage.attempts = attempt;
    stage.ok = false;
    const t = Date.now();
    let reply;
    try {
      // Every stage answers directly: a reasoning model can spend its whole budget thinking and return nothing.
      reply = await provider.chat(messages, { temperature: opts.temperature, thinking: opts.thinking ?? false, json: true, maxTokens: opts.maxTokens, timeoutMs: opts.timeoutMs });
    } catch (e) {
      stage.ms += Date.now() - t;
      if (e instanceof ProviderError) {
        // The provider has already retried and changed the request. One more stage-level try, then stop.
        if (e.retryable && !providerRetried && attempt < limit) { providerRetried = true; brief.meta.warnings.push(`${name}: ${e.message} Retrying the stage once.`); continue; }
        stage.error = e.message;
        throw new StageFailed(e.message);
      }
      throw e;
    }
    stage.ms += reply.ms ?? Date.now() - t;
    stage.prompt_tokens += reply.usage.prompt_tokens;
    stage.completion_tokens += reply.usage.completion_tokens;
    stage.reasoning_tokens += reply.reasoning_tokens ?? 0;
    if (reply.recovered) stage.recovered.push(reply.recovered);
    brief.meta.usage.prompt_tokens += reply.usage.prompt_tokens;
    brief.meta.usage.completion_tokens += reply.usage.completion_tokens;

    let problems: string[] = [];
    let parsed: unknown;
    try {
      parsed = extractJson(reply.text);
      if (opts.normalize) parsed = opts.normalize(parsed);
    } catch (e: any) {
      problems = [`The reply was not valid JSON: ${e.message}`];
    }
    if (parsed !== undefined) {
      const res = schema.safeParse(parsed);
      if (!res.success) {
        problems = res.error.issues.slice(0, 12).map((i) => {
          const where = i.path.join(".") || "(root)";
          const parent = i.path.slice(0, -1).join(".");
          return i.message === "Required"
            ? `${where} is missing. Add the "${i.path.at(-1)}" field${parent ? ` inside the "${parent}" object` : ""} with a real, non-empty value and keep every other field.`
            : `${where}: ${i.message}`;
        });
      } else {
        const issues = opts.quality?.(res.data) ?? [];
        if (!best || issues.length < best.issues.length) best = { value: res.data, issues };
        if (!issues.length) {
          stage.ok = true;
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
    stage.ok = true;
    brief.meta.warnings.push(...best.issues.map((i) => `${name}: ${i.message}`));
    return best.value;
  }
  stage.error = lastError;
  throw new StageFailed(`${name} could not produce a valid result: ${lastError}`);
}

export type GenerateOptions = {
  /** Let the model reason before writing the script. Only the script stage uses it; every other stage answers directly. */
  scriptThinking?: boolean;
};

export async function generateBrief(rawInput: unknown, provider: Provider, onProgress: Progress = () => {}, options: GenerateOptions = {}): Promise<Brief> {
  const scriptThinking = options.scriptThinking ?? process.env.BRIEFCRAFT_SCRIPT_THINKING === "on";
  const t0 = Date.now();
  const input = BriefInput.parse(rawInput);
  if (!input.url && !input.product_info?.trim() && !input.product_name)
    throw new Error("Add a product URL or paste some product information.");

  const brief: Brief = {
    schema_version: SCHEMA_VERSION,
    meta: {
      provider: provider.name, model: provider.model, generated_at: new Date().toISOString(),
      sources_mode: "supplied_only", elapsed_s: 0, usage: { prompt_tokens: 0, completion_tokens: 0 }, stages: {}, warnings: [], script_thinking: scriptThinking,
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
    // The extraction stage alone needs the full page. Later calls receive the
    // brief settings, supplied description and labelled evidence instead.
    const ctx = P.describeInput(input);

    const research = await runStage(brief, provider, "research", P.researchPrompt(P.describeInput(input, page)), ResearchOut, {
      temperature: 0.2,
      thinking: false,
      // Unmatched excerpts are downgraded to needs_confirmation either way, so asking again costs a full call.
      // Only ask when too little supported evidence is left to write from, or when ids collide.
      quality: r => {
        const g = groundFacts(r.evidence, input, page);
        const supported = g.evidence.filter(e => e.label === "verified" || e.label === "customer_supplied").length;
        return supported >= 3 ? g.issues.filter(i => i.code === "duplicate_id") : g.issues;
      },
    });
    research.evidence = groundFacts(research.evidence, input, page).evidence;
    Object.assign(brief, research);

    onProgress("Researching the audience");
    onProgress("Finding creative angles");
    const strategy = await runStage(brief, provider, "strategy", P.strategyPrompt(ctx, research), StrategyOut, {
      temperature: 0.7,
      // A common slip: the second angle is written next to "strategy" instead of inside it. Move it, then validate as usual.
      normalize: raw => {
        if (raw && typeof raw === "object" && raw.strategy && typeof raw.strategy === "object" && raw.strategy.test_variation === undefined && typeof raw.test_variation === "string") {
          const { test_variation, ...rest } = raw;
          return { ...rest, strategy: { ...raw.strategy, test_variation } };
        }
        return raw;
      },
    });
    Object.assign(brief, strategy);

    onProgress("Writing hooks");
    const supportedFacts = research.evidence.filter(e => e.label === "verified" || e.label === "customer_supplied").map(e => e.fact);
    const vocab = productVocabulary({ name: research.product.name, brand: research.product.brand ?? input.brand, category: research.product.category, facts: supportedFacts });
    // Every hook is held to the 4 S's, to the facts and to the no-inventions rule, and is rewritten until it passes.
    const hooks = await runStage(brief, provider, "hooks", P.hooksPrompt(ctx, research, strategy), HooksOut, {
      temperature: 0.8,
      quality: (h) => [...checkHooks(h.hooks), ...checkFourS(h.hooks, vocab, supportedFacts, input)],
    });
    // Strongest first by the 4 S's, keeping the model's own order among equals.
    const ranked = rankHooks(hooks.hooks, vocab);
    if (ranked.some((h, i) => h !== hooks.hooks[i])) brief.meta.warnings.push("hooks: reordered so the hook that passes the most of the 4 S's leads.");
    hooks.hooks = ranked;
    brief.hooks = hooks.hooks;
    brief.meta.warnings.push(...checkFourS(hooks.hooks, vocab, supportedFacts, input).map(i => `hooks: ${i.message}`));

    onProgress("Building the script");
    onProgress("Planning the shots");
    const lead = hooks.hooks[brief.lead_hook_index];
    const specifics: Specifics = {
      name: research.product.name, brand: research.product.brand ?? input.brand, category: research.product.category,
      facts: research.evidence.filter(e => e.label === "verified" || e.label === "customer_supplied").map(e => e.fact),
      proof: strategy.strategy.visual_proof,
    };
    const script = await runStage(brief, provider, "script", P.scriptPrompt(ctx, research, strategy, lead, input.duration_s, hooks.hooks.slice(1).map(h => h.says)), ScriptOut, {
      temperature: 0.7,
      // The only stage that may think. A larger budget leaves room for the reasoning and the JSON; if it still runs out the provider retries with thinking off.
      ...(scriptThinking ? { thinking: true, maxTokens: 20000, timeoutMs: 420_000 } : {}),
      quality: (s) => [
        ...(s.beats[0]?.says.trim() !== lead.says.trim() ? [{ code: "hook_mismatch", message: `Beat 1 "says" must be exactly the chosen hook: "${lead.says}".` }] : []),
        ...(s.beats[0]?.end !== 3 || s.beats[0]?.delivery === "silence" || !/^0\s*s?\s*[-–—]\s*3s?$/.test(s.shots[0].timestamp)
          ? [{ code: "opening", message: "Both beat 1 and shot 1 must run 0-3s with a spoken hook." }] : []),
        ...checkScript(s.beats, input.duration_s),
        ...checkShots(s.shots, s.beats),
        ...craftIssues({ beats: s.beats, hooks: hooks.hooks, shots: s.shots, input, specifics }),
      ],
    });
    // Keep the selected opening consistent across all views, even after repairs.
    if (script.beats[0].delivery === "silence") script.beats[0].delivery = "voiceover";
    Object.assign(script.beats[0], { says: lead.says, camera: lead.camera, on_screen_text: lead.on_screen_text });
    script.shots[0].action = lead.camera;
    // A bounded, targeted rewrite of the spoken lines when length or dialogue problems survived the script stage.
    const DIALOGUE_CODES = new Set(["invented_experience", "invented_testimonial", "invented_urgency", "invented_result", "too_short", "too_long", "paraphrase_repeat", "repeated_line", "internal_note_in_dialogue", "unsupported_cta", "missing_cta", "unsupported_claim", "beat_rushed", "banned", "dialogue_direction"]);
    const dialogueIssues = (beats: typeof script.beats) => [
      ...checkScript(beats, input.duration_s),
      ...craftIssues({ beats, hooks: hooks.hooks, shots: script.shots, input, specifics }),
    ].filter(i => DIALOGUE_CODES.has(i.code));
    // Per-beat targets are easier to follow than one total: each beat after the hook gets its own word range.
    const beatRanges = (beats: typeof script.beats) => beats.flatMap((b, i): Issue[] => {
      if (i === 0) return [];
      const goal = (b.end - b.start) * 2.2, n = b.says.trim().split(/\s+/).filter(Boolean).length;
      // The lower bound sits above 85% so that beats which each pass also add up to a script that passes.
      const lo = Math.round(goal * 0.95), hi = Math.round(goal * 1.2);
      return n < lo || n > hi ? [{ code: "beat_words", message: `Beat ${i + 1} (${b.start}-${b.end}s) has ${n} words. Write ${lo}-${hi} words for it.` }] : [];
    });
    const distance = (beats: typeof script.beats) => { const w = scriptWords(beats), r = wordRange(input.duration_s); return w < r.min ? r.min - w : w > r.max ? w - r.max : 0; };
    const remaining = dialogueIssues(script.beats);
    if (remaining.length) {
      onProgress("Polishing the script");
      const PolishOut = zod.object({ beats: zod.array(zod.object({ beat: zod.number().int(), says: zod.string(), camera: zod.string().optional() })).min(1) });
      const withLines = (lines: zod.infer<typeof PolishOut>["beats"]) => {
        const next = script.beats.map(b => ({ ...b }));
        for (const l of lines) if (l.beat > 1 && next[l.beat - 1]) { next[l.beat - 1].says = l.says.trim(); if (l.camera?.trim()) next[l.beat - 1].camera = l.camera.trim(); }
        return next;
      };
      const polished = await runStage(brief, provider, "polish",
        P.polishPrompt(ctx, specifics.facts ?? [], script.beats, [...remaining.map(i => i.message), ...beatRanges(script.beats).map(i => i.message)], wordRange(input.duration_s)), PolishOut, {
          temperature: 0.5,
          maxAttempts: 5, // a short, cheap call that converges on the length range; still bounded
          quality: out => {
            const given = new Set(out.beats.map(l => l.beat));
            const missing = script.beats.map((_, i) => i + 1).filter(n => n > 1 && !given.has(n));
            if (out.beats.some(l => l.beat < 2 || l.beat > script.beats.length) || missing.length)
              return [{ code: "polish_beats", message: `Return a line for every beat from 2 to ${script.beats.length}, numbered from 1. Beat 1 is the hook and must not change.${missing.length ? ` Missing: ${missing.join(", ")}.` : ""}` }];
            return [...dialogueIssues(withLines(out.beats)), ...beatRanges(withLines(out.beats))];
          },
        });
      // Never swap in a rewrite that has more problems than the script it replaces.
      const rewritten = withLines(polished.beats);
      const better = dialogueIssues(rewritten).length < remaining.length || (dialogueIssues(rewritten).length === remaining.length && distance(rewritten) < distance(script.beats));
      if (better) script.beats = rewritten;
      else brief.meta.warnings.push("polish: the rewrite was not better than the original script, so the original lines were kept.");
    }
    brief.script = { target_seconds: input.duration_s, beats: script.beats };
    brief.shots = script.shots;
    brief.filming_checklist = script.filming_checklist;

    onProgress("Checking the claims");
    const visuals = {
      hooks: hooks.hooks.map(({ says, camera, on_screen_text }) => ({ says, camera, on_screen_text })),
      shots: script.shots.map(({ n, action, edit_note, audio }) => ({ n, action, edit_note, audio })),
    };
    const review = await runStage(brief, provider, "review",
      P.reviewPrompt(ctx, research, script.beats, input.market, visuals), ReviewOut, {
        temperature: 0.2, thinking: false,
        quality: r => groundClaims(r.claims, research.evidence).issues
          .concat(evaluateFixes(script.beats, r.script_fixes, input, specifics.facts ?? [], input.duration_s).issues),
      });
    // Only fixes that resolve their problem, keep the read natural and keep the length are applied.
    // Anything else keeps the creator's original line and is flagged for a person, never silently rewritten.
    const outcome = evaluateFixes(script.beats, review.script_fixes, input, specifics.facts ?? [], input.duration_s);
    const applied = outcome.accepted;
    brief.script.beats = outcome.beats;
    for (const f of review.script_fixes.filter((f) => f.beat_index === 0))
      brief.meta.warnings.push(`Review flagged the opening hook: ${f.problem} Consider choosing a different lead hook.`);
    const unresolvedFlags = [
      ...outcome.rejected.filter((r) => r.fix.beat_index > 0).map((r) => `Beat ${r.fix.beat_index + 1} needs a person: "${r.fix.problem}" The suggested rewrite was not used (${r.issues.map((i) => i.message).join(" ")})`),
      ...outcome.unresolved.map((u) => `${u.message} Left for a person to resolve.`),
    ];
    brief.applied_fixes = applied;
    brief.claims = groundClaims(review.claims, research.evidence).claims;
    brief.creator_guidance = review.creator_guidance;
    brief.compliance = { ...review.compliance, flags: [...review.compliance.flags, ...unresolvedFlags] };
    if (applied.length) brief.meta.warnings.push(...checkScript(brief.script.beats, input.duration_s).map((i) => `after review: ${i.message}`));
    // Internal notes never go in dialogue. Flag unsupported destinations for the brand instead.
    const leftovers = craftIssues({ beats: brief.script.beats, hooks: hooks.hooks, shots: brief.shots, input, specifics });
    for (const i of leftovers.filter(x => x.code === "unsupported_cta" || x.code === "missing_cta"))
      if (!brief.compliance.flags.includes(i.message)) brief.compliance.flags.push(i.message);
    brief.meta.warnings.push(...leftovers.filter(x => !["unsupported_cta", "missing_cta"].includes(x.code)).map(i => `craft: ${i.message}`));

    // A brief is creator-ready only when nothing unsupported, invented or unfilmable is left. Otherwise it says why.
    const verdict = computeReadiness(brief, specifics, [
      ...unresolvedFlags,
      // Only a flag about the substance of the hook blocks; a request to double-check it stays a warning for the owner.
      ...review.script_fixes.filter(f => f.beat_index === 0 && /unsupported|invent|claim|not supported|promise|guarantee|testimonial|urgen|scarcit|result/i.test(f.problem)).map(f => `The opening hook was flagged: ${f.problem}`),
    ]);
    brief.meta.creator_ready = verdict.creator_ready;
    brief.meta.blockers = verdict.blockers;
    if (verdict.recommended_duration_s) brief.meta.recommended_duration_s = verdict.recommended_duration_s;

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
