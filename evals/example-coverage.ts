/**
 * Offline investigation: why do so few products receive a worked teaching example, and can three-tier retrieval cover more of them
 * without forcing irrelevant ones? Writes docs/research/batch-002/example-coverage.{json,md}. No model, no network.
 */
import { writeFileSync } from "node:fs";
import { BPRODUCTS, HELD_OUT } from "./fixtures/batch2/products.js";
import { ctxForB } from "./fixtures/batch2/signals.js";
import { LABELS } from "./fixtures/batch2/example-labels.js";
import { runOne } from "./fixtures/batch2/compare.js";
import { registry } from "../src/engine/research/registry.js";
import { rankTechniques } from "../src/engine/research/retrieve.js";
import { GENERIC_SIGNALS, PRINCIPLES, estimateTokensOf, generalLessons, scoreChallenge, scoreExample, selectExamples, selectTiered, tieredBlock, type PrincipleId } from "../src/engine/research/examples.js";

const reg = registry(); const tuned = new Set(BPRODUCTS.map((p) => p.id)); const all = [...BPRODUCTS, ...HELD_OUT];
type Row = { id: string; name: string; group: string; held: boolean; q: any; offered: string[]; eligible: string[]; closest: { id: string; score: number; why: string } | null };
const rows: Row[] = [];
for (const p of all) {
  const r = await runOne(p, "D"); const q = { signals: r.signals ?? {}, entryIds: r.offered, kind: p.kind, factText: `${p.facts.join(" ")} ${p.category}` };
  const eligible = rankTechniques(ctxForB(p), { experimental: true }).map((o) => o.r.entry.id);
  // closest available = best score ignoring gates (shared technique 2, specific signals 1.5 each, up to 3)
  let best: Row["closest"] = null;
  for (const [id, w] of reg.worked) { const s = scoreExample(w.link!, q); if (!best || s.score > best.score) best = { id, score: s.score, why: s.reasons.join("; ") || "nothing in common" }; }
  rows.push({ id: p.id, name: p.name, group: p.group, held: !tuned.has(p.id), q, offered: r.offered, eligible, closest: best });
}
const label = (id: string) => LABELS[id];
const kindOfPair = (pid: string, ex: string) => (label(pid).fits.includes(ex) ? "fit" : label(pid).weak.includes(ex) ? "weak" : "wrong");

type Strategy = { name: string; run: (r: Row) => { examples: string[]; lessons: PrincipleId[]; tokens: number; tiers: number[] } };
const mk = (o: { tier2: boolean; tier3: boolean }): Strategy["run"] => (r) => {
  const sel = selectTiered(r.q, { tier2: o.tier2, tier3: o.tier3 });
  return { examples: sel.examples.map((e) => e.example.id), lessons: sel.lessons.map((l) => l.principle), tokens: estimateTokensOf(tieredBlock(sel)), tiers: sel.examples.map((e) => e.tier) };
};
const legacy = (tier3: boolean): Strategy["run"] => (r) => { const s = selectExamples(r.q); const les = tier3 && !s.chosen.length ? generalLessons(r.q) : []; return { examples: s.chosen.map((c) => c.example.id), lessons: les.map((l) => l.principle), tokens: 0, tiers: s.chosen.map(() => 1) }; };
const strategies: Strategy[] = [
  { name: "Current (technique + signal, floor 4)", run: legacy(false) },
  { name: "Current + tier 3 lessons", run: legacy(true) },
  { name: "Tier 1 refined (challenge-confirmed, floor 6)", run: mk({ tier2: false, tier3: false }) },
  { name: "Tier 1 refined + tier 3", run: mk({ tier2: false, tier3: true }) },
  { name: "Tier 1 + tier 2 (floor 5) + tier 3", run: mk({ tier2: true, tier3: true }) },
];
function score(rs: Row[], run: Strategy["run"]) {
  let covered = 0, ex = 0, fit = 0, weak = 0, wrong = 0, lessons = 0, lessonOk = 0, lessonBad = 0, tokens = 0, anyItem = 0, hasFit = 0, gotFit = 0, hasAny = 0, gotAny = 0, forced = 0;
  const detail: Record<string, any> = {};
  for (const r of rs) {
    const o = run(r); const L = label(r.id); detail[r.id] = o;
    ex += o.examples.length; lessons += o.lessons.length; tokens += o.tokens;
    if (o.examples.length) covered++; if (o.examples.length || o.lessons.length) anyItem++;
    for (const e of o.examples) { const k = kindOfPair(r.id, e); if (k === "fit") fit++; else if (k === "weak") weak++; else { wrong++; if (!L.fits.length && !L.weak.length) forced++; } }
    for (const l of o.lessons) { lessons; if (L.lessons.includes(l)) lessonOk++; else lessonBad++; }
    if (L.fits.length) { hasFit++; if (o.examples.some((e) => L.fits.includes(e))) gotFit++; }
    if (L.fits.length || L.weak.length) { hasAny++; if (o.examples.some((e) => L.fits.includes(e) || L.weak.includes(e))) gotAny++; }
  }
  return { products: rs.length, productsWithExample: covered, productsWithExampleOrLesson: anyItem, examples: ex, exFit: fit, exWeak: weak, exWrong: wrong, exForcedOnProductWithNothingToTeach: forced, lessons, lessonApplicable: lessonOk, lessonNotLabelledApplicable: lessonBad,
    exPrecisionStrict: ex ? +(fit / ex).toFixed(2) : null, exPrecisionAcceptable: ex ? +((fit + weak) / ex).toFixed(2) : null,
    recallOfProductsWithAFit: hasFit ? `${gotFit}/${hasFit}` : "n/a", recallOfProductsWithFitOrWeak: hasAny ? `${gotAny}/${hasAny}` : "n/a", meanTokensPerProduct: +(tokens / rs.length).toFixed(0), detail };
}
const out: Record<string, any> = {};
for (const s of strategies) out[s.name] = { all: score(rows, s.run), tuned: score(rows.filter((r) => !r.held), s.run), heldOut: score(rows.filter((r) => r.held), s.run) };

