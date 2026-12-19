import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadRegistry, RESEARCH_DIR } from "./registry.js";
import { WorkedExampleFile } from "./schema.js";

/**
 * Importing a file of worked teaching examples without touching retrieval code.
 * The file is validated by the same registry that loads the library, inside a throwaway copy of it, so a bad file can never reach the
 * real library. The report says what the file would change; nothing is installed unless asked.
 */
export const BATCH_003_PLAN: Record<string, number> = { beginner_first_attempt: 5, break_up_specifications: 5, sensory_description: 5, service_demonstration: 5, minimal_information: 10, offer_and_pricing: 5, sound_demonstration: 5, variation_choice: 5, clothing_fit_sizing: 5 };
/** The six entries that have no worked example today. Batch 003 is expected to give each at least one. */
export const ENTRIES_NEEDING_EXAMPLES = ["BC-CW-006", "BC-CV-003", "BC-CV-004", "BC-AF-004", "BC-AF-005", "BC-CW-007"];
export type ImportReport = {
  ok: boolean; batchId?: string; examples: number; errors: string[]; warnings: string[];
  byTag: Record<string, number>; byPrinciple: Record<string, number>; byTechnique: Record<string, number>; byKind: Record<string, number>;
  entriesStillWithoutExample: string[]; planProblems: string[]; alreadyInstalled: boolean;
};
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);

export function checkExampleFile(file: string, opts: { expectBatch003?: boolean; researchDir?: string } = {}): ImportReport {
  const base = opts.researchDir ?? RESEARCH_DIR;
  const rep: ImportReport = { ok: false, examples: 0, errors: [], warnings: [], byTag: {}, byPrinciple: {}, byTechnique: {}, byKind: {}, entriesStillWithoutExample: [], planProblems: [], alreadyInstalled: false };
  let raw: unknown; try { raw = JSON.parse(readFileSync(file, "utf8")); } catch (e) { rep.errors.push(`${file}: not valid JSON (${(e as Error).message})`); return rep; }
  const parsed = WorkedExampleFile.safeParse(raw);
  if (!parsed.success) { for (const i of parsed.error.issues.slice(0, 40)) rep.errors.push(`${i.path.join(".")}: ${i.message}`); return rep; }
  const f = parsed.data; rep.batchId = f.batchId; rep.examples = f.examples.length;
  for (const [i, x] of f.examples.entries()) if (!x.retrieval) rep.errors.push(`examples.${i} (${x.id}): has no "retrieval" block. Every new example must declare its technique ids, universal technique, challenge tags and product signals; retrieval never guesses.`);
  if (rep.errors.length) return rep;
  const dir = mkdtempSync(join(tmpdir(), "import-check-"));
  try {
    cpSync(base, dir, { recursive: true, filter: (s) => !/\.ts$/.test(s) });
    const dest = join(dir, "teaching", `${f.batchId}.json`);
    if (existsSync(dest)) { rep.alreadyInstalled = true; rep.warnings.push(`${f.batchId} is already installed; this check replaced it in a throwaway copy`); }
    writeFileSync(dest, JSON.stringify(raw));
    const reg = loadRegistry(dir);
    const mine = new Set(f.examples.map((e) => e.id));
    rep.errors.push(...reg.errors.filter((e) => /^(teaching|links|vocab)/.test(e) || [...mine].some((id) => e.includes(id))));
    rep.warnings.push(...reg.warnings.filter((w) => [...mine].some((id) => w.includes(id))));
    // voice benchmarks and teaching lines live outside the research folder; the same six-word rule applies to them
    const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
    const gr = (s: string) => { const w = norm(s), o = new Set<string>(); for (let i = 0; i + 6 <= w.length; i++) o.add(w.slice(i, i + 6).join(" ")); return o; };
    const external: { from: string; g: Set<string> }[] = [];
    for (const p of ["src/engine/voice/teaching.json", "src/engine/voice/benchmarks.json"]) if (existsSync(p)) external.push({ from: p, g: gr(strings(JSON.parse(readFileSync(p, "utf8"))).join(" ")) });
    if (existsSync("src/engine/voice/benchmarks.json")) for (const b of JSON.parse(readFileSync("src/engine/voice/benchmarks.json", "utf8")).benchmarks ?? []) if (b.file && existsSync(b.file)) external.push({ from: b.file, g: gr(strings(JSON.parse(readFileSync(b.file, "utf8"))).join(" ")) });
    for (const x of f.examples) { const mineG = gr(`${x.weakScript} ${x.improvedScript}`); for (const c of external) { const hit = [...mineG].find((g) => c.g.has(g)); if (hit) rep.errors.push(`teaching: ${x.id} shares the six-word run "${hit}" with ${c.from}; worked examples must be original`); } }
    for (const x of f.examples) { const r = x.retrieval!; for (const t of r.challengeTags) rep.byTag[t] = (rep.byTag[t] ?? 0) + 1; rep.byPrinciple[r.principleId] = (rep.byPrinciple[r.principleId] ?? 0) + 1; for (const t of r.techniqueIds) rep.byTechnique[t] = (rep.byTechnique[t] ?? 0) + 1; for (const k of r.kinds) rep.byKind[k] = (rep.byKind[k] ?? 0) + 1; }
    const covered = new Set<string>(); for (const w of reg.worked.values()) for (const e of w.link?.entryIds ?? []) covered.add(e);
    rep.entriesStillWithoutExample = ENTRIES_NEEDING_EXAMPLES.filter((e) => !covered.has(e));
    if (opts.expectBatch003) {
      if (f.batchId !== "BC-BATCH-003") rep.planProblems.push(`batchId is ${f.batchId}, expected BC-BATCH-003`);
      const want = new Set(Array.from({ length: 50 }, (_, i) => `BC-TE-${String(21 + i).padStart(3, "0")}`));
      for (const id of want) if (!mine.has(id)) rep.planProblems.push(`${id} is missing`);
      for (const id of mine) if (!want.has(id)) rep.planProblems.push(`${id} is outside BC-TE-021..070`);
      for (const [tag, n] of Object.entries(BATCH_003_PLAN)) { const got = f.examples.filter((x) => x.retrieval!.challengeTags[0] === tag).length; if (got !== n) rep.planProblems.push(`${tag}: ${got} examples have it as their first challenge tag, the plan is ${n}`); }
      for (const e of ENTRIES_NEEDING_EXAMPLES.filter((x) => x !== "BC-AF-004")) if (!f.examples.some((x) => x.retrieval!.techniqueIds.includes(e))) rep.planProblems.push(`${e} still has no worked example`);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
  rep.ok = rep.errors.length === 0 && rep.planProblems.length === 0;
  return rep;
}
export function install(file: string, researchDir: string = RESEARCH_DIR): string {
  const f = JSON.parse(readFileSync(file, "utf8")) as { batchId: string }; const dest = join(researchDir, "teaching", `${f.batchId}.json`);
  if (existsSync(dest)) throw new Error(`${dest} already exists; a delivered batch is never overwritten. Send corrections as a new batch.`);
  writeFileSync(dest, readFileSync(file)); return dest;
}
void readdirSync;
