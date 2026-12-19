/** Writes the offline A/B/C/D comparison to docs/research/batch-002/. Offline only: capture provider, no model, no network. */
import { writeFileSync } from "node:fs";
import { BPRODUCTS, HELD_OUT } from "./fixtures/batch2/products.js";
import { runComparison, summarise } from "./fixtures/batch2/compare.js";

const all = [...BPRODUCTS, ...HELD_OUT];
const runs = await runComparison(all);
const sum = summarise(runs, all);
const per = runs.filter((r) => r.config !== "A").map((r) => ({ id: r.id, config: r.config, offered: r.offered, examples: r.examples, lessons: r.lessons, promptTokens: r.promptTokens, calls: r.calls, trimmed: r.intelligence?.tokens?.trimmed ?? [] }));
writeFileSync("docs/research/batch-002/comparison.json", JSON.stringify({ note: "Offline capture-only comparison. It measures what code selected and how large each prompt was. It does not measure writing quality.", products: all.length, summary: sum, perProduct: per }, null, 1));
console.log(JSON.stringify(sum, null, 1));
