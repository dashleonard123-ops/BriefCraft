/**
 * Audits all 100 research entries one by one. Offline, no model calls.
 * For each entry it records the source call-to-action risk, what BriefCraft's own checks say about the draft hook and body,
 * and a verdict: what may be reused (the technique) and what must not be (the draft, the source offer, any claim).
 * Writes docs/research/ENTRY_AUDIT.md and docs/research/entry-audit.json.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { checkInventions, classifyLine, fourS, outcomeClaims, unsupportedClaims, contentStems } from "../src/engine/craft.js";

type Entry = {
  id: number; industry: string;
  reference: { title: string; platform: string; evidence: string; source_call_to_action: string; documented_angle: string };
  analysis: { framework: string; psychology: string; hypothesis: string; lesson: string };
  original_draft: { hook: string; body: string; filming_direction: string; cta: string };
};
const entries = (JSON.parse(readFileSync("docs/research/BriefCraft-UGC-100.json", "utf8")) as { entries: Entry[] }).entries;

const OFFER = /discount|\bcode\b|sale|offer|promotion|early access|limited|trial|\bprices?\b|returns|free|contest|bundle|quantity|before summer|urgency|time-limited/i;
const LINK = /link|bio|shop|storefront|cart|download|website|traffic|booking|contact|direct message|learn more|follow|keyword|pins|test-drive|Costco|Amazon|app store|work trial/i;
const sentences = (t: string) => (t.match(/[^.!?]+[.!?]?/g) ?? []).map((x) => x.trim()).filter(Boolean);

const rows = entries.map((e) => {
  const d = e.original_draft, src = e.reference.source_call_to_action;
  const flags: string[] = [];
  const srcRisk = /^Unverified/i.test(src) ? "unverified" : OFFER.test(src) ? "offer or urgency" : LINK.test(src) ? "destination" : "engagement";
  if (srcRisk === "offer or urgency" || srcRisk === "destination") flags.push(`source ask is a ${srcRisk}: never transferred`);
  const hookWords = d.hook.split(/\s+/).length;
  if (hookWords > 8) flags.push(`hook is ${hookWords} words (limit 8)`);
  // Subject cannot be judged without a product, so the hook's own nouns stand in for it.
  const f = fourS(d.hook, contentStems(d.hook));
  if (!f.stakes) flags.push("hook stakes weak");
  if (!f.simple) flags.push("hook not simple");
  if (!f.superClear) flags.push("hook not super clear");
  const spoken = `${d.hook} ${d.body} ${d.cta}`;
  const inv = checkInventions(sentences(`${d.body}`).map((says) => ({ says })), {});
  for (const i of inv) flags.push(`draft body: ${i.message.replace(/^Line \d+ \(.*?\) /, "").replace(/ that the customer never supplied.*/, "")}`);
  const claims = unsupportedClaims(spoken, []).filter((c) => !/^\d+$/.test(c));
  if (claims.length) flags.push(`draft states: ${claims.join(", ")}`);
  const habit = classifyLine(d.body, [], {}).filter((c) => c.kind === "invented_experience").map((c) => c.detail);
  if (habit.length && !inv.length) flags.push(`draft invents a personal history: ${habit.join(", ")}`);
  const PAST = /\b(i|we)('ve| have)? (forgot|forgotten|brought|put|got)\b|\busually\b|\bnormally\b|\bapparently\b|\bthe piece I forgot\b|\bI forgot\b/i.exec(d.body);
  if (PAST && !flags.some((x) => /personal|experience/.test(x))) flags.push(`draft implies a personal history ("${PAST[0]}")`);
  if (/\b(everyone|always|never|best|perfect)\b/i.test(d.body)) flags.push("absolute in the draft");
  const draftIssues = flags.filter((x) => !/^source ask|hook stakes|hook not/.test(x));
  const hookIssues = flags.filter((x) => /^hook/.test(x));
  const technique = e.reference.evidence === "Frame + breakdown" ? "strong" : e.reference.evidence === "Case study" ? "moderate" : "light";
  const verdict = draftIssues.length ? "technique only: rewrite the draft" : hookIssues.length ? "technique and draft: tighten the hook" : "technique and draft usable as a starting point";
  return { id: e.id, industry: e.industry, platform: e.reference.platform, framework: e.analysis.framework, psychology: e.analysis.psychology, evidence: e.reference.evidence, evidence_weight: technique, source_ask: srcRisk, hook: d.hook, flags, verdict };
});

writeFileSync("docs/research/entry-audit.json", JSON.stringify(rows, null, 1));
const count = (f: (r: (typeof rows)[number]) => boolean) => rows.filter(f).length;
const L = ["# Research entry audit (all 100)", "",
  "Offline audit of every entry with BriefCraft's own checks. The research is editorial reference only: no entry is approved, no brand, claim, offer, testimonial or personal experience is transferred, and `approved_for_production` stays false for all 100.", "",
  `- Entries: ${rows.length}. Draft usable as a starting point: ${count((r) => r.verdict.startsWith("technique and draft usable"))}. Hook needs tightening: ${count((r) => r.verdict.includes("tighten"))}. Draft must be rewritten (technique kept): ${count((r) => r.verdict.includes("rewrite"))}.`,
  `- Source asks never transferred (offer, urgency or destination): ${count((r) => r.source_ask === "offer or urgency" || r.source_ask === "destination")}. Unverified: ${count((r) => r.source_ask === "unverified")}. Engagement-only: ${count((r) => r.source_ask === "engagement")}.`,
  `- Evidence weight: strong (frame + breakdown) ${count((r) => r.evidence_weight === "strong")}, moderate (case study) ${count((r) => r.evidence_weight === "moderate")}, light (listing or index only) ${count((r) => r.evidence_weight === "light")}.`, "",
  "| # | Industry | Technique | Trigger | Evidence | Source ask | Verdict and flags |", "|---|---|---|---|---|---|---|",
  ...rows.map((r) => `| ${r.id} | ${r.industry} | ${r.framework} | ${r.psychology} | ${r.evidence} | ${r.source_ask} | ${r.verdict}${r.flags.length ? `: ${r.flags.join("; ")}` : ""} |`)];
writeFileSync("docs/research/ENTRY_AUDIT.md", L.join("\n"));
console.log(L.slice(2, 6).join("\n"));
