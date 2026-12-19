import { readdirSync, readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Batch, BindingFile, ExemplarFile, ReviewFile, type Binding, type Entry, type ReviewStatus } from "./schema.js";

export const RESEARCH_DIR = dirname(fileURLToPath(import.meta.url));

export type Grade = "A" | "B" | "C" | "D";
export type Resolved = {
  entry: Entry; batchId: string; binding: Binding; bound: boolean;
  status: ReviewStatus; reviewer?: string;
  /** Weakest and strongest asset grade among the sources the entry cites, and whether any cited file match is unresolved. */
  evidence: { best: Grade; worst: Grade; unresolved: boolean; sources: string[] };
};
export type Registry = {
  entries: Resolved[]; byId: Map<string, Resolved>; batches: { batchId: string; file: string; sha256: string; entries: number; sources: number }[];
  exemplars: Map<string, { id: string; product: string; script: string; lineage: string[] }>;
  errors: string[]; warnings: string[];
};

const DEFAULT_BINDING = (id: string): Binding => ({ id, structureFamily: "explain", role: "technique", motivations: [], kinds: ["physical", "software", "service"], anyOf: [], allOf: [], rules: [], blockedBy: [], blockedWhen: [], needsAudienceText: false, ctaPolicy: "none", guardrails: [], rationale: "default binding (none written yet)" });
const order: Grade[] = ["A", "B", "C", "D"];
const json = (file: string) => JSON.parse(readFileSync(file, "utf8")) as unknown;
const files = (dir: string) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).sort() : []);

/**
 * Load every batch in batches/, then layer bindings, reviews and exemplars on top. Never throws for a content problem:
 * problems are returned so a check can list them all at once. A batch with errors contributes nothing.
 */
export function loadRegistry(dir: string = RESEARCH_DIR): Registry {
  const errors: string[] = [], warnings: string[] = [];
  const entries: Resolved[] = []; const byId = new Map<string, Resolved>();
  const batches: Registry["batches"] = [];
  const exemplars: Registry["exemplars"] = new Map();
  const bindings = new Map<string, Binding>();
  const reviews = new Map<string, { status: ReviewStatus; reviewer?: string }>();
  const seenBatch = new Set<string>();

  for (const f of files(join(dir, "bindings"))) {
    const p = BindingFile.safeParse(json(join(dir, "bindings", f)));
    if (!p.success) { errors.push(`bindings/${f}: ${p.error.issues.slice(0, 3).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`); continue; }
    for (const b of p.data.bindings) { if (bindings.has(b.id)) errors.push(`bindings/${f}: binding for ${b.id} is defined twice`); bindings.set(b.id, b); }
  }
  if (existsSync(join(dir, "reviews.json"))) {
    const p = ReviewFile.safeParse(json(join(dir, "reviews.json")));
    if (!p.success) errors.push(`reviews.json: ${p.error.issues.slice(0, 3).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
    else for (const r of p.data.reviews) reviews.set(r.id, { status: r.status, reviewer: r.reviewer });
  }
  for (const f of files(join(dir, "exemplars"))) {
    const p = ExemplarFile.safeParse(json(join(dir, "exemplars", f)));
    if (!p.success) { errors.push(`exemplars/${f}: ${p.error.issues.slice(0, 3).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`); continue; }
    for (const x of p.data.exemplars) { if (exemplars.has(x.id)) errors.push(`exemplars/${f}: ${x.id} is defined twice`); exemplars.set(x.id, { id: x.id, product: x.product, script: x.script, lineage: x.lineage }); }
  }

  for (const f of files(join(dir, "batches"))) {
    const path = join(dir, "batches", f); const raw = readFileSync(path, "utf8");
    let parsed: unknown; try { parsed = JSON.parse(raw); } catch (e) { errors.push(`batches/${f}: not valid JSON (${(e as Error).message})`); continue; }
    const p = Batch.safeParse(parsed);
    if (!p.success) { errors.push(`batches/${f}: ${p.error.issues.slice(0, 4).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`); continue; }
    const b = p.data;
    if (seenBatch.has(b.batchId)) { errors.push(`batches/${f}: batchId ${b.batchId} already loaded from another file`); continue; }
    if (!f.startsWith(b.batchId)) warnings.push(`batches/${f}: file name does not start with its batchId ${b.batchId}`);
    seenBatch.add(b.batchId);
    const localErrors: string[] = [];
    const srcById = new Map<string, (typeof b.sources)[number]>();
    for (const s of b.sources) { if (srcById.has(s.id)) localErrors.push(`${b.batchId}: source ${s.id} is listed twice`); srcById.set(s.id, s); }
    const ids = new Set<string>();
    for (const e of b.entries) {
      if (ids.has(e.id) || byId.has(e.id)) localErrors.push(`${b.batchId}: entry id ${e.id} is already used`);
      ids.add(e.id);
      for (const r of e.sourceReferences) if (!srcById.has(r.sourceId)) localErrors.push(`${e.id}: cites source ${r.sourceId}, which is not in ${b.batchId}`);
    }
    if (localErrors.length) { errors.push(...localErrors); continue; }
    batches.push({ batchId: b.batchId, file: `batches/${f}`, sha256: createHash("sha256").update(raw).digest("hex"), entries: b.entries.length, sources: b.sources.length });
    for (const e of b.entries) {
      const cited = e.sourceReferences.map((r) => srcById.get(r.sourceId)!);
      const grades = cited.map((s) => s.assetGrade).sort((x, y) => order.indexOf(x) - order.indexOf(y));
      const binding = bindings.get(e.id);
      const rev = reviews.get(e.id);
      const r: Resolved = {
        entry: e, batchId: b.batchId, binding: binding ?? DEFAULT_BINDING(e.id), bound: !!binding,
        status: rev?.status ?? e.reviewStatus, reviewer: rev?.reviewer,
        evidence: { best: grades[0], worst: grades[grades.length - 1], unresolved: cited.some((s) => s.servedEditMatchUnresolved), sources: [...new Set(cited.map((s) => s.id))] },
      };
      if (!binding) warnings.push(`${e.id}: no binding yet, so it can only be offered with default (unconstrained) rules`);
      for (const c of e.exampleConceptIds) if (exemplars.size && !exemplars.has(c)) warnings.push(`${e.id}: example concept ${c} has no exemplar file`);
      entries.push(r); byId.set(e.id, r);
    }
  }
  for (const id of bindings.keys()) if (!byId.has(id)) errors.push(`bindings: ${id} does not match any loaded entry`);
  for (const id of reviews.keys()) if (!byId.has(id)) errors.push(`reviews.json: ${id} does not match any loaded entry`);
  return { entries, byId, batches, exemplars, errors, warnings };
}

let cached: Registry | undefined;
/** The shared registry for the running process. Loaded once; a failure to load leaves the engine without research, never broken. */
export function registry(): Registry { return (cached ??= loadRegistry()); }
export function resetRegistryForTests() { cached = undefined; }
