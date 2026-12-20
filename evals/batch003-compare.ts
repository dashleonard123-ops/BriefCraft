/**
 * Before-and-after comparison of the SAME 38 development products with the same engine, settings, thresholds and inputs, differing only in which worked examples
 * the retrieval may draw on: A = the original twenty (Batch 002), B = all seventy (Batch 002 + Batch 003). Offline; capture-only provider; no model; no network.
 * Writes docs/research/batch-003/COMPARISON_20_VS_70.json and .md. The sealed set is neither read nor run.
 */
import { writeFileSync } from "node:fs";
import { BPRODUCTS, HELD_OUT } from "./fixtures/batch2/products.js";
import { ctxForB } from "./fixtures/batch2/signals.js";
import { LABELS } from "./fixtures/batch2/example-labels.js";
import { labelsB3 } from "./fixtures/batch2/example-labels-b3.js";
import { runOne } from "./fixtures/batch2/compare.js";
import { registry } from "../src/engine/research/registry.js";
import { selectTiered, TIER1_FLOOR, TIER2_FLOOR } from "../src/engine/research/examples.js";
import { TREATMENT } from "../src/engine/intelligence/select.js";

export const ARM_A = { label: "A: original 20 worked examples", research: { experimental: true, batches: ["BC-BATCH-001", "BC-BATCH-002"] }, intelligence: TREATMENT };
export const ARM_B = { label: "B: expanded 70 worked examples", research: { experimental: true }, intelligence: TREATMENT };
const all = [...BPRODUCTS, ...HELD_OUT]; const reg = registry();
const ids20 = new Set([...reg.worked.values()].filter((w) => w.batchId === "BC-BATCH-002").map((w) => w.example.id));
const rel = (pid: string) => { const a = LABELS[pid], b = labelsB3(pid); return { fits: [...a.fits, ...b.fits], weak: [...a.weak, ...b.weak] }; };
const GATE = /^(not for |never offered for |assumes a customer-supplied)/;
const tag = (id: string) => reg.worked.get(id)!.link!.challengeTags[0];

