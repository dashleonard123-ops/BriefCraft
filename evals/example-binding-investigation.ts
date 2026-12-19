/**
 * Offline: (8) can explicit technique ids be added to the existing examples through a separate binding file, and what would that change?
 *          (10) do the reported coverage numbers hold?
 * Writes docs/research/batch-003/COVERAGE_VERIFICATION.json and prints the figures used in the documents. No model, no network.
 */
import { writeFileSync } from "node:fs";
import { BPRODUCTS, HELD_OUT } from "./fixtures/batch2/products.js";
import { LABELS } from "./fixtures/batch2/example-labels.js";
import { runOne } from "./fixtures/batch2/compare.js";
import { registry, type Registry } from "../src/engine/research/registry.js";
import { generalLessons, selectExamples, selectTiered } from "../src/engine/research/examples.js";
import { productKind } from "../src/engine/v2/creative.js";

const reg = registry(); const all = [...BPRODUCTS, ...HELD_OUT];
const runs = new Map<string, Awaited<ReturnType<typeof runOne>>>(); for (const p of all) runs.set(p.id, await runOne(p, "E"));
const q = (p: (typeof all)[number], kind: string = p.kind) => { const r = runs.get(p.id)!; return { signals: r.signals ?? {}, entryIds: r.offered, kind: kind as never, factText: `${p.facts.join(" ")} ${p.category}` }; };
const kindOf = (pid: string, ex: string) => (LABELS[pid].fits.includes(ex) ? "fit" : LABELS[pid].weak.includes(ex) ? "weak" : "wrong");

// ---- (10) verify coverage ------------------------------------------------------------------------------------------
// After the classification and no-signal fixes the figures below are 5 examples, 33 lessons and nothing for none of the 38 (see KIND_AND_NO_SIGNAL_REPORT.md for before and after).
const cov = { standalone: { examples: 0, lessons: 0, nothing: [] as string[] }, pipeline: { examples: 0, lessons: 0, nothing: [] as string[] }, thinProducts: {} as Record<string, string> };
for (const p of all) {
  const r = runs.get(p.id)!;
  const s = selectTiered(q(p), { tier3: true }); // fixture-declared kind
  if (s.examples.length) cov.standalone.examples++; else if (s.lessons.length) cov.standalone.lessons++; else cov.standalone.nothing.push(p.id);
  if (r.examples.length) cov.pipeline.examples++; else if (r.lessons.length) cov.pipeline.lessons++; else cov.pipeline.nothing.push(p.id);
}
for (const id of ["p27", "p28", "h08", "p20"]) { const p = all.find((x) => x.id === id)!; const r = runs.get(id)!; cov.thinProducts[id] = `declared kind ${p.kind}; pipeline kind ${productKind(p.name, p.facts.join(" "), p.category)}; signals ${JSON.stringify(Object.fromEntries(Object.entries(r.signals ?? {}).filter(([, v]) => v)))}; lesson ${r.lessons[0] ?? "none"}`; }

// ---- (8) oracle ceiling for explicit technique ids ---------------------------------------------------------------
function withLinks(map: Map<string, string[]>): Registry {
  const worked = new Map([...reg.worked].map(([id, w]) => [id, { ...w, link: w.link && map.has(id) ? { ...w.link, entryIds: map.get(id)! } : w.link }]));
  return { ...reg, worked } as Registry;
}
const oracle = new Map<string, string[]>(); const detail: Record<string, any> = {};
for (const [id, w] of reg.worked) {
  const fitProducts = all.filter((p) => LABELS[p.id].fits.includes(id)); const cnt = new Map<string, number>();
  for (const p of fitProducts) for (const t of runs.get(p.id)!.offered) cnt.set(t, (cnt.get(t) ?? 0) + 1);
  const chosen: string[] = []; let covered = new Set<string>();
  for (let i = 0; i < 3; i++) { let best: [string, string[]] | null = null; for (const [t] of cnt) { if (chosen.includes(t)) continue; const c = fitProducts.filter((p) => runs.get(p.id)!.offered.includes(t) && !covered.has(p.id)).map((p) => p.id); if (c.length && (!best || c.length > best[1].length)) best = [t, c]; } if (!best) break; chosen.push(best[0]); best[1].forEach((x) => covered.add(x)); }
  oracle.set(id, chosen.length ? chosen : w.link!.entryIds);
  detail[id] = { fitProducts: fitProducts.length, currentIds: w.link!.entryIds, offeredToAnyFitProduct: w.link!.entryIds.filter((t) => fitProducts.some((p) => runs.get(p.id)!.offered.includes(t))), oracleIds: chosen, fitProductsCoveredByOracle: covered.size };
}
const score = (r: Registry) => { let ex = 0, fit = 0, weak = 0, wrong = 0, cov = 0, hasFit = 0, gotFit = 0; for (const p of all) { const sel = selectTiered(q(p), { reg: r }); if (sel.examples.length) cov++; for (const e of sel.examples) { ex++; const k = kindOf(p.id, e.example.id); if (k === "fit") fit++; else if (k === "weak") weak++; else wrong++; } if (LABELS[p.id].fits.length) { hasFit++; if (sel.examples.some((e) => LABELS[p.id].fits.includes(e.example.id))) gotFit++; } } return { productsWithExample: cov, picks: ex, fit, weak, wrong, productsWithAFitGettingOne: `${gotFit}/${hasFit}` }; };
const results = { current: score(reg), oracleIds: score(withLinks(oracle)) };
const legacy = (() => { let ex = 0, wrong = 0, fit = 0, weak = 0, cov = 0; for (const p of all) { const s = selectExamples({ signals: q(p).signals, entryIds: runs.get(p.id)!.offered }, { batches: ["BC-BATCH-002"] }); if (s.chosen.length) cov++; for (const e of s.chosen) { ex++; const k = kindOf(p.id, e.example.id); if (k === "fit") fit++; else if (k === "weak") weak++; else wrong++; } } return { productsWithExample: cov, picks: ex, fit, weak, wrong }; })();
const out = { note: "Offline. Labels are the author's. The oracle ids are chosen BECAUSE they cover the products labelled as fits, so they are a ceiling for what better technique links could do, not an estimate of what a researcher's ids would do.", coverage: cov, bindingFile: { currentLinks: results.current, withOracleTechniqueIds: results.oracleIds, legacyOriginalRetrieval: legacy }, oraclePerExample: detail };
writeFileSync("docs/research/batch-003/COVERAGE_VERIFICATION.json", JSON.stringify(out, null, 1));
console.log(JSON.stringify({ coverage: cov, results, legacy }, null, 1));
void generalLessons;
