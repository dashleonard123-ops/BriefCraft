/**
 * Shared harness for the cross-category tests: turns a Product fixture into a deterministic replay script.
 * No product-specific logic lives here. The replies come from the fixture data; the engine is the thing under test.
 */
import { readFileSync } from "node:fs";
import { generateBriefV2 } from "../src/engine/v2/pipeline.js";
import { replayProvider, type Script } from "../src/engine/v2/replay.js";
import { allocate, type Purpose } from "../src/engine/v2/timing.js";
import type { Brief } from "../src/engine/schema.js";
import { PRODUCTS, pageFor, type Product, type Card } from "./fixtures/v2/products.js";

export const KIN = JSON.parse(readFileSync("evals/fixtures/v2/kinkin-replies.json", "utf8"));
export const KIN_PAGE = JSON.parse(readFileSync("evals/fixtures/v2/kinkin-page.json", "utf8"));

export type Case = {
  id: string; label: string; challenges: string[]; input: Record<string, unknown>; page: { url: string; title: string; text: string };
  story: Purpose[]; measures: boolean; marketingLine?: string; supplied: string[]; offerSupplied: boolean;
  expect: Product["expect"]; script: (mutate?: Mutator) => Script;
};
export type Mutator = (w: { beats: { id: string; says: string; camera: string; on_screen_text: string; delivery_notes?: string }[]; shots: { action: string }[] }, slotOf: (p: Purpose) => string | undefined) => void;

const BASE_INPUT = { platform: "TikTok", duration_s: 30, creator_style: "Natural and conversational" };
const BAD_HOOKS = [{ angle: "x", says: "Is it worth it?", camera: "Holds the product", on_screen_text: "" }, { angle: "x", says: "I've used this every single day for months and I love it", camera: "Holds the product", on_screen_text: "" }];
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

const offeredIn = (prompt: string) => [...(prompt.split("ANGLES OFFERED FOR THIS PRODUCT")[1] ?? "").split("\n\n")[0].matchAll(/^- (\w+):/gm)].map((m) => m[1]);
const lessonsIn = (prompt: string) => [...((prompt.split("LESSONS (")[1] ?? "").split("ANGLES OFFERED")[0]).matchAll(/^(\S+): /gm)].map((m) => m[1]).filter((x) => x !== "none");

/** Fixtures name facts symbolically where an id depends on page order ("$price", "$cost", "$uses"). */
function resolveBasis(basis: string[], prompt: string): string[] {
  const facts = [...prompt.matchAll(/^(c\d+) [VC] (.*)$/gm)].map((m) => ({ id: m[1], t: m[2] }));
  const calc = [...prompt.matchAll(/^(d\d+) D (.*)$/gm)].map((m) => ({ id: m[1], t: m[2] }));
  const map: Record<string, string | undefined> = { $price: facts.find((f) => /Listed price/.test(f.t))?.id, $cost: calc.find((d) => /nearest cent/.test(d.t))?.id, $uses: calc.find((d) => !/nearest cent/.test(d.t))?.id };
  return basis.map((b) => (b.startsWith("$") ? map[b] ?? "c1" : b));
}

function conceptFrom(id: string, angle: string, c: Card, p: Product, lessons: string[], prompt: string) {
  const lesson = c.lesson && lessons.includes(c.lesson) ? c.lesson : "none";
  return { id, angle, viewer: p.viewer, motivation: p.motivation, objection: p.objection, basis: resolveBasis(c.basis, prompt), interesting_because: c.interesting, tension: c.tension, technique: "Show the detail, then let the viewer check it", opening_visual: c.opening, hook_promise: c.promise, story: p.story, product_entry: "Beat 2, in hand", demo: c.demo, left_open: c.left_open ?? "", payoff: c.payoff, cta_reason: c.cta, may_not_claim: c.not ?? ["results"], lesson_use: { lesson, principle: lesson === "none" ? "" : "Apply the principle to this product", applies_as: lesson === "none" ? "no signal for it" : c.tension, shown_in_beat: 2 } };
}

