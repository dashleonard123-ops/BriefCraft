/** Score saved eval briefs and write evals/REPORT.md. Run after evals/run.ts, or on its own. */
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { groundClaims } from "../src/engine/evidence.js";
import type { Brief } from "../src/engine/schema.js";
import { craftIssues } from "../src/engine/craft.js";
import { BANNED_PHRASES, checkHooks, checkScript, checkShots, jaccard, scriptWords, wordRange, type Issue } from "../src/engine/checks.js";
import { checkDialogueClaims, checkFourS, productVocabulary } from "../src/engine/craft.js";
import { computeReadiness } from "../src/engine/studio.js";

const DIR = process.env.EVALS_OUT ?? "evals/output";
const REPORT = process.env.EVALS_OUT ? `${DIR}/REPORT.md` : "evals/REPORT.md";

const STAGES = ["research", "strategy", "hooks", "script", "review"];
const NOT_GENERATED = "not generated";

/** Every check always appears. A section that was never produced fails its checks instead of skipping them. */
export function scoreBrief(b: Brief): { checks: [string, boolean, string][] } {
  const checks: [string, boolean, string][] = [];
  const add = (name: string, issues: Issue[] | boolean | null, detail = "") => {
    if (issues === null) checks.push([name, false, NOT_GENERATED]);
    else if (typeof issues === "boolean") checks.push([name, issues, detail]);
    else checks.push([name, issues.length === 0, issues.map((i) => i.message).join(" ")]);
  };
  const failed = STAGES.filter((s) => !b.meta.stages[s]?.ok);
  add("All stages completed", failed.length === 0, failed.length ? `failed: ${failed.join(", ")}` : "");
  add("5 distinct hooks, short, no directions", b.hooks ? checkHooks(b.hooks) : null);
  add("Script timing and length", b.script ? checkScript(b.script.beats, b.script.target_seconds) : null);
  add("Opening beat = lead hook", b.script && b.hooks ? b.script.beats[0].says === b.hooks[b.lead_hook_index].says : null);
  add("Continuous shot coverage and matching durations", b.script && b.shots ? checkShots(b.shots, b.script.beats) : null);
  const ready = b.script && b.shots && b.hooks;
  const facts = (b.evidence ?? []).filter((e) => e.label === "verified" || e.label === "customer_supplied").map((e) => e.fact);
  const all = ready
    ? craftIssues({ beats: b.script!.beats, hooks: b.hooks!, shots: b.shots!, input: b.input, specifics: { name: b.product?.name, brand: b.product?.brand, category: b.product?.category, facts, proof: b.strategy?.visual_proof } })
    : null;
  const by = (...codes: string[]) => (all ? all.filter((i) => codes.includes(i.code)) : null);
  add("No repeated or paraphrased dialogue", by("paraphrase_repeat"));
  add("Closing CTA is supported and clean", by("unsupported_cta", "missing_cta", "internal_note_in_dialogue"));
  add("Every hook can be shown and paid off", by("hook_no_demo", "hook_unfilmable", "hook_unprovable", "hook_no_payoff", "proof_unprovable"));
  add("Script is specific to this product", by("generic_script"));
  add("No unsupported product claims in the dialogue", by("unsupported_claim"));
  add("No invented experiences, testimonials, urgency or results", by("invented_experience", "invented_testimonial", "invented_urgency", "invented_result"));
  const vocab = productVocabulary({ name: b.product?.name, brand: b.product?.brand, category: b.product?.category, facts });
  add("Every hook passes the 4 S's (subject, stakes, simple, super clear)", b.hooks ? checkFourS(b.hooks, vocab, facts, b.input) : null);
  const verdict = ready ? computeReadiness(b, { name: b.product?.name, brand: b.product?.brand, category: b.product?.category, facts, proof: b.strategy?.visual_proof }) : null;
  // Generation's own verdict always counts: a brief it marked not ready cannot be rescued by a re-check that lacks the review's findings.
  // (Briefs saved before review blockers were stored carry them only in meta.blockers.)
  const recorded = b.meta.creator_ready === false ? (b.meta.blockers ?? []) : [];
  const blockers = verdict ? [...new Set([...verdict.blockers, ...recorded])] : null;
  add("Creator-ready: nothing unsupported or unresolved", blockers ? blockers.map((m) => ({ code: "blocker", message: m })) : null);
  if (b.claims) {
    const audited = groundClaims(b.claims, b.evidence ?? []);
    const bad = b.claims.filter((c, i) => c.status !== audited.claims[i].status ||
      (c.status === "verified" && b.meta.sources_mode !== "url"));
    add("Claims cite supported evidence with accurate labels", bad.length === 0, bad.map((c) => c.wording).join("; "));
  } else add("Claims cite supported evidence with accurate labels", null);
  if (b.evidence && b.meta.sources_mode !== "url") {
    const v = b.evidence.filter((e) => e.label === "verified");
    add("No 'verified' facts without a source page", v.length === 0, v.map((e) => e.id).join(", "));
  }
  const text = JSON.stringify(b).toLowerCase();
  const banned = BANNED_PHRASES.filter((p) => text.includes(p));
  add("No banned phrases anywhere", banned.length === 0, banned.join(", "));
  return { checks };
}

