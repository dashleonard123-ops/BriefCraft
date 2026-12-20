import { readFileSync, readdirSync } from "node:fs";
import type { Provider } from "../../../src/engine/llm.js";
import { generateBriefV2 } from "../../../src/engine/v2/pipeline.js";
import { stageOfV2 } from "../../../src/engine/v2/replay.js";
import { mockProviderV2 } from "../../../src/server/mockProviderV2.js";
import { registry } from "../../../src/engine/research/registry.js";
import { estimateTokens } from "../../../src/engine/intelligence/select.js";
import type { BP } from "./products.js";

/**
 * The offline comparison of four configurations over a set of products, using a CAPTURE-ONLY provider: it returns the READ facts from the
 * product and generic valid replies after that, and records every prompt. What it measures is what code decided and what each prompt
 * carried. It says nothing about how well any model writes.
 */
export type ConfigId = "A" | "B" | "C" | "D" | "E";
export const CONFIGS: Record<ConfigId, { label: string; research?: object; intelligence?: object }> = {
  A: { label: "original V2, no research" },
  B: { label: "V2 + Batch 001", research: { experimental: true, batches: ["BC-BATCH-001"] } },
  C: { label: "V2 + Batch 001 + Batch 002", research: { experimental: true } },
  D: { label: "C + worked teaching examples, dialogue, payoff and translation", research: { experimental: true }, intelligence: { examples: true, dialogue: true, payoff: true, translation: true } },
  E: { label: "D with three-tier example retrieval (tier 1 + general lessons)", research: { experimental: true }, intelligence: { exampleTiers: { tier3: true }, dialogue: true, payoff: true, translation: true } },
};
export type Run = {
  id: string; config: ConfigId; calls: number; prompts: Record<string, string>; promptTokens: number; offered: string[]; offeredB2: string[]; examples: string[]; lessons: string[];
  frameworks: string[]; leaks: string[]; intelligence?: any; signals?: Record<string, number>; productKind?: { kind: string; confidence: string; reasons: string[] }; error?: string;
};
function capture(p: BP, sink: Record<string, string>): Provider {
  const mock = mockProviderV2();
  return {
    name: "capture", model: "capture-only",
    async chat(messages, o) {
      const stage = stageOfV2(messages); sink[stage] = (sink[stage] ?? "") + messages.map((m) => m.content).join("\n");
      if (stage === "read") {
        const facts = [...p.facts, ...(p.price ? [`Listed price: ${p.price} AUD`] : [])];
        return { text: JSON.stringify({ product: { name: p.name, brand: "", category: p.category, summary: `${p.name}. ${p.facts[0]}.` }, evidence: facts.map((f, i) => ({ id: `e${i + 1}`, fact: f, label: "customer_supplied", source: "user input", excerpt: f })), assumptions: [], interesting: [] }), usage: { prompt_tokens: 0, completion_tokens: 0 } };
      }
      return mock.chat(messages, o);
    },
  } as Provider;
}
/** Names and text that must never reach a prompt: source brands from the research files, handoff scripts, benchmarks, voice teaching lines. */
export function forbiddenText(): { brands: string[]; lines: string[] } {
  const brands = ["Bickster", "Filterbuy", "Fresh Clean Threads", "Dr. Beckmann", "Decathlon", "BlendJet", "Mozo", "Pacha", "Nite Ize", "Nature's Innovation", "Railmark", "Tidefold", "FolioRun", "Nestline", "Foldnote"];
  const lines: string[] = [];
  for (const f of readdirSync("src/engine/research/exemplars").filter((n) => n.endsWith(".json"))) for (const x of JSON.parse(readFileSync(`src/engine/research/exemplars/${f}`, "utf8")).exemplars) { lines.push(String(x.script).slice(0, 60)); for (const h of x.hooks ?? []) lines.push(String(h)); }
  const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
  for (const b of JSON.parse(readFileSync("src/engine/voice/benchmarks.json", "utf8")).benchmarks) { try { for (const l of strings(JSON.parse(readFileSync(b.file, "utf8")))) if (/\s/.test(l) && l.length >= 30 && l.length <= 200) lines.push(l); } catch { /* a missing benchmark file is reported by the voice tests */ } }
  return { brands, lines: lines.filter((l) => l.length >= 24) };
}
export async function runOne(p: BP, config: ConfigId | { label?: string; research?: object; intelligence?: object; withDestination?: boolean }): Promise<Run> {
  const sink: Record<string, string> = {}; const c = typeof config === "string" ? CONFIGS[config] : config; const bad = forbiddenText(); const cid = (typeof config === "string" ? config : "A") as ConfigId;
  try {
    const b: any = await generateBriefV2({ product_name: p.name, product_info: p.facts.join(". ") + ".", audience: p.audience, objective: p.objective, platform: "TikTok", duration_s: 30, creator_style: "Natural and conversational", market: "AU", price: p.price, offer: p.offer, notes: p.notes, ...((typeof config === "object" && config.withDestination && p.destination) ? { must_say: `Send viewers to ${p.destination}` } : {}) } as never, capture(p, sink), () => {}, { research: c.research as never, intelligence: c.intelligence as never });
    const all = Object.values(sink).join("\n");
    const ids = (b.meta.v2.research?.offered ?? []).map((o: any) => o.id) as string[];
    const leaks = [...bad.brands.filter((n) => all.includes(n)), ...bad.lines.filter((l) => all.includes(l)).map((l) => `line:${l.slice(0, 30)}`)];
    return { id: p.id, config: cid, calls: b.meta.v2.calls.length, prompts: sink, promptTokens: estimateTokens(sink.direct ?? "") + estimateTokens(sink.write ?? ""), offered: ids, offeredB2: ids.filter((i) => i.startsWith("BC-") && registry().byId.get(i)?.batchId === "BC-BATCH-002"), examples: b.meta.v2.research?.intelligence?.examples_supplied ?? [], lessons: b.meta.v2.research?.intelligence?.lessons_supplied ?? [], frameworks: b.meta.v2.frameworks_offered ?? [], leaks, intelligence: b.meta.v2.research?.intelligence, signals: b.meta.v2.signals, productKind: b.meta.v2.product_kind };
  } catch (e) { return { id: p.id, config: cid, calls: 0, prompts: sink, promptTokens: 0, offered: [], offeredB2: [], examples: [], lessons: [], frameworks: [], leaks: [], error: String((e as Error).message ?? e).slice(0, 200) }; }
}
export async function runComparison(products: readonly BP[]): Promise<Run[]> {
  const out: Run[] = [];
  for (const p of products) for (const c of Object.keys(CONFIGS) as ConfigId[]) out.push(await runOne(p, c));
  return out;
}
export function summarise(runs: Run[], products: readonly BP[]) {
  const by = (c: ConfigId) => runs.filter((r) => r.config === c);
  const P = new Map(products.map((p) => [p.id, p]));
  const out: Record<string, any> = {};
  for (const c of Object.keys(CONFIGS) as ConfigId[]) {
    const rs = by(c); const tech = rs.flatMap((r) => r.offered.map((id) => ({ id, p: P.get(r.id)! })));
    const count: Record<string, number> = {}; for (const t of tech) count[t.id] = (count[t.id] ?? 0) + 1;
    const unsupported = tech.filter((t) => t.p.mustNot.includes(t.id));
    const b2 = rs.flatMap((r) => r.offeredB2.map((id) => ({ id, p: P.get(r.id)! })));
    const exs = rs.flatMap((r) => r.examples.map((id) => ({ id, p: P.get(r.id)! })));
    const base = by("A").reduce((a, r) => a + r.promptTokens, 0);
    out[c] = {
      label: CONFIGS[c].label, products: rs.length, errors: rs.filter((r) => r.error).length, maxCalls: Math.max(...rs.map((r) => r.calls)), meanCalls: +(rs.reduce((a, r) => a + r.calls, 0) / rs.length).toFixed(2),
      productsWithAnyTechnique: rs.filter((r) => r.offered.length).length, techniquesOffered: tech.length, distinctTechniques: Object.keys(count).length,
      mostOftenOffered: Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => `${id} x${n}`),
      maxShareOfProducts: tech.length ? +(Math.max(...Object.values(count)) / rs.length).toFixed(2) : 0,
      unsupportedMatches: unsupported.length, unsupportedList: unsupported.map((t) => `${t.p.id}:${t.id}`),
      batch002Offered: b2.length, batch002DistinctOffered: new Set(b2.map((t) => t.id)).size, batch002Coverage: +(new Set(b2.map((t) => t.id)).size / 25).toFixed(2),
      examplesShown: exs.length, productsWithNoExample: rs.filter((r) => !r.examples.length).length, examplesLabelledGood: exs.filter((e) => e.p.goodEx.includes(e.id)).length, examplesLabelledBad: exs.filter((e) => e.p.badEx.includes(e.id)).length, examplesUnlabelled: exs.filter((e) => !e.p.goodEx.includes(e.id) && !e.p.badEx.includes(e.id)).length,
      meanPromptTokens: Math.round(rs.reduce((a, r) => a + r.promptTokens, 0) / rs.length), extraTokensVsA: Math.round((rs.reduce((a, r) => a + r.promptTokens, 0) - base) / rs.length),
      maxExtraTokensVsA: Math.max(...rs.map((r) => r.promptTokens - (by("A").find((a) => a.id === r.id)?.promptTokens ?? 0))),
      frameworkDistinct: new Set(rs.flatMap((r) => r.frameworks)).size, leaks: rs.flatMap((r) => r.leaks.map((l) => `${r.id}:${l}`)),
    };
  }
  return out;
}
