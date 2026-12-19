import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { generateBrief, isComplete } from "../engine/pipeline.js";
import { generateBriefV2 } from "../engine/v2/pipeline.js";
import { researchFromEnv } from "../engine/research/retrieve.js";
import { intelligenceFromEnv } from "../engine/intelligence/select.js";
import { ProviderError, type Provider } from "../engine/llm.js";
import type { Brief, BriefInput } from "../engine/schema.js";

export type JobStatus = "running" | "complete" | "partial" | "failed";
export type Job = {
  id: string; status: JobStatus; created_at: string; updated_at: string; finished_at?: string;
  provider: string; model: string;
  input: BriefInput;
  progress: { label: string; at: string }[];
  error?: { code: string; message: string };
};
type Stored = { job: Job; brief?: Brief; original?: Brief };

export class HttpError extends Error { constructor(public status: number, public code: string, message: string) { super(message); } }

export const ID = /^[a-f0-9]{24}$/;
export const WS = /^[a-f0-9]{32}$/;
export const newId = (n = 12) => randomBytes(n).toString("hex");

/** Plain-language messages for provider problems. Raw provider text, which could quote a request, never reaches the browser. */
export function friendly(e: unknown): { code: string; message: string } {
  if (e instanceof ProviderError) {
    const map: Record<string, string> = {
      auth: "The AI provider rejected the server's credentials. Check the key in your .env file, then try again.",
      rate_limit: "The AI provider is rate-limiting requests. Wait a minute and try again.",
      overloaded: "The AI provider is busy right now. Try again in a few minutes.",
      timeout: "The AI provider took too long to answer. Try again, or try a shorter video.",
      bad_model: "The configured AI model isn't available. Check BRIEFCRAFT_MODEL in your .env file.",
      empty: "The AI provider returned an empty answer. Try again.",
      truncated: "The AI provider's answer was cut off. Try again.",
    };
    return { code: e.kind, message: map[e.kind] ?? "The AI provider returned an error. Try again." };
  }
  const msg = e instanceof Error ? e.message : "";
  if (/URL|link|address|website|private|internal/i.test(msg) && msg.length < 200) return { code: "input", message: msg };
  return { code: "internal", message: "Something went wrong while generating the brief. Nothing was charged and your input is saved. Try again." };
}

/** Remove anything that looks like a credential from text that may reach the browser or disk. */
export function redact<T>(value: T): T {
  const key = process.env.NVIDIA_API_KEY;
  const scrub = (t: string) => {
    let out = t.replace(/nvapi-[A-Za-z0-9_-]+/g, "[redacted]").replace(/Bearer\s+[A-Za-z0-9._~+/=-]{8,}/g, "Bearer [redacted]");
    if (key && key.length >= 8) out = out.split(key).join("[redacted]");
    return out;
  };
  const walk = (v: unknown): unknown => typeof v === "string" ? scrub(v) : Array.isArray(v) ? v.map(walk) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v;
  return walk(value) as T;
}

export class Jobs {
  private active = new Map<string, { id: string; hash: string }>(); // one running job per workspace
  private recent = new Map<string, number[]>();
  constructor(private dir: string, private makeProvider: () => Provider, private opts: { maxActive?: number; perHour?: number; engine?: "v1" | "v2" } = {}) {
    mkdirSync(dir, { recursive: true });
  }

  private wsDir(ws: string) {
    if (!WS.test(ws)) throw new HttpError(400, "bad_workspace", "Invalid workspace.");
    const d = join(this.dir, ws);
    mkdirSync(d, { recursive: true });
    return d;
  }
  private file(ws: string, id: string) {
    if (!ID.test(id)) throw new HttpError(404, "not_found", "Brief not found.");
    return join(this.wsDir(ws), `${id}.json`);
  }
  private write(ws: string, id: string, s: Stored) {
    const f = this.file(ws, id), tmp = `${f}.${process.pid}.tmp`;
    writeFileSync(tmp, JSON.stringify(redact(s)));
    renameSync(tmp, f);
  }
  read(ws: string, id: string): Stored {
    const f = this.file(ws, id);
    if (!existsSync(f)) throw new HttpError(404, "not_found", "Brief not found.");
    return JSON.parse(readFileSync(f, "utf8")) as Stored;
  }

  /** Mark any brief left "running" by a previous server process as interrupted. */
  recover() {
    for (const ws of existsSync(this.dir) ? readdirSync(this.dir) : []) {
      if (!WS.test(ws)) continue;
      for (const f of readdirSync(join(this.dir, ws)).filter((x) => x.endsWith(".json"))) {
        const id = f.slice(0, -5);
        try {
          const s = this.read(ws, id);
          if (s.job.status === "running") {
            s.job.status = "failed"; s.job.error = { code: "interrupted", message: "The server restarted while this brief was generating. Start it again." };
            this.write(ws, id, s);
          }
        } catch { /* a corrupt file is left alone */ }
      }
    }
  }