/** Supplementary: the products whose fixtures carry a destination, run again with it supplied the way a customer would (the required-wording field), the same for both arms. */
export async function withDestination() {
  const out: any[] = [];
  for (const p of all.filter((x) => x.destination)) {
    const a = await runOne(p, { ...ARM_A, withDestination: true }), b = await runOne(p, { ...ARM_B, withDestination: true }), L = rel(p.id);
    const tag2 = (r: typeof a) => ({ examples: r.examples, lessons: r.lessons, relevant: r.examples.filter((x) => L.fits.includes(x) || L.weak.includes(x)), wrong: r.examples.filter((x) => !L.fits.includes(x) && !L.weak.includes(x)) });
    out.push({ id: p.id, name: p.name, A: tag2(a), B: tag2(b), labelledFits: L.fits });
  }
  return out;
}
export async function compare() {
  const rows: any[] = [];
  for (const p of all) {
    const a = await runOne(p, ARM_A), b = await runOne(p, ARM_B);
    const L = rel(p.id);
    const q = (r: typeof a) => ({ signals: r.signals ?? {}, entryIds: r.offered, kind: (r.productKind?.kind ?? p.kind) as never, factText: `${p.facts.join(" ")} ${p.offer ?? ""} ${p.category}`, risk: ctxForB(p).risk, has: { offer: !!p.offer, destination: !!p.offer, customer_notes: ((r.signals ?? {}).delay_record ?? 0) >= 2 || ((r.signals ?? {}).recurring_use ?? 0) >= 2 } });
    const per = (r: typeof a, batches: string[] | undefined, limit: Set<string> | null) => {
      const sel = selectTiered(q(r), { tier3: true, batches });
      const picks = r.examples; // the pipeline's own choice is authoritative; the standalone run is used only to explain a rejection
      const lib = (id: string) => (limit ? limit.has(id) : true);
      const fits = L.fits.filter(lib), weak = L.weak.filter(lib);
      const relevant = picks.filter((x) => fits.includes(x) || weak.includes(x)); const wrong = picks.filter((x) => !fits.includes(x) && !weak.includes(x));
      const missed = fits.filter((f) => !picks.includes(f)).map((f) => { const c = sel.considered.find((x) => x.id === f); const why = c?.declined ?? "not a candidate"; return { id: f, why, gated: GATE.test(why) }; });
      return { picks, lessons: r.lessons, fallback: !!r.intelligence?.lesson_fallback, relevant, wrong, labelledFits: fits, labelledWeak: weak, missed, pipelineAgrees: JSON.stringify(sel.examples.map((e) => e.example.id)) === JSON.stringify(r.examples) };
    };
    rows.push({ id: p.id, name: p.name, group: p.group, kind: a.productKind?.kind, A: { ...per(a, ["BC-BATCH-001", "BC-BATCH-002"], ids20), tokens: a.promptTokens, offered: a.offered, calls: a.calls, leaks: a.leaks }, B: { ...per(b, undefined, null), tokens: b.promptTokens, offered: b.offered, calls: b.calls, leaks: b.leaks } });
  }
  // speed: the retrieval step alone, 200 repetitions of all 38 products, with the batches fixed
  const qs = rows.map((r) => ({ signals: {}, r }));
  void qs;
  const timeIt = async (batches: string[] | undefined) => { const prepared: any[] = []; for (const p of all) { const r = await runOne(p, batches ? ARM_A : ARM_B); prepared.push({ signals: r.signals ?? {}, entryIds: r.offered, kind: (r.productKind?.kind ?? p.kind) as never, factText: `${p.facts.join(" ")} ${p.category}`, risk: ctxForB(p).risk, has: { offer: !!p.offer, destination: !!p.destination, customer_notes: false } }); } for (const q of prepared) selectTiered(q, { tier3: true, batches }); const t0 = process.hrtime.bigint(); for (let i = 0; i < 200; i++) for (const q of prepared) selectTiered(q, { tier3: true, batches }); return Number(process.hrtime.bigint() - t0) / 1e6 / (200 * prepared.length); };
  const speed = { A_msPerProduct: +(await timeIt(["BC-BATCH-001", "BC-BATCH-002"])).toFixed(3), B_msPerProduct: +(await timeIt(undefined)).toFixed(3) };
  return { rows, speed };
}
export function summarise(rows: any[], speed: any) {
  const S = (k: "A" | "B") => {
    const rs = rows.map((r) => r[k]); const n = rs.length; const withEx = rs.filter((r) => r.picks.length); const lessonOnly = rs.filter((r) => !r.picks.length && r.lessons.length); const none = rs.filter((r) => !r.picks.length && !r.lessons.length);
    const picks = rs.flatMap((r) => r.picks); const relevantPicks = rs.flatMap((r) => r.relevant); const wrongPicks = rs.flatMap((r) => r.wrong);
    const productsWithRelevantExample = rs.filter((r) => r.relevant.length).length; const productsWithAFit = rs.filter((r) => r.labelledFits.length).length;
    const gotFit = rs.filter((r) => r.picks.some((x: string) => r.labelledFits.includes(x))).length;
    const missed = rs.flatMap((r, i) => r.missed.map((m: any) => ({ product: rows[i].id, ...m })));
    const count: Record<string, number> = {}; for (const x of picks) count[x] = (count[x] ?? 0) + 1; const tags: Record<string, number> = {}; for (const x of picks) tags[tag(x)] = (tags[tag(x)] ?? 0) + 1;
    const techniquesSame = rows.every((r) => JSON.stringify(r.A.offered) === JSON.stringify(r.B.offered));
    return { products: n, productsWithAnExample: withEx.length, productsWithARelevantExample: productsWithRelevantExample, productsWithGeneralGuidanceOnly: lessonOnly.length, productsWithNoGuidance: none.length, examplesSelected: picks.length, relevantExamples: relevantPicks.length, wrongExamples: wrongPicks.length, wrongList: rows.flatMap((r) => r[k].wrong.map((w: string) => `${r.id}:${w.slice(-3)}`)),
      productsWithALabelledFit: productsWithAFit, ofWhichGotAFit: gotFit, missedFits: missed.length, missedLegitimatelyGated: missed.filter((m: any) => m.gated).length, missedByRetrieval: missed.filter((m: any) => !m.gated).length, missedByRetrievalList: missed.filter((m: any) => !m.gated).map((m: any) => `${m.product}:${m.id.slice(-3)} (${m.why.replace(/\s*\(.*$/, "")})`),
      distinctExamplesUsed: Object.keys(count).length, mostRepeated: Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([i, c]) => `${i.slice(-3)}x${c}`), byChallenge: tags,
      meanPromptTokens: Math.round(rs.reduce((a, r) => a + r.tokens, 0) / n), maxPromptTokens: Math.max(...rs.map((r) => r.tokens)), maxCalls: Math.max(...rs.map((r) => r.calls)), leaks: rs.flatMap((r, i) => r.leaks.map((l: string) => `${rows[i].id}:${l}`)), pipelineMatchesStandalone: rs.every((r) => r.pipelineAgrees), techniquesIdenticalAcrossArms: techniquesSame };
  };
  return { A: S("A"), B: S("B"), speed, tokenDeltaMean: Math.round(rows.reduce((a, r) => a + (r.B.tokens - r.A.tokens), 0) / rows.length), tokenDeltaMax: Math.max(...rows.map((r) => r.B.tokens - r.A.tokens)), thresholds: { tier1: TIER1_FLOOR, tier2: TIER2_FLOOR, tier2Enabled: false } };
}
if (process.argv[1]?.endsWith("batch003-compare.ts")) {
  const { rows, speed } = await compare(); const sum = summarise(rows, speed); const dest = await withDestination();
  writeFileSync("docs/research/batch-003/COMPARISON_20_VS_70.json", JSON.stringify({ withDestinationSupplementary: dest, note: "Offline. Same 38 products, engine, settings and thresholds; only the worked-example library differs. Relevance labels are the author's, written before the Batch 003 retrieval was run.", summary: sum, products: rows }, null, 1));
  const f = (r: any) => (r.picks.length ? r.picks.map((x: string) => x.slice(-3) + (r.relevant.includes(x) ? "✓" : "✗")).join(", ") : r.lessons.length ? `lesson: ${r.lessons[0]}${r.fallback ? " (fallback)" : ""}` : "none");
  const md = rows.map((r) => { const a = f(r.A), b = f(r.B); const chg = a === b ? "same" : "changed"; const miss = r.B.missed.map((m: any) => `${m.id.slice(-3)} ${m.gated ? "gated" : "missed"}`).join("; "); return `| ${r.id} | ${r.name} | ${r.kind} | ${a} | ${b} | ${chg} | ${r.B.labelledFits.map((x: string) => x.slice(-3)).join(", ") || "none"}${miss ? ` (${miss})` : ""} |`; });
  writeFileSync("docs/research/batch-003/COMPARISON_20_VS_70.md", `# 38 development products: 20 versus 70 worked examples\n\nGenerated by \`npx tsx evals/batch003-compare.ts\`. ✓ = labelled relevant (fit or weak), ✗ = not labelled relevant. "Labelled fits" lists the examples I judged teach a challenge the product really has, with "gated" where the example is relevant but correctly withheld because the product lacks something it requires (a destination, an offer, the customer's notes), and "missed" where retrieval failed despite eligibility.\n\n| Product | Name | Kind | A: original 20 | B: expanded 70 | Change | Labelled fits (library of 70) |\n|---|---|---|---|---|---|---|\n${md.join("\n")}\n`);
  console.log(JSON.stringify(sum, null, 1));
}
