import { readdirSync, readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import type { ChallengeTag, ExampleLink, HookPayoffRule, HookPayoffScenario, WorkedExample } from "./schema.js";
import { ChallengeTagFile, BenchmarkFile, Batch, BindingFile, ExampleLinkFile, ExemplarFile, HookPayoffFile, ReviewFile, TeachingFile, WorkedExampleFile, type Binding, type Entry, type ReviewStatus } from "./schema.js";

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
  worked: Map<string, { example: WorkedExample; batchId: string; link?: ExampleLink }>;
  hookPayoff: { rules: Map<string, HookPayoffRule>; scenarios: Map<string, HookPayoffScenario>; status: Map<string, string> };
  teaching: Map<string, { id: string; batchId: string; entryIds: string[]; weak: string; improved: string }>; benchmarks: Map<string, { id: string; batchId: string; lines: string[] }>;
  /** Controlled vocabulary of creative-challenge tags (vocab/), and the names a worked example must never contain. */
  vocab: Map<string, ChallengeTag>; forbiddenNames: string[];
  errors: string[]; warnings: string[];
};

const DEFAULT_BINDING = (id: string): Binding => ({ id, structureFamily: "explain", role: "technique", motivations: [], kinds: ["physical", "software", "service"], anyOf: [], allOf: [], rules: [], blockedBy: [], blockedWhen: [], needsAudienceText: false, ctaPolicy: "none", guardrails: [], needs: [], lessonOverlap: [], stages: ["direct", "write"], rationale: "default binding (none written yet)" });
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
  const worked: Registry["worked"] = new Map(); const links = new Map<string, ExampleLink>();
  const hookPayoff: Registry["hookPayoff"] = { rules: new Map(), scenarios: new Map(), status: new Map() };
  const teaching: Registry["teaching"] = new Map(); const benchmarks: Registry["benchmarks"] = new Map();
  const categories = existsSync(join(dir, "categories.json")) ? new Set((json(join(dir, "categories.json")) as { categories: { name: string }[] }).categories.map((c) => c.name)) : undefined;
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
    for (const s of b.sources) {
      if (srcById.has(s.id)) localErrors.push(`${b.batchId}: source ${s.id} is listed twice`);
      srcById.set(s.id, s);
      // A source must be a real, dated locator. Placeholder hosts are how a made-up source would look, so they are refused.
      let host = ""; try { const u = new URL(s.url); host = u.protocol.startsWith("http") ? u.hostname : ""; } catch { /* handled below */ }
      if (!host || /(^|\.)(example|test|invalid|localhost)(\.|$)/i.test(host) || /placeholder|lorem|todo|tbd/i.test(`${s.url} ${s.title}`)) localErrors.push(`${b.batchId}: source ${s.id} has no real locator (${s.url})`);
      if (!s.accessedOn && !b.accessedOn) localErrors.push(`${b.batchId}: source ${s.id} has no accessedOn date`);
    }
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
  // The controlled vocabulary of creative-challenge tags.
  const vocab: Registry["vocab"] = new Map(); let forbiddenNames: string[] = [];
  for (const f of files(join(dir, "vocab"))) {
    const p = ChallengeTagFile.safeParse(json(join(dir, "vocab", f)));
    if (!p.success) { errors.push(`vocab/${f}: ${p.error.issues.slice(0, 3).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`); continue; }
    for (const t of p.data.tags) { if (vocab.has(t.id)) errors.push(`vocab/${f}: tag ${t.id} is defined twice`); vocab.set(t.id, t); }
    forbiddenNames = [...new Set([...forbiddenNames, ...p.data.forbiddenNames])];
  }
  // Teaching examples and benchmarks, checked against the loaded entries.
  for (const f of files(join(dir, "links"))) {
    const p = ExampleLinkFile.safeParse(json(join(dir, "links", f)));
    if (!p.success) { errors.push(`links/${f}: ${p.error.issues.slice(0, 3).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`); continue; }
    for (const l of p.data.links) {
      const old = links.get(l.id);
      // A researcher-declared binding replaces an engineering-inferred one for the same example; nothing else may be linked twice.
      if (old && old.techniqueSource === "researcher_declared" && l.techniqueSource === "engineering_inferred") continue; // the declared binding wins whichever file loads first
      if (old && !(l.techniqueSource === "researcher_declared" && old.techniqueSource === "engineering_inferred")) { errors.push(`links/${f}: ${l.id} is linked twice`); continue; }
      links.set(l.id, l);
    }
  }
  for (const f of files(join(dir, "hookpayoff"))) {
    const p = HookPayoffFile.safeParse(json(join(dir, "hookpayoff", f)));
    if (!p.success) { errors.push(`hookpayoff/${f}: ${p.error.issues.slice(0, 3).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`); continue; }
    for (const r of p.data.rules) { if (hookPayoff.rules.has(r.id)) errors.push(`hookpayoff/${f}: rule ${r.id} is defined twice`); hookPayoff.rules.set(r.id, r); hookPayoff.status.set(r.id, p.data.reviewStatus); }
    for (const s of p.data.originalScenarios) { if (hookPayoff.scenarios.has(s.id)) errors.push(`hookpayoff/${f}: scenario ${s.id} is defined twice`); hookPayoff.scenarios.set(s.id, s); }
  }
  for (const f of files(join(dir, "teaching"))) {
    const rawT = json(join(dir, "teaching", f)) as { examples?: { weakScript?: unknown }[] };
    if (rawT.examples?.[0] && "weakScript" in rawT.examples[0]) {
      // the researcher's worked-example shape
      const w = WorkedExampleFile.safeParse(rawT);
      if (!w.success) { errors.push(`teaching/${f}: ${w.error.issues.slice(0, 3).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`); continue; }
      for (const x of w.data.examples) { if (worked.has(x.id)) { errors.push(`teaching/${f}: ${x.id} is defined twice`); continue; } worked.set(x.id, { example: x, batchId: w.data.batchId }); }
      continue;
    }
    const p = TeachingFile.safeParse(rawT);
    if (!p.success) { errors.push(`teaching/${f}: ${p.error.issues.slice(0, 3).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`); continue; }
    for (const x of p.data.examples) {
      if (teaching.has(x.id)) { errors.push(`teaching/${f}: ${x.id} is defined twice`); continue; }
      for (const id of x.entryIds) if (!byId.has(id)) errors.push(`teaching/${f}: ${x.id} refers to ${id}, which is not a loaded entry`);
      if (x.origin === "model_generated_excerpt" && !x.source) errors.push(`teaching/${f}: ${x.id} is a model excerpt and must name its preserved source file`);
      teaching.set(x.id, { id: x.id, batchId: p.data.batchId, entryIds: x.entryIds, weak: x.weak, improved: x.improved });
    }
  }
  for (const f of files(join(dir, "benchmarks"))) {
    const raw = json(join(dir, "benchmarks", f)) as { neverShownToModels?: unknown };
    if (raw.neverShownToModels !== true) { errors.push(`benchmarks/${f}: "neverShownToModels" must be true; benchmarks are for evaluation only`); continue; }
    const p = BenchmarkFile.safeParse(raw);
    if (!p.success) { errors.push(`benchmarks/${f}: ${p.error.issues.slice(0, 3).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`); continue; }
    for (const x of p.data.benchmarks) { if (benchmarks.has(x.id)) { errors.push(`benchmarks/${f}: ${x.id} is defined twice`); continue; } benchmarks.set(x.id, { id: x.id, batchId: p.data.batchId, lines: x.lines }); }
  }
  for (const [id, l] of links) { const w = worked.get(id); if (!w) errors.push(`links: ${id} is not a loaded worked example`); else if (w.example.retrieval) errors.push(`links: ${id} declares its own retrieval block and must not also be linked in links/`); else { w.link = l; for (const e of l.entryIds) if (!byId.has(e)) errors.push(`links: ${id} refers to ${e}, which is not a loaded entry`); for (const t of l.challengeTags) if (!vocab.has(t)) errors.push(`links: ${id} uses the challenge tag "${t}", which is not in vocab/`); } }
  // Examples that carry their own explicit retrieval declaration (Batch 003 onwards): validate every claim, then derive the link. Nothing is inferred.
  const normW = (s: string) => s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const grams = (s: string, n = 6) => { const w = normW(s); const o = new Set<string>(); for (let i = 0; i + n <= w.length; i++) o.add(w.slice(i, i + n).join(" ")); return o; };
  const corpus: { from: string; g: Set<string> }[] = [];
  for (const r of entries) corpus.push({ from: r.entry.id, g: grams([r.entry.originalExample, r.entry.badExample, r.entry.improvedExample, ...r.entry.crossIndustryExamples.map((x) => x.example)].join(" ")) });
  for (const x of exemplars.values()) corpus.push({ from: x.id, g: grams(x.script) });
  for (const x of benchmarks.values()) corpus.push({ from: x.id, g: grams(x.lines.join(" ")) });
  for (const w of worked.values()) corpus.push({ from: w.example.id, g: grams(`${w.example.weakScript} ${w.example.improvedScript}`) });
  for (const w of worked.values()) {
    const x = w.example, r = x.retrieval; if (!r) continue; const E = (m: string) => errors.push(`teaching: ${x.id} ${m}`);
    if (x.reviewStatus !== "draft_pending_human_review") E(`has reviewStatus "${x.reviewStatus}"; an imported example is always draft_pending_human_review`);
    if (!/^BC-BATCH-\d{3}$/.test(w.batchId)) E(`is in a file whose batchId "${w.batchId}" is not BC-BATCH-NNN`);
    if (w.batchId === "BC-BATCH-003" && !(Number(x.id.slice(6)) >= 21 && Number(x.id.slice(6)) <= 70)) E("is in Batch 003, whose ids are BC-TE-021 to BC-TE-070");
    for (const t of r.techniqueIds) if (!byId.has(t)) E(`names technique ${t}, which is not a loaded entry`);
    for (const t of r.challengeTags) if (!vocab.has(t)) E(`uses the challenge tag "${t}", which is not in vocab/challenge-tags.json`);
    if (!r.productSignals.some((s) => !["visual", "observable_result", "rich_facts", "price", "steps", "instruction"].includes(s))) E("declares only generic product signals; at least one specific signal is required (see RETRIEVAL_SPEC.md)");
    const taught = r.techniqueIds.map((t) => byId.get(t)).filter((t): t is Resolved => !!t);
    if (taught.length && !taught.some((t) => t.binding.kinds.some((k) => r.kinds.includes(k)))) E(`transfers to ${r.kinds.join("/")} products but none of its techniques is bound for them`);
    for (const t of taught) for (const n of t.binding.needs) if (!r.needs.includes(n)) E(`teaches ${t.entry.id}, which needs a customer-supplied ${n}; the example must declare needs: ["${n}"]`);
    if (x.weakScript.trim() === x.improvedScript.trim() || x.improvedScript.trim().split(/\s+/).length < 6 || x.weakScript.trim().split(/\s+/).length < 3) E("needs a weak script of at least 3 words and a different improved script of at least 6 words");
    const text = [x.product, x.weakScript, x.improvedScript, ...x.productFacts, ...x.explanationOfImprovements, x.creativeChallenge].join(" ").toLowerCase();
    for (const n of forbiddenNames) if (new RegExp(`\\b${n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text)) E(`names "${n}"; a worked example uses a fictional product and never a real brand`);
    if (!r.ownWords.some((o) => text.includes(o.toLowerCase()))) E("lists ownWords, but none of them appears in the example, so they cannot be what makes it distinctive");
    const mine = grams(`${x.weakScript} ${x.improvedScript}`);
    for (const c of corpus) if (c.from !== x.id) { const hit = [...mine].find((g) => c.g.has(g)); if (hit) E(`shares the six-word run "${hit}" with ${c.from}; worked examples must be original`); }
    const risk = [...new Set([...r.notFor, ...taught.flatMap((t) => t.binding.blockedWhen)])] as ExampleLink["notFor"];
    for (const t of taught) for (const b of t.binding.blockedWhen) if (!r.notFor.includes(b)) warnings.push(`${x.id}: ${t.entry.id} is blocked for ${b} products, so this example is too; add "${b}" to notFor (it is enforced either way)`);
    w.link = { id: x.id, pattern: r.pattern, entryIds: r.techniqueIds, shapes: [], motivations: r.motivations, signals: r.productSignals, ownWords: r.ownWords, techniqueSource: "researcher_declared", challengeTags: r.challengeTags, principleId: r.principleId, kinds: r.kinds, notFor: risk, needs: r.needs, rationale: "Declared by the researcher in the example's own retrieval block." };
  }
  for (const w of worked.values()) if (!w.link) warnings.push(`${w.example.id}: no link yet, so it cannot be selected`);
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  const teachingText = [...teaching.values()].map((t) => norm(`${t.weak} ${t.improved}`)).join(" | ");
  for (const b of benchmarks.values()) for (const line of b.lines) if (norm(line).split(" ").length >= 5 && teachingText.includes(norm(line))) errors.push(`benchmark ${b.id} line "${line.slice(0, 50)}" also appears in a teaching example; teaching and benchmarks must not share text`);
  for (const id of bindings.keys()) if (!byId.has(id)) errors.push(`bindings: ${id} does not match any loaded entry`);
  for (const id of reviews.keys()) if (!byId.has(id)) errors.push(`reviews.json: ${id} does not match any loaded entry`);
  if (categories) for (const r of entries) if (!categories.has(r.entry.libraryCategory)) warnings.push(`${r.entry.id}: category "${r.entry.libraryCategory}" is not in categories.json, so no stage is mapped to it`);
  return { entries, byId, batches, exemplars, worked, hookPayoff, teaching, benchmarks, vocab, forbiddenNames, errors, warnings };
}

let cached: Registry | undefined;
/** The shared registry for the running process. Loaded once; a failure to load leaves the engine without research, never broken. */
export function registry(): Registry { return (cached ??= loadRegistry()); }
export function resetRegistryForTests() { cached = undefined; }
