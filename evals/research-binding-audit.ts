/** Offline audit of research-technique retrieval over the fixture products. `npm run research:audit` prints the metrics used in docs/research/batch-001/BINDING_REVIEW.md. */
import { writeFileSync } from "node:fs";
import { ALL_TECHNIQUES, PRODUCTS } from "./fixtures/research/products.js";
import { ctxFor } from "./fixtures/research/signals.js";
import { rankTechniques, selectTechniques } from "../src/engine/research/retrieve.js";
import { registry } from "../src/engine/research/registry.js";

const reg = registry();
const exp = { experimental: true };
const rows = PRODUCTS.map((p) => {
  const ctx = ctxFor(p); const kind = ctx.kind;
  const eligible = rankTechniques(ctx, exp).map((o) => o.r.entry.id);
  const offered = selectTechniques(ctx, exp).map((o) => o.r.entry.id);
  return { id: p.id, kind, risk: ctx.risk, eligible, offered, techniques: offered.filter((o) => reg.byId.get(o)!.binding.role === "technique") };
});
const N = rows.length;
const count = (k: "eligible" | "offered") => Object.fromEntries(ALL_TECHNIQUES.map((t) => [t, rows.filter((r) => r[k].includes(t)).length]));
const families = rows.map((r) => new Set(r.techniques.map((t) => reg.byId.get(t)!.binding.structureFamily)).size);
const novel = rows.flatMap((r) => r.techniques).filter((t) => !reg.byId.get(t)!.binding.overlapsFramework).length;
const total = rows.flatMap((r) => r.techniques).length;
const combos = new Map<string, number>(); for (const r of rows) { const k = r.techniques.join("+"); combos.set(k, (combos.get(k) ?? 0) + 1); }
const out = {
  products: N, eligible: count("eligible"), offered: count("offered"),
  withNoTechnique: rows.filter((r) => !r.techniques.length).map((r) => r.id),
  meanTechniquesPerProduct: Math.round((total / N) * 100) / 100,
  distinctOfferSets: combos.size, mostCommonSet: [...combos.entries()].sort((a, b) => b[1] - a[1])[0],
  meanDistinctShapesPerProduct: Math.round((families.reduce((a, b) => a + b, 0) / N) * 100) / 100,
  shareOfOffersAddingANewShape: Math.round((novel / Math.max(1, total)) * 100) / 100,
  maxShareOfProductsOneTechniqueIsOffered: Math.max(...Object.entries(count("offered")).filter(([t]) => reg.byId.get(t)!.binding.role === "technique").map(([, n]) => n)) / N,
};
console.log(JSON.stringify(out, null, 1));
if (process.argv.includes("--write")) writeFileSync("docs/research/batch-001/binding-audit.json", JSON.stringify({ ...out, rows }, null, 1));
