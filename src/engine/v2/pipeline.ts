/**
 * Creative engine v2: READ, DIRECT, WRITE, EDIT. Four calls in the ordinary case, at most six.
 * Code does what code can: facts, arithmetic, signals, timing, shot times, claim slots, guidance, flags and readiness.
 * The existing engine (../pipeline.ts) is untouched; this is a second entry point that makes the same Brief shape.
 */
import type { ZodTypeAny, z } from "zod";
import { z as zod } from "zod";
import { explainSchema, normaliseDirect, normaliseRead } from "./read.js";
import { extractJson, ProviderError, type ChatMessage, type Provider } from "../llm.js";
import { fetchProductPage, structuredFacts } from "../fetchProduct.js";
import { BriefInput, ResearchOut, SCHEMA_VERSION, defaultUsageRights, type Brief } from "../schema.js";
import { describeInput } from "../prompts.js";
import { groundFacts } from "../evidence.js";
import { buildLedger, ledgerProblems } from "../claims.js";
import { marketBlock, marketCode, resolveMarket, spellingWarnings, unitWarnings } from "../market.js";
import { contentStems, productVocabulary } from "../craft.js";
import { buildChecklist, buildClaims, buildGuidance, buildHooks, buildShots } from "./builders.js";
import { dialogueFlags, demoFlags, maxShots, minShots, productKind, shotFlags, type ShotLine } from "./creative.js";
import { rankEligible, readsLikeATitle } from "./hooks.js";
import { adoptRewrites, planRewrite } from "./rewrite.js";
import { computeStatus } from "./status.js";
import { destinationFor, infoRequests } from "./info.js";
import { hardFlags, hookGate, interpretationFlags, allStrings, digits, type BeatRow, type HookRow } from "./checks.js";
import { CriticOut, PLAIN, band, verdictType, verifyVerdicts } from "./critic.js";
import { Concept as ConceptSchema, DirectOut, eligibleFrameworks, shortlist, validateConcepts, FRAMEWORKS } from "./concept.js";
import { deriveFacts } from "./derive.js";
import { cleanEvidence, factCard } from "./facts.js";
import { flag, visibleFlags, type Flag } from "./flags.js";
import { applicationSketch, cardBlock, pickCards } from "./lessons.js";
import { borrowedFlags, classifyRisk, ctaGuidance, isClosing, isConceptTechnique, isCraft, modeOf, selectTechniques, techniqueBlock, writerCard, type Offer, type ResearchOptions } from "../research/retrieve.js";
import { registry } from "../research/registry.js";
import { ALL_ON, selectKnowledge, type IntelligenceOptions, type KnowledgeSelection } from "../intelligence/select.js";
import { dialogueFindings } from "../intelligence/dialogue.js";
import { payoffFlags, promiseFindings } from "../intelligence/payoff.js";
import { chainFindings, chainFlags, spokenHypothesisFindings } from "../intelligence/translate.js";
import { exampleContamination } from "../research/examples.js";
import { classifyKind } from "./kind.js";
import { selectVoice, voiceBlock } from "../voice/voice.js";
import { voiceFlags } from "../voice/checks.js";
import { eligibleMotivations, familiesOf, menuBlock, motivationMenu, type MotivationOffer } from "../direction/motivation.js";
import { checkDiversity, conceptScore, type DConcept } from "../direction/diversity.js";
import { directionCards } from "../direction/choices.js";
import { hookGateV2, pickDiverse, rankHooksV2 } from "../direction/hooks.js";
import { EDITOR_CRITERIA, SYSTEM, criticPrompt, directPrompt, hookFixPrompt, readPrompt, rewritePrompt, writePrompt } from "./prompts.js";
import { extractSignals } from "./signals.js";
import { speechMetrics } from "./speech.js";
import { allocate, budget, factCapacity, recommendedDuration, wordsIn, type Purpose, type Slot } from "./timing.js";
import { windowProductText } from "./window.js";

export type V2Options = { fetchPage?: typeof fetchProductPage; maxCalls?: number; recentFrameworks?: string[];
  /** Research library (opt-in). true or an options object turns it on; absent keeps the engine exactly as before. */
  research?: boolean | ResearchOptions;
  /** Creative direction (opt-in): consumer motivation first, a hard diversity check on the concepts, and the revised hook evaluation. Absent keeps the engine exactly as before. */
  direction?: boolean;
  /** Writing voice (opt-in, experimental): a selectable approach for how the creator sounds. true picks one from the product, audience, objective and the customer's style wording; { id } forces one. */
  voice?: boolean | { id?: string };
  /** Creative editor (opt-in, experimental): the same single review call, with twelve creative questions and one factual one; every criticism must quote dialogue or a filming instruction. */
  editor?: boolean;
  /** Research Batch 002 intelligence (opt-in, experimental, needs the research option): worked examples, hook-to-payoff, feature-to-benefit and dialogue guidance, under a context budget. Absent keeps the engine exactly as before. */
  intelligence?: boolean | IntelligenceOptions };
class StageFailed extends Error {}

const ReadOut = ResearchOut.extend({ interesting: zod.array(zod.string()).default([]) });
const WriteOut = zod.object({
  beats: zod.array(zod.object({ id: zod.string(), says: zod.string().default(""), camera: zod.string().default(""), on_screen_text: zod.string().default(""), delivery_notes: zod.string().default("") })).min(3),
  shots: zod.array(zod.object({ covers: zod.array(zod.string()).min(1), framing: zod.string().default(""), action: zod.string().default(""), placement: zod.string().default(""), props: zod.array(zod.string()).default([]), audio: zod.string().default("") })).min(1),
  checklist: zod.array(zod.string()).default([]),
});
const RewriteOut = zod.object({ beats: zod.array(zod.object({ id: zod.string(), says: zod.string() })).min(1) });
const HookFixOut = zod.object({ hooks: zod.array(zod.object({ says: zod.string().min(1), camera: zod.string().default(""), on_screen_text: zod.string().default(""), angle: zod.string().default("") })).min(1) });

