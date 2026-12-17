/** Offline. Freezes the three prompt kinds used by the 15-call pilot. No model calls. Usage: npx tsx evals/model-pilot-prep.ts */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { generateBriefV2 } from "../src/engine/v2/pipeline.js";
import { replayProvider } from "../src/engine/v2/replay.js";
import { CASES, KIN_PAGE } from "./v2-harness.js";

const OUT = "docs/model-pilot/prompts";
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const bundle = (n: string) => JSON.parse(readFileSync(`docs/model-comparison/bundles/${n}.json`, "utf8"));

// 1+2: WRITE from the hand-written concept, and DIRECT from the hand-written READ: the frozen bundles as exported.
for (const [name, src, temp] of [["direct", "oracle-concept-laundry-direct", 0.8], ["write-oracle", "oracle-concept-laundry-write", 0.7]] as const) {
  const b = bundle(src);
  writeFileSync(`${OUT}/${name}.json`, JSON.stringify({ stage: name, temperature: temp, messages: b.messages, source_bundle: src, prompt_sha256: sha(b.messages.map((m: any) => m.content).join("\n")) }, null, 1));
}

// 5: CRITIC on the preserved live Kin Kin script, built by the current engine from the preserved live replies.
const calls = JSON.parse(readFileSync("docs/live-test-3/kinkin/calls.json", "utf8")) as { stage: string; reply?: string }[];
const by = (s: string) => calls.filter((c) => c.stage === s && c.reply).map((c) => c.reply as string);
const input = JSON.parse(readFileSync("docs/live-test-3/kinkin/input.json", "utf8")).input;
const rp = replayProvider({ read: by("read"), direct: by("direct"), write: by("write"), edit: by("edit") }, { missing: "unavailable" });
await generateBriefV2(input, rp.provider, () => {}, { fetchPage: async () => KIN_PAGE });
const e = rp.seen.find((x) => x.stage === "edit")!;
writeFileSync(`${OUT}/critic.json`, JSON.stringify({ stage: "critic", temperature: 0.2, messages: [{ role: "system", content: e.system }, { role: "user", content: e.prompt }], source: "docs/live-test-3/kinkin (preserved live script and live READ facts)", prompt_sha256: sha(e.system + "\n" + e.prompt) }, null, 1));
console.log("prompts frozen");