  start(ws: string, input: BriefInput): { job: Job; reused: boolean } {
    const hash = createHash("sha256").update(JSON.stringify(input)).digest("hex");
    const running = this.active.get(ws);
    if (running) {
      if (running.hash === hash) return { job: this.read(ws, running.id).job, reused: true };
      throw new HttpError(409, "already_running", "A brief is already generating in this workspace. Wait for it to finish.");
    }
    if (this.active.size >= (this.opts.maxActive ?? 2)) throw new HttpError(429, "busy", "The server is busy with other briefs. Try again in a moment.");
    const now = Date.now(), hour = (this.recent.get(ws) ?? []).filter((t) => now - t < 3_600_000);
    if (hour.length >= (this.opts.perHour ?? 20)) throw new HttpError(429, "limit", "That's the hourly limit for this workspace. Try again later.");
    const dir = this.wsDir(ws);
    if (readdirSync(dir).filter((x) => x.endsWith(".json")).length >= 50) throw new HttpError(409, "full", "This workspace holds 50 briefs. Delete some to make room.");
    hour.push(now); this.recent.set(ws, hour);

    const provider = this.makeProvider();
    const id = newId();
    const job: Job = { id, status: "running", created_at: new Date().toISOString(), updated_at: new Date().toISOString(), provider: provider.name, model: provider.model, input, progress: [] };
    this.write(ws, id, { job });
    this.active.set(ws, { id, hash });
    void this.run(ws, id, provider, input);
    return { job, reused: false };
  }

  private async run(ws: string, id: string, provider: Provider, input: BriefInput) {
    const state = this.read(ws, id);
    const push = (label: string) => { state.job.progress.push({ label, at: new Date().toISOString() }); state.job.updated_at = new Date().toISOString(); this.write(ws, id, state); };
    let lastProviderError: unknown;
    const recorded: Provider = { name: provider.name, model: provider.model, chat: async (m, o) => { try { return await provider.chat(m, o); } catch (e) { lastProviderError = e; throw e; } } };
    try {
      const brief = this.opts.engine === "v2" ? await generateBriefV2(input, recorded, push, { research: researchFromEnv(), direction: process.env.BRIEFCRAFT_DIRECTION === "on", voice: process.env.BRIEFCRAFT_VOICE === "on", editor: process.env.BRIEFCRAFT_EDITOR === "on", intelligence: intelligenceFromEnv() }) : await generateBrief(input, recorded, push);
      if (!brief.meta.stages.research?.ok) {
        // Nothing usable came back, so this is a failure rather than a partial draft.
        state.job.status = "failed"; state.job.error = friendly(lastProviderError ?? new Error("Generation failed."));
      } else {
        state.brief = brief; state.original = structuredClone(brief);
        state.job.status = isComplete(brief) ? "complete" : "partial";
        if (state.job.status === "partial") state.job.error = { code: "partial", message: lastProviderError ? friendly(lastProviderError).message : "Generation stopped before every section finished. The completed sections are kept below." };
      }
    } catch (e) {
      state.job.status = "failed"; state.job.error = friendly(e);
      console.error(`[briefcraft] generation failed (${e instanceof ProviderError ? e.kind : (e as Error)?.name ?? "error"})`);
    } finally {
      state.job.finished_at = state.job.updated_at = new Date().toISOString();
      this.write(ws, id, state);
      this.active.delete(ws);
    }
  }

  list(ws: string) {
    const dir = this.wsDir(ws);
    return readdirSync(dir).filter((f) => f.endsWith(".json")).flatMap((f) => {
      try {
        const s = this.read(ws, f.slice(0, -5));
        return [{ id: s.job.id, status: s.job.status, created_at: s.job.created_at, provider: s.job.provider,
          name: s.brief?.product?.name ?? s.job.input.product_name ?? "Untitled product", platform: s.job.input.platform, seconds: s.job.input.duration_s,
          creator_ready: s.brief?.meta.creator_ready ?? null }];
      } catch { return []; }
    }).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  save(ws: string, id: string, brief: Brief) {
    const s = this.read(ws, id);
    s.brief = brief; s.job.updated_at = new Date().toISOString();
    this.write(ws, id, s);
    return s;
  }
  reset(ws: string, id: string) {
    const s = this.read(ws, id);
    if (!s.original) throw new HttpError(409, "no_original", "There is no generated version to go back to.");
    s.brief = structuredClone(s.original); this.write(ws, id, s);
    return s;
  }
  remove(ws: string, id: string) {
    const s = this.read(ws, id);
    if (s.job.status === "running") throw new HttpError(409, "running", "Wait for this brief to finish before deleting it.");
    unlinkSync(this.file(ws, id));
  }
  isRunning(ws: string) { return this.active.has(ws); }
}
