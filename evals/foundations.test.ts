/**
 * Regression tests for the factual and retrieval foundations. Every test below comes from a failure in the live
 * laundry-liquid generation (docs/live-test). The saved baseline is read, never changed.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { buildLedger, interpretationIssues, ledgerBlock, ledgerProblems, reconcileReview } from "../src/engine/claims.js";
import { selectLessons } from "../src/engine/retrieval.js";
import { selectLesson } from "../src/engine/writing.js";
import { MARKETS, marketBlock, marketFromUrl, resolveMarket, spellingWarnings, unitWarnings } from "../src/engine/market.js";
import { structuredFacts } from "../src/engine/fetchProduct.js";
import { generateBrief } from "../src/engine/pipeline.js";
import { computeReadiness } from "../src/engine/studio.js";
import { applyPatch, specificsOf } from "../src/server/edit.js";
import { mockProvider } from "../src/server/mockProvider.js";
import type { Brief } from "../src/engine/schema.js";
import type { Provider } from "../src/engine/llm.js";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const stored = JSON.parse(read("docs/live-test/stored-original.json"));
const baseline: Brief = stored.brief;
const withLedger = (): Brief => { const b = structuredClone(baseline); b.ledger = buildLedger(b.evidence!, b.input); return b; };

/* ---------- the baseline itself ---------- */

test("the live-test baseline files are byte-for-byte unchanged", () => {
  for (const line of read("docs/live-test/BASELINE.sha256").trim().split("\n")) {
    const [hash, file] = line.split(/\s+/);
    assert.equal(createHash("sha256").update(readFileSync(new URL(`../${file}`, import.meta.url))).digest("hex"), hash, file);
  }
  assert.equal(JSON.stringify(stored.brief), JSON.stringify(stored.original), "the stored brief and its original match");
});

/* ---------- fact ledger ---------- */

test("ledger: every fact has one record with evidence, status, wording and restrictions", () => {
  const ledger = buildLedger(baseline.evidence!, baseline.input);
  assert.equal(ledger.length, baseline.evidence!.length);
  assert.deepEqual(ledger.map((c) => c.id), baseline.evidence!.map((_, i) => `c${i + 1}`));
  assert.deepEqual(ledgerProblems(ledger), []);
  for (const c of ledger) {
    const e = baseline.evidence!.find((x) => x.id === c.fact_id)!;
    assert.equal(c.evidence.quote, e.excerpt);
    assert.equal(c.evidence.source, e.source || (c.status === "verified" || c.status === "customer_supplied" ? "user input" : ""));
    assert.ok(c.restrictions.length > 0, `${c.id} has restrictions`);
    if (c.status === "verified") assert.ok(c.permitted.length > 0 && c.evidence.source.startsWith("https://"), `${c.id} permitted wording and a source URL`);
  }
});

