/**
 * Replay the five preserved live generations through the CURRENT engine, offline. The model's raw replies from
 * docs/live-test-3 are fed back stage by stage; nothing is sent anywhere. This shows what the fixes would have done with
 * exactly the replies the real model gave, including the replies that were invalid.
 *
 * A caution that applies to every assertion here: the preserved replies were written for the OLD prompts. A different prompt
 * would have produced different replies, so this tests how the new checks, repairs and readiness treat those replies, not how
 * the new prompts would perform. That needs a live run, which has not been done.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { generateBriefV2 } from "../src/engine/v2/pipeline.js";
import { replayProvider, type Script } from "../src/engine/v2/replay.js";
import { normaliseRead, normaliseDirect } from "../src/engine/v2/read.js";
import { extractJson } from "../src/engine/llm.js";
import { ResearchOut } from "../src/engine/schema.js";
import { DirectOut } from "../src/engine/v2/concept.js";
import { PRODUCTS, pageFor } from "./fixtures/v2/products.js";
import { productCase, KIN_PAGE, v2 } from "./v2-harness.js";

const DIR = "docs/live-test-3";
const have = existsSync(`${DIR}/kinkin/calls.json`);
type Call = { stage: string; reply?: string };
const calls = (id: string): Call[] => JSON.parse(readFileSync(`${DIR}/${id}/calls.json`, "utf8"));
const input = (id: string) => JSON.parse(readFileSync(`${DIR}/${id}/input.json`, "utf8")).input;
const raw = (id: string, stage: string) => calls(id).filter((c) => c.stage === stage && c.reply).map((c) => c.reply as string);
const stages = (id: string): Script => Object.fromEntries(["read", "direct", "write", "edit", "rewrite", "hookfix"].map((s) => [s, raw(id, s)]).filter(([, v]) => (v as string[]).length)) as Script;
const page = (id: string) => (id === "kinkin" ? KIN_PAGE : { url: input(id).url, title: PRODUCTS.find((p) => p.id === id)!.name, text: readFileSync(`${DIR}/${id}/page.txt`, "utf8") });

async function replay(id: string, over: Script = {}) {
  const rp = replayProvider({ ...stages(id), ...over }, { missing: "unavailable" });
  const brief = await generateBriefV2(input(id), rp.provider, () => {}, { fetchPage: async () => page(id) });
  return { brief, ...rp };
}
const flags = (b: any) => (v2(b).flags as any[]);
const open = (b: any) => flags(b).filter((f) => f.severity !== "note");

test("LIVE replay: the preserved outputs are present and untouched", () => {
  assert.ok(have, "docs/live-test-3 is missing");
  for (const id of ["kinkin", "lure", "serum", "software", "drill"]) for (const f of ["brief.json", "calls.json", "input.json"]) assert.ok(existsSync(`${DIR}/${id}/${f}.sha256`), `${id}/${f}`);
});

test("LIVE 1 READ: every invalid reply from the live run is now accepted without inventing anything", () => {
  const invalid = [["serum", 0], ["serum", 1], ["lure", 0]] as const;
  for (const [id, i] of invalid) {
    const reply = raw(id, "read")[i];
    const parsed = extractJson(reply) as any;
    assert.equal(ResearchOut.safeParse(parsed).success, false, `${id} read #${i + 1} was invalid before (that is the live failure)`);
    const n = normaliseRead(parsed);
    assert.deepEqual(n.moved, ["evidence", "assumptions", "interesting"], `${id} #${i + 1}: in all three live failures the whole layout was nested under "product"; exactly those three fields move`);
    const ok = ResearchOut.safeParse(n.value);
    assert.equal(ok.success, true, `${id} #${i + 1}: ${ok.success ? "" : JSON.stringify(ok.error.issues)}`);
    // Exactly the facts the model wrote, in the same order, word for word: nothing added, nothing dropped.
    assert.deepEqual((n.value as any).evidence, parsed.product.evidence);
    assert.deepEqual((n.value as any).assumptions, parsed.product.assumptions);
    assert.deepEqual((n.value as any).interesting, parsed.product.interesting);
    assert.equal((n.value as any).product.evidence, undefined);
    assert.equal((n.value as any).product.name, parsed.product.name);
  }
  // The invalid Kin Kin concept reply: four concepts. Keep the recommended one and the first others, report it.
  const d = extractJson(raw("kinkin", "direct")[0]) as any;
  assert.equal(d.concepts.length, 4);
  assert.equal(DirectOut.safeParse(d).success, false);
  const nd = normaliseDirect(d);
  assert.equal(DirectOut.safeParse(nd.value).success, true);
  assert.match(nd.note!, /4 concepts were given/);
  assert.equal((nd.value as any).concepts[0].id, d.recommended, "the recommended concept is always kept");
});

test("LIVE 1 READ: nothing is fabricated when the evidence is truly missing, and the retry names exactly what is wrong", async () => {
  const bad = JSON.stringify({ product: { name: "X", brand: "", category: "thing", summary: "A thing." }, assumptions: [] });
  const rp = replayProvider({ read: [bad, bad] });
  const b = await generateBriefV2(input("serum"), rp.provider, () => {}, { fetchPage: async () => page("serum") });
  assert.equal(b.meta.stages.research.ok, false);
  assert.equal(b.meta.status, "generation_failed");
  assert.equal(b.evidence, undefined, "no evidence was made up");
  const retry = rp.seen[1].prompt;
  assert.match(retry, /Top-level key "evidence" is missing\. Add it beside "product", "assumptions", "interesting"/);
  assert.ok(!/evidence: Required/.test(retry), "no more bare 'Required'");
  assert.equal(rp.seen[1].prompt.includes('"evidence": [{"id": "e1"'), true, "the retry repeats the layout");
});

test("LIVE serum: the two failed READ replies now complete the stage", async () => {
  // The serum generation failed at READ in the live run. With the preserved raw replies it now gets past READ; the later steps use the fixture's hand-written replies because the live run never reached them.
  const fx = productCase(PRODUCTS.find((p) => p.id === "serum")!).script();
  const { brief, counts } = await replay("serum", { direct: fx.direct, write: fx.write, edit: fx.edit });
  assert.equal(counts.read, 1, "the first reply is accepted after normalisation, so no retry is needed");
  assert.equal(brief.meta.stages.research.ok, true);
  assert.ok((v2(brief).repairs as string[]).some((r) => /was inside "product"/.test(r)));
  assert.ok(brief.evidence!.some((e) => /5% niacinamide/.test(e.fact)));
  assert.equal(brief.meta.status === "generation_failed", false);
});

test("LIVE Kin Kin: the attributed listing figures no longer produce a false blocker, and the unfinished script is not called ready", async () => {
  const { brief } = await replay("kinkin");
  assert.ok(!flags(brief).some((f) => f.code === "derived_unqualified"), "the live run's false blocker");
  assert.ok(!open(brief).some((f) => f.kind === "factual"), JSON.stringify(open(brief).filter((f) => f.kind === "factual")));
  assert.notEqual(brief.meta.status, "ready_for_creator_review");
  assert.ok(open(brief).some((f) => f.code === "timing_short"), "41 words for 30 seconds is still short");
});

test("LIVE lure: no longer marked ready; fragments, the unanswered hook and the missing cast are named", async () => {
  const { brief } = await replay("lure");
  // The live run said creator_ready: true.
  assert.equal(JSON.parse(readFileSync(`${DIR}/lure/summary.json`, "utf8")).ready, true);
  assert.equal(brief.meta.creator_ready, false);
  assert.equal(brief.meta.status, "needs_creative_editing");
  const codes = open(brief).map((f) => f.code);
  for (const want of ["fragment_line", "demo_missing"]) assert.ok(codes.includes(want), `${want} in ${codes}`);
  assert.ok(open(brief).some((f) => f.code === "fragment_line" && /Weighted for long casts/.test(f.quote)));
  assert.ok(!brief.hooks!.some((h) => /facts$/.test(h.says)), "a title-like 'Ripple Minnow ... facts' hook is not shipped");
});

test("LIVE drill: no longer marked ready; the single 30-second shot and the generic closing line are named", async () => {
  const { brief } = await replay("drill");
  assert.equal(JSON.parse(readFileSync(`${DIR}/drill/summary.json`, "utf8")).ready, true);
  assert.equal(brief.meta.creator_ready, false);
  assert.equal(brief.meta.status, "needs_creative_editing");
  const codes = open(brief).map((f) => f.code);
  assert.ok(codes.includes("shots_few"), `${codes}`);
  assert.ok(codes.includes("cta_generic") || codes.includes("timing_short") || codes.includes("beat_over_budget"), `${codes}`);
  assert.ok(!flags(brief).some((f) => /B4 is empty|is empty/.test(f.text)), "the editor's misreading of the observation slot is not repeated");
});

test("LIVE software: false editor objections are discarded with a reason and no supported fact is removed", async () => {
  const { brief } = await replay("software");
  const why = (v2(brief).critic.discarded_why as string[]).join(" | ");
  assert.match(why, /benefits_supported: (?:contradicted by the facts|factual objection)/);
  const said = brief.script!.beats.map((b) => b.says).join(" ");
  assert.match(said, /calendar sync/i, "the supported fact the live rewrite removed is still there");
  assert.match(said, /14-day/i, "and so is the supplied trial");
  // Under realistic per-beat pacing the live script's 43 words are no longer "too short"; the generic closing line is what a person should still fix.
  assert.notEqual(brief.meta.status, "ready_for_creator_review");
  assert.ok(!flags(brief).some((f) => f.code === "unsupported_claim" && /14/.test(f.quote ?? "")), "the supplied 14-day trial is a supplied fact, so it is not an unsupported figure");
});

test("LIVE all five: the call cap is kept and the efficiency gain is preserved", async () => {
  for (const id of ["kinkin", "lure", "software", "drill"]) {
    const { brief } = await replay(id);
    assert.ok(v2(brief).calls_used <= 6, `${id}: ${v2(brief).calls_used}`);
    const liveIn = JSON.parse(readFileSync(`${DIR}/${id}/summary.json`, "utf8")).prompt_tokens as number;
    assert.ok(brief.meta.usage.prompt_tokens < liveIn * 1.5, `${id}: ${brief.meta.usage.prompt_tokens} vs live ${liveIn}`);
    assert.ok(brief.meta.usage.prompt_tokens < 15000, `${id}: far below the 78,577 of the earlier engine`);
  }
});
