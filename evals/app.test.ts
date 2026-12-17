import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { request as httpRequest } from "node:http";
import { createApp } from "../src/server/index.js";
import { mockProvider } from "../src/server/mockProvider.js";
import { checkRequest } from "../src/server/validate.js";
import { applyPatch } from "../src/server/edit.js";
import { generateBrief, isComplete } from "../src/engine/pipeline.js";
import { ProviderError } from "../src/engine/llm.js";
import { reviewIssues } from "../src/engine/studio.js";

async function boot(extra: Parameters<typeof createApp>[0] = {}) {
  const dir = mkdtempSync(join(tmpdir(), "bc-app-"));
  const app = createApp({ provider: "mock", dataDir: dir, mockDelayMs: 5, ...extra });
  const port = await app.listen(0);
  const base = `http://localhost:${port}`;
  const call = (path: string, init: RequestInit & { cookie?: string; origin?: string } = {}) =>
    fetch(base + path, { ...init, headers: { "Content-Type": "application/json", Origin: init.origin ?? base, ...(init.cookie ? { cookie: init.cookie } : {}) } });
  return { app, dir, base, call };
}
async function finish(call: Awaited<ReturnType<typeof boot>>["call"], id: string, cookie: string) {
  for (let i = 0; i < 200; i++) {
    const d = await (await call(`/api/briefs/${id}`, { cookie })).json();
    if (d.job.status !== "running") return d;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("timed out");
}

test("mock provider runs the real pipeline for every supported duration", async () => {
  for (const d of [15, 20, 30, 40, 60]) {
    const b = await generateBrief({ product_info: "Yellow canvas tote. Open top.", duration_s: d }, mockProvider());
    assert.equal(isComplete(b), true, `${d}s: ${JSON.stringify(b.meta.warnings)}`);
    assert.equal(b.script!.beats.at(-1)!.end, d);
    assert.deepEqual(b.meta.blockers, [], `${d}s blockers`);
  }
});

test("form validation: required input, bounds, private URLs and unknown fields", async () => {
  assert.equal((await checkRequest({})).ok, false);
  assert.equal((await checkRequest({ description: "short" })).ok, false);
  assert.equal((await checkRequest({ description: "A real product description.", duration_s: 500 })).ok, false);
  for (const url of ["http://127.0.0.1/x", "http://localhost/x", "http://169.254.169.254/latest", "http://10.0.0.5/", "ftp://example.com/", "https://user:pw@example.com/"]) {
    const r = await checkRequest({ url, description: "A real product description." });
    assert.equal(r.ok, false, url);
  }
  const ok = await checkRequest({ description: "A real product description.", market: "AU", call_to_action: "Try the sample", talking_points: "Say the price", evil: "x", __proto__: { a: 1 } });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.input.notes, "Requested call to action: Try the sample");
    assert.equal(ok.input.must_say, "Say the price");
    assert.equal(Object.keys(ok.input).includes("evil"), false);
  }
});

test("end to end: generate, poll real stages, edit, switch hook, reset, export", async () => {
  const { app, call } = await boot();
  try {
    const start = await call("/api/briefs", { method: "POST", body: JSON.stringify({ description: "Yellow canvas tote. Open top. Two straps.", duration_s: 30, market: "AU" }) });
    assert.equal(start.status, 202);
    const cookie = start.headers.get("set-cookie")!.split(";")[0];
    assert.match(start.headers.get("set-cookie")!, /HttpOnly/);
    assert.match(start.headers.get("set-cookie")!, /SameSite=Strict/);
    const { id } = await start.json();
    const done = await finish(call, id, cookie);
    assert.equal(done.job.status, "complete");
    const labels = done.job.progress.map((p: any) => p.label);
    assert.equal(labels[0], "Reading your product");
    assert.equal(labels.at(-1), "Preparing your brief");
    assert.ok(done.handoff.read_aloud.length >= 5);
    assert.equal(done.mock, true);

    // edit a line: dialogue, teleprompter source and re-run checks all follow
    const edit = await call(`/api/briefs/${id}`, { method: "PUT", cookie, body: JSON.stringify({ beats: [{ index: 2, says: "Edited middle line for the test." }] }) });
    const edited = await edit.json();
    assert.equal(edited.edited, true);
    assert.ok(edited.handoff.read_aloud.includes("Edited middle line for the test."));
    // an edit that breaks a rule is caught by the same checks as generation
    const bad = await (await call(`/api/briefs/${id}`, { method: "PUT", cookie, body: JSON.stringify({ beats: [{ index: 3, says: "It's available at shop.example.com and it's a game changer." }] }) })).json();
    assert.equal(bad.brief.meta.creator_ready, false);
    assert.ok(bad.brief.meta.blockers.length > 0);
    // switching the lead hook keeps hook, first beat and opening shot aligned
    const sw = await (await call(`/api/briefs/${id}`, { method: "PUT", cookie, body: JSON.stringify({ lead_hook_index: 3 }) })).json();
    assert.equal(sw.brief.lead_hook_index, 3);
    assert.equal(sw.brief.script.beats[0].says, sw.brief.hooks[3].says);
    assert.equal(sw.brief.shots[0].action, sw.brief.hooks[3].camera);
    assert.ok(!reviewIssues(sw.brief).some((m) => /Align the lead hook/.test(m)));
    // invalid edits are refused
    assert.equal((await call(`/api/briefs/${id}`, { method: "PUT", cookie, body: JSON.stringify({ lead_hook_index: 9 }) })).status, 400);
    assert.equal((await call(`/api/briefs/${id}`, { method: "PUT", cookie, body: JSON.stringify({ beats: [{ index: 99, says: "x" }] }) })).status, 400);
    const reset = await (await call(`/api/briefs/${id}/reset`, { method: "POST", cookie, body: "{}" })).json();
    assert.equal(reset.edited, false);
    const md = await call(`/api/briefs/${id}/markdown`, { cookie });
    assert.equal(md.status, 200);
    assert.match(await md.text(), /Sample canvas tote/);
  } finally { await app.close(); }
});