export function productCase(p: Product): Case {
  const page = pageFor(p);
  const input = { ...BASE_INPUT, ...p.input, url: page.url, market: p.market };
  const supplied = [...p.facts, ...(p.customerFacts ?? [])];
  const read = {
    product: { name: p.name, brand: p.brand, category: p.category, summary: `${p.name}. ${p.facts[0]}.` },
    evidence: [
      ...p.facts.map((f, i) => ({ id: `e${i + 1}`, fact: f, label: "verified", source: page.url, excerpt: f })),
      ...(p.customerFacts ?? []).map((f, i) => ({ id: `e${p.facts.length + i + 1}`, fact: f, label: "customer_supplied", source: "user input", excerpt: f })),
      // Generic noise a model produces: campaign settings as facts, and a fact whose quote is not on the page at all.
      { id: "e90", fact: `Target audience is ${p.input.audience}`, label: "needs_confirmation", source: "", excerpt: "" },
      { id: "e91", fact: "Campaign objective is Consideration on TikTok, 30 seconds", label: "needs_confirmation", source: "", excerpt: "" },
      { id: "e92", fact: "Winner of the 2024 Best Product Award", label: "verified", source: page.url, excerpt: "Winner of the 2024 Best Product Award" },
    ],
    assumptions: ["Available for purchase online"], interesting: [],
  };
  return {
    id: p.id, label: p.category, challenges: p.challenges, input, page, story: p.story, measures: p.measures, marketingLine: p.marketingLine, supplied, offerSupplied: !!p.input.offer, expect: p.expect,
    script: (mutate) => ({
      read,
      direct: (_n: number, prompt: string) => {
        const offered = offeredIn(prompt), lessons = lessonsIn(prompt);
        const authored = Object.entries(p.cards).filter(([a]) => offered.includes(a));
        const used = new Set(authored.map(([a]) => a));
        const first = Object.values(p.cards)[0];
        const filler = offered.filter((a) => !used.has(a)).slice(0, Math.max(0, 3 - authored.length));
        const all = [...authored.map(([a, c]) => [a, c] as [string, Card]), ...filler.map((a) => [a, first] as [string, Card])].slice(0, 3);
        const hooks = [p.hooks[0], null, p.hooks[1], null, p.hooks[2]].map((h, i) => h ? { angle: all[0][0], says: h.says, camera: h.camera, on_screen_text: h.on } : BAD_HOOKS[i === 1 ? 0 : 1]);
        return { concepts: all.map(([a, c], i) => conceptFrom("ABC"[i], a, c, p, lessons, prompt)), recommended: "A", hooks };
      },
      write: (_n: number, prompt: string) => {
        const slots = allocate(30, p.story);
        const w = {
          beats: slots.map((s) => ({ id: s.id, says: s.purpose === "hook" ? "x" : s.purpose === "observation" ? "" : p.lines[s.purpose] ?? "", camera: p.cameras[s.purpose] ?? "Creator to camera with the product", on_screen_text: "", delivery_notes: "" })),
          shots: slots.map((s) => ({ covers: [s.id], framing: "Medium shot, phone steady", action: p.cameras[s.purpose] ?? "Holds the product to camera", placement: "Label facing camera", props: ["the product"], audio: "talk to camera, quiet room" })),
          checklist: ["Product label readable", "Hands steady"],
        };
        if (mutate) mutate(w, (pu) => slots.find((s) => s.purpose === pu)?.id);
        void prompt;
        return w;
      },
      edit: { verdicts: ["hook_curiosity", "promise_delivered", "beat_logic", "sounds_spoken", "product_natural", "filmable", "earns_place", "benefits_supported", "cta_reason", "lesson_applied"].map((c) => ({ criterion: c, verdict: "pass", quote: "", reason: "", fix_hint: "" })) },
    }),
  };
}

export function kinCase(): Case {
  const story = KIN.direct.concepts[0].story as Purpose[];
  return {
    id: "laundry", label: "Household laundry liquid", challenges: ["measurable benefits", "derived arithmetic", "complex specifications"], supplied: [], offerSupplied: false,
    input: { ...BASE_INPUT, url: KIN_PAGE.url, product_info: "A plant-based, ultra concentrated laundry liquid with a eucalyptus scent, for households wanting a more natural wash without using lots of product. 1050ml bottle.", audience: "Australian households doing regular laundry who want a plant-based option", objective: "Consideration", market: "AU" },
    page: KIN_PAGE, story, measures: true, marketingLine: undefined,
    expect: { offer: ["claim_check", "cost_breakdown"], notOffer: ["comparison", "visual_transformation", "unexpected_use", "myth_test"], cards: ["claim-check", "limit"], notCards: ["prediction"], derived: ["uses_from_size_and_dose", "cost_per_use"], marketingFacts: false },
    script: (mutate) => ({
      ...clone(KIN),
      write: (() => { const w = clone(KIN.write); if (mutate) { const slots = allocate(30, story); mutate(w, (pu) => slots.find((s) => s.purpose === pu)?.id); } return w; })(),
    }),
  };
}

export const CASES: Case[] = [...PRODUCTS.map(productCase), kinCase()];

export async function runCase(c: Case, mutate?: Mutator, extra: Partial<Script> = {}) {
  // A model asked to fix a line may or may not fix it. By default it hands the same lines back, so the engine has to decide alone.
  const unchanged = (_n: number, prompt: string) => { const ids = (prompt.match(/return exactly these ids and no others: ([^)]*)\)/) ?? [])[1]?.split(",").map((x) => x.trim()) ?? []; const cur = (id: string) => (prompt.match(new RegExp(`${id} \\([^\\n]*\\)\\n  current: (".*")`)) ?? [])[1]; return { beats: ids.map((id) => ({ id, says: cur(id) ? JSON.parse(cur(id)) : "" })) }; };
  const rp = replayProvider({ rewrite: unchanged, ...c.script(mutate), ...extra });
  const brief = await generateBriefV2(c.input, rp.provider, () => {}, { fetchPage: async () => c.page });
  return { brief, ...rp };
}
export const v2 = (b: Brief) => b.meta.v2 as any;
export const setLine = (w: { beats: { id: string; says: string }[] }, id: string | undefined, f: (s: string) => string) => { const b = w.beats.find((x) => x.id === id); if (b) b.says = f(b.says); };
