/** Scores product-kind classification against the labelled fixtures. Offline. `--held-out` also scores the held-out set (do this once, after the design is frozen). */
import { DEV, HELD_OUT, FRESH, FRESH2, FRESH3, FRESH4, type CP } from "./fixtures/classification/products.js";
import { productKind } from "../src/engine/v2/creative.js";
import { inferKind } from "../src/engine/techniques.js";

export type Row = { id: string; name: string; expected: string; got: string; ok: boolean; hard?: boolean; digital?: boolean; ambiguous?: boolean };
export function score(set: CP[], classify: (p: CP) => string = (p) => productKind(p.name, p.facts.join(" "), p.category)) {
  const rows: Row[] = set.map((p) => { const got = classify(p); return { id: p.id, name: p.name, expected: p.kind, got, ok: got === p.kind, hard: p.hard, digital: p.digital, ambiguous: p.ambiguous }; });
  const clear = rows.filter((r) => !r.ambiguous); const acc = (rs: Row[]) => (rs.length ? `${rs.filter((r) => r.ok).length}/${rs.length}` : "n/a");
  const byKind = Object.fromEntries(["physical", "software", "service"].map((k) => [k, acc(clear.filter((r) => r.expected === k))]));
  return { rows, clear: acc(clear), byKind, hard: acc(clear.filter((r) => r.hard)), digital: acc(clear.filter((r) => r.digital)), ambiguous: rows.filter((r) => r.ambiguous).map((r) => `${r.id} ${r.name}: ${r.got}`), wrong: clear.filter((r) => !r.ok).map((r) => `${r.id} ${r.name}: expected ${r.expected}, got ${r.got}`) };
}
if (process.argv[1]?.endsWith("classification-eval.ts")) {
  if (process.argv.includes("--old")) { for (const [n, s] of Object.entries({ DEV, HELD_OUT, FRESH, FRESH2, FRESH3, FRESH4 })) { const r = score(s, (p) => inferKind(`${p.name} ${p.category} ${p.facts.join(" ")}`)); console.log(`OLD classifier ${n}: ${r.clear} clear correct | ${JSON.stringify(r.byKind)} | misleading ${r.hard} | digital ${r.digital}`); } process.exit(0); }
  const sets = process.argv.includes("--fresh4") ? { DEV, HELD_OUT, FRESH, FRESH2, FRESH3, FRESH4 } : process.argv.includes("--fresh3") ? { DEV, HELD_OUT, FRESH, FRESH2, FRESH3 } : process.argv.includes("--fresh2") ? { DEV, HELD_OUT, FRESH, FRESH2 } : process.argv.includes("--fresh") ? { DEV, HELD_OUT, FRESH } : process.argv.includes("--held-out") ? { DEV, HELD_OUT } : { DEV };
  for (const [n, s] of Object.entries(sets)) { const r = score(s); console.log(`== ${n}: ${r.clear} clear products correct | by kind ${JSON.stringify(r.byKind)} | misleading-word ${r.hard} | digital ${r.digital}`); for (const w of r.wrong) console.log("  WRONG", w); console.log("  ambiguous (not scored):", r.ambiguous.join("; ")); }
}
