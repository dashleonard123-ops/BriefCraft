/** Writes the binding review table for Batch 002 (docs/research/batch-002/BINDING_REVIEW.md) from the live registry and the product fixtures. */
import { writeFileSync } from "node:fs";
import { registry } from "../src/engine/research/registry.js";
import { rankTechniques, selectTechniques } from "../src/engine/research/retrieve.js";
import { BPRODUCTS, HELD_OUT } from "./fixtures/batch2/products.js";
import { ctxForB } from "./fixtures/batch2/signals.js";

const reg = registry(); const all = [...BPRODUCTS, ...HELD_OUT]; const B2 = { experimental: true, batches: ["BC-BATCH-002"] };
const elig: Record<string, number> = {}, sel: Record<string, number> = {};
for (const p of all) { const c = ctxForB(p); for (const o of rankTechniques(c, B2)) elig[o.r.entry.id] = (elig[o.r.entry.id] ?? 0) + 1; for (const o of selectTechniques(c, B2)) sel[o.r.entry.id] = (sel[o.r.entry.id] ?? 0) + 1; }
const rule = (r: any) => `${r.kinds ? `[${r.kinds.join("/")}] ` : ""}${[...r.allOf.map((s: string) => s), ...(r.anyOf.length ? [`one of (${r.anyOf.join(", ")})`] : [])].join(" + ")}${r.minStrength > 2 ? ` (strength ≥${r.minStrength})` : ""}`;
const rows = reg.entries.filter((e) => e.batchId === "BC-BATCH-002").map((e) => {
  const b = e.binding;
  return `| ${e.entry.id} | ${e.entry.techniqueName} | ${b.role} | ${b.structureFamily.replace(/_/g, " ")} | ${b.rules.map(rule).join("<br>or ")} | ${b.kinds.length === 3 ? "any" : b.kinds.join("/")} | ${b.blockedWhen.join(", ") || "none"} | ${[...b.needs, ...(b.needsAudienceText ? ["audience text"] : [])].join(", ") || "none"} | ${b.motivations.join(", ")} | ${b.overlapsFramework ?? "none"} | ${b.stages.join("/")} | ${e.evidence.best}–${e.evidence.worst} | ${elig[e.entry.id] ?? 0} / ${sel[e.entry.id] ?? 0} |`;
});
const guard = reg.entries.filter((e) => e.batchId === "BC-BATCH-002").map((e) => `- **${e.entry.id}** — ${e.binding.rationale} *BriefCraft rule:* ${e.binding.guardrails.join(" ")}`);
writeFileSync("docs/research/batch-002/BINDING_REVIEW.md", `# Batch 002 binding review (25 entries)

Every entry is bound by code from the product's own facts, never by a keyword on its own. **All 25 remain \`draft_pending_human_review\`; nothing here approves them.** A human reviewer can change any row by editing \`src/engine/research/bindings/BC-BATCH-002.json\`.

Roles: **technique** competes for one of up to three concept slots in the strategy step. **craft** is a writing or filming aid offered to the writer (up to two, from different shapes) and takes no concept slot. **closing** guides the final step (at most one) and takes no slot.
"Eligible / offered" counts the ${all.length} invented products (${BPRODUCTS.length} used to tune, ${HELD_OUT.length} held out) in which the entry was eligible, and in which it survived the offer limits.

| Id | Technique | Role | Story shape | Required signals (any rule) | Product type | Blocked for | Also needs | Motivations | Overlaps angle | Stage | Evidence (best–worst) | Eligible / offered |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
${rows.join("\n")}

## Why each binding is what it is

${guard.join("\n")}
`);
console.log("written", rows.length);
