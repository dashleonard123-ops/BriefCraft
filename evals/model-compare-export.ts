/**
 * Offline: freeze the exact inputs of each creative step so any model can be given identical ones later.
 * Nothing here calls a model. It replays preserved or hand-written replies through the current engine and records the prompts
 * the engine builds. Usage: npx tsx evals/model-compare-export.ts
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { generateBriefV2 } from "../src/engine/v2/pipeline.js";
import { replayProvider, type Script } from "../src/engine/v2/replay.js";
import { PRODUCTS, pageFor } from "./fixtures/v2/products.js";
import { CASES, KIN_PAGE } from "./v2-harness.js";

const OUT = "docs/model-comparison/bundles";
mkdirSync(OUT, { recursive: true });
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const BASE = { platform: "TikTok", duration_s: 30, creator_style: "Natural and conversational", objective: "Consideration", market: "AU" };

type Bundle = { arm: string; product: string; source: string; stage: string; temperature: number; messages: { role: string; content: string }[]; facts_sha256: string; prompt_sha256: string; note: string };
const written: string[] = [];

async function capture(arm: string, id: string, source: string, input: any, page: any, script: Script, note: string) {
  const rp = replayProvider(script, { missing: "unavailable" });
  await generateBriefV2(input, rp.provider, () => {}, { fetchPage: async () => page });
  for (const [stage, temp] of [["direct", 0.8], ["write", 0.7]] as const) {
    const s = rp.seen.find((x) => x.stage === stage);
    if (!s) continue;
    const card = (s.prompt.match(/FACTS \(V = [\s\S]*?(?=\n\n)/) ?? [""])[0];
    const b: Bundle = { arm, product: id, source, stage, temperature: temp, messages: [{ role: "system", content: s.system }, { role: "user", content: s.prompt }], facts_sha256: sha(card), prompt_sha256: sha(s.system + s.prompt), note };
    writeFileSync(`${OUT}/${arm}-${id}-${stage}.json`, JSON.stringify(b, null, 1)); written.push(`${arm}-${id}-${stage}`);
  }
}

// Arm 1: the stages as the live evaluation reached them. The READ output is the live model's own, so DIRECT sees the same facts.
for (const id of ["kinkin", "lure", "software", "drill"]) {
  const calls = JSON.parse(readFileSync(`docs/live-test-3/${id}/calls.json`, "utf8")) as { stage: string; reply?: string }[];
  const by = (s: string) => calls.filter((c) => c.stage === s && c.reply).map((c) => c.reply as string);
  const input = JSON.parse(readFileSync(`docs/live-test-3/${id}/input.json`, "utf8")).input;
  const page = id === "kinkin" ? KIN_PAGE : { url: input.url, title: PRODUCTS.find((p) => p.id === id)!.name, text: readFileSync(`docs/live-test-3/${id}/page.txt`, "utf8") };
  await capture("live-facts", id, id === "kinkin" ? "real retailer page (preserved copy)" : "fixture product (fictional)", input, page, { read: by("read"), direct: by("direct"), write: by("write"), edit: by("edit") }, "READ output is the live model's; DIRECT is built from it; WRITE is built from the live model's own recommended concept.");
}
// Arm 2: the oracle concept. The concept card is the hand-written one, so only the WRITE step differs between models.
for (const c of CASES.filter((x) => ["laundry", "lure", "software", "drill", "serum"].includes(x.id))) {
  const fx = c.script();
  await capture("oracle-concept", c.id, c.id === "laundry" ? "real retailer page (preserved copy)" : "fixture product (fictional)", { ...c.input, market: "AU" }, c.page, fx, "READ and DIRECT are hand-written fixtures, so the concept card is the same for every model. This isolates the writing step.");
}
writeFileSync("docs/model-comparison/bundles/INDEX.json", JSON.stringify({ made_by: "evals/model-compare-export.ts", no_model_calls: true, bundles: written }, null, 1));
console.log(written.length, "bundles");