/** Reliability, cost and speed numbers, kept apart from the quality checks. */
export function metrics(b: Brief) {
  const complete = STAGES.every((s) => b.meta.stages[s]?.ok);
  const words = b.script ? scriptWords(b.script.beats) : null;
  const range = b.script ? wordRange(b.script.target_seconds) : null;
  const stageErrors = Object.values(b.meta.stages).map((s) => s.error ?? "");
  const facts = (b.evidence ?? []).filter((e) => e.label === "verified" || e.label === "customer_supplied").map((e) => e.fact);
  return {
    complete,
    words,
    wordsInRange: !!(words !== null && range && words >= range.min && words <= range.max),
    unresolvedJsonFailure: stageErrors.some((e) => /valid JSON/i.test(e)),
    emptyResponseFailure: stageErrors.some((e) => /empty response|cut off/i.test(e)),
    unsupportedClaims: b.script ? checkDialogueClaims(b.script.beats, facts).length : null,
    creatorReady: b.meta.creator_ready ?? null,
    blockers: b.meta.blockers ?? [],
    recommendedDuration: b.meta.recommended_duration_s ?? null,
    seconds: b.meta.elapsed_s,
    promptTokens: b.meta.usage.prompt_tokens,
    completionTokens: b.meta.usage.completion_tokens,
    repairCalls: Object.values(b.meta.stages).reduce((n, s) => n + Math.max(0, s.attempts - 1), 0),
    stageSeconds: Object.fromEntries(Object.entries(b.meta.stages).map(([k, s]) => [k, s.ms === undefined ? null : Math.round(s.ms / 1000)])),
  };
}

export function writeReport() {
  if (!existsSync(DIR)) throw new Error("No eval output yet. Run: npm run evals");
  const files = readdirSync(DIR).filter((f) => f.endsWith(".json")).sort();
  const briefs = files.map((f) => ({ id: f.replace(".json", ""), b: JSON.parse(readFileSync(`${DIR}/${f}`, "utf8")) as Brief }));
  const lines: string[] = ["# Brief engine eval report", "", `Generated ${new Date().toISOString()} · ${briefs.length} products · model ${briefs[0]?.b.meta.model ?? "?"}`, ""];
  let pass = 0, total = 0;

  lines.push("## Reliability and cost", "", "Completion is reported on its own. A brief that did not finish counts as a failure in every quality check below.", "",
    "| Product | Completed | Words (need range) | In range | JSON failure | Empty-reply failure | Unsupported claims | Repair calls | Time | Tokens in/out |", "|---|---|---|---|---|---|---|---|---|---|");
  const ms = briefs.map(({ id, b }) => ({ id, b, m: metrics(b) }));
  for (const { id, b, m } of ms) {
    const r = b.script ? wordRange(b.script.target_seconds) : null;
    lines.push(`| ${id} | ${m.complete ? "yes" : "NO"} | ${m.words ?? "-"}${r ? ` (${r.min}-${r.max})` : ""} | ${m.wordsInRange ? "yes" : "NO"} | ${m.unresolvedJsonFailure ? "YES" : "no"} | ${m.emptyResponseFailure ? "YES" : "no"} | ${m.unsupportedClaims ?? "-"} | ${m.repairCalls} | ${m.seconds}s | ${m.promptTokens}/${m.completionTokens} |`);
  }
  const n = ms.length || 1;
  const sum = (f: (x: ReturnType<typeof metrics>) => number) => ms.reduce((a, x) => a + f(x.m), 0);
  lines.push("", `**Completion rate: ${ms.filter((x) => x.m.complete).length}/${ms.length}.** Words in range: ${ms.filter((x) => x.m.wordsInRange).length}/${ms.length}. Unresolved JSON failures: ${ms.filter((x) => x.m.unresolvedJsonFailure).length}. Empty-reply failures: ${ms.filter((x) => x.m.emptyResponseFailure).length}. Briefs with unsupported claims: ${ms.filter((x) => (x.m.unsupportedClaims ?? 1) > 0).length}. Mean time ${Math.round(sum((m) => m.seconds) / n)}s. Mean tokens ${Math.round(sum((m) => m.promptTokens) / n)} in / ${Math.round(sum((m) => m.completionTokens) / n)} out.`, "");
  lines.push("### Time per stage (seconds)", "", "| Product | research | strategy | hooks | script | review |", "|---|---|---|---|---|---|");
  for (const { id, m } of ms) lines.push(`| ${id} | ${STAGES.map((s) => m.stageSeconds[s] ?? "-").join(" | ")} |`);
  lines.push("");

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
