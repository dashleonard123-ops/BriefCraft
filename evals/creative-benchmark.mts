/** Offline only. Runs the manually authored benchmark scripts through the CURRENT engine's checks. No model is called. */
import fs from "node:fs";
import { generateBriefV2 } from "../src/engine/v2/pipeline.js";
import { replayProvider } from "../src/engine/v2/replay.js";
import { CASES } from "./v2-harness.js";
const D = "docs/creative-direction/benchmarks";
const concepts = JSON.parse(fs.readFileSync(`${D}/concepts.json`, "utf8"));
const c = CASES.find((x) => x.id === "laundry")!; const fx: any = c.script();
const mode = process.argv[2] ?? "slots";
// The current hook gate rejects every authored hook for benchmark 3 (see the audit). To still check the SCRIPT against the claim checks,
// an engine-eligible stand-in hook is appended; the engine writes it into B1, so B1 is not validated by this harness for that benchmark.
const STANDIN: Record<number, { angle: string; says: string; camera: string; on_screen_text: string }> = { 3: { angle: "educational_discovery", says: "Does the Kin Kin label say septic safe?", camera: "Sticky note with three boxes on the machine lid", on_screen_text: "" } };
for (let i = 0; i < concepts.length; i++) {
  const n = i + 1; const wfile = `${D}/script-${n}.json`;
  const write = mode === "check" && fs.existsSync(wfile) ? JSON.parse(fs.readFileSync(wfile, "utf8")) : undefined;
  const rp = replayProvider({ read: fx.read, direct: [STANDIN[i + 1] ? { ...concepts[i], hooks: [STANDIN[i + 1], ...concepts[i].hooks] } : concepts[i]], ...(write ? { write: [write] } : {}) }, { missing: "unavailable" });
  const b: any = await generateBriefV2({ ...c.input, market: "AU" }, rp.provider, () => {}, { fetchPage: async () => c.page });
  if (mode === "slots") {
    const w = rp.seen.find((s) => s.stage === "write");
    console.log(`\n=== concept ${n} ===`, (w?.prompt.match(/THE HOOK[^\n]*/) ?? [""])[0]);
    console.log((w?.prompt.match(/BEATS \(.*?\n([\s\S]*?)\nUse the whole/) ?? [])[1] ?? "NO WRITE PROMPT");
    console.log("stages:", JSON.stringify(Object.fromEntries(Object.entries(b.meta.stages).map(([k, v]: any) => [k, v.ok ? "ok" : v.error?.slice(0, 120)]))));
  } else {
    console.log(`\n=== benchmark ${n}: status=${b.meta.status} words=${JSON.stringify(b.script?.beats?.map((x: any) => `${x.id}:${(x.says || "").trim().split(/\s+/).filter(Boolean).length}`))}`);
    for (const f of b.meta.v2?.flags ?? []) console.log("   -", f.kind ?? "", f.id ?? "", (f.message ?? f.text ?? "").slice(0, 200));
    console.log("   blockers:", JSON.stringify(b.meta.blockers));
  }
}
