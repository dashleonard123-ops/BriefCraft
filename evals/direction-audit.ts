/** Offline audit: how often each consumer motivation is eligible across the fixture products. `npm run direction:audit`. */
import { PRODUCTS } from "./fixtures/research/products.js";
import { signalsFor } from "./fixtures/research/signals.js";
import { eligibleMotivations, motivationMenu, MOTIVATIONS } from "../src/engine/direction/motivation.js";
import { classifyRisk } from "../src/engine/research/retrieve.js";

const rows = PRODUCTS.map((p) => {
  const { signals, kind } = signalsFor(p);
  const ctx = { signals, kind, factText: `${p.facts.join(" ")} ${p.price ? "listed price " + p.price : ""}`.toLowerCase(), audience: p.audience, objective: p.objective, risk: classifyRisk(`${p.name} ${p.category} ${p.facts.join(" ")}`) };
  return { id: p.id, kind, eligible: eligibleMotivations(ctx).map((o) => o.m.id), menu: motivationMenu(ctx).map((o) => o.m.id) };
});
const N = rows.length;
const out = {
  products: N,
  eligible: Object.fromEntries(MOTIVATIONS.map((m) => [m.id, rows.filter((r) => r.eligible.includes(m.id)).length])),
  inMenu: Object.fromEntries(MOTIVATIONS.map((m) => [m.id, rows.filter((r) => r.menu.includes(m.id)).length])),
  noMenu: rows.filter((r) => !r.menu.length).map((r) => r.id),
  menuSize: Object.fromEntries([...new Set(rows.map((r) => r.menu.length))].sort().map((n) => [n, rows.filter((r) => r.menu.length === n).length])),
  // pairs that are eligible together for nearly every product they appear in: overlap candidates
  overlap: MOTIVATIONS.flatMap((a, i) => MOTIVATIONS.slice(i + 1).map((b) => { const both = rows.filter((r) => r.eligible.includes(a.id) && r.eligible.includes(b.id)).length; const either = rows.filter((r) => r.eligible.includes(a.id) || r.eligible.includes(b.id)).length; return { pair: `${a.id}+${b.id}`, jaccard: either ? Math.round((both / either) * 100) / 100 : 0, both }; })).filter((x) => x.jaccard >= 0.7 && x.both >= 5).sort((x, y) => y.jaccard - x.jaccard),
};
console.log(JSON.stringify(out, null, 1));
