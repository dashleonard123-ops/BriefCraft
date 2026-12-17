/** Re-reads the saved live brief with the new foundations. Offline: no provider, no network. Writes docs/engine-foundations/BASELINE_REAUDIT.md */
import { readFileSync, writeFileSync } from "node:fs";
import { buildLedger, interpretationIssues, reconcileReview } from "../src/engine/claims.js";
import { selectLessons } from "../src/engine/retrieval.js";
import { selectLesson } from "../src/engine/writing.js";
import { computeReadiness } from "../src/engine/studio.js";
import { resolveMarket } from "../src/engine/market.js";
import { specificsOf } from "../src/server/edit.js";
import type { Brief } from "../src/engine/schema.js";

const b: Brief = JSON.parse(readFileSync("docs/live-test/stored-original.json", "utf8")).brief;
const facts = b.evidence!.filter((e) => e.label === "verified").map((e) => e.fact);
const ledger = buildLedger(b.evidence!, b.input);
const withLedger: Brief = { ...structuredClone(b), ledger };
const rec = reconcileReview({ creator_guidance: b.creator_guidance!, compliance: b.compliance! }, withLedger);
const interp = interpretationIssues(b.script!.beats, ledger);
const sel = selectLessons({ name: b.product!.name, category: b.product!.category, facts, audience: b.input.audience, objective: b.input.objective, seconds: 30,
  painPoints: [b.audience!.pain_point, b.audience!.main_objection, b.audience!.desired_outcome], visualProof: b.strategy!.visual_proof });
const verdict = computeReadiness(withLedger, specificsOf(withLedger));
const market = resolveMarket(undefined, false, b.input.url);
const old = selectLesson(b.product!.name, b.product!.category, facts, 30);

const L: string[] = ["# Baseline re-audit: the saved live brief seen through the new foundations", "", "Offline. No provider call. The saved brief (`docs/live-test/stored-original.json`) is read and never changed.", ""];
L.push("## Readiness", `- Saved result: creator_ready = ${b.meta.creator_ready}, blockers = none.`, `- Now: creator_ready = ${verdict.creator_ready}.`, ...verdict.blockers.map((x) => `  - ${x}`), "");
L.push("## Fact ledger", "| id | status | kinds | quote | restriction |", "|---|---|---|---|---|", ...ledger.map((c) => `| ${c.id} | ${c.status} | ${c.kinds.join(", ")} | ${(c.evidence.quote || "").slice(0, 70).replace(/\|/g, "/")} | ${c.restrictions[0].slice(0, 110).replace(/\|/g, "/")} |`), "");
L.push("## Review flags and guidance after reconciliation", "**Kept:**", ...rec.audit.kept.map((x) => `- ${x}`), "**Corrected:**", ...rec.audit.corrected.map((x) => `- ${x.to}  \n  Reason: ${x.reason}`), "**Dropped:**", ...rec.audit.dropped.map((x) => `- ${x.flag}  \n  Reason: ${x.reason}`),
  "**Blocking (point at copy the creator will use):** " + (rec.audit.blocking.length ? rec.audit.blocking.join("; ") : "none"), "**Guidance removed:**", ...rec.audit.guidance.removed.map((x) => `- ${x.text}  \n  Reason: ${x.reason}`), "**Guidance renumbered:**", ...rec.audit.guidance.renumbered.map((x) => `- ${x.from} -> ${x.to}`), "");
L.push("## Interpretation issues in the saved script", ...(interp.length ? interp.map((i) => `- [${i.code}] ${i.message}`) : ["none"]), "");
L.push("## Knowledge retrieval", `- Old selector: \`${old.id}\` (the general fallback: empty spoken example).`, `- New selector: ${sel.fallback ? "fallback" : sel.note}`, ...sel.picked.map((p) => `  - ${p.id} (${p.role}, ${p.framework}, score ${p.score}): ${p.reasons.join("; ")}`), `- Characteristics found: ${JSON.stringify(sel.characteristics)}`, "");
L.push("## Market", `- Saved: market "US" (an application default).`, `- With no choice, the link alone now gives: ${market.profile.name} (${market.source}). ${market.note ?? ""}`, "");
writeFileSync("docs/engine-foundations/BASELINE_REAUDIT.md", L.join("\n"));
console.log(L.join("\n"));