// what forcing would cost: tier 2 with its floor removed, and a lower floor
const forceRun = (floor: number): Strategy["run"] => (r) => { const ex: string[] = []; const sel = selectExamples(r.q); sel.chosen.forEach((c) => ex.push(c.example.id)); if (ex.length < 2) { const t = selectTiered(r.q, { tier2: false, tier3: false }); void t; let best: { id: string; s: number } | null = null; for (const [id, w] of reg.worked) { const spec = w.link!.signals.filter((x) => !GENERIC_SIGNALS.has(x) && (r.q.signals[x] ?? 0) >= 2).length; const s = 1.5 * Math.min(2, spec) + (w.link!.entryIds.some((e) => r.q.entryIds.includes(e)) ? 2 : 0); if (s >= floor && !ex.includes(id) && (!best || s > best.s)) best = { id, s }; } if (best) ex.push(best.id); } return { examples: ex, lessons: [], tokens: 0, tiers: [] }; };
const sweep: Record<string, any> = {};
for (const f of [0.1, 1.5, 3, 4.5]) { const s = score(rows, forceRun(f)); sweep[`signals-or-technique, floor ${f}`] = { productsWithExample: s.productsWithExample, exFit: s.exFit, exWeak: s.exWeak, exWrong: s.exWrong, forced: s.exForcedOnProductWithNothingToTeach, precisionAcceptable: s.exPrecisionAcceptable }; }

