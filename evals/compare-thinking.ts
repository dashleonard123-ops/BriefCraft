/**
 * One controlled comparison: the same inputs, run once with the script stage answering directly and once with it thinking.
 * Every other stage answers directly in both runs. Writes evals/output-thinking/{off,on}/ and a side-by-side COMPARE.md.
 * Run it deliberately: it makes real provider calls (about 3 minutes a mode).
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { generateBrief } from "../src/engine/pipeline.js";
import { providerFromEnv } from "../src/engine/llm.js";
import { briefToMarkdown } from "../src/engine/markdown.js";
import { wordRange, scriptWords } from "../src/engine/checks.js";
import { scoreBrief, metrics } from "./check.js";
import type { Brief } from "../src/engine/schema.js";

const products: { id: string; input: unknown }[] = JSON.parse(readFileSync("evals/fresh-products.json", "utf8"));
const OUT = process.env.EVALS_OUT ?? "evals/output-thinking";
const provider = providerFromEnv();
const modes = [{ name: "off", scriptThinking: false }, { name: "on", scriptThinking: true }] as const;
const results: Record<string, Record<string, Brief | null>> = {};

for (const mode of modes) {
  mkdirSync(`${OUT}/${mode.name}`, { recursive: true });
  const started = Date.now();
  await Promise.all(products.map(async (p) => {
    try {
      const b = await generateBrief(p.input, provider, (s) => console.log(`[${mode.name}/${p.id}] ${s}`), { scriptThinking: mode.scriptThinking });
      (results[p.id] ??= {})[mode.name] = b;
      writeFileSync(`${OUT}/${mode.name}/${p.id}.json`, JSON.stringify(b, null, 2));
      writeFileSync(`${OUT}/${mode.name}/${p.id}.md`, briefToMarkdown(b));
    } catch (e: any) {
      console.log(`[${mode.name}/${p.id}] FAILED: ${e.message}`);
      (results[p.id] ??= {})[mode.name] = null;
    }
  }));
  console.log(`[${mode.name}] finished in ${Math.round((Date.now() - started) / 1000)}s`);
}

const esc = (t: string) => t.replace(/\|/g, "/").replace(/\n/g, " ");
const lines: string[] = ["# Script thinking: off vs on", "", "Same inputs, one run per mode, every other stage in direct-answer mode. Real generated output, not summaries.", ""];
const total = { off: { s: 0, tin: 0, tout: 0 }, on: { s: 0, tin: 0, tout: 0 } } as Record<string, { s: number; tin: number; tout: number }>;
for (const p of products) {
  const off = results[p.id]?.off, on = results[p.id]?.on;
  lines.push(`## ${p.id}`, "", `Input: ${esc(JSON.stringify(p.input))}`, "");
  lines.push("| | thinking OFF | thinking ON |", "|---|---|---|");
  const row = (label: string, f: (b: Brief, m: ReturnType<typeof metrics>) => string) =>
    lines.push(`| ${label} | ${off ? esc(f(off, metrics(off))) : "failed"} | ${on ? esc(f(on, metrics(on))) : "failed"} |`);
  row("Completed", (_b, m) => (m.complete ? "yes" : "NO"));
  row("Spoken words (need)", (b, m) => `${m.words ?? "-"} (${b.script ? `${wordRange(b.script.target_seconds).min}-${wordRange(b.script.target_seconds).max}` : "-"}) ${m.wordsInRange ? "in range" : "OUT OF RANGE"}`);
  row("Total time", (_b, m) => `${m.seconds}s`);
  row("Script stage time", (b) => `${Math.round((b.meta.stages.script?.ms ?? 0) / 1000)}s (${b.meta.stages.script?.attempts ?? 0} attempts)`);
  row("Polish stage", (b) => b.meta.stages.polish ? `${b.meta.stages.polish.attempts} attempts, ${Math.round((b.meta.stages.polish.ms ?? 0) / 1000)}s` : "not needed");
  row("Tokens in / out / reasoning", (b) => `${b.meta.usage.prompt_tokens} / ${b.meta.usage.completion_tokens} / ${Object.values(b.meta.stages).reduce((n, s) => n + (s.reasoning_tokens ?? 0), 0)}`);
  row("Provider recoveries", (b) => Object.entries(b.meta.stages).flatMap(([k, s]) => (s.recovered ?? []).map((r) => `${k}: ${r}`)).join("; ") || "none");
  row("Creator-ready", (_b, m) => m.creatorReady === null ? "-" : m.creatorReady ? "yes" : "NO");
  row("Checks passed", (b) => { const c = scoreBrief(b).checks; return `${c.filter(([, ok]) => ok).length}/${c.length}`; });
  row("Failed checks", (b) => scoreBrief(b).checks.filter(([, ok]) => !ok).map(([n]) => n).join("; ") || "none");
  row("Blockers", (_b, m) => m.blockers.join(" / ") || "none");
  for (const [k, b] of [["off", off], ["on", on]] as const) if (b) { total[k].s += b.meta.elapsed_s; total[k].tin += b.meta.usage.prompt_tokens; total[k].tout += b.meta.usage.completion_tokens; }
  lines.push("", "### Hooks (ranked strongest first)", "", "| # | thinking OFF | thinking ON |", "|---|---|---|");
  for (let i = 0; i < 5; i++) lines.push(`| ${i + 1} | ${esc(off?.hooks?.[i]?.says ?? "-")} | ${esc(on?.hooks?.[i]?.says ?? "-")} |`);
  lines.push("", "### Script, beat by beat", "", "| Beat | thinking OFF | thinking ON |", "|---|---|---|");
  const n = Math.max(off?.script?.beats.length ?? 0, on?.script?.beats.length ?? 0);
  for (let i = 0; i < n; i++) {
    const cell = (b: Brief | null | undefined) => { const x = b?.script?.beats[i]; return x ? `**${x.start}-${x.end}s** (${x.says.split(/\s+/).filter(Boolean).length}w) ${esc(x.says)}` : "-"; };
    lines.push(`| ${i + 1} | ${cell(off)} | ${cell(on)} |`);
  }
  lines.push("");
}
lines.push("## Totals across the three products", "", "| | thinking OFF | thinking ON |", "|---|---|---|");
lines.push(`| Total time (sum) | ${total.off.s}s | ${total.on.s}s |`, `| Prompt tokens | ${total.off.tin} | ${total.on.tin} |`, `| Completion tokens | ${total.off.tout} | ${total.on.tout} |`, "");
writeFileSync(`${OUT}/COMPARE.md`, lines.join("\n"));
console.log(`Wrote ${OUT}/COMPARE.md`);
