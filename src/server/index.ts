/**
 * Local Briefcraft app server. Serves the marketing site and the app, and runs the real generation pipeline.
 * - Binds to 127.0.0.1 only. The NVIDIA key is read from the environment here and never sent to the browser or logged.
 * - One workspace per browser (HttpOnly cookie). Every file path is built from validated ids.
 * - Default provider is the offline mock. Set BRIEFCRAFT_PROVIDER=nvidia (and NVIDIA_API_KEY) for live generation.
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { providerFromEnv, type Provider } from "../engine/llm.js";
import { briefToMarkdown } from "../engine/markdown.js";
import { reviewIssues } from "../engine/studio.js";
import type { Brief } from "../engine/schema.js";
import { Jobs, HttpError, WS, newId, ID, type Job } from "./jobs.js";
import { mockProvider } from "./mockProvider.js";
import { mockProviderV2 } from "./mockProviderV2.js";
import { checkRequest, PLATFORMS, DURATIONS } from "./validate.js";
import { MARKET_LIST, marketFromUrl } from "../engine/market.js";
import { applyPatch } from "./edit.js";

const ROOT = resolve(fileURLToPath(new URL("../..", import.meta.url)));
try { process.loadEnvFile(join(ROOT, ".env")); } catch { /* no .env file is fine */ }

export type AppOptions = { provider?: "mock" | "nvidia"; dataDir?: string; mockDelayMs?: number; makeProvider?: () => Provider; /** "v1" (default) is the original engine. "v2" is the creative engine on this branch. */ engine?: "v1" | "v2" };

