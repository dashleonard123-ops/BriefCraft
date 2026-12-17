/**
 * One live run of a products file with every stage answering directly (script thinking off).
 * Usage: tsx evals/run-fresh.ts <products.json> <output dir>. Makes real provider calls; run it deliberately.
 * Writes <dir>/<id>.json|.md and <dir>/REPORT.md with the complete scripts, blockers, time, tokens and readiness.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { generateBrief } from "../src/engine/pipeline.js";
import { providerFromEnv } from "../src/engine/llm.js";
import { briefToMarkdown } from "../src/engine/markdown.js";
import { wordRange } from "../src/engine/checks.js";
import { scoreBrief, metrics } from "./check.js";
import type { Brief } from "../src/engine/schema.js";

const [file, out] = process.argv.slice(2);
const products: { id: string; input: unknown }[] = JSON.parse(readFileSync(file, "utf8"));
mkdirSync(out, { recursive: true });
const provider = providerFromEnv();
const results: Record<string, Brief | null> = {};
const started = Date.now();
await Promise.all(products.map(async (p) => {
  try {
    const b = await generateBrief(p.input, provider, (s) => console.log(`[${p.id}] ${s}`), { scriptThinking: false });
    results[p.id] = b;
    writeFileSync(`${out}/${p.id}.json`, JSON.stringify(b, null, 2));
    writeFileSync(`${out}/${p.id}.md`, briefToMarkdown(b));
  } catch (e: any) { console.log(`[${p.id}] FAILED: ${e.message}`); results[p.id] = null; }
}));
const L: string[] = ["# Fresh-product run (thinking off)", "", `Wall time for the three in parallel: ${Math.round((Date.now() - started) / 1000)}s.`, ""];
for (const p of products) {
  const b = results[p.id];
  L.push(`## ${p.id}`, "", `Input: \`${JSON.stringify(p.input)}\``, "");
  if (!b) { L.push("FAILED to generate.", ""); continue; }
  const m = metrics(b), checks = scoreBrief(b).checks, r = b.script ? wordRange(b.script.target_seconds) : null;
  L.push(`- Completed: ${m.complete ? "yes" : "NO"}; spoken words ${m.words} (need ${r?.min}-${r?.max}): ${m.wordsInRange ? "in range" : "OUT OF RANGE"}`,
    `- Time ${m.seconds}s; tokens in/out ${b.meta.usage.prompt_tokens}/${b.meta.usage.completion_tokens}`,
    `- Stages: ${Object.entries(b.meta.stages).map(([k, s]) => `${k} ${Math.round((s.ms ?? 0) / 1000)}s/${s.attempts}x`).join(", ")}`,
    `- Checks passed: ${checks.filter(([, ok]) => ok).length}/${checks.length}; failed: ${checks.filter(([, ok]) => !ok).map(([n, , d]) => `${n}${d ? ` (${d})` : ""}`).join("; ") || "none"}`,
    `- **Creator-ready: ${m.creatorReady ? "YES" : "NO"}**${m.blockers.length ? `\n- Blockers:\n${m.blockers.map((x) => `  - ${x}`).join("\n")}` : ""}`,
    "", "Hooks (ranked):", ...(b.hooks ?? []).map((h, i) => `${i + 1}. ${h.says}`), "", "Script:", "");
  for (const x of b.script?.beats ?? []) L.push(`- **${x.start}-${x.end}s** ${x.says}`);
  L.push("", `Warnings: ${b.meta.warnings.filter((w) => /^(repair|polish|review note)/.test(w)).join(" | ") || "none"}`, "");
}
writeFileSync(`${out}/REPORT.md`, L.join("\n"));
console.log("Wrote", `${out}/REPORT.md`);
