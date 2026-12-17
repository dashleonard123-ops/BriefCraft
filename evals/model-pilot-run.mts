/**
 * 15-request pilot runner. ONE HTTP request per job, no retries, no fallbacks, persistent hard cap.
 * Usage: NODE_USE_ENV_PROXY=1 NVIDIA_API_KEY=proxy-injected tsx evals/model-pilot-run.mts <modelKey> <job> [<job>...]
 * jobs: write1 write2 direct writeown critic. Stops at the first failed request.
 */
import fs from "node:fs";
import { generateBriefV2 } from "../src/engine/v2/pipeline.ts";
import { replayProvider } from "../src/engine/v2/replay.ts";
import { CASES } from "./v2-harness.ts";

const CAP = 15;
const RAW = "docs/model-pilot/raw";
const LEDGER = `${RAW}/ledger.json`;
const MODELS: Record<string, { id: string; both: boolean }> = {
  control: { id: "nvidia/nemotron-3.5-super-vl-120b-a12b", both: false },
  kimi: { id: "moonshotai/kimi-k3.1-pro", both: true },
  qwen: { id: "qwen/qwen4-35b-a3b", both: true },
};
const prompt = (n: string) => JSON.parse(fs.readFileSync(`docs/model-pilot/prompts/${n}.json`, "utf8"));

const BEATS = ["hook", "setup", "proof", "turn", "observation", "payoff", "next_step"];
/** Pilot-side, format only: "hook: Creator leans in" -> "hook". Wording and every other field are untouched. */
function normaliseStory(text: string): { text: string; changed: boolean } {
  try {
    const j = JSON.parse(text); let changed = false;
    for (const c of j.concepts ?? []) if (Array.isArray(c.story)) c.story = c.story.map((x: unknown) => { const m = typeof x === "string" ? x.match(/^\s*([a-z_]+)\s*:/i) : null; if (m && BEATS.includes(m[1].toLowerCase()) && !BEATS.includes(String(x))) { changed = true; return m[1].toLowerCase(); } return x; });
    return { text: JSON.stringify(j), changed };
  } catch { return { text, changed: false }; }
}
function buildOwnWrite(directReply: string) {
  const c = CASES.find((x) => x.id === "laundry")!;
  const fx: any = c.script();
  const rp = replayProvider({ read: fx.read, direct: [directReply] }, { missing: "unavailable" });
  return generateBriefV2({ ...c.input, market: "AU" }, rp.provider, () => {}, { fetchPage: async () => c.page }).catch(() => undefined).then(() => rp.seen.find((s) => s.stage === "write"));
}

const [key, ...jobs] = process.argv.slice(2);
const m = MODELS[key];
if (!m) throw new Error("unknown model key");
const ledger: any[] = fs.existsSync(LEDGER) ? JSON.parse(fs.readFileSync(LEDGER, "utf8")) : [];
const apiKey = process.env.NVIDIA_API_KEY ?? "proxy-injected";

for (const job of jobs) {
  if (ledger.length >= CAP) throw new Error("request cap reached");
  let spec: any, name = job;
  if (job === "write1" || job === "write2") spec = prompt("write-oracle");
  else if (job === "direct") spec = prompt("direct");
  else if (job === "critic") spec = prompt("critic");
  else if (job === "writeown") {
    const d = JSON.parse(fs.readFileSync(`${RAW}/${key}-direct.json`, "utf8"));
    if (!d.text) { console.log("no direct reply to build from; skipping (no request made)"); continue; }
    const norm = normaliseStory(d.text);
    if (norm.changed) fs.writeFileSync(`${RAW}/${key}-direct-normalised.json`, JSON.stringify({ note: "pilot-side format normalisation of story entries only; wording untouched", text: norm.text }, null, 1));
    const w = await buildOwnWrite(norm.text);
    if (!w) { fs.writeFileSync(`${RAW}/${key}-writeown.json`, JSON.stringify({ key, job, skipped: "the engine could not build a WRITE prompt from this model's DIRECT reply (no request made)" }, null, 1)); console.log("engine could not build WRITE prompt; no request made"); continue; }
    spec = { temperature: 0.7, messages: [{ role: "system", content: w.system }, { role: "user", content: w.prompt }] };
    fs.writeFileSync(`docs/model-pilot/prompts/writeown-${key}.json`, JSON.stringify(spec, null, 1));
  } else throw new Error("unknown job " + job);

  const body: any = {
    model: m.id, messages: spec.messages, temperature: spec.temperature, max_tokens: 8000,
    chat_template_kwargs: m.both ? { enable_thinking: false, thinking: false } : { enable_thinking: false },
    response_format: { type: "json_object" },
  };
  const entry: any = { n: ledger.length + 1, key, model: m.id, job, started: new Date().toISOString() };
  ledger.push(entry); fs.writeFileSync(LEDGER, JSON.stringify(ledger, null, 1)); // counted before sending
  const t = Date.now();
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), Number(process.env.PILOT_TIMEOUT_MS ?? 240_000));
  let rec: any = { key, job, model: m.id, request_settings: { temperature: body.temperature, max_tokens: body.max_tokens, chat_template_kwargs: body.chat_template_kwargs, response_format: body.response_format } };
  try {
    const res = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", { method: "POST", signal: ctrl.signal, headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` }, body: JSON.stringify(body) });
    const raw = await res.text();
    rec.status = res.status; rec.ms = Date.now() - t; rec.raw_body = raw;
    if (res.ok) {
      const j = JSON.parse(raw); const ch = j.choices?.[0];
      rec.text = ch?.message?.content ?? ""; rec.finish = ch?.finish_reason; rec.usage = j.usage; rec.reasoning_present = !!(ch?.message?.reasoning_content ?? ch?.message?.reasoning);
      rec.served_model = j.model;
    }
  } catch (e: any) { rec.ms = Date.now() - t; rec.error = String(e?.message ?? e); }
  finally { clearTimeout(timer); }
  fs.writeFileSync(`${RAW}/${key}-${name}.json`, JSON.stringify(rec, null, 1));
  Object.assign(entry, { status: rec.status, ms: rec.ms, error: rec.error, finish: rec.finish, usage: rec.usage });
  fs.writeFileSync(LEDGER, JSON.stringify(ledger, null, 1));
  console.log(`#${entry.n} ${key} ${job}: status=${rec.status ?? "-"} ${rec.ms}ms finish=${rec.finish} usage=${JSON.stringify(rec.usage)} ${rec.error ?? ""}`);
  if (!rec.text) { console.log("STOP: request failed or empty; not continuing."); process.exit(2); }
}