export async function generateBriefV2(rawInput: unknown, provider: Provider, onProgress: (label: string) => void = () => {}, options: V2Options = {}): Promise<Brief> {
  const t0 = Date.now();
  const input = BriefInput.parse(rawInput);
  const chosen = typeof (rawInput as { market?: unknown } | null)?.market === "string" && !!marketCode((rawInput as { market: string }).market);
  const market = resolveMarket(input.market, chosen, input.url);
  if (!input.url && !input.product_info?.trim() && !input.product_name) throw new Error("Add a product URL or paste some product information.");

  const maxCalls = options.maxCalls ?? 6;
  const calls: { stage: string; attempt: number; prompt_tokens: number; completion_tokens: number; ms: number }[] = [];
  const brief: Brief = {
    schema_version: SCHEMA_VERSION,
    meta: { provider: provider.name, model: provider.model, generated_at: new Date().toISOString(), sources_mode: "supplied_only", elapsed_s: 0, usage: { prompt_tokens: 0, completion_tokens: 0 }, stages: {}, warnings: [] },
    input, lead_hook_index: 0, usage_rights: defaultUsageRights(),
  };
  const v2: Record<string, unknown> = { version: "2.0", max_calls: maxCalls };
  brief.meta.v2 = v2;

  const stat = (name: string) => (brief.meta.stages[name] ??= { attempts: 0, ok: false, ms: 0, prompt_tokens: 0, completion_tokens: 0, reasoning_tokens: 0, recovered: [] });

  /** One JSON call. A retry resends the prompt with the problem list and no earlier reply, so history never accumulates. */
  async function callJson<S extends ZodTypeAny>(stage: string, prompt: string, schema: S, o: { temperature: number; reserve: number; attempts?: number; check?: (v: z.infer<S>) => string[]; optional?: boolean; normalize?: (raw: unknown) => { value: unknown; note?: string }; topKeys?: readonly string[] }): Promise<z.infer<S> | undefined> {
    const st = stat(stage);
    let problems: string[] = [];
    for (let attempt = 1; attempt <= (o.attempts ?? 2); attempt++) {
      if (calls.length + 1 > maxCalls - (attempt === 1 && !o.optional ? 0 : o.reserve)) {
        if (o.optional) return undefined;
        if (attempt === 1) { /* a required first attempt is always allowed */ } else break;
      }
      const messages: ChatMessage[] = [{ role: "system", content: SYSTEM }, { role: "user", content: problems.length ? `${prompt}\n\nYour previous reply had these problems:\n${problems.map((p) => `- ${p}`).join("\n")}\nReply with the complete corrected JSON object only.` : prompt }];
      const t = Date.now();
      let reply;
      try { reply = await provider.chat(messages, { temperature: o.temperature, thinking: false, json: true }); }
      catch (e) {
        st.ms = (st.ms ?? 0) + Date.now() - t; st.attempts = attempt;
        if (e instanceof ProviderError) { st.error = e.message; if (o.optional) return undefined; throw new StageFailed(e.message); }
        throw e;
      }
      const ms = reply.ms ?? Date.now() - t;
      calls.push({ stage, attempt, prompt_tokens: reply.usage.prompt_tokens, completion_tokens: reply.usage.completion_tokens, ms });
      st.attempts = attempt; st.ms = (st.ms ?? 0) + ms; st.prompt_tokens = (st.prompt_tokens ?? 0) + reply.usage.prompt_tokens; st.completion_tokens = (st.completion_tokens ?? 0) + reply.usage.completion_tokens;
      brief.meta.usage.prompt_tokens += reply.usage.prompt_tokens; brief.meta.usage.completion_tokens += reply.usage.completion_tokens;
      let parsed: unknown;
      try { parsed = extractJson(reply.text); } catch (e: any) { problems = [`The reply was not valid JSON: ${e.message}`]; continue; }
      if (o.normalize) { const n = o.normalize(parsed); parsed = n.value; if (n.note) (v2.repairs as string[] ?? (v2.repairs = [])).push(`${stage}: ${n.note}`); }
      const res = schema.safeParse(parsed);
      if (!res.success) { problems = explainSchema(res.error.issues, parsed, o.topKeys ?? []); continue; }
      problems = o.check?.(res.data) ?? [];
      if (!problems.length) { st.ok = true; return res.data; }
      if (attempt === (o.attempts ?? 2)) { st.ok = true; v2[`${stage}_unresolved`] = problems; return res.data; }
    }
    if (o.optional) return undefined;
    st.error = problems.join(" | ");
    throw new StageFailed(`${stage} could not produce a valid result: ${problems.join(" | ")}`);
  }

  let hasScript = false, hasValidHook = false;
  let allFlags: Flag[] = [];
  const incompleteReasons: string[] = [];
  try {
    onProgress("Reading your product");
    let page: Awaited<ReturnType<typeof fetchProductPage>> | undefined;
    if (input.url) {
      onProgress("Checking the source");
      try { page = await (options.fetchPage ?? fetchProductPage)(input.url); brief.meta.sources_mode = "url"; brief.meta.source_url = page.url; }
      catch (e: any) {
        brief.meta.sources_mode = "url_failed_supplied_only";
        brief.meta.warnings.push(`Couldn't read the product page: ${e.message} The brief uses the information you supplied only.`);
        if (!input.product_info?.trim() && !input.product_name) throw new Error(`Couldn't read the product page (${e.message}). Paste the product details instead; your other settings are kept.`);
      }
    }
    if (brief.meta.sources_mode !== "url") brief.meta.warnings.push("Web research is not enabled. This draft is built from the information supplied only.");
    brief.meta.market = { code: market.profile.code, name: market.profile.name, source: market.source, ...(market.note ? { note: market.note } : {}) };
    if (market.note) brief.meta.warnings.push(`market: ${market.note}`);

    // ---- 1. READ -------------------------------------------------------------------------------------------------
    const win = page ? windowProductText(page.text, page.title) : undefined;
    v2.window = page ? { before: page.text.length, after: win!.text.length, windowed: win!.windowed } : null;
    const settings = describeInput({ ...input, market: market.profile.name });
    const pageData = page ? JSON.stringify({ url: page.url, title: page.title, text: win!.text }).replace(/</g, "\\u003c").replace(/>/g, "\\u003e") : "null";
    const read = await callJson("research", readPrompt(settings, pageData), ReadOut, {
      temperature: 0.2, reserve: 2, topKeys: ["product", "evidence", "assumptions", "interesting"],
      normalize: (raw) => { const n = normaliseRead(raw); return { value: n.value, note: n.moved.length ? `"${n.moved.join('", "')}" was inside "product" and was moved to the top level` : undefined }; },
      check: (r) => { const g = groundFacts(r.evidence, input, page); const ok = g.evidence.filter((e) => e.label === "verified" || e.label === "customer_supplied").length; return (ok >= 3 ? g.issues.filter((i) => i.code === "duplicate_id") : g.issues).map((i) => i.message); },
    }) as z.infer<typeof ReadOut>;
    let evidence = groundFacts(read.evidence, input, page).evidence;
    if (page) {
      const have = (re: RegExp) => evidence.some((e) => re.test(e.fact) && (e.label === "verified" || e.label === "customer_supplied"));
      let next = evidence.reduce((m, e) => Math.max(m, Number(e.id.replace(/\D/g, "")) || 0), 0);
      const extra = structuredFacts(page.text).filter((f) => f.kind === "price" ? !have(/price|\$\s?\d|\b(aud|usd|nzd|gbp|cad)\b/i) : !have(/\b(in stock|out of stock|sold out|availability|back in stock|pre-?order|backorder)\b/i)).map((f) => ({ id: `e${++next}`, fact: f.fact, label: "verified" as const, source: page.url, excerpt: f.excerpt }));
      if (extra.length) evidence = groundFacts([...evidence.filter((e) => !(extra.some((x) => /price/i.test(x.fact)) && e.label === "needs_confirmation" && /^price\b/i.test(e.fact))), ...extra], input, page).evidence;
      if (evidence.some((e) => /availability at this shop: (out of stock|sold out|discontinued)/i.test(e.fact))) brief.meta.warnings.push("The product page lists this item as out of stock or unavailable. Check it can be bought before filming.");
    }
    // What the customer typed in as an offer or a price is a supplied fact too. Without it, a closing line that uses the supplied
    // trial ("14-day free trial") was blocked as an unsupported figure, which the live evaluation showed.
    {
      let next = evidence.reduce((m, e) => Math.max(m, Number(e.id.replace(/\D/g, "")) || 0), 0);
      const has = (text: string) => evidence.some((e) => `${e.fact} ${e.excerpt}`.toLowerCase().includes(text.toLowerCase().slice(0, 40)));
      const supplied = [[input.offer, "Offer supplied by the customer"], [input.price, "Price supplied by the customer"]] as const;
      const extra = supplied.filter(([v]) => v?.trim() && !has(v)).map(([v, label]) => ({ id: `e${++next}`, fact: `${label}: ${v!.trim()}`, label: "customer_supplied" as const, source: "user input", excerpt: v!.trim().slice(0, 200) }));
      if (extra.length) evidence = groundFacts([...evidence, ...extra], input, page).evidence;
    }
    const cleaned = cleanEvidence(evidence);
    evidence = cleaned.evidence;
    v2.dropped_evidence = cleaned.dropped;
    const availabilityAssumption = /\b(available|sold|ship(?:s|ped)?|purchas\w*|buy)\b[^.]*\b(US|U\.S\.|USA|United States|Australia|UK|United Kingdom|Canada|New Zealand|market|region)\b/i;
    let assumptions = read.assumptions ?? [];
    if (assumptions.some((a) => availabilityAssumption.test(a)) && !evidence.some((e) => /availab|stock|ship|deliver|stockist/i.test(e.fact)))
      assumptions = [...assumptions.filter((a) => !availabilityAssumption.test(a)), "Where the product can be bought isn't stated, so the brief makes no availability claim."];
    brief.product = read.product; brief.evidence = evidence; brief.assumptions = assumptions;
    brief.ledger = buildLedger(evidence, input);
    brief.meta.ledger_problems = ledgerProblems(brief.ledger);
    const derived = deriveFacts(brief.ledger);
    const interesting = (read.interesting ?? []).map((id) => cleaned.map.get(id)).filter((x): x is string => !!x);
    const signals = extractSignals(brief.ledger, derived, input, interesting);
    const eligible = eligibleFrameworks(signals, options.recentFrameworks ?? []);
    const offered = shortlist(eligible);
    const picks = pickCards(signals, offered.map((f) => f.id));
    v2.derived = derived; v2.signals = signals; v2.frameworks_offered = offered.map((f) => f.id); v2.lessons_offered = picks.map((p) => ({ id: p.card.id, reasons: p.reasons }));
    const supportedIds = new Set<string>([...brief.ledger.filter((c) => c.status === "verified" || c.status === "customer_supplied").map((c) => c.id), ...derived.map((d) => d.id)]);
    const card = factCard(brief.ledger, derived);
    const spokenFacts = brief.ledger.filter((c) => c.status === "verified" || c.status === "customer_supplied").map((c) => c.statement);
    // Names exempt from the plain-words test: the brand and the distinctive words of the product name, never its category words.
    const categoryWords = new Set((read.product.category ?? "").toLowerCase().match(/[a-z]+/g) ?? []);
    const brandWords = [...new Set(`${read.product.brand ?? input.brand ?? ""} ${read.product.name} ${input.product_name ?? ""}`.match(/[A-Za-z][A-Za-z-]{3,}/g) ?? [])].filter((w) => !categoryWords.has(w.toLowerCase()) && (/^[A-Z]/.test(w) || (read.product.brand ?? "").toLowerCase().includes(w.toLowerCase())));
    const vocab = productVocabulary({ name: read.product.name, brand: read.product.brand ?? input.brand, category: read.product.category, facts: spokenFacts });

    // ---- 2. DIRECT -----------------------------------------------------------------------------------------------
    // Research library: offered only when asked for; if it cannot be loaded the brief gets no techniques and still generates.
    const kindEarly = productKind(read.product.name, spokenFacts.join(" "), read.product.category);
    { const kr = classifyKind(read.product.name, spokenFacts.join(" "), read.product.category); v2.product_kind = { kind: kr.kind, confidence: kr.confidence, reasons: kr.reasons.slice(0, 4) }; }
    const riskClasses = classifyRisk(`${read.product.name} ${read.product.category ?? ""} ${spokenFacts.join(" ")}`);
    // Creative direction: which consumer motivations the facts can pay off. Offered to the strategy step before any technique.
    let menu: MotivationOffer[] = [];
    if (options.direction) {
      menu = motivationMenu({ signals, kind: kindEarly, factText: `${spokenFacts.join(" ")} ${derived.map((d) => d.statement).join(" ")}`.toLowerCase(), audience: input.audience, objective: input.objective, risk: riskClasses });
      v2.direction = { menu: menu.map((o) => ({ id: o.m.id, family: o.m.family, matched: o.matched, open: o.open })), families: [...familiesOf(menu)], eligible: eligibleMotivations({ signals, kind: kindEarly, factText: spokenFacts.join(" ").toLowerCase(), audience: input.audience, objective: input.objective, risk: riskClasses }).length };
    }
    const dirOn = menu.length > 0;
    let offers: Offer[] = [];
    let know: KnowledgeSelection | undefined;
    const io: IntelligenceOptions | undefined = options.research && options.intelligence ? (options.intelligence === true ? ALL_ON : options.intelligence) : undefined;
    if (options.research) {
      try {
        const ro: ResearchOptions = options.research === true ? {} : options.research;
        const rctx = { signals, kind: kindEarly, objective: input.objective, audience: input.audience, hasDestination: !/^none supplied/.test(destinationFor(input)), hasOffer: !!input.offer?.trim(), vocab, risk: riskClasses, frameworks: offered.map((f) => f.id) };
        if (io) { know = selectKnowledge(rctx, ro, io, { motivations: menu.map((m) => m.m.id), // the product's own words (the quotes), not the ledger's statements, which carry provenance wording such as "Offer supplied by the customer:" that would otherwise match challenge words like "offer" and "customer"
          factText: `${brief.ledger.filter((c) => c.status === "verified" || c.status === "customer_supplied").map((c) => c.evidence.quote || c.statement).join(" ")} ${read.product.category ?? ""}`, lessonIds: picks.map((p) => p.card.id) }); offers = know.offers; } else offers = selectTechniques(rctx, ro);
        if (modeOf(ro) === "experimental" && offers.length) brief.meta.warnings.push("Experimental research mode: the techniques offered to the writer include entries still awaiting human review.");
        v2.research = { mode: modeOf(ro), offered: offers.map((o) => ({ id: o.r.entry.id, batch: o.r.batchId, status: o.r.status, evidence_best: o.r.evidence.best, score: Math.round(o.score * 100) / 100, reasons: o.reasons })), registry_errors: registry().errors.length, ...(know ? { intelligence: { ...know.meta, mode: "experimental" } } : {}) };
      } catch (e) { v2.research = { offered: [], error: String((e as Error)?.message ?? e).slice(0, 200) }; }
    }
    onProgress("Finding creative angles");
    const lessonPicks = picks.filter((pk) => !know?.dropLessons.includes(pk.card.id));
    const lessonText = lessonPicks.map((pk) => { const s = applicationSketch(pk.card, brief.ledger!, derived); return `${cardBlock(pk)}${s ? `\n  For this product: ${s}.` : ""}`; }).join("\n");
    const direct = await callJson("strategy", directPrompt({ intel: io ? { payoff: !!io.payoff, translation: !!io.translation } : undefined, direction: dirOn ? { menu: menuBlock(menu), families: familiesOf(menu).size } : undefined, techniques: offers.some(isConceptTechnique) ? techniqueBlock(offers.filter(isConceptTechnique), vocab) : undefined, settings, market: marketBlock(market.profile), card, frameworks: offered, lessons: lessonText, seconds: input.duration_s, spelling: market.profile.spelling, objective: input.objective }), DirectOut, {
      temperature: 0.8, reserve: 1, attempts: 2, topKeys: ["concepts", "recommended", "hooks"],
      normalize: (raw) => { const n = normaliseDirect(raw); return { value: n.value, note: n.note }; },
      check: (d) => validateConcepts(d, supportedIds, new Set(offered.map((f) => f.id)), new Set(lessonPicks.map((p) => p.card.id)), new Set(offers.filter(isConceptTechnique).map((o) => o.r.entry.id)), dirOn ? menu : undefined),
    }) as DirectOut;
    if (v2.strategy_unresolved) brief.meta.warnings.push(`direct: some concept checks were not met after a retry (${(v2.strategy_unresolved as string[]).join(" | ")}).`);
    let chosen = direct.concepts.find((c) => c.id === direct.recommended) ?? direct.concepts[0];
    if (dirOn) {
      // The model's recommendation counts, but arithmetic-led concepts are its safest pick and lose a point; the rule is visible in the score.
      const scored = direct.concepts.map((c) => ({ c, s: conceptScore(c as unknown as DConcept, c.id === direct.recommended) })).sort((a, b) => b.s.total - a.s.total);
      chosen = scored[0].c;
      Object.assign(v2.direction as Record<string, unknown>, { concept_scores: scored.map((x) => ({ id: x.c.id, motivation: x.c.motivation_id, shape: x.c.story_shape, ...x.s })), recommended_by: chosen.id === direct.recommended ? "model" : "code" });
    }
    const concept = ConceptSchema.parse(chosen);
    if (dirOn) {
      // The cards a customer would choose between, built from what the strategy step already returned (no extra call). Recorded, not yet shown.
      const hooksByConcept: Record<string, string> = {};
      for (const c of direct.concepts) {
        const mine = direct.hooks.filter((h) => h.concept === c.id);
        const ctxH = { vocab, brandStems: contentStems(brandWords.join(" ")), names: brandWords, facts: [...spokenFacts, ...derived.map((d) => d.statement)], input, moment: `${c.viewer_moment ?? ""} ${c.viewer} ${c.tension} ${c.demo} ${c.hook_promise}`, motivation: c.motivation, promise: c.hook_promise };
        const ok = mine.filter((h) => hookGateV2({ says: h.says, camera: h.camera, on_screen_text: h.on_screen_text }, ctxH).pass);
        const best = ok.length ? rankHooksV2(ok, ctxH)[0].h.says : mine[0]?.says;
        if (best) hooksByConcept[c.id] = best;
      }
      const dr = v2.direction as Record<string, unknown>;
      const rec = (dr.concept_scores as { id: string; parts: Record<string, number> }[] | undefined)?.find((s) => s.id === concept.id);
      dr.cards = directionCards(direct.concepts as never, { hooks: hooksByConcept, recommendedId: concept.id, recommendedBy: dr.recommended_by as "model" | "code", reasons: rec ? Object.entries(rec.parts).filter(([, n]) => n > 0).map(([k]) => k.replace(/_/g, " ")) : [], voiceCtx: { kind: kindEarly, audience: input.audience, objective: input.objective, creatorStyle: input.creator_style, risk: riskClasses } });
    }
    const alternates = direct.concepts.filter((c) => c.id !== concept.id);
    brief.concept = concept as unknown as Record<string, unknown>;
    brief.alternates = alternates as unknown as Record<string, unknown>[];
    const lessonUse = concept.lesson_use;
    v2.lesson_use = lessonUse.lesson === "none" ? { used: false, reason: lessonUse.applies_as || lessonUse.principle || "" } : { used: true, lesson: lessonUse.lesson, applies_as: lessonUse.applies_as };

    // ---- hooks: eligibility first, then ranking. An invalid hook never ships because five were asked for. -------------
    onProgress("Writing hooks");
    const hookCtx = () => ({ vocab, brandStems: contentStems(brandWords.join(" ")), names: brandWords, facts: [...spokenFacts, ...derived.map((d) => d.statement)], input, moment: `${concept.viewer_moment ?? ""} ${concept.viewer} ${concept.tension} ${concept.demo} ${concept.hook_promise}`, motivation: concept.motivation, promise: concept.hook_promise });
    const hookGateFull = (says: string, h?: HookRow) => {
      const g2 = dirOn ? hookGateV2({ says, camera: h?.camera ?? "", on_screen_text: h?.on_screen_text ?? "" }, hookCtx()) : undefined;
      const g = g2 ? { pass: g2.pass, reasons: g2.reasons, stakes: g2.s.stakes } : hookGate(says, vocab, [...spokenFacts, ...derived.map((d) => d.statement)], input, brandWords);
      const reasons = [...g.reasons];
      if (!dirOn && readsLikeATitle(says)) reasons.push("reads like a title, not something a person says");
      const extra = interpretationFlags(allStrings([], [{ says, camera: h?.camera ?? "", on_screen_text: h?.on_screen_text ?? "" }], []), [], brief.ledger!, derived);
      if (extra.length) reasons.push("says something the product information does not support");
      return { ...g, pass: reasons.length === 0, reasons };
    };
    type Row = { says: string; camera: string; on_screen_text: string; angle: string };
    const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
    const judged = (rows: Row[]) => rows.map((h) => ({ h, g: hookGateFull(h.says, h) }));
    const seen = new Set<string>();
    const pool = dirOn ? (() => { const mine = direct.hooks.filter((h) => !h.concept || h.concept === concept.id); return mine.length >= 3 ? mine : direct.hooks; })() : direct.hooks;
    const first = judged(pool).filter(({ h }) => { const k = key(h.says); if (seen.has(k)) return false; seen.add(k); return true; });
    let passing = first.filter((r) => r.g.pass);
    const rejected: { says: string; reasons: string[] }[] = first.filter((r) => !r.g.pass).map((r) => ({ says: r.h.says, reasons: r.g.reasons }));
    if (passing.length < 3) {
      const fix = await callJson("hook_fix", hookFixPrompt({ concept, failed: rejected.map((r) => ({ says: r.says, why: r.reasons.join("; ") })), keep: passing.map((r) => r.h.says), need: 5 - passing.length, card }), HookFixOut, { temperature: 0.8, reserve: 0, attempts: 1, optional: true });
      if (fix) {
        const more = judged(fix.hooks.map((h) => ({ ...h, angle: h.angle || concept.angle }))).filter(({ h }) => !seen.has(key(h.says)));
        more.filter((r) => !r.g.pass).forEach((r) => rejected.push({ says: r.h.says, reasons: r.g.reasons }));
        passing = [...passing, ...more.filter((r) => r.g.pass)];
      }
    }
    v2.rejected_hooks = rejected;
    if (!passing.length) { stat("hooks").error = "no valid hook"; throw new StageFailed("hooks: none of the proposed hooks passed the hook checks, so no script was written. Add a clearer product name or a stated detail to give the hooks something to stand on."); }
    const brandStems = contentStems(brandWords.join(" "));
    const supportedText = digits(`${spokenFacts.join(" ")} ${derived.map((d) => d.statement).join(" ")}`);
    const eligibleHooks = passing.map((r) => ({ ...r.h, angle: r.h.angle || concept.angle }));
    const ranked = dirOn ? pickDiverse(rankHooksV2(eligibleHooks, hookCtx()), eligibleHooks.length) : rankEligible(eligibleHooks, { concept, vocab, brandStems, supportedText });
    v2.hook_scores = ranked.map((r) => ({ says: r.h.says, total: r.s.total, parts: r.s.parts }));
    brief.hooks = buildHooks(ranked.map((r) => r.h), concept, (s) => hookGateFull(s));
    const leadOk = true;
    const lead = brief.hooks[0];
    hasValidHook = true;

    // ---- 3. WRITE ------------------------------------------------------------------------------------------------
    onProgress("Building the script");
    const slots = allocate(input.duration_s, concept.story as Purpose[]);
    const basis = new Set(concept.basis);
    const dUsed = derived.filter((d) => basis.has(d.id));
    const subLedger = brief.ledger.filter((c) => basis.has(c.id) || dUsed.some((d) => d.inputs.includes(c.id)));
    const chosenTech = concept.technique_use && concept.technique_use.technique !== "none" ? offers.find((o) => o.r.entry.id === concept.technique_use!.technique) : undefined;
    if (v2.research) (v2.research as Record<string, unknown>).chosen = chosenTech?.r.entry.id ?? "none";
    const closingOffer = offers.find(isClosing);
    if (v2.research && closingOffer) (v2.research as Record<string, unknown>).closing = closingOffer.r.entry.id;
    const techniqueText = [chosenTech ? writerCard(chosenTech.r, concept.technique_use!.applies_as) : "", closingOffer ? `CLOSING STEP (${closingOffer.r.entry.techniqueName}): ${ctaGuidance(closingOffer.r, destinationFor(input))}\n  Never: ${closingOffer.r.entry.ethicalRestrictions}${closingOffer.r.binding.guardrails.length ? `\n  BriefCraft rules: ${closingOffer.r.binding.guardrails.join(" ")}` : ""}` : ""].filter(Boolean).join("\n  ") || undefined;
    const lessonLine = concept.lesson_use.lesson !== "none" ? `${concept.lesson_use.principle}: ${concept.lesson_use.applies_as}` : "";
    const wCard = factCard(subLedger.length ? subLedger : brief.ledger, dUsed);
    const kind = productKind(read.product.name, spokenFacts.join(" "), read.product.category);
    const voicePick = options.voice ? selectVoice({ kind, audience: input.audience, objective: input.objective, creatorStyle: input.creator_style, storyShape: concept.story_shape, motivationId: concept.motivation_id, risk: riskClasses }, typeof options.voice === "object" ? options.voice.id : undefined) : undefined;
    if (voicePick) {
      v2.voice = { id: voicePick.voice.id, name: voicePick.voice.name, status: "experimental", reasons: voicePick.reasons, alternates: voicePick.alternates, ...(voicePick.overridden ? { note: voicePick.overridden } : {}) };
      brief.meta.warnings.push(`Experimental writing voice: ${voicePick.voice.name}. The voice changes how the creator sounds, never what may be claimed.`);
    }
    const allowSlang = /slang|gen ?z/i.test(input.creator_style ?? "");
    const minS = minShots(input.duration_s), maxS = maxShots(input.duration_s);
    const single = !!(concept as { single_take?: string }).single_take;
    const craftText = offers.filter(isCraft).map((o) => `${o.r.entry.techniqueName}: ${o.r.entry.stepByStepApplication.slice(0, 2).join(" → ")}.${o.r.binding.guardrails.length ? ` ${o.r.binding.guardrails.join(" ")}` : ""}`).join("\n  ");
    const extraText = [craftText ? `WRITING AND FILMING AIDS (use only if they fit this concept; never required):\n  ${craftText}` : "", know?.blocks.dialogue ?? "", know?.blocks.examples ?? ""].filter(Boolean).join("\n") || undefined;
    const written = await callJson("script", writePrompt({ extra: extraText, voice: voicePick ? voiceBlock(voicePick.voice) : undefined, technique: techniqueText, concept, hook: lead, card: wCard, slots, seconds: input.duration_s, settings, market: marketBlock(market.profile), lessonCard: lessonLine, minShots: minS, maxShots: maxS, kind }), WriteOut, {
      temperature: 0.7, reserve: 1, attempts: 2, topKeys: ["beats", "shots", "checklist"],
      check: (w) => {
        const p: string[] = [];
        if (w.beats.map((b) => b.id).join() !== slots.map((s) => s.id).join()) p.push(`Return exactly these beat ids in order: ${slots.map((s) => s.id).join(", ")}.`);
        if (!single && w.shots.length < minS) p.push(`You gave ${w.shots.length} shot${w.shots.length === 1 ? "" : "s"}. Give ${minS} to ${maxS}, each with a different job, together showing the demonstration step by step.`);
        if (w.shots.length > maxS) p.push(`You gave ${w.shots.length} shots. Give at most ${maxS}.`);
        for (const sl of slots) if (sl.purpose === "observation" && (w.beats.find((b) => b.id === sl.id)?.says ?? "").trim()) p.push(`${sl.id} is the creator's own words, said after the demonstration. Leave "says" empty for ${sl.id}.`);
        return p;
      },
    }) as z.infer<typeof WriteOut>;

    const toRows = (w: z.infer<typeof WriteOut>): BeatRow[] => slots.map((s) => {
      const m = w.beats.find((b) => b.id === s.id) ?? { says: "", camera: "", on_screen_text: "", delivery_notes: "" };
      const obs = s.purpose === "observation", hook = s.purpose === "hook";
      return { id: s.id, start: s.start, end: s.end, purpose: s.purpose, delivery: obs ? "creator_observation" : "to_camera", says: obs ? "" : hook ? lead.says : m.says.trim(), camera: hook ? lead.camera : m.camera || "Creator to camera, product in frame", on_screen_text: hook ? lead.on_screen_text : m.on_screen_text, delivery_notes: obs && !m.delivery_notes ? "Say one short, true sentence about what you actually see. No claims about stains, smell or results beyond what is on camera." : m.delivery_notes };
    });
    let rows3 = toRows(written);
    const shots = buildShots(written.shots, slots, lead.camera, kind);
    const hookRows: HookRow[] = brief.hooks.map((h) => ({ says: h.says, camera: h.camera, on_screen_text: h.on_screen_text }));
    const shotLines: ShotLine[] = shots.map((s) => { const [a, b] = s.timestamp.replace("s", "").split("-").map(Number); return { n: s.n, start: a, end: b, action: s.action, framing: s.framing, placement: s.product_placement, props: s.props }; });
    const ctx = () => ({ hooks: hookRows, shots: shots.map((s) => ({ n: s.n, action: s.action, edit_note: s.edit_note, start: Number(s.timestamp.split("-")[0]) })), ledger: brief.ledger!, derived, input, seconds: input.duration_s, slots, leadOk, ledgerProblems: brief.meta.ledger_problems, proof: concept.demo });
    /** Everything code can check about a script: facts first, then the writing, the shots and the demonstration. */
    // What the model wrote in a slot reserved for the creator is set aside, never shown as dialogue, but it is recorded and flagged so it is not silently lost.
    const discarded: Record<string, string> = Object.fromEntries(slots.filter((sl) => sl.purpose === "observation").map((sl) => [sl.id, (written.beats.find((b) => b.id === sl.id)?.says ?? "").trim()]).filter(([, t]) => t));
    if (Object.keys(discarded).length) v2.observation_discarded = discarded;
    const obsFlags: Flag[] = Object.entries(discarded).map(([id, t]) => flag("observation_slot_written", "note", id, `${t.split(/\s+/).length} words`));
    // Experimental intelligence checks (all code, all review-level; none changes readiness by itself).
    const intelFacts = `${spokenFacts.join(" ")} ${derived.map((d) => d.statement).join(" ")}`.toLowerCase();
    const intelFlags = (rows: BeatRow[]): Flag[] => {
      if (!io) return [];
      const out: Flag[] = [];
      if (io.dialogue) for (const f of dialogueFindings(rows.map((r) => ({ id: r.id, says: r.says, purpose: r.purpose })), { factText: intelFacts, testimonySupplied: /\b(i|my|we)\b/i.test(input.notes ?? "") })) out.push(flag(f.code, f.code === "unsupported_personal_testimony" ? "block" : "review", f.target, f.quote));
      if (io.payoff) {
        const cta = [...rows].reverse().find((r) => r.purpose === "next_step");
        out.push(...payoffFlags(promiseFindings(concept.promise, { hook: lead?.says ?? "", rows: rows.map((r) => ({ id: r.id, says: r.says, purpose: r.purpose, on_screen_text: r.on_screen_text })), shots: written.shots.map((x) => ({ covers: x.covers, action: x.action })), ctaId: cta?.id })));
      }
      if (io.translation && concept.f2b) {
        out.push(...chainFlags(chainFindings(concept.f2b, { factIds: supportedIds, factText: intelFacts })));
        for (const h of spokenHypothesisFindings(concept.f2b, rows, intelFacts)) out.push(flag("hypothesis_spoken_as_fact", "review", h.id, h.quote));
      }
      if (know?.examples.chosen.length) for (const c of exampleContamination(rows.map((r) => r.says).join(" "), know.examples.chosen, vocab)) out.push(flag("example_contamination", "review", "brief", c.detail));
      return out;
    };
    const collect = (rows: BeatRow[]): Flag[] => [...obsFlags, ...hardFlags({ beats: rows, ...ctx() }), ...dialogueFlags(rows, concept, `${spokenFacts.join(" ")} ${derived.map((d) => d.statement).join(" ")}`.toLowerCase()), ...shotFlags(shotLines, { concept, beats: rows, seconds: input.duration_s, name: read.product.name }), ...demoFlags(shotLines, rows, concept, kind), ...(offers.length ? borrowedFlags(rows, offers.map((o) => o.r.entry.id), vocab) : []), ...(voicePick ? voiceFlags(rows, { allowSlang, voiceId: voicePick.voice.id }) : []), ...intelFlags(rows)];
    let flags: Flag[] = collect(rows3);
    hasScript = true;

    // ---- 4. EDIT -------------------------------------------------------------------------------------------------
    onProgress("Checking the claims");
    const metrics = (rows = rows3) => speechMetrics(rows.map((b) => ({ id: b.id, says: b.says, start: b.start, end: b.end })));
    const texts = (rows = rows3) => [...rows.flatMap((b) => [{ target: b.id, text: b.says }, { target: b.id, text: b.on_screen_text }]), ...brief.hooks!.map((h, i) => ({ target: `H${i + 1}`, text: h.says })), ...(options.editor ? shots.map((s) => ({ target: `S${s.n}`, text: `${s.action} ${s.framing ?? ""} ${s.edit_note ?? ""}` })) : [])];
    const factRefs = (subLedger.length ? subLedger : brief.ledger).filter((c) => c.status === "verified" || c.status === "customer_supplied").map((c) => ({ id: c.id, text: `${c.statement} ${c.evidence.quote}` })).concat(dUsed.map((d) => ({ id: d.id, text: d.statement })));
    const editorCtx = options.editor ? { shots: shots.map((s) => ({ id: `S${s.n}`, text: `${s.action}${s.framing ? ` (${s.framing})` : ""}` })), motivation: concept.motivation, viewerMoment: concept.viewer_moment, shape: concept.story_shape, voice: voicePick?.voice.name } : undefined;
    const critic = await callJson("review", criticPrompt({ editor: editorCtx, concept, hooks: brief.hooks.map((h) => h.says), beats: rows3.map((b) => ({ id: b.id, purpose: b.purpose === "observation" ? "creator observation (empty on purpose)" : b.purpose ?? "", says: b.says, on_screen_text: b.on_screen_text })), metrics: metrics(), findings: visibleFlags(flags), card: wCard, objective: input.objective ?? "", destination: destinationFor(input) }), CriticOut, { temperature: 0.2, reserve: 0, attempts: 1, optional: true, topKeys: ["verdicts"] });
    // A link, offer or destination is not the editor's business, so a NON-PASS verdict about one is out of scope. A pass is never dropped.
    const inScope = (critic?.verdicts ?? []).filter((v) => v.verdict === "pass" || !/\b(destination|link in|promo|discount|code)\b/i.test(`${v.reason} ${v.fix_hint}`));
    const outOfScope = critic ? critic.verdicts.length - inScope.length : 0;
    let verdicts = critic ? verifyVerdicts(inScope, texts(), { facts: factRefs, lessonNone: concept.lesson_use.lesson === "none", minQuoteWords: options.editor ? 2 : undefined }) : { kept: [], discarded: [], why: [] as string[] };
    const discardedWhy = [...verdicts.why, ...(outOfScope ? [`${outOfScope} out of scope (a link, offer or destination)`] : [])];
    if (!critic) { stat("review").ok = true; v2.critic_skipped = true; }
    const criticFlags = (vs: typeof verdicts.kept) => vs.filter((x) => x.verdict !== "pass").map((v) => flag(options.editor && verdictType(v.criterion) === "factual" ? "editor_factual" : v.verdict === "fail" ? "critic_fail" : "critic_weak", v.verdict === "fail" ? "review" : "note", (v as { target?: string }).target ?? "brief", `${PLAIN[v.criterion] ?? v.criterion} (“${v.quote}”)`, "critic"));
    const askedQuotes = new Map<string, string[]>();
    for (const v of verdicts.kept.filter((x) => x.verdict === "fail")) { const t = (v as { target?: string }).target; if (t && /^B\d+$/.test(t)) askedQuotes.set(t, [...(askedQuotes.get(t) ?? []), v.quote]); }

    // One targeted rewrite. Only verified problems are sent, each beat is judged alone against the original, and a rewrite is
    // adopted only if it fixes what it was asked to fix and makes nothing worse. The call cap is unchanged.
    v2.rewrite = { attempted: false };
    const contentFactCount = brief.ledger.filter((c) => (c.status === "verified" || c.status === "customer_supplied") && !c.kinds.some((k) => k === "price" || k === "availability")).length;
    // With thin information, lengthening a script is filler. The answer there is a shorter video, so no lengthening rewrite is asked for.
    const tasks = planRewrite([...flags, ...criticFlags(verdicts.kept)], rows3, slots, concept, brief.ledger, factCapacity(contentFactCount, derived.length) >= input.duration_s - 5);
    v2.rewrite_tasks = tasks.map((t) => ({ id: t.id, problems: t.problems, now: t.now, range: [t.min, t.max] }));
    if (tasks.length) {
      const out = await callJson("rewrite", rewritePrompt({ tasks, around: rows3.filter((b) => !tasks.some((t) => t.id === b.id) && b.says).map((b) => ({ id: b.id, purpose: b.purpose ?? "", says: b.says })), concept, card: wCard }), RewriteOut, {
        temperature: 0.5, reserve: 0, attempts: 1, optional: true,
        check: (r) => { const ok = new Set(tasks.map((t) => t.id)); const bad = r.beats.filter((b) => !ok.has(b.id)); return bad.length ? [`Only these ids were asked for: ${[...ok].join(", ")}.`] : []; },
      });
      if (out) {
        const askedByBeat = new Map<string, Set<string>>();
        for (const t of tasks) askedByBeat.set(t.id, new Set(flags.filter((f) => f.target === t.id && f.severity !== "note").map((f) => `${f.code}|${f.target}`)));
        for (const [id, qs] of askedQuotes) if (askedByBeat.has(id)) { const set = askedByBeat.get(id)!; qs.forEach((q) => set.add(`critic|${id}|${q}`)); }
        const res = adoptRewrites(rows3, out.beats.filter((b) => tasks.some((t) => t.id === b.id)), { flagsOf: collect, askedByBeat, slots, supportedText: digits(spokenFacts.join(" ")).toLowerCase() });
        v2.rewrite = { attempted: true, adopted: res.adopted.length > 0, adopted_beats: res.adopted, rejected: res.rejected, lines: tasks.map((t) => t.id), flags_before: flags.length };
        if (res.adopted.length) { rows3 = res.rows; flags = collect(rows3); }
        if (res.rejected.length) brief.meta.warnings.push(`edit: ${res.rejected.length} suggested rewrite${res.rejected.length === 1 ? "" : "s"} refused (${res.rejected.map((r) => `${r.id}: ${r.reasons[0]}`).join("; ")}). The original lines were kept.`);
      } else if (v2.rewrite && (v2.rewrite as { attempted: boolean }).attempted === false) v2.rewrite = { attempted: true, adopted: false, lines: tasks.map((t) => t.id), note: "no usable reply" };
    }
    // Editor findings that no longer match the final words are resolved.
    const dropped = verdicts.discarded.length;
    verdicts = verifyVerdicts(verdicts.kept, texts(), { facts: factRefs, lessonNone: concept.lesson_use.lesson === "none", minQuoteWords: options.editor ? 2 : undefined });
    flags.push(...criticFlags(verdicts.kept));
    if (options.editor) v2.editor = { mode: "creative_editor", status: "experimental", factual: verdicts.kept.filter((x) => x.verdict !== "pass" && verdictType(x.criterion) === "factual").map((x) => ({ criterion: x.criterion, verdict: x.verdict, quote: x.quote, target: (x as { target?: string }).target, evidence: x.evidence, missing: x.missing })), suggestions: verdicts.kept.filter((x) => x.verdict !== "pass" && verdictType(x.criterion) === "creative").map((x) => ({ criterion: x.criterion, verdict: x.verdict, quote: x.quote, target: (x as { target?: string }).target, reason: x.reason, fix_hint: x.fix_hint })), asked: EDITOR_CRITERIA.length };
    v2.critic = { ...band(verdicts.kept), verdicts: verdicts.kept, discarded: dropped + verdicts.discarded.length + outOfScope, discarded_why: discardedWhy };
    // Thin information: say so up front, say exactly what would help, and recommend a shorter video from the words honest facts produced.
    const contentFacts = brief.ledger.filter((c) => (c.status === "verified" || c.status === "customer_supplied") && !c.kinds.some((k) => k === "price" || k === "availability")).length;
    const capacity = factCapacity(contentFacts, derived.length);
    v2.capacity_s = capacity;
    const requests = infoRequests(brief.ledger, kind);
    v2.info_requests = requests;
    if (capacity < input.duration_s - 5) flags.push(flag("thin_information", "review", "brief", `the supplied facts carry about ${capacity}s of honest dialogue and ${input.duration_s}s was asked for${requests.length ? `. Adding ${requests.join(", ")} would let the video run longer` : ""}.`));
    const spokenWords = rows3.reduce((a, b) => a + wordsIn(b.says), 0);
    if (flags.some((f) => f.code === "timing_short")) { const rec = recommendedDuration(spokenWords, input.duration_s, concept.story as Purpose[]); if (rec) brief.meta.recommended_duration_s = rec; }
    const speech = metrics();
    v2.speech = speech;
    if (speech.contractionRate === 0 && spokenWords >= 25) flags.push(flag("speech_note", "note", "brief", "No contractions: it may read stiffly aloud."));

    // ---- assemble ------------------------------------------------------------------------------------------------
    brief.script = { target_seconds: input.duration_s, beats: rows3.map((b) => ({ start: b.start, end: b.end, delivery: b.delivery as "to_camera", purpose: b.purpose, says: b.says, camera: b.camera, on_screen_text: b.on_screen_text, broll: "", delivery_notes: b.delivery_notes ?? "" })) };
    brief.shots = shots;
    brief.filming_checklist = buildChecklist(written.checklist, shots, slots.some((s) => s.purpose === "observation"), kind);
    const spoken = rows3.map((b) => b.says).join(" ");
    brief.claims = buildClaims(brief.ledger, spoken, concept.basis);
    brief.creator_guidance = buildGuidance({ concept, ledger: brief.ledger, derived, beats: rows3, shots, input, slots, kind });
    brief.concept = concept as unknown as Record<string, unknown>;
    brief.alternates = alternates as unknown as Record<string, unknown>[];
    brief.audience = { primary_viewer: concept.viewer, situation: concept.opening_visual, pain_point: concept.tension, desired_outcome: concept.payoff, main_objection: concept.objection };
    const basisFact = brief.ledger.find((c) => c.id === concept.basis[0]);
    brief.strategy = { concept: concept.hook_promise, supporting_feature: basisFact?.statement ?? concept.interesting_because, visual_proof: concept.demo, emotional_motivation: concept.motivation, angle: FRAMEWORKS.find((f) => f.id === concept.angle)?.name ?? concept.angle, test_variation: alternates[0] ? `${alternates[0].angle}: ${alternates[0].tension}` : "Test a different lead hook.", rationale: `${concept.interesting_because.replace(/[.!?]*$/, ".")} Viewer and motivation are hypotheses to test, not facts about customers.`, cta: concept.cta_reason };
    brief.testing_recommendations = [...alternates.map((a) => `Test the "${a.angle}" concept against this one: ${a.tension}`), ...(brief.hooks.length > 1 ? [`Test hook 1 against hook 2 on the same body.`] : []), "Test the next step in the final beat against a plain question."].slice(0, 4);
    brief.meta.warnings.push(...spellingWarnings(rows3.map((b) => b.says), market.profile).map((w) => `market: ${w}`), ...unitWarnings(rows3.map((b) => b.says), spokenFacts, market.profile).map((w) => `market: ${w}`));
    for (const r of rejected) brief.meta.warnings.push(`hooks: "${r.says}" was not used (${r.reasons.join("; ")}).`);
    brief.compliance = { disclosure: market.profile.disclosure, flags: visibleFlags(flags) };
    allFlags = flags;
    v2.flags = flags;
    brief.meta.retrieval = { lessons: picks.map((p) => ({ id: p.card.id, role: "transfer" as const, framework: p.card.id, score: p.score, reasons: p.reasons })), characteristics: signals, fallback: picks.length === 0, note: picks.length ? "Principle cards offered by the product's own signals." : "No principle card fit this product, so none was forced.", techniques: [{ id: concept.angle, reasons: concept.technique }], closing: "next step that follows from the concept", techniqueFallback: false };
    // Stage names the app already understands. Hooks were written inside DIRECT.
    stat("hooks").attempts = 0; stat("hooks").ok = true; stat("hooks").recovered = ["written in the direct step"];
    onProgress("Preparing your brief");
  } catch (e) {
    if (!(e instanceof StageFailed)) throw e;
    incompleteReasons.push(e.message);
    brief.meta.warnings.push(`Generation stopped early: ${e.message} Completed sections are kept; retry to finish the rest.`);
  }
  // The status is decided last, from structured findings, and says why in words code wrote.
  const st = computeStatus({ researchOk: !!brief.meta.stages.research?.ok, stagesOk: isCompleteStages(brief), hasScript, hasValidHook, flags: allFlags, incompleteReasons });
  brief.meta.creator_ready = st.creator_ready; brief.meta.blockers = st.reasons;
  brief.meta.status = st.status; brief.meta.status_label = st.label; if (st.note) brief.meta.status_note = st.note;
  v2.status = { status: st.status, factual: st.factual, creative: st.creative };
  v2.calls = calls; v2.calls_used = calls.length;
  brief.meta.elapsed_s = Math.round((Date.now() - t0) / 1000);
  return brief;
}

const isCompleteStages = (b: Brief) => ["research", "strategy", "hooks", "script", "review"].every((s) => b.meta.stages[s]?.ok);

export type { Slot };
export { budget, wordsIn };