export function createApp(opts: AppOptions = {}) {
  const mode = opts.provider ?? (process.env.BRIEFCRAFT_PROVIDER === "nvidia" ? "nvidia" : "mock");
  const delay = opts.mockDelayMs ?? Number(process.env.BRIEFCRAFT_MOCK_DELAY_MS ?? 600);
  const engine = opts.engine ?? (process.env.BRIEFCRAFT_ENGINE === "v2" ? "v2" : "v1");
  const makeProvider = opts.makeProvider ?? (() => (mode === "nvidia" ? providerFromEnv() : engine === "v2" ? mockProviderV2({ delayMs: delay }) : mockProvider({ delayMs: delay })));
  const jobs = new Jobs(opts.dataDir ?? join(ROOT, ".briefcraft-data"), makeProvider, { engine });
  jobs.recover();
  const SITE = join(ROOT, "site");
  let port = 0;

  const MIME: Record<string, string> = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2" };
  const SECURITY = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY", "Cross-Origin-Resource-Policy": "same-origin" };
  const APP_CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

  const send = (res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) => {
    const json = typeof body === "string" ? body : JSON.stringify(body);
    res.writeHead(status, { "Content-Type": typeof body === "string" ? "text/plain; charset=utf-8" : "application/json", "Cache-Control": "no-store", ...SECURITY, ...headers });
    res.end(json);
  };

  const readBody = (req: IncomingMessage, limit = 64 * 1024) => new Promise<unknown>((ok, bad) => {
    let size = 0; const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => { size += c.length; if (size > limit) { bad(new HttpError(413, "too_large", "That request is too large.")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => { try { ok(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {}); } catch { bad(new HttpError(400, "bad_json", "The request wasn't valid JSON.")); } });
    req.on("error", () => bad(new HttpError(400, "bad_request", "The request couldn't be read.")));
  });

  const cookie = (req: IncomingMessage) => Object.fromEntries((req.headers.cookie ?? "").split(";").map((c) => c.trim().split("=")).filter((p) => p.length === 2));

  /** The workspace id lives in an HttpOnly cookie, so page scripts and other sites never read it. */
  function workspace(req: IncomingMessage, res: ServerResponse, create: boolean) {
    let ws = cookie(req).bc_ws;
    if (ws && WS.test(ws)) return ws;
    if (!create) return null;
    ws = newId(16);
    res.setHeader("Set-Cookie", `bc_ws=${ws}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000`);
    return ws;
  }

  function present(ws: string, id: string) {
    const s = jobs.read(ws, id);
    const b = s.brief;
    return {
      job: s.job,
      mock: s.job.provider === "mock",
      brief: b ?? null,
      issues: b ? reviewIssues(b) : [],
      handoff: b?.script && b.shots ? {
        // Shown for every draft. "shareable" is true only when nothing unsupported is left.
        shareable: b.meta.creator_ready === true,
        read_aloud: b.script.beats.filter((x) => x.delivery !== "silence").map((x) => x.says.trim()).filter(Boolean),
        beats: b.script.beats, shots: b.shots, checklist: b.filming_checklist ?? [],
        guidance: b.creator_guidance ?? null, disclosure: b.compliance?.disclosure ?? "",
      } : null,
      edited: !!s.original && JSON.stringify(s.original) !== JSON.stringify(s.brief),
    };
  }

  async function api(req: IncomingMessage, res: ServerResponse, url: URL) {
    const path = url.pathname, method = req.method ?? "GET";
    if (path === "/api/config" && method === "GET") {
      return send(res, 200, { mode, live_ready: mode === "nvidia" ? !!process.env.NVIDIA_API_KEY : false, platforms: PLATFORMS, durations: DURATIONS, markets: MARKET_LIST,
        model: mode === "nvidia" ? (process.env.BRIEFCRAFT_MODEL ?? "nvidia/nemotron-3.5-super-vl-120b-a12b") : "offline-sample" });
    }
    if (path === "/api/market-hint" && method === "GET") {
      return send(res, 200, { market: marketFromUrl(url.searchParams.get("url") ?? "") ?? null });
    }
    if (path === "/api/briefs" && method === "GET") {
      const ws = workspace(req, res, false);
      return send(res, 200, { briefs: ws ? jobs.list(ws) : [] });
    }
    if (path === "/api/briefs" && method === "POST") {
      const checked = await checkRequest(await readBody(req));
      if (!checked.ok) return send(res, 400, { error: { code: "invalid", message: "Check the highlighted fields.", fields: checked.errors } });
      if (mode === "nvidia" && !process.env.NVIDIA_API_KEY) throw new HttpError(503, "not_configured", "Live generation isn't set up. Add NVIDIA_API_KEY to your .env file, or switch to the offline sample mode.");
      const ws = workspace(req, res, true)!;
      const { job, reused } = jobs.start(ws, checked.input);
      return send(res, reused ? 200 : 202, { id: job.id, reused });
    }
    const m = path.match(/^\/api\/briefs\/([a-f0-9]{24})(\/markdown|\/reset)?$/);
    if (m) {
      const ws = workspace(req, res, false);
      if (!ws) throw new HttpError(404, "not_found", "Brief not found.");
      const id = m[1];
      if (!m[2] && method === "GET") return send(res, 200, present(ws, id));
      if (!m[2] && method === "PUT") {
        const s = jobs.read(ws, id);
        if (!s.brief) throw new HttpError(409, "no_brief", "There is nothing to edit yet.");
        const r = applyPatch(s.brief, await readBody(req, 256 * 1024));
        if (!r.ok) throw new HttpError(400, "bad_edit", r.error);
        jobs.save(ws, id, r.brief);
        return send(res, 200, present(ws, id));
      }
      if (!m[2] && method === "DELETE") { jobs.remove(ws, id); return send(res, 200, { ok: true }); }
      if (m[2] === "/reset" && method === "POST") { jobs.reset(ws, id); return send(res, 200, present(ws, id)); }
      if (m[2] === "/markdown" && method === "GET") {
        const s = jobs.read(ws, id);
        if (!s.brief) throw new HttpError(409, "no_brief", "There is nothing to export yet.");
        return send(res, 200, briefToMarkdown(s.brief as Brief), { "Content-Type": "text/markdown; charset=utf-8", "Content-Disposition": `attachment; filename="briefcraft-${id.slice(0, 8)}.md"` });
      }
    }
    throw new HttpError(404, "not_found", "Not found.");
  }

  function serveStatic(res: ServerResponse, pathname: string) {
    let rel = decodeURIComponent(pathname);
    if (rel === "/" ) rel = "/index.html";
    if (rel === "/app") { res.writeHead(302, { Location: "/app/", ...SECURITY }); res.end(); return; }
    if (rel === "/app/") rel = "/app/index.html";
    const full = normalize(join(SITE, rel));
    const inside = full === SITE || full.startsWith(SITE + sep);
    const parts = rel.split("/");
    if (!inside || parts.some((p) => p.startsWith(".") || p === "node_modules") || !existsSync(full) || !statSync(full).isFile()) return send(res, 404, "Not found");
    const isApp = rel.startsWith("/app/");
    res.writeHead(200, { "Content-Type": MIME[extname(full)] ?? "application/octet-stream", "Cache-Control": "no-cache", ...SECURITY, ...(isApp ? { "Content-Security-Policy": APP_CSP } : {}) });
    res.end(readFileSync(full));
  }

  const server = createServer(async (req, res) => {
    const t0 = Date.now();
    const url = new URL(req.url ?? "/", "http://localhost");
    try {
      // Reject requests whose Host isn't this machine (guards against DNS rebinding) and cross-site writes.
      const host = (req.headers.host ?? "").toLowerCase();
      if (!new RegExp(`^(localhost|127\\.0\\.0\\.1|\\[::1\\]):${port}$`).test(host)) throw new HttpError(403, "bad_host", "Open Briefcraft at http://localhost.");
      if (req.method !== "GET" && req.method !== "HEAD") {
        const origin = req.headers.origin;
        if (!origin || new URL(origin).host.toLowerCase() !== host) throw new HttpError(403, "bad_origin", "Cross-site requests aren't allowed.");
      }
      if (url.pathname.startsWith("/api/")) await api(req, res, url);
      else if (req.method === "GET" || req.method === "HEAD") serveStatic(res, url.pathname);
      else throw new HttpError(405, "method", "Method not allowed.");
    } catch (e) {
      const he = e instanceof HttpError ? e : new HttpError(500, "internal", "Something went wrong on the server.");
      if (!(e instanceof HttpError)) console.error(`[briefcraft] unexpected error (${(e as Error)?.name ?? "error"})`);
      if (!res.headersSent) send(res, he.status, { error: { code: he.code, message: he.message } });
    } finally {
      console.log(`${req.method} ${url.pathname.replace(/[a-f0-9]{24}/g, ":id")} ${res.statusCode} ${Date.now() - t0}ms`);
    }
  });

  return {
    server, jobs, mode,
    listen: (p = Number(process.env.BRIEFCRAFT_PORT ?? 8787)) => new Promise<number>((ok, bad) => {
      server.once("error", bad);
      server.listen(p, "127.0.0.1", () => { port = (server.address() as { port: number }).port; ok(port); });
    }),
    close: () => new Promise<void>((ok) => server.close(() => ok())),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const app = createApp();
  app.listen().then((port) => {
    console.log(`\nBriefcraft is running.\n  Marketing site:  http://localhost:${port}/\n  App:             http://localhost:${port}/app\n  Provider:        ${app.mode === "mock" ? "offline sample (no AI calls, no key needed)" : "NVIDIA (live generation)"}\n`);
  }).catch((e) => { console.error(e.code === "EADDRINUSE" ? "That port is already in use. Set BRIEFCRAFT_PORT in .env to another number." : `Couldn't start: ${e.message}`); process.exit(1); });
}
