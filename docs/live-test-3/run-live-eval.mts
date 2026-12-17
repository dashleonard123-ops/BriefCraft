/** One live V2 generation. Records every raw model call. Does not touch the engine. Usage: tsx run.mts <caseId> */
import fs from "fs";
import crypto from "crypto";
import { generateBriefV2 } from "/home/user/briefcraft/src/engine/v2/pipeline.ts";
import { providerFromEnv, type ChatMessage } from "/home/user/briefcraft/src/engine/llm.ts";
import { stageOfV2 } from "/home/user/briefcraft/src/engine/v2/replay.ts";
import { PRODUCTS, pageFor } from "/home/user/briefcraft/evals/fixtures/v2/products.ts";
import { kinCase } from "/home/user/briefcraft/evals/v2-harness.ts";

const id = process.argv[2];
const OUT = `/home/user/briefcraft/docs/live-test-3/${id}`;
fs.mkdirSync(OUT, { recursive: true });
const BASE = { platform: "TikTok", duration_s: 30, creator_style: "Natural and conversational", objective: "Consideration", market: "AU" };

let input: any, page: any, source: string;
if (id === "kinkin") { const k = kinCase(); input = { ...k.input }; page = k.page; source = "REAL retailer page (The Well Store), preserved copy from the earlier live tests"; }
else { const p = PRODUCTS.find((x) => x.id === id)!; page = pageFor(p); input = { ...BASE, ...p.input, url: page.url }; source = "FIXTURE product: fictional brand, page written for testing, NOT a real retailer listing"; }
input = { ...input, ...BASE, audience: input.audience };

const real = providerFromEnv();
const calls: any[] = [];
let n = 0;
const provider = { name: real.name, model: real.model, async chat(messages: ChatMessage[], opts: any) {
  n++; const rec: any = { n, stage: stageOfV2(messages), opts, messages, started: new Date().toISOString() };
  calls.push(rec);
  if (n > 6) { rec.error = "safety cap: more than six calls"; throw new Error("more than six model calls"); }
  const t = Date.now();
  try { const r = await real.chat(messages, opts); Object.assign(rec, { reply: r.text, usage: r.usage, finish: r.finish, reasoning_tokens: r.reasoning_tokens, recovered: r.recovered, ms: Date.now() - t }); return r; }
  catch (e: any) { Object.assign(rec, { error: `${e?.kind ?? ""} ${e?.message ?? e}`, ms: Date.now() - t }); throw e; }
} };

fs.writeFileSync(`${OUT}/input.json`, JSON.stringify({ source, input }, null, 1));
fs.writeFileSync(`${OUT}/page.txt`, page.text);
const t0 = Date.now(); let brief: any, failure: string | undefined;
try { brief = await generateBriefV2(input, provider, (l) => console.log("  ·", l), { fetchPage: async () => page }); }
catch (e: any) { failure = String(e?.stack ?? e); }
const wall = (Date.now() - t0) / 1000;
fs.writeFileSync(`${OUT}/calls.json`, JSON.stringify(calls, null, 1));
if (brief) fs.writeFileSync(`${OUT}/brief.json`, JSON.stringify(brief, null, 1));
const sum = { id, model: real.model, source, wall_s: wall, model_calls: calls.length, failure, prompt_tokens: calls.reduce((a, c) => a + (c.usage?.prompt_tokens ?? 0), 0), completion_tokens: calls.reduce((a, c) => a + (c.usage?.completion_tokens ?? 0), 0), call_stages: calls.map((c) => [c.stage, c.ms, c.usage, c.error ?? null, c.finish ?? null]), ready: brief?.meta?.creator_ready, blockers: brief?.meta?.blockers, completed: brief ? Object.values(brief.meta.stages).every((s: any) => s.ok) : false };
fs.writeFileSync(`${OUT}/summary.json`, JSON.stringify(sum, null, 1));
for (const f of ["input.json", "page.txt", "calls.json", "brief.json", "summary.json"]) if (fs.existsSync(`${OUT}/${f}`)) fs.writeFileSync(`${OUT}/${f}.sha256`, crypto.createHash("sha256").update(fs.readFileSync(`${OUT}/${f}`)).digest("hex") + "\n");
console.log(JSON.stringify(sum, null, 1).slice(0, 3000));
