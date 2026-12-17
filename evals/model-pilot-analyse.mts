/** Offline analysis of the raw pilot replies. Usage: tsx evals/model-pilot-analyse.mts. No model calls. */
import fs from "node:fs";
import { generateBriefV2 } from "../src/engine/v2/pipeline.js";
import { replayProvider } from "../src/engine/v2/replay.js";
import { extractJson } from "../src/engine/llm.js";
import { CASES } from "./v2-harness.js";

const RAW = "docs/model-pilot/raw";
const read = (f: string) => (fs.existsSync(`${RAW}/${f}.json`) ? JSON.parse(fs.readFileSync(`${RAW}/${f}.json`, "utf8")) : undefined);
const c = CASES.find((x) => x.id === "laundry")!;
const fx: any = c.script();
const out: any = {};
for (const key of ["control", "kimi", "qwen"]) {
  for (const job of ["write1", "write2", "writeown", "direct", "critic"]) {
    const r = read(`${key}-${job}`); if (!r) continue;
    const rec: any = { key, job, status: r.status, ms: r.ms, finish: r.finish, usage: r.usage, error: r.error, skipped: r.skipped };
    if (r.text) {
      try { extractJson(r.text); rec.json_valid_raw = (() => { try { JSON.parse(r.text); return true; } catch { return false; } })(); rec.json_extractable = true; } catch { rec.json_valid_raw = false; rec.json_extractable = false; }
      rec.fenced = /```/.test(r.text);
    }
    if (r.text && (job === "write1" || job === "write2" || job === "writeown")) {
      let direct = fx.direct;
      if (job === "writeown") { const n = read(`${key}-direct-normalised`); direct = [n ? n.text : read(`${key}-direct`).text]; }
      const rp = replayProvider({ read: fx.read, direct, write: [r.text] }, { missing: "unavailable" });
      try {
        const b: any = await generateBriefV2({ ...c.input, market: "AU" }, rp.provider, () => {}, { fetchPage: async () => c.page });
        rec.engine = { stages: Object.fromEntries(Object.entries(b.meta.stages).map(([k, v]: any) => [k, v.ok ? "ok" : v.error])), status: b.meta.status, blockers: b.meta.blockers, flags: (b.meta.v2?.flags ?? b.meta.flags ?? []).map((f: any) => `${f.kind ?? ""}:${f.id ?? ""} ${f.message ?? f.text ?? JSON.stringify(f)}`.slice(0, 260)), words: b.script?.beats?.map((x: any) => ({ id: x.id, w: (x.says || "").trim().split(/\s+/).filter(Boolean).length })), shots: b.shot_list?.length ?? b.shots?.length };
        rec.brief_keys = Object.keys(b);
      } catch (e: any) { rec.engine = { threw: String(e?.message ?? e).slice(0, 300) }; }
    }
    out[`${key}-${job}`] = rec;
  }
}
fs.writeFileSync("docs/model-pilot/analysis.json", JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1).slice(0, 6000));
