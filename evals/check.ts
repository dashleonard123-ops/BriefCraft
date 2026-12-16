/** Score saved eval briefs and write evals/REPORT.md. Run after evals/run.ts, or on its own. */
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { groundClaims } from "../src/engine/evidence.js";
import type { Brief } from "../src/engine/schema.js";
import { craftIssues } from "../src/engine/craft.js";
import { BANNED_PHRASES, checkHooks, checkScript, checkShots, jaccard, scriptWords, type Issue } from "../src/engine/checks.js";

const DIR = process.env.EVALS_OUT ?? "evals/output";
const REPORT = process.env.EVALS_OUT ? `${DIR}/REPORT.md` : "evals/REPORT.md";

export function scoreBrief(b: Brief): { checks: [string, boolean, string][] } {
  const checks: [string, boolean, string][] = [];
  const add = (name: string, issues: Issue[] | boolean, detail = "") => {
    if (typeof issues === "boolean") checks.push([name, issues, detail]);
    else checks.push([name, issues.length === 0, issues.map((i) => i.message).join(" ")]);
  };
  const stages = ["research", "strategy", "hooks", "script", "review"];
  const failed = stages.filter((s) => !b.meta.stages[s]?.ok);
  add("All stages completed", failed.length === 0, failed.length ? `failed: ${failed.join(", ")}` : "");
  if (b.hooks) add("5 distinct hooks, short, no directions", checkHooks(b.hooks));
  if (b.script) {
    add("Script timing and length", checkScript(b.script.beats, b.script.target_seconds));
    add("Opening beat = lead hook", b.script.beats[0].says === b.hooks?.[b.lead_hook_index].says);
  }
  if (b.script && b.shots) add("Continuous shot coverage and matching durations", checkShots(b.shots, b.script.beats));
  if (b.script && b.shots && b.hooks) {
    const facts = (b.evidence ?? []).filter((e) => e.label === "verified" || e.label === "customer_supplied").map((e) => e.fact);
    const specifics = { name: b.product?.name, brand: b.product?.brand, category: b.product?.category, facts, proof: b.strategy?.visual_proof };
    const all = craftIssues({ beats: b.script.beats, hooks: b.hooks, shots: b.shots, input: b.input, specifics });
    const by = (...codes: string[]) => all.filter((i) => codes.includes(i.code));
    add("No repeated or paraphrased dialogue", by("paraphrase_repeat"));
    add("Closing CTA is supported and clean", by("unsupported_cta", "missing_cta", "internal_note_in_dialogue"));
    add("Every hook can be shown and paid off", by("hook_no_demo", "hook_unfilmable", "hook_unprovable", "hook_no_payoff", "proof_unprovable"));
    add("Script is specific to this product", by("generic_script"));
  }
  else add("Continuous shot coverage and matching durations", false, "Missing shots or script");
  if (b.claims) {
    const audited = groundClaims(b.claims, b.evidence ?? []);
    const bad = b.claims.filter((c, i) => c.status !== audited.claims[i].status ||
      (c.status === "verified" && b.meta.sources_mode !== "url"));
    add("Claims cite supported evidence with accurate labels", bad.length === 0, bad.map((c) => c.wording).join("; "));
  }
  if (b.evidence && b.meta.sources_mode !== "url") {
    const v = b.evidence.filter((e) => e.label === "verified");
    add("No 'verified' facts without a source page", v.length === 0, v.map((e) => e.id).join(", "));
  }
  const all = JSON.stringify(b).toLowerCase();
  const banned = BANNED_PHRASES.filter((p) => all.includes(p));
  add("No banned phrases anywhere", banned.length === 0, banned.join(", "));
  return { checks };
}

export function writeReport() {
  if (!existsSync(DIR)) throw new Error("No eval output yet. Run: npm run evals");
  const files = readdirSync(DIR).filter((f) => f.endsWith(".json")).sort();
  const briefs = files.map((f) => ({ id: f.replace(".json", ""), b: JSON.parse(readFileSync(`${DIR}/${f}`, "utf8")) as Brief }));
  const lines: string[] = ["# Brief engine eval report", "", `Generated ${new Date().toISOString()} · ${briefs.length} products · model ${briefs[0]?.b.meta.model ?? "?"}`, ""];
  let pass = 0, total = 0;

  lines.push("## Side by side", "", "| Product | Concept | Lead hook | Words | Time | Tokens in/out |", "|---|---|---|---|---|---|");
  for (const { id, b } of briefs)
    lines.push(`| ${id} | ${(b.strategy?.concept ?? "-").replace(/\|/g, "/")} | ${b.hooks ? `"${b.hooks[b.lead_hook_index].says}"` : "-"} | ${b.script ? scriptWords(b.script.beats) : "-"} | ${b.meta.elapsed_s}s | ${b.meta.usage.prompt_tokens}/${b.meta.usage.completion_tokens} |`);
  lines.push("");

  lines.push("## Automated checks", "");
  for (const { id, b } of briefs) {
    const { checks } = scoreBrief(b);
    lines.push(`### ${id}`, "");
    for (const [name, ok, detail] of checks) {
      total++; if (ok) pass++;
      lines.push(`- ${ok ? "PASS" : "FAIL"} ${name}${!ok && detail ? `: ${detail}` : ""}`);
    }
    const repairs = Object.entries(b.meta.stages).filter(([, s]) => s.attempts > 1).map(([n, s]) => `${n} x${s.attempts}`);
    if (repairs.length) lines.push(`- Note: stages needing repair attempts: ${repairs.join(", ")}`);
    if (b.meta.warnings.length) lines.push(`- Warnings: ${b.meta.warnings.join(" / ")}`);
    lines.push("");
  }

  lines.push("## Are the briefs genuinely different?", "", "Word overlap (Jaccard) between products' concepts + hooks. Above 0.35 suggests a recycled template.", "");
  const sig = (b: Brief) => [b.strategy?.concept, ...(b.hooks ?? []).map((h) => h.says)].join(" ");
  const flagged: string[] = [];
  for (let i = 0; i < briefs.length; i++)
    for (let j = i + 1; j < briefs.length; j++) {
      const s = jaccard(sig(briefs[i].b), sig(briefs[j].b));
      if (s > 0.35) flagged.push(`${briefs[i].id} / ${briefs[j].id}: ${s.toFixed(2)}`);
    }
  total++; if (!flagged.length) pass++;
  lines.push(flagged.length ? `FAIL: ${flagged.join(", ")}` : "PASS: no pair above 0.35.", "");
  lines.splice(3, 0, `**${pass}/${total} checks passed.** Automated checks can't judge whether a script sounds like a person; read each brief aloud.`, "");
  writeFileSync(REPORT, lines.join("\n"));
  return { pass, total };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { pass, total } = writeReport();
  console.log(`${pass}/${total} checks passed. See evals/REPORT.md`);
}