test("duplicate requests: the same input reuses the running job, different input is refused", async () => {
  const { app, call } = await boot({ mockDelayMs: 60 });
  try {
    const body = JSON.stringify({ description: "Yellow canvas tote. Open top.", duration_s: 20, market: "AU" });
    const a = await call("/api/briefs", { method: "POST", body });
    const cookie = a.headers.get("set-cookie")!.split(";")[0];
    const ida = (await a.json()).id;
    const b = await call("/api/briefs", { method: "POST", cookie, body });
    const jb = await b.json();
    assert.equal(b.status, 200); assert.equal(jb.reused, true); assert.equal(jb.id, ida);
    const c = await call("/api/briefs", { method: "POST", cookie, body: JSON.stringify({ description: "A different product entirely.", duration_s: 20, market: "AU" }) });
    assert.equal(c.status, 409);
    await finish(call, ida, cookie);
    const d = await call("/api/briefs", { method: "POST", cookie, body: JSON.stringify({ description: "A different product entirely.", duration_s: 20, market: "AU" }) });
    assert.equal(d.status, 202);
    await finish(call, (await d.json()).id, cookie);
  } finally { await app.close(); }
});

test("workspace isolation, host and origin checks, static traversal", async () => {
  const { app, call, base, dir } = await boot();
  try {
    const a = await call("/api/briefs", { method: "POST", body: JSON.stringify({ description: "Yellow canvas tote. Open top.", duration_s: 20, market: "AU" }) });
    const cookieA = a.headers.get("set-cookie")!.split(";")[0];
    const id = (await a.json()).id;
    await finish(call, id, cookieA);
    assert.equal((await call(`/api/briefs/${id}`, { cookie: "bc_ws=" + "b".repeat(32) })).status, 404);
    assert.equal((await call(`/api/briefs/${id}`)).status, 404);
    assert.equal((await call(`/api/briefs/${id}`, { method: "PUT", cookie: "bc_ws=" + "b".repeat(32), body: "{}" })).status, 404);
    assert.equal((await call(`/api/briefs`, { cookie: "bc_ws=" + "b".repeat(32) }).then((r) => r.json())).briefs.length, 0);
    assert.equal((await call("/api/briefs", { method: "POST", origin: "http://evil.example", body: "{}" })).status, 403);
    const status = await new Promise<number>((ok) => { const r = httpRequest({ host: "127.0.0.1", port: Number(new URL(base).port), path: "/api/config", headers: { Host: "evil.example" } }, (res) => { res.resume(); ok(res.statusCode ?? 0); }); r.end(); });
    assert.equal(status, 403);
    assert.equal((await fetch(base + "/%2e%2e/package.json")).status, 404);
    assert.equal((await fetch(base + "/app/../../package.json")).status, 404);
    assert.equal((await fetch(base + "/.env")).status, 404);
    const app1 = await fetch(base + "/app/index.html");
    assert.equal(app1.status, 200);
    assert.match(app1.headers.get("content-security-policy") ?? "", /script-src 'self'/);
    // files are only ever written under the workspace directory
    assert.ok(readdirSync(dir).every((x) => /^[a-f0-9]{32}$/.test(x)));
  } finally { await app.close(); }
});

test("server binds to localhost only", async () => {
  const { app } = await boot();
  try {
    const addr = app.server.address() as { address: string };
    assert.equal(addr.address, "127.0.0.1");
  } finally { await app.close(); }
});

test("provider failures end as a clear failed state with no secrets", async () => {
  const secret = "nvapi-SECRET-VALUE-123";
  const { app, call } = await boot({ makeProvider: () => ({ name: "nvidia", model: "x", async chat() { throw new ProviderError(`401 invalid key ${secret}`, "auth", false); } }) });
  try {
    const r = await call("/api/briefs", { method: "POST", body: JSON.stringify({ description: "Yellow canvas tote. Open top.", duration_s: 20, market: "AU" }) });
    const cookie = r.headers.get("set-cookie")!.split(";")[0];
    const done = await finish(call, (await r.json()).id, cookie);
    assert.equal(done.job.status, "failed");
    assert.match(done.job.error.message, /credentials/);
    assert.ok(!JSON.stringify(done).includes(secret));
  } finally { await app.close(); }
});

