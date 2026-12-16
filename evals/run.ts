/** Generate a brief for each test product, save JSON + Markdown, then score them. */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { generateBrief } from "../src/engine/pipeline.js";
import { providerFromEnv } from "../src/engine/llm.js";
import { briefToMarkdown } from "../src/engine/markdown.js";
import { writeReport } from "./check.js";

const products: { id: string; input: unknown }[] = JSON.parse(readFileSync("evals/products.json", "utf8"));
const only = process.argv.slice(2);
const todo = only.length ? products.filter((p) => only.includes(p.id)) : products;
const provider = providerFromEnv();
const OUT = process.env.EVALS_OUT ?? "evals/output";
mkdirSync(OUT, { recursive: true });

const CONCURRENCY = 3;
let next = 0;
async function worker() {
  while (next < todo.length) {
    const p = todo[next++];
    const t = Date.now();
    try {
      const brief = await generateBrief(p.input, provider, (s) => console.log(`[${p.id}] ${s}`));
      writeFileSync(`${OUT}/${p.id}.json`, JSON.stringify(brief, null, 2));
      writeFileSync(`${OUT}/${p.id}.md`, briefToMarkdown(brief));
      console.log(`[${p.id}] saved in ${Math.round((Date.now() - t) / 1000)}s, warnings: ${brief.meta.warnings.length}`);
    } catch (e: any) {
      console.log(`[${p.id}] FAILED: ${e.message}`);
    }
  }
}
await Promise.all(Array.from({ length: Math.min(CONCURRENCY, todo.length) }, worker));
const { pass, total } = writeReport();
console.log(`${pass}/${total} checks passed. See evals/REPORT.md`);
