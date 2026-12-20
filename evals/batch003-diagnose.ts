/**
 * Why the expanded library produced wrong picks at unchanged thresholds, and what several candidate selector changes WOULD do (library fixed).
 * The variants are EXPLORATORY and are NOT adopted: they are evaluated on the same development labels that the floor was originally chosen on, so they
 * cannot show generalisation. Offline. The sealed set is neither read nor run.
 */
import { writeFileSync } from "node:fs";
import { BPRODUCTS, HELD_OUT } from "./fixtures/batch2/products.js";
import { ctxForB } from "./fixtures/batch2/signals.js";
import { LABELS } from "./fixtures/batch2/example-labels.js";
import { labelsB3 } from "./fixtures/batch2/example-labels-b3.js";
import { runOne } from "./fixtures/batch2/compare.js";
import { ARM_B } from "./batch003-compare.js";
import { registry } from "../src/engine/research/registry.js";
import { scoreChallenge, GENERIC_SIGNALS } from "../src/engine/research/examples.js";
import { contentStems } from "../src/engine/craft.js";

const reg = registry(); const all = [...BPRODUCTS, ...HELD_OUT];
const rel = (id: string) => ({ fits: [...LABELS[id].fits, ...labelsB3(id).fits], weak: [...LABELS[id].weak, ...labelsB3(id).weak] });
const group = (id: string) => reg.worked.get(id)!.link!.challengeTags[0];
const prepared = [] as any[];
for (const p of all) { const r = await runOne(p, ARM_B); prepared.push({ p, r, q: { signals: r.signals ?? {}, entryIds: r.offered, kind: (r.productKind?.kind ?? p.kind) as never, factText: `${p.facts.join(" ")} ${p.offer ?? ""} ${p.category}`, risk: ctxForB(p).risk, has: { offer: !!p.offer, destination: !!p.offer, customer_notes: ((r.signals ?? {}).delay_record ?? 0) >= 2 || ((r.signals ?? {}).recurring_use ?? 0) >= 2 } } }); }
const gated = (link: any, q: any) => (link.kinds.length && q.kind && !link.kinds.includes(q.kind)) || link.notFor.some((x: string) => q.risk?.includes(x)) || link.needs.some((n: string) => q.has && !q.has[n]);
type Rule = { name: string; floor: number; minLex: number; perGroup: boolean };
const VARIANTS: Rule[] = [{ name: "V0 as built (floor 6)", floor: 6, minLex: 0, perGroup: false }, { name: "V1 require 2 challenge words", floor: 6, minLex: 2, perGroup: false }, { name: "V2 floor 7.5", floor: 7.5, minLex: 0, perGroup: false }, { name: "V3 two words and floor 7", floor: 7, minLex: 2, perGroup: false }, { name: "V4 at most one example per challenge group", floor: 6, minLex: 0, perGroup: true }];
function run(rule: Rule) {
  let picks = 0, fit = 0, weak = 0, wrong = 0, groupOk = 0, prods = 0, relProds = 0; const wrongList: string[] = [];
  for (const { p, q } of prepared) {
    const cands = [...reg.worked.values()].filter((w) => w.link && !gated(w.link, q)).map((w) => ({ w, s: scoreChallenge(w.example, w.link!, q) })).filter((c) => c.s.spec >= 1 && (c.s.tech > 0 || c.s.lex >= 2) && c.s.score >= rule.floor && c.s.lex >= rule.minLex).sort((a, b) => b.s.score - a.s.score || a.w.example.id.localeCompare(b.w.example.id));
    const chosen: typeof cands = []; const pats = new Set<string>(), grp = new Set<string>();
    for (const c of cands) { if (chosen.length >= 2) break; if (pats.has(c.w.link!.pattern)) continue; if (rule.perGroup && grp.has(c.w.link!.challengeTags[0])) continue; chosen.push(c); pats.add(c.w.link!.pattern); grp.add(c.w.link!.challengeTags[0]); }
    const L = rel(p.id); const myGroups = new Set([...L.fits, ...L.weak].map(group));
    if (chosen.length) prods++; let anyRel = false;
    for (const c of chosen) { picks++; const id = c.w.example.id; if (L.fits.includes(id)) { fit++; anyRel = true; } else if (L.weak.includes(id)) { weak++; anyRel = true; } else { wrong++; wrongList.push(`${p.id}:${id.slice(-3)}`); } if (myGroups.has(group(id))) groupOk++; }
    if (anyRel) relProds++;
  }
  return { rule: rule.name, productsWithAnExample: prods, productsWithARelevantExample: relProds, examples: picks, fit, weak, wrong, precisionStrict: picks ? +((fit + weak) / picks).toFixed(2) : null, sameGroupAsALabelledExample: groupOk, wrongList };
}
// decomposition of each wrong pick under the as-built rule
const decomposition: any[] = [];
for (const { p, q, r } of prepared) for (const id of r.examples) { const L = rel(p.id); if (L.fits.includes(id) || L.weak.includes(id)) continue; const w = reg.worked.get(id)!; const s = scoreChallenge(w.example, w.link!, q); const shared = [...contentStems(q.factText)].filter((x) => false && x); void shared;
  decomposition.push({ product: p.id, name: p.name, example: id, group: group(id), pattern: w.link!.pattern, score: s.score, sharedTechniques: w.link!.entryIds.filter((e) => q.entryIds.includes(e)), specificSignals: w.link!.signals.filter((x) => !GENERIC_SIGNALS.has(x) && (q.signals[x] ?? 0) >= 2), challengeWords: s.reasons.find((x) => x.startsWith("same challenge words"))?.replace("same challenge words: ", "") ?? "" }); }
const results = VARIANTS.map(run);
writeFileSync("docs/research/batch-003/WRONG_SELECTIONS.json", JSON.stringify({ note: "Exploratory; variants are not adopted.", decomposition, variants: results }, null, 1));
console.log(JSON.stringify(decomposition.map((d) => `${d.product} ${d.example.slice(-3)} [${d.group}] score ${d.score} tech ${d.sharedTechniques.join("+") || "-"} signals ${d.specificSignals.join("+")} words ${d.challengeWords || "-"}`), null, 1)); console.log(JSON.stringify(results, null, 1));