test("live mode without a key is refused before any provider call", async () => {
  const saved = process.env.NVIDIA_API_KEY; delete process.env.NVIDIA_API_KEY;
  const { app, call } = await boot({ provider: "nvidia" });
  try {
    const r = await call("/api/briefs", { method: "POST", body: JSON.stringify({ description: "Yellow canvas tote. Open top.", duration_s: 20, market: "AU" }) });
    assert.equal(r.status, 503);
    const cfg = await (await call("/api/config")).json();
    assert.equal(cfg.live_ready, false);
    assert.ok(!JSON.stringify(cfg).toLowerCase().includes("nvapi"));
  } finally { if (saved) process.env.NVIDIA_API_KEY = saved; await app.close(); }
});

test("client code never references the key, and the server only reads it from the environment", () => {
  for (const f of ["site/app/app.js", "site/app/index.html", "site/app/app.css"]) assert.ok(!/nvapi-|Bearer /i.test(readFileSync(f, "utf8")), f);
  const sources = ["src/server/index.ts", "src/server/jobs.ts", "src/server/validate.ts"].map((f) => readFileSync(f, "utf8")).join("\n");
  assert.ok(!/console\.(log|error)\([^)]*(apiKey|NVIDIA_API_KEY)/.test(sources));
});

test("edits to a partial brief are refused", () => {
  const r = applyPatch({ meta: { stages: {}, warnings: [] }, input: {} } as any, { lead_hook_index: 0 });
  assert.equal(r.ok, false);
});

/* ---------- foundations: market and rendering ---------- */

test("market is required: a missing or unknown market is refused, never defaulted", async () => {
  assert.equal((await checkRequest({ description: "A real product description." })).ok, false);
  const none = await checkRequest({ description: "A real product description." });
  if (!none.ok) assert.match(none.errors.market, /Choose the market/);
  const bad = await checkRequest({ description: "A real product description.", market: "Atlantis" });
  assert.equal(bad.ok, false);
  const ok = await checkRequest({ description: "A real product description.", market: "Australia" });
  assert.equal(ok.ok && ok.input.market, "AU");
  const { app, call } = await boot();
  try {
    const r = await call("/api/briefs", { method: "POST", body: JSON.stringify({ description: "Yellow canvas tote. Open top.", duration_s: 20 }) });
    assert.equal(r.status, 400);
    assert.ok((await r.json()).error.fields.market);
    const cfg = await (await call("/api/config")).json();
    assert.deepEqual(cfg.markets.map((m: any) => m.code), ["AU", "NZ", "US", "UK", "CA"]);
    assert.equal((await (await call("/api/market-hint?url=" + encodeURIComponent("https://shop.example.com.au/p"))).json()).market, "AU");
    assert.equal((await (await call("/api/market-hint?url=" + encodeURIComponent("https://shop.example.com/p"))).json()).market, null);
  } finally { await app.close(); }
});

test("the chosen market reaches the saved brief and its guidance", async () => {
  const { app, call } = await boot();
  try {
    const r = await call("/api/briefs", { method: "POST", body: JSON.stringify({ description: "Yellow canvas tote. Open top.", duration_s: 20, market: "AU" }) });
    const cookie = r.headers.get("set-cookie")!.split(";")[0];
    const done = await finish(call, (await r.json()).id, cookie);
    assert.equal(done.brief.meta.market.code, "AU");
    assert.match(done.brief.compliance.disclosure, /ACCC/);
    assert.ok(Array.isArray(done.brief.ledger));
  } finally { await app.close(); }
});

test("rendering: nested lists become elements, never '[object HTMLDivElement]'", async () => {
  // A minimal DOM, enough for the helper. The original bug passed an array inside an array and got text back.
  class Node_ { nodeType = 1; children: any[] = []; text = ""; attrs: Record<string, string> = {}; constructor(public tag: string) {}
    append(...k: any[]) { for (const x of k) this.children.push(x); } setAttribute(k: string, v: string) { this.attrs[k] = v; }
    addEventListener() {} get firstChild() { return this.children[0]; } }
  (globalThis as any).document = { createElement: (t: string) => new Node_(t), createTextNode: (s: string) => ({ nodeType: 3, text: s }) };
  const { h } = await import("../site/app/dom.js");
  const item = () => h("div", {}, "x");
  const el: any = h("section", {}, [h("h3", {}, "t"), [item(), item()]], [[item()]]);
  const kinds = el.children.map((c: any) => c.nodeType === 1 ? c.tag : "text");
  assert.deepEqual(kinds, ["h3", "div", "div", "div"]);
  assert.ok(!JSON.stringify(el.children).includes("[object"));
  const src = readFileSync("site/app/app.js", "utf8");
  assert.ok(src.includes('import { h, clear } from "./dom.js"'), "the app uses the shared helper");
  delete (globalThis as any).document;
});