// per-product table
const tier123 = out["Tier 1 refined + tier 3"].all.detail, tier1 = out["Current (technique + signal, floor 4)"].all.detail;
const table = rows.map((r) => {
  const w = (id: string) => reg.worked.get(id)!; const sel = selectExamples(r.q);
  const considered = sel.considered; const L = label(r.id);
  const rej = considered.filter((c) => c.declined).reduce<Record<string, number>>((a, c) => { const k = (c.declined ?? "").replace(/\s*\(.*$/, ""); a[k] = (a[k] ?? 0) + 1; return a; }, {});
  const nearest = considered.slice().sort((a, b) => b.score - a.score)[0];
  const applicable = L.lessons.filter((l) => true);
  return { id: r.id, name: r.name, group: r.group, heldOut: r.held, considered: considered.length, selectedNow: tier1[r.id].examples, rejectionReasons: rej, closestAvailable: r.closest, labelledFits: L.fits, labelledWeak: L.weak, transferablePrincipleCouldApply: applicable, tieredSelection: { examples: tier123[r.id].examples, tiers: tier123[r.id].tiers, lessons: tier123[r.id].lessons }, nearest: nearest?.id };
});
// missing knowledge vs restrictive retrieval, over the labelled (fit/weak) pairs, using the CURRENT tier-1 gates
const cause: Record<string, number> = {}; const pairs: any[] = [];
for (const r of rows) for (const [id, w] of reg.worked) {
  const k = kindOfPair(r.id, id); if (k === "wrong") continue; const l = w.link!; const s = scoreExample(l, r.q);
  const shared = l.entryIds.filter((e) => r.offered.includes(e)); const sharedElig = l.entryIds.filter((e) => r.eligible.includes(e)); const spec = l.signals.filter((x) => !GENERIC_SIGNALS.has(x) && (r.q.signals[x] ?? 0) >= 2);
  const sel1 = selectExamples(r.q).chosen.some((c) => c.example.id === id);
  const c = sel1 ? "selected" : !shared.length ? (sharedElig.length ? "restrictive: a linked technique is eligible but was not offered" : "restrictive: the link names techniques this product can never use") : !spec.length ? "restrictive: no link signal matches (signal extraction or link too narrow)" : s.score < 4 ? "restrictive: below the floor" : "restrictive: example limit";
  cause[`${k} | ${c}`] = (cause[`${k} | ${c}`] ?? 0) + 1; pairs.push({ product: r.id, example: id, kind: k, cause: c });
}
const noTeach = rows.filter((r) => !label(r.id).fits.length && !label(r.id).weak.length).map((r) => r.id);
const result = { note: "Offline. Labels are my judgements, written before tiered retrieval was built. Offline retrieval relevance is not a measure of how a model writes.", strategies: out, forcedSweep: sweep, causes: cause, productsWithNothingInTheLibraryToTeachThem: noTeach, table };
writeFileSync("docs/research/batch-002/example-coverage.json", JSON.stringify(result, null, 1));
const brief = (o: any) => ({ withExample: `${o.productsWithExample}/${o.products}`, withExampleOrLesson: `${o.productsWithExampleOrLesson}/${o.products}`, ex: o.examples, fit: o.exFit, weak: o.exWeak, wrong: o.exWrong, forced: o.exForcedOnProductWithNothingToTeach, precStrict: o.exPrecisionStrict, precAcc: o.exPrecisionAcceptable, recallFit: o.recallOfProductsWithAFit, recallAny: o.recallOfProductsWithFitOrWeak, lessons: o.lessons, lessonOk: o.lessonApplicable, lessonBad: o.lessonNotLabelledApplicable, tokens: o.meanTokensPerProduct });
for (const [k, v] of Object.entries(out)) { console.log("==", k); console.log(" all   ", JSON.stringify(brief((v as any).all))); console.log(" tuned ", JSON.stringify(brief((v as any).tuned))); console.log(" held  ", JSON.stringify(brief((v as any).heldOut))); }
console.log("== forced sweep"); console.log(JSON.stringify(sweep, null, 1)); console.log("== causes"); console.log(JSON.stringify(cause, null, 1)); console.log("nothing to teach:", noTeach.join(" "));

// ---- entries with no example, and the full per-product table ----------------------------------------------------
import { rankTechniques as _rank } from "../src/engine/research/retrieve.js";
const linked: Record<string, string[]> = {}; for (const [id, w] of reg.worked) for (const e of w.link!.entryIds) (linked[e] ??= []).push(id);
const b2 = reg.entries.filter((e) => e.batchId === "BC-BATCH-002"); const eligN: Record<string, string[]> = {};
for (const p of all) for (const o of _rank(ctxForB(p), { experimental: true, batches: ["BC-BATCH-002"] })) (eligN[o.r.entry.id] ??= []).push(p.id);
const entryGap = b2.map((e) => ({ id: e.entry.id, name: e.entry.techniqueName, role: e.binding.role, eligibleFor: (eligN[e.entry.id] ?? []).length, linkedExamples: (linked[e.entry.id] ?? []).length })).sort((a, b) => b.eligibleFor - a.eligibleFor);
const principleUse: Record<string, number> = {}; for (const w of reg.worked.values()) { const k = Object.entries(PRINCIPLES).find(([, v]) => v.technique === w.example.appliedStorytellingTechnique)?.[0] ?? "?"; principleUse[k] = (principleUse[k] ?? 0) + 1; }
const final = JSON.parse(JSON.stringify(result)); final.entryGap = entryGap; final.examplesPerUniversalTechnique = principleUse;
const fullRows = rows.map((r) => {
  const t = selectTiered(r.q, { tier3: true }); const cur = selectExamples(r.q); const L = label(r.id);
  const reasons = t.considered.filter((c) => c.declined).reduce<Record<string, number>>((a, c) => { const k = (c.declined ?? "").replace(/\s*\(.*$/, ""); a[k] = (a[k] ?? 0) + 1; return a; }, {});
  const top = reg.worked.size ? [...reg.worked.values()].map((w) => ({ id: w.example.id, s: scoreChallenge(w.example, w.link!, r.q) })).sort((a, b) => b.s.score - a.s.score)[0] : null;
  const tk = top ? kindOfPair(r.id, top.id) : "wrong";
  return { id: r.id, name: r.name, held: r.held, considered: t.considered.length, selectedNow: cur.chosen.map((c) => c.example.id), selectedTiered: t.examples.map((e) => e.example.id), lesson: t.lessons.map((l) => l.principle), reasons, closest: top ? `${top.id} (score ${top.s.score.toFixed(1)}; ${top.s.reasons.join("; ") || "nothing in common"}) - ${tk === "fit" ? "labelled a fit" : tk === "weak" ? "labelled weak" : "labelled NOT a fit"}` : "none", labelledFits: L.fits, labelledWeak: L.weak, principleCouldApply: L.lessons, engineLesson: t.lessons.map((l) => l.principle) };
});
final.table = fullRows;
writeFileSync("docs/research/batch-002/example-coverage.json", JSON.stringify(final, null, 1));
console.log("== entries with the most products and no example:"); console.log(entryGap.filter((e) => e.linkedExamples === 0 && e.eligibleFor > 0).map((e) => `${e.id} ${e.name} (${e.eligibleFor} products)`).join("\n"));
console.log("== universal technique counts", JSON.stringify(principleUse));

const short = (id: string) => id.replace("BC-TE-", "TE-");
const list = (a: string[]) => (a.length ? a.map(short).join(", ") : "none");
const reasonText = (r: Record<string, number>) => Object.entries(r).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n}× ${k}`).join("; ") || "-";
const mdRows = fullRows.map((r) => `| ${r.id}${r.held ? " (held out)" : ""} | ${r.name} | ${r.considered} | now: ${list(r.selectedNow)}<br>tiered: ${list(r.selectedTiered)}${r.lesson.length ? ` + lesson ${r.lesson[0]}` : ""} | ${reasonText(r.reasons)} | ${r.closest.replace(/BC-TE-/g, "TE-")} | fits: ${list(r.labelledFits)}; weak: ${list(r.labelledWeak)}<br>principle could apply: ${r.principleCouldApply.join(", ")}<br>engine lesson: ${r.engineLesson.join(", ") || "none"}${r.engineLesson.length ? (r.principleCouldApply.includes(r.engineLesson[0]) ? " (agrees)" : " (not in my list)") : ""} |`);
const unlinked = entryGap.filter((e) => e.linkedExamples === 0).length;
writeFileSync("docs/research/batch-002/example-coverage-table.md", `# Teaching-example coverage: all 38 products\n\nGenerated by \`npx tsx evals/example-coverage.ts\`. "Considered" counts the worked examples scored for the product (all 20). "Now" is the current selector (floor 4). "Tiered" is the refined tier 1 plus the tier 3 general lesson (tier 2 off). "Closest available" is the best-scoring example under the refined score even when it was rejected. Labels (fits / weak / principles that could apply) are mine, written before the tiered retrieval was built.\n\n| Product id | Product | Considered | Selected | Reasons for rejection (counts across the 20) | Closest available | Labelled fits / principle could apply |\n|---|---|---|---|---|---|---|\n${mdRows.join("\n")}\n\n${unlinked} of 25 Batch 002 entries have no linked worked example at all.\n`);
console.log("entries with no linked example:", unlinked, "of", entryGap.length);