test("ledger: a verified listing figure is attributed, never promised, and a measured dose is never turned into a household unit", () => {
  const ledger = buildLedger(baseline.evidence!, baseline.input);
  const washes = ledger.find((c) => /35ml/.test(c.evidence.quote))!;
  assert.equal(washes.status, "verified");
  assert.ok(washes.kinds.includes("dose") && washes.kinds.includes("quantity"));
  assert.ok(washes.qualifications.includes("approximately"));
  assert.match(washes.restrictions.join(" "), /not a promise that any customer will get that number/);
  assert.match(washes.restrictions.join(" "), /household unit \(a cap, scoop/);
  assert.match(washes.permitted.join(" "), /The listing says/);
  assert.ok(!washes.restrictions.some((r) => /needs confirmation|unverified/i.test(r)), "a verified claim carries no 'unverified' restriction");
});

test("ledger invariants: a verified claim cannot also need confirmation", () => {
  const ledger = buildLedger(baseline.evidence!, baseline.input);
  const broken = structuredClone(ledger); broken[3].restrictions.push("Needs confirmation before use.");
  assert.ok(ledgerProblems(broken).some((p) => /needs confirmation/.test(p)));
  const noQuote = structuredClone(ledger); noQuote[3].evidence.quote = "";
  assert.ok(ledgerProblems(noQuote).some((p) => /no supporting quote/.test(p)));
  const noSource = structuredClone(ledger); noSource[3].evidence.source = "user input";
  assert.ok(ledgerProblems(noSource).some((p) => /no source page/.test(p)));
});

test("ledger block reaches every prompt stage, with the same ids", async () => {
  const prompts: string[][] = [];
  const spy: Provider = { ...mockProvider(), async chat(m, o) { prompts.push([m.find((x) => x.role === "user")!.content]); return mockProvider().chat(m, o); } };
  const b = await generateBrief({ product_info: "Yellow canvas tote. Open top. Two straps.", duration_s: 30, market: "AU" }, spy);
  assert.ok(b.ledger!.length === 3);
  const afterResearch = prompts.slice(1).map((p) => p[0]);
  assert.ok(afterResearch.length >= 4);
  for (const p of afterResearch) { assert.ok(p.includes("FACT LEDGER"), "ledger in the prompt"); assert.ok(p.includes('"id":"c1"')); }
  assert.ok(ledgerBlock(b.ledger!).includes("must_not"));
});

/* ---------- failures from the live brief ---------- */

test("live failure: 'one cap' is an unsupported dosage conversion", () => {
  const b = withLedger();
  const issues = interpretationIssues(b.script!.beats, b.ledger);
  assert.deepEqual(issues.map((i) => i.code), ["unsupported_dosage"]);
  assert.match(issues[0].message, /^Beat 2 says "one cap"/);
  assert.deepEqual(interpretationIssues([{ says: "I measure 35ml in the cup." }], b.ledger), []);
  assert.deepEqual(interpretationIssues([{ says: "I pour a cap." }], b.ledger).map((i) => i.code), ["unsupported_dosage"], "any household unit needs a supplied size");
});

test("live failure: a listing figure stated as a fact or a promise is flagged, an attributed one is not", () => {
  const b = withLedger();
  assert.deepEqual(interpretationIssues([{ says: "This bottle gives you 30 washes." }], b.ledger).map((i) => i.code), ["unattributed_quantity"]);
  assert.deepEqual(interpretationIssues([{ says: "You'll get 30 washes, about." }], b.ledger).map((i) => i.code), ["unattributed_quantity"]);
  assert.deepEqual(interpretationIssues([{ says: "The listing says approximately 30 washes." }], b.ledger), []);
  assert.deepEqual(interpretationIssues([{ says: "The label says up to 30 washes per bottle." }], b.ledger), []);
});

test("live failure: performance results and superlatives are blocked, ordinary actions are not", () => {
  const b = withLedger();
  const codes = (s: string) => interpretationIssues([{ says: s }], b.ledger).map((i) => i.code);
  assert.deepEqual(codes("It removes every stain."), ["unsupported_performance"]);
  assert.deepEqual(codes("It's the best natural laundry liquid in Australia."), ["unsupported_performance"]);
  assert.deepEqual(codes("It gets rid of tough stains."), ["unsupported_performance"]);
  assert.deepEqual(codes("I lift the bottle with one hand."), []);
  assert.deepEqual(codes("Does it remove stains?"), [], "an honest question makes no claim");
  assert.deepEqual(codes("I take the lid off and tilt it."), []);
});

test("live failure: availability is never assumed", () => {
  const b = withLedger();
  assert.deepEqual(interpretationIssues([{ says: "It's available at Woolworths." }], b.ledger).map((i) => i.code), ["unsupported_availability"]);
  assert.deepEqual(interpretationIssues([{ says: "They ship Australia-wide with free shipping." }], b.ledger).map((i) => i.code), ["unsupported_availability"]);
  const stock = buildLedger([...baseline.evidence!, { id: "e99", fact: "Listed availability at this shop: in stock", label: "verified", source: "https://x.example/p", excerpt: '"availability": "InStock"' }], baseline.input);
  assert.deepEqual(interpretationIssues([{ says: "It's available online right now." }], stock), []);
});

test("live failure: contradictory flags, wrong references, a supplied link and numbering are all corrected, each with a reason", () => {
  const b = withLedger();
  const { review, audit } = reconcileReview({ creator_guidance: b.creator_guidance!, compliance: b.compliance! }, b);
  // "30 washes ... marked needs_confirmation" contradicts the verified ledger record
  assert.ok(audit.dropped.some((d) => /30 washes/.test(d.flag) && /Contradicts ledger c4 \(verified/.test(d.reason)));
  // the CTA only points at the page the customer supplied
  assert.ok(audit.dropped.some((d) => /CTA/.test(d.flag) && /customer supplied the product link/.test(d.reason)));
  // "Shot 2 ... a different bottle" is hook 2's opening shot
  const fixed = audit.corrected.find((c) => /different bottle/.test(c.from))!;
  assert.match(fixed.to, /^Hook 2 opening shot shows pouring/);
  assert.match(fixed.reason, /but the quoted wording is in Hook 2/);
  assert.ok(!review.compliance.flags.some((f) => /^Shot 2/.test(f)));
  // a don't that forbids a verified, attributable figure is removed and replaced by its attribution rule
  assert.ok(audit.guidance.removed.some((r) => /specific number of washes/.test(r.text)));
  assert.ok(!review.creator_guidance.donts.some((d) => /unless confirmed/i.test(d)));
  assert.ok(review.creator_guidance.donts.some((d) => /^c4: .*not a promise/.test(d)));
  assert.ok(review.creator_guidance.dos.some((d) => /^c4: The listing says/.test(d)));
  // "Can adapt" quotes are renumbered to the line that actually contains them
  assert.equal(audit.guidance.renumbered.length, 4);
  assert.ok(review.creator_guidance.can_adapt.includes("Beat 2: 'This bottle is ultra concentrated, so I'm pouring just one cap into the machine.'"));
  // flags that remain are about non-lead hooks, so they annotate hooks and don't block the lead copy
  assert.deepEqual(audit.blocking, []);
  assert.equal(audit.kept.length + audit.corrected.length, 3, "hook 2, hook 3 and the corrected hook 2 shot note remain");
  assert.equal(audit.dropped.length, 2);
});

test("a flag that points at the copy the creator will use is kept and blocks readiness", () => {
  const b = withLedger();
  const flags = [`Beat 4 "It's vegan, all natural, ultra concentrated, and grey water safe." overstates the safety wording.`, ...b.compliance!.flags.slice(0, 0)];
  const { audit } = reconcileReview({ creator_guidance: b.creator_guidance!, compliance: { disclosure: "x", flags } }, b);
  assert.equal(audit.blocking.length, 1);
  assert.match(audit.blocking[0], /^Beat 4/);
  const nowhere = reconcileReview({ creator_guidance: b.creator_guidance!, compliance: { disclosure: "x", flags: [`Beat 9 "text that is not in this brief at all" is wrong.`] } }, b);
  assert.equal(nowhere.audit.dropped.length, 1);
  assert.match(nowhere.audit.dropped[0].reason, /doesn't appear in any hook, shot or line/);
});

test("live failure: readiness reports the dosage conversion the old check missed, and edits can't smuggle in claims", () => {
  const b = withLedger();
  const verdict = computeReadiness(b, specificsOf(b));
  assert.equal(verdict.creator_ready, false);
  assert.ok(verdict.blockers.some((x) => /Beat 2 says "one cap"/.test(x)));
  // An edit that fixes the line clears it
  const fixed = applyPatch(b, { beats: [{ index: 1, says: "This bottle is ultra concentrated, so I measure the dose on the label into the cup." }] });
  assert.ok(fixed.ok);
  if (fixed.ok) assert.equal(fixed.brief.meta.blockers!.some((x) => /one cap/.test(x)), false);
  // Edits that introduce claims are blocked by the same checks
  for (const [text, re] of [["It's the best natural laundry liquid in Australia, and it removes every stain.", /Beat 5 says "in Australia"/], ["You'll get 30 washes from this bottle.", /Beat 5 states/], ["Find it at Woolworths.", /where or how the product can be bought/]] as const) {
    const r = applyPatch(b, { beats: [{ index: 4, says: text }] });
    assert.ok(r.ok);
    if (r.ok) { assert.equal(r.brief.meta.creator_ready, false, text); assert.ok(r.brief.meta.blockers!.some((x) => re.test(x)), `${text} -> ${JSON.stringify(r.brief.meta.blockers)}`); }
  }
});

test("live failure: the price on the page is read from its structured data", () => {
  const facts = structuredFacts(read("evals/fixtures/kinkin-product-jsonld.html"));
  assert.deepEqual(facts.map((f) => f.fact), ["Listed price: 10.00 AUD", "Listed availability at this shop: in stock"]);
  assert.ok(facts.every((f) => read("evals/fixtures/kinkin-product-jsonld.html").includes(f.excerpt)));
  assert.deepEqual(structuredFacts("no data here"), []);
  assert.deepEqual(structuredFacts('"price": "0.00"'), []);
});

test("the pipeline adds the page's price as a verified fact and replaces the model's 'needs confirmation' placeholder", async (t) => {
  const url = "https://192.0.2.1/p";
  const html = `<title>Canvas tote</title><p>Yellow canvas tote. Open top. Two straps. ${"Page text. ".repeat(30)}</p>` + read("evals/fixtures/kinkin-product-jsonld.html");
  t.mock.method(globalThis, "fetch", async () => new Response(html, { headers: { "content-type": "text/html" } }));
  const b = await generateBrief({ url, product_info: "Yellow canvas tote. Open top. Two straps.", duration_s: 30, market: "AU" }, mockProvider());
  const price = b.evidence!.find((e) => /Listed price/.test(e.fact))!;
  assert.equal(price.label, "verified");
  assert.equal(price.source, url);
  assert.ok(b.ledger!.find((c) => c.fact_id === price.id)!.kinds.includes("price"));
  assert.ok(b.evidence!.some((e) => /availability at this shop: in stock/.test(e.fact)));
});

/* ---------- knowledge retrieval ---------- */

test("retrieval: the live laundry product no longer falls back, and the reason is logged", () => {
  const facts = baseline.evidence!.filter((e) => e.label === "verified").map((e) => e.fact);
  // The old selector: no tag matches, so it returned the empty general lesson.
  assert.equal(selectLesson(baseline.product!.name, baseline.product!.category, facts, 30).id, "general");
  const r = selectLessons({ name: baseline.product!.name, category: baseline.product!.category, facts, audience: baseline.input.audience, objective: baseline.input.objective, seconds: 30,
    painPoints: [baseline.audience!.pain_point, baseline.audience!.main_objection, baseline.audience!.desired_outcome], visualProof: baseline.strategy!.visual_proof });
  assert.equal(r.fallback, false);
  assert.ok(r.picked.length >= 1 && r.picked.every((p) => p.role === "transfer"), "no category lesson exists for laundry, so lessons are transferred");
  assert.equal(r.picked[0].framework, "limit", "a measured dose per load teaches the 'limit' principle");
  assert.ok(r.lessons[0].spoken.length > 0, "the script stage gets a real spoken example");
  assert.match(r.picked[0].reasons.join(" "), /measurable amount/);
  assert.ok(r.picked[0].reasons.some((x) => /shared traits/.test(x)), "liquid and dose traits break the tie between lessons of the same principle");
});

test("retrieval: a category match is still used, and a transferable lesson is added only when the evidence supports it", () => {
  const serum = selectLessons({ name: "Hydrating serum", category: "Skincare", facts: ["30ml glass dropper bottle", "Water-gel texture", "Fragrance-free"], seconds: 30 });
  assert.equal(serum.picked[0].id, "beauty");
  assert.equal(serum.picked[0].role, "category");
  const app = selectLessons({ name: "Invoicing", category: "Software", facts: ["Send invoices"], seconds: 30 });
  assert.equal(app.picked[0].id, "software");
  assert.equal(app.picked.filter((p) => p.role === "transfer").length, 0, "no characteristic reached the threshold, so nothing is borrowed");
});

test("retrieval: an unmatched product with no creative signal falls back honestly instead of forcing a lesson", () => {
  const r = selectLessons({ name: "Zorp", category: "Thing", facts: ["It exists"], seconds: 30 });
  assert.equal(r.fallback, true);
  assert.equal(r.lessons[0].id, "general");
  assert.match(r.note, /fallback/i);
  assert.match(r.picked[0].reasons[0], /no library lesson was forced/);
});

test("retrieval: a skincare-style principle transfers to a different product when the creative need is the same", () => {
  // A cleaning spray with one visible detail (foam) and no category lesson borrows the same-detail principle.
  const r = selectLessons({ name: "Bathroom foam", category: "Cleaning spray", facts: ["Thick foam texture", "Citrus scent", "Pump bottle"], seconds: 30, painPoints: ["How does the foam look on the tiles?"] });
  assert.equal(r.fallback, false);
  assert.equal(r.picked[0].framework, "same-detail");
});

test("the pipeline logs which lessons and techniques were chosen and why", async () => {
  const b = await generateBrief({ product_info: "Yellow canvas tote. Open top. Two straps.", duration_s: 30, market: "AU" }, mockProvider());
  const r = b.meta.retrieval!;
  assert.ok(r.lessons.length >= 1 && r.lessons[0].reasons.length >= 1);
  assert.ok(r.techniques.length >= 1 && typeof r.techniques[0].reasons === "string");
  assert.equal(typeof r.fallback, "boolean");
  assert.ok(r.closing);
});

/* ---------- market ---------- */

test("market: profiles carry spelling, currency, units and the right regulator", () => {
  assert.equal(MARKETS.AU.currency.code, "AUD");
  assert.match(MARKETS.AU.disclosure, /ACCC/);
  assert.ok(!/FTC/.test(MARKETS.AU.disclosure));
  assert.match(MARKETS.US.disclosure, /FTC/);
  assert.match(MARKETS.UK.disclosure, /ASA/);
  assert.equal(MARKETS.AU.measurement, "metric");
  assert.equal(marketFromUrl("https://www.thewellstore.com.au/x"), "AU");
  assert.equal(marketFromUrl("https://shop.example.co.nz/x"), "NZ");
  assert.equal(marketFromUrl("https://shop.example.com/x"), undefined);
  assert.match(marketBlock(MARKETS.AU), /en-AU/);
  assert.match(marketBlock(MARKETS.AU), /do not force slang/i);
  assert.match(marketBlock(MARKETS.AU), /Never say or imply where, how or whether the product can be bought/);
});

test("market: a customer's choice wins, the link is only a hint, and a default is announced", () => {
  assert.equal(resolveMarket("AU", true, "https://x.com/p").source, "customer");
  const mismatch = resolveMarket("US", true, "https://x.com.au/p");
  assert.equal(mismatch.profile.code, "US");
  assert.match(mismatch.note!, /looks like a Australia site/);
  assert.equal(resolveMarket(undefined, false, "https://x.com.au/p").profile.code, "AU");
  const d = resolveMarket("US", false, "https://x.com/p");
  assert.equal(d.source, "default");
  assert.match(d.note!, /No market was chosen/);
});

test("market: spelling and units are checked against the chosen market", () => {
  assert.deepEqual(spellingWarnings(["I love the colour and flavour."], MARKETS.AU), []);
  assert.equal(spellingWarnings(["I love the color of this."], MARKETS.AU).length, 1);
  assert.equal(spellingWarnings(["I love the colour of this."], MARKETS.US).length, 1);
  assert.equal(unitWarnings(["It holds 12 ounces."], ["500ml bottle"], MARKETS.AU).length, 1);
  assert.deepEqual(unitWarnings(["It holds 12 ounces."], ["12 ounces"], MARKETS.AU), []);
  assert.deepEqual(unitWarnings(["It holds 12 ounces."], [], MARKETS.US), []);
});

test("market: an Australian campaign gets Australian guidance, the market block in every prompt and no availability assumption", async () => {
  const seen: string[] = [];
  const spy: Provider = { ...mockProvider(), async chat(m, o) { seen.push(m.find((x) => x.role === "user")!.content); return mockProvider().chat(m, o); } };
  const b = await generateBrief({ product_info: "Yellow canvas tote. Open top. Two straps.", duration_s: 30, market: "AU" }, spy);
  assert.deepEqual([b.meta.market!.code, b.meta.market!.source], ["AU", "customer"]);
  assert.match(b.compliance!.disclosure, /ACCC/);
  assert.ok(!/FTC/.test(JSON.stringify(b.compliance)));
  assert.ok(seen.slice(1).every((p) => p.includes("CAMPAIGN MARKET: Australia")), "every writing and review stage prompt carries the market");
  assert.ok(seen.slice(1).every((p) => /"Market \/ jurisdiction":"Australia"/.test(p)));
  assert.ok(!b.assumptions!.some((a) => /available/i.test(a) && /US|United States/.test(a)));
});

test("market: when none is chosen the link decides, otherwise the default is announced and never silent", async () => {
  const noUrl = await generateBrief({ product_info: "Yellow canvas tote. Open top. Two straps.", duration_s: 30 }, mockProvider());
  assert.equal(noUrl.meta.market!.source, "default");
  assert.ok(noUrl.meta.warnings.some((w) => /market: No market was chosen/.test(w)));
});

test("the research stage's 'available in the US' assumption is removed when nothing supports availability", async () => {
  const p = mockProvider();
  const spy: Provider = { name: "mock", model: "m", async chat(m, o) {
    const r = await p.chat(m, o);
    if (m.find((x) => x.role === "user")!.content.includes("TASK: Extract the product facts")) {
      const j = JSON.parse(r.text); j.assumptions = ["The product is available for purchase in the US despite the source being an Australian store.", "The creator can film a pour."];
      return { ...r, text: JSON.stringify(j) };
    }
    return r;
  } };
  const b = await generateBrief({ product_info: "Yellow canvas tote. Open top. Two straps.", duration_s: 30, market: "AU" }, spy);
  assert.ok(!b.assumptions!.some((a) => /available for purchase in the US/.test(a)));
  assert.ok(b.assumptions!.includes("Where the product can be bought isn't stated, so the brief makes no availability claim."));
  assert.ok(b.assumptions!.includes("The creator can film a pour."));
});

/* ---------- the pipeline applies the audit ---------- */

test("the pipeline audits the model's review: a contradictory flag never reaches the brief", async () => {
  const p = mockProvider();
  const spy: Provider = { name: "mock", model: "m", async chat(m, o) {
    const r = await p.chat(m, o);
    if (m.find((x) => x.role === "user")!.content.includes("Script beats (index from 0)")) {
      const j = JSON.parse(r.text);
      j.compliance.flags = [`Claim 'Open top' is in the source but marked needs_confirmation; do not state it unless verified.`, `Shot 4 says "a different bottle" which implies a competitor.`, "Check the pack size."];
      j.creator_guidance.donts = [...j.creator_guidance.donts, "Do not say it has an open top unless confirmed."];
      return { ...r, text: JSON.stringify(j) };
    }
    return r;
  } };
  const b = await generateBrief({ product_info: "Yellow canvas tote. Open top. Two straps.", duration_s: 30, market: "AU" }, spy);
  const a = b.meta.flag_audit!;
  assert.ok(a.dropped.some((d) => /Open top/.test(d.flag) && /Contradicts ledger/.test(d.reason)));
  assert.ok(a.dropped.some((d) => /different bottle/.test(d.flag) && /doesn't appear/.test(d.reason)));
  assert.ok(b.compliance!.flags.includes("Check the pack size."));
  assert.ok(!b.compliance!.flags.some((f) => /needs_confirmation/.test(f)));
  assert.ok(!b.creator_guidance!.donts.some((d) => /unless confirmed/.test(d)));
});

test("the existing readiness contract still holds: a clean mocked brief is ready, with a ledger and no ledger problems", async () => {
  const b = await generateBrief({ product_info: "Yellow canvas tote. Open top. Two straps.", duration_s: 30, market: "AU" }, mockProvider());
  assert.equal(b.meta.creator_ready, true, JSON.stringify(b.meta.blockers));
  assert.deepEqual(b.meta.ledger_problems, []);
  assert.ok(b.ledger!.every((c) => c.status === "customer_supplied"));
});
