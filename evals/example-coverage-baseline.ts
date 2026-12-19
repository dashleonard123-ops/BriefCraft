import { BPRODUCTS, HELD_OUT } from "./fixtures/batch2/products.js";
import { ctxForB } from "./fixtures/batch2/signals.js";
import { LABELS } from "./fixtures/batch2/example-labels.js";
import { runOne } from "./fixtures/batch2/compare.js";
import { registry } from "../src/engine/research/registry.js";
import { rankTechniques } from "../src/engine/research/retrieve.js";
import { GENERIC_SIGNALS, scoreExample, selectExamples } from "../src/engine/research/examples.js";

const reg = registry(); const all = [...BPRODUCTS, ...HELD_OUT];
const cause: Record<string, number> = {}; const rows: any[] = [];
for (const p of all) {
  const r = await runOne(p, "D"); const sig = r.signals ?? {};
  const q = { signals: sig, entryIds: r.offered };
  const eligible = rankTechniques(ctxForB(p), { experimental: true }).map((o) => o.r.entry.id);
  const sel = selectExamples(q);
  const lab = LABELS[p.id];
  for (const [id, w] of reg.worked) {
    const l = w.link!; const s = scoreExample(l, q);
    const shared = l.entryIds.filter((e) => r.offered.includes(e)); const sharedElig = l.entryIds.filter((e) => eligible.includes(e));
    const spec = l.signals.filter((x) => !GENERIC_SIGNALS.has(x) && (sig[x] ?? 0) >= 2);
    const kind = lab.fits.includes(id) ? "fit" : lab.weak.includes(id) ? "weak" : "none";
    if (kind === "none") continue;
    let c = "selected";
    if (!sel.chosen.some((x) => x.example.id === id)) c = !shared.length ? (sharedElig.length ? "technique eligible but not offered (slot/score limits)" : "no linked technique is even eligible") : !spec.length ? "technique shared but no specific product signal" : s.score < 4 ? "below floor" : "lost to the two-example limit or a duplicate pattern";
    cause[`${kind}: ${c}`] = (cause[`${kind}: ${c}`] ?? 0) + 1;
  }
  rows.push({ id: p.id, selected: sel.chosen.map((c) => c.example.id), fits: lab.fits, weak: lab.weak });
}
console.log(JSON.stringify(cause, null, 1));
console.log(rows.map((r) => `${r.id} sel=[${r.selected}] fits=[${r.fits}] weak=[${r.weak}]`).join("\n"));
