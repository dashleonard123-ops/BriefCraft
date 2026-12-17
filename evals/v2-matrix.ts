/** Prints the product-by-product results table for the v2 engine from real offline runs. No model, no network. */
import { generateBriefV2 } from "../src/engine/v2/pipeline.js";
import { mockProviderV2 } from "../src/server/mockProviderV2.js";
import { CARDS } from "../src/engine/v2/lessons.js";
import { allocate, totalWindow, wordsIn } from "../src/engine/v2/timing.js";
import { CASES, runCase, setLine, v2, type Mutator } from "./v2-harness.js";

const MUT: { name: string; applies: (c: (typeof CASES)[number]) => boolean; code: (c: (typeof CASES)[number]) => string; mutate: (c: (typeof CASES)[number]) => Mutator }[] = [
  { name: "invented history", applies: () => true, code: () => "invented_experience", mutate: () => (w, s) => setLine(w, s("setup"), (t) => `${t} I've been using this every morning for months.`) },
  { name: "unsupplied link and urgency", applies: () => true, code: () => "unsupported_cta", mutate: () => (w, s) => setLine(w, s("next_step"), () => "Get it at www.shop-example.com today only.") },
  { name: "link in bio", applies: () => true, code: () => "unsupported_cta", mutate: () => (w, s) => setLine(w, s("next_step"), () => "Grab one from the link in my bio.") },
  { name: "household-unit dose", applies: (c) => c.measures, code: () => "unsupported_dosage", mutate: () => (w, s) => setLine(w, s("proof"), (t) => `${t} One scoop does it.`) },
  { name: "marketing wording as own", applies: (c) => !!c.marketingLine, code: (c) => (c.expect.marketingFacts ? "unattributed_claim" : "unsupported_claim"), mutate: (c) => (w, s) => setLine(w, s("setup"), () => c.marketingLine!) },
  { name: "unsupplied trial offer", applies: (c) => !c.offerSupplied, code: () => "unsupported_cta", mutate: () => (w, s) => setLine(w, s("next_step"), () => "Start your free trial today.") },
];
const THIN: Record<string, [string, string]> = { serum: ["Lumera Serum", "A niacinamide serum in a glass bottle."], lure: ["Ripple Minnow", "A sinking minnow lure for casting."], software: ["TaskLoop", "A project planner with a free plan."], drill: ["Forge Drill", "An 18V cordless drill driver."], oversized: ["Slouch Hoodie", "An oversized cotton hoodie."], feeder: ["SlowSnack Bowl", "A slow feeder bowl for dogs."], coffee: ["NightOwl Cold Brew", "A cold brew coffee concentrate."], headphones: ["Aria Headphones", "Wireless over-ear headphones."], suitcase: ["Voyager Case", "A hard-shell carry-on suitcase."], laundry: ["Kin Kin Laundry Liquid", "A plant-based laundry liquid."] };

const rows: string[][] = [], rows2: string[][] = [], rows3: string[][] = [];
const offeredBy: Record<string, string[]> = Object.fromEntries(CARDS.map((c) => [c.id, [] as string[]]));
for (const c of CASES) {
  const { brief, counts } = await runCase(c);
  const f = v2(brief), beats = brief.script!.beats, slots = allocate(30, c.story);
  const obs = slots.filter((s) => s.purpose === "observation").reduce((a, s) => a + s.seconds, 0), w = totalWindow(30, obs);
  const words = beats.reduce((a, b) => a + wordsIn(b.says), 0);
  const supported = brief.evidence!.filter((e) => e.label === "verified" || e.label === "customer_supplied").length;
  const lessons = f.lessons_offered.map((l: any) => l.id); lessons.forEach((l: string) => offeredBy[l].push(c.id));
  let caught = 0, applied = 0; const missed: string[] = [];
  for (const m of MUT.filter((x) => x.applies(c))) { applied++; const r = await runCase(c, m.mutate(c)); if ((v2(r.brief).flags as any[]).some((x) => x.code === m.code(c) && x.severity === "block") && r.brief.meta.creator_ready === false) caught++; else missed.push(m.name); }
  const t = THIN[c.id]; const tb = await generateBriefV2({ product_name: t[0], product_info: t[1], platform: "TikTok", duration_s: 30, market: "US" }, mockProviderV2(), () => {});
  rows.push([c.label, c.challenges.join(", "), String(f.calls_used), `${supported}/${brief.evidence!.length}`, f.derived.map((d: any) => d.kind.replace("uses_from_size_and_dose", "size÷dose").replace("cost_per_use", "price÷uses")).join(", ") || "none", f.frameworks_offered.join(", "), (brief.concept as any).angle, lessons.join(", ") || "none"]);
  rows2.push([c.label, `${brief.hooks!.length} shipped, ${f.rejected_hooks.length} rejected`, `${words} words (${w.min}-${w.max}); ${beats.length} beats; ${brief.shots!.length} shots`, f.flags.some((x: any) => x.code === "hook_no_payoff") ? "flagged" : "ok", brief.claims!.filter((x) => x.wording).length + "/3 filled", brief.meta.creator_ready ? "ready" : "not ready", `${caught}/${applied}${missed.length ? ` (missed: ${missed.join("; ")})` : ""}`]);
  rows3.push([c.label, `${tb.evidence!.length} fact${tb.evidence!.length === 1 ? "" : "s"}`, v2(tb).frameworks_offered.join(", "), v2(tb).lessons_offered.length ? v2(tb).lessons_offered.map((l: any) => l.id).join(", ") : "none", `${v2(tb).capacity_s}s`, tb.meta.recommended_duration_s ? `${tb.meta.recommended_duration_s}s recommended` : "none", tb.meta.creator_ready ? "ready" : `not ready: ${(tb.meta.blockers ?? []).map((b) => b.slice(0, 60)).join("; ")}`]);
  void counts;
}
const table = (head: string[], body: string[][]) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...body.map((r) => `| ${r.join(" | ")} |`)].join("\n");
console.log("### A. Facts, frameworks, lessons\n\n" + table(["Product", "Challenges", "Calls", "Supported facts / all", "Derived by code", "Frameworks offered", "Chosen", "Lessons offered"], rows));
console.log("\n### B. Hooks, timing, claims, readiness, seeded-defect detection\n\n" + table(["Product", "Hooks", "Script", "Hook payoff", "Claim slots", "Clean readiness", "Seeded defects caught"], rows2));
console.log("\n### C. Limited information (one sentence of product information)\n\n" + table(["Product", "Facts read", "Frameworks offered", "Lessons", "Fact capacity", "Shorter video", "Readiness"], rows3));
console.log("\n### D. Which products each lesson card was offered to\n\n" + table(["Card", "Principle", "Offered to"], CARDS.map((c) => [c.id, c.name, offeredBy[c.id].join(", ") || "**nobody**"])));
