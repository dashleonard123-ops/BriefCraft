/** Offline audit of Batch 002 retrieval over thirty invented products. Prints eligibility vs the human labels and what is selected. No model calls. */
import { BPRODUCTS } from "./fixtures/batch2/products.js";
import { ctxForB } from "./fixtures/batch2/signals.js";
import { rankTechniques, selectTechniques } from "../src/engine/research/retrieve.js";
import { selectExamples } from "../src/engine/research/examples.js";

const B2 = ["BC-BATCH-002"]; const EXP = { experimental: true, batches: B2 };
const miss: string[] = []; const wrong: string[] = []; const count: Record<string, number> = {};
for (const p of BPRODUCTS) {
  const ctx = ctxForB(p);
  const el = rankTechniques(ctx, EXP).map((o) => o.r.entry.id);
  for (const m of p.must) if (!el.includes(m)) miss.push(`${p.id}:${m}`);
  for (const m of p.mustNot) if (el.includes(m)) wrong.push(`${p.id}:${m}`);
  const sel = selectTechniques(ctx, EXP);
  for (const o of sel) count[o.r.entry.id] = (count[o.r.entry.id] ?? 0) + 1;
  const ex = selectExamples({ signals: ctx.signals, entryIds: sel.map((o) => o.r.entry.id) });
  console.log(`${p.id} ${p.group.padEnd(12)} elig=[${el.join(",")}] sel=[${sel.map((o) => o.r.entry.id).join(",")}] ex=[${ex.chosen.map((c) => c.example.id).join(",")}]`);
}
console.log("\nUNDER-SELECTED (must but not eligible):", miss.join(" ") || "none");
console.log("OVER-SELECTED (mustNot but eligible):", wrong.join(" ") || "none");
console.log("offered counts:", JSON.stringify(count));

console.log("\n== HELD-OUT (labelled before the first run, never used to change a binding) ==");
const { HELD_OUT } = await import("./fixtures/batch2/products.js");
const hm: string[] = []; const hw: string[] = [];
for (const p of HELD_OUT) {
  const ctx = ctxForB(p); const el = rankTechniques(ctx, EXP).map((o) => o.r.entry.id);
  for (const m of p.must) if (!el.includes(m)) hm.push(`${p.id}:${m}`);
  for (const m of p.mustNot) if (el.includes(m)) hw.push(`${p.id}:${m}`);
  console.log(`${p.id} elig=[${el.join(",")}]`);
}
console.log("held-out under-selected:", hm.join(" ") || "none", "| over-selected:", hw.join(" ") || "none");
