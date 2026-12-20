/** Phase 1 evidence for Batch 003, computed from the delivered file and the loaded registry -> docs/research/batch-003/IMPORT_VALIDATION_REPORT.md and import-validation.json. */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { checkExampleFile, ENTRIES_NEEDING_EXAMPLES } from "../src/engine/research/import.js";
import { registry } from "../src/engine/research/registry.js";

const D = "docs/research/batch-003/delivered/";
const delivered = `${D}4e6430cd-BC-BATCH-003.json`, linksFile = `${D}5055c270-BriefCraft-003-Example-Links.json`;
export function importReport() {
  const reg = registry(); const sha = (f: string) => createHash("sha256").update(readFileSync(f)).digest("hex");
  const rep = checkExampleFile(delivered, { expectBatch003: true });
  const file = JSON.parse(readFileSync(delivered, "utf8")); const ex = file.examples as any[];
  const links = JSON.parse(readFileSync(linksFile, "utf8")).links as any[]; const L = new Map(links.map((l) => [l.id, l]));
  const diffs: string[] = [];
  for (const e of ex) { const r = e.retrieval, l = L.get(e.id); if (!l) { diffs.push(`${e.id}: not in the links file`); continue; } for (const [a, b] of [["pattern", "pattern"], ["techniqueIds", "entryIds"], ["productSignals", "signals"], ["ownWords", "ownWords"], ["motivations", "motivations"]] as const) if (JSON.stringify(r[a]) !== JSON.stringify(l[b])) diffs.push(`${e.id}.${a}`); }
  const extraTop = ex.filter((e) => JSON.stringify(e.challengeTags) !== JSON.stringify(e.retrieval.challengeTags) || e.primaryTechniqueId !== e.retrieval.techniqueIds[0] || JSON.stringify([...e.requiredProductSignals].sort()) !== JSON.stringify([...e.retrieval.productSignals].sort())).map((e) => e.id);
  const linked = (reg.worked.get("BC-TE-021")!.link!);
  const needs = (n: string) => ex.filter((e) => e.retrieval.needs.includes(n)).map((e) => e.id.slice(-3));
  const unionRisk = (id: string) => reg.worked.get(id)!.link!.notFor;
  const techCount: Record<string, string[]> = {}; for (const e of ex) for (const t of e.retrieval.techniqueIds) (techCount[t] ??= []).push(e.id.slice(-3));
  const sigs: Record<string, number> = {}; for (const e of ex) for (const s of e.retrieval.productSignals) sigs[s] = (sigs[s] ?? 0) + 1;
  const checks = {
    importerOk: rep.ok, importerErrors: rep.errors, importerPlanProblems: rep.planProblems, importerWarnings: rep.warnings, examples: ex.length, ids: `${ex[0].id}..${ex[49].id}`, idsContiguous: ex.every((e, i) => e.id === `BC-TE-${String(21 + i).padStart(3, "0")}`),
    groupCounts: rep.byTag, kinds: rep.byKind, principles: rep.byPrinciple, techniqueUse: Object.fromEntries(Object.entries(techCount).map(([k, v]) => [k, v.length])), signalUse: sigs,
    reviewStatuses: [...new Set(ex.map((e) => e.reviewStatus))], approvedBySomeoneElse: ex.filter((e) => e.reviewStatus !== "draft_pending_human_review").length,
    linksVsEmbeddedDifferences: diffs, topLevelVsRetrievalInconsistencies: extraTop, linksProjectionInstalledInLibrary: existsSync("src/engine/research/links/BC-BATCH-003.json") || readdirSync("src/engine/research/links").some((f) => /003/.test(f)),
    gates: { needsDestination: needs("destination"), needsOffer: needs("offer"), needsCustomerNotes: needs("customer_notes"), withNotFor: ex.filter((e) => e.retrieval.notFor.length).length, effectiveNotForIncludesTechniqueRestrictions: ex.every((e) => { const eff = unionRisk(e.id); return e.retrieval.techniqueIds.every((t: string) => reg.byId.get(t)!.binding.blockedWhen.every((b) => eff.includes(b))); }) },
    everyExampleHas: { exclusionConditions: ex.every((e) => e.exclusionConditions?.length), requiredEvidence: ex.every((e) => e.requiredEvidence?.length > 20), evidenceLimitations: ex.every((e) => e.evidenceLimitations?.length), failedTestDirection: ex.every((e) => e.failedTestDirection?.length), expectedPayoff: ex.every((e) => e.expectedPayoff?.length), transferRestrictions: ex.every((e) => e.transferRestrictions?.length) },
    formerlyUnlinkedTechniques: Object.fromEntries(ENTRIES_NEEDING_EXAMPLES.map((t) => [t, (techCount[t] ?? []).length])),
    delivered: { file: sha(delivered), links: sha(linksFile), installedMatchesDelivered: sha("src/engine/research/teaching/BC-BATCH-003.json") === sha(delivered), validationDocQuotesSameHash: readFileSync(`${D}d4432a12-BriefCraft-003-Validation.md`, "utf8").includes(sha(delivered)) },
    library: { knowledgeEntries: reg.entries.length, workedExamples: reg.worked.size, hookPayoffRules: reg.hookPayoff.rules.size, hookPayoffScenarios: reg.hookPayoff.scenarios.size, categories: [...new Set(reg.entries.map((e) => e.entry.libraryCategory))].length, registryErrors: reg.errors.length, registryWarnings: reg.warnings.length, allDraft: reg.entries.every((e) => e.status === "draft_pending_human_review") && [...reg.worked.values()].every((w) => w.example.reviewStatus === "draft_pending_human_review") },
  };
  void linked; return checks;
}
if (process.argv[1]?.endsWith("batch003-import-report.ts")) {
  const c = importReport(); writeFileSync("docs/research/batch-003/import-validation.json", JSON.stringify(c, null, 1)); console.log(JSON.stringify(c, null, 1));
}
