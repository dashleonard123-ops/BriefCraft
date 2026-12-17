/**
 * Offline audit: run the v2 hard checks and the original craft checks over every preserved brief and compare.
 * No model calls. Usage: npx tsx evals/v2-audit.ts [--json]
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { buildLedger } from "../src/engine/claims.js";
import { craftIssues } from "../src/engine/craft.js";
import { checkScript } from "../src/engine/checks.js";
import { BriefInput } from "../src/engine/schema.js";
import { hardFlags, type BeatRow } from "../src/engine/v2/checks.js";
import { deriveFacts } from "../src/engine/v2/derive.js";
import { budget } from "../src/engine/v2/timing.js";

const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith(".json") ? [p] : []; });
const files = readdirSync("evals").filter((d) => d.startsWith("output") && statSync(join("evals", d)).isDirectory()).flatMap((d) => walk(join("evals", d)));
const oldCodes: Record<string, number> = {}, newCodes: Record<string, number> = {};
let n = 0, oldAny = 0, newBlock = 0, bothClean = 0; const onlyNew: string[] = [], onlyOld: string[] = [];
for (const f of files) {
  let b: any; try { b = JSON.parse(readFileSync(f, "utf8")); } catch { continue; }
  if (!b?.script?.beats?.length || !b.meta?.stages || !b.input) continue;
  n++;
  const input = BriefInput.parse(b.input);
  const ledger = b.ledger ?? buildLedger(b.evidence ?? [], input);
  const facts = (b.evidence ?? []).filter((e: any) => e.label === "verified" || e.label === "customer_supplied").map((e: any) => e.fact);
  const old = [...craftIssues({ beats: b.script.beats, hooks: b.hooks ?? [], shots: b.shots ?? [], input, specifics: { name: b.product?.name, brand: b.product?.brand, category: b.product?.category, facts, proof: b.strategy?.visual_proof, ledger } }), ...checkScript(b.script.beats, b.script.target_seconds)];
  const rows: BeatRow[] = b.script.beats.map((x: any, i: number) => ({ id: `B${i + 1}`, start: x.start, end: x.end, delivery: x.delivery, says: x.says, camera: x.camera ?? "", on_screen_text: x.on_screen_text ?? "", purpose: i === 0 ? "hook" : i === b.script.beats.length - 1 ? "next_step" : "proof" }));
  const slots = rows.map((r) => ({ id: r.id, purpose: r.purpose as any, start: r.start, end: r.end, seconds: r.end - r.start, ...budget(r.end - r.start) }));
  const flags = hardFlags({ beats: rows, hooks: (b.hooks ?? []).map((h: any) => ({ says: h.says, camera: h.camera ?? "", on_screen_text: h.on_screen_text ?? "" })), shots: (b.shots ?? []).map((s: any) => ({ n: s.n, action: s.action, edit_note: s.edit_note })), ledger, derived: deriveFacts(ledger), input, seconds: b.script.target_seconds, slots, leadOk: true });
  const oldHard = old.filter((i) => !["too_short", "too_long", "beat_rushed", "timing", "duration", "generic_script", "paraphrase_repeat", "repeated_line", "hook_no_demo", "hook_no_payoff", "hook_unprovable"].includes(i.code));
  old.forEach((i) => (oldCodes[i.code] = (oldCodes[i.code] ?? 0) + 1));
  flags.forEach((x) => (newCodes[`${x.code}:${x.severity}`] = (newCodes[`${x.code}:${x.severity}`] ?? 0) + 1));
  if (old.length) oldAny++;
  const blocks = flags.filter((x) => x.severity === "block");
  if (blocks.length) newBlock++;
  if (!blocks.length && !oldHard.length) bothClean++;
  if (blocks.length && !oldHard.length) onlyNew.push(`${f}: ${blocks.map((x) => x.text).join(" | ").slice(0, 220)}`);
  if (!blocks.length && oldHard.length) onlyOld.push(`${f}: ${oldHard.map((x) => `${x.code}: ${x.message}`).join(" | ").slice(0, 220)}`);
}
const out = { briefs: n, original_checks_flag_something: oldAny, v2_has_blocker: newBlock, both_clean: bothClean, original_codes: oldCodes, v2_codes: newCodes, blocked_only_by_v2: onlyNew, blocked_only_by_original: onlyOld };
console.log(JSON.stringify(out, null, 1));
