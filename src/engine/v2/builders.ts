/** Everything the model used to write that code can build: shots' times, hooks' fields, claim slots, guidance, checklist. No ledger ids reach a creator. */
import type { ClaimRecord } from "../claims.js";
import type { z } from "zod";
import type { BriefInput, Hook, Shot } from "../schema.js";
import type { Concept } from "./concept.js";
import type { Derived } from "./derive.js";
import type { BeatRow } from "./checks.js";
import { digits } from "./checks.js";
import type { Slot } from "./timing.js";

type ShotOut = { covers: string[]; framing: string; action: string; placement: string; props: string[]; audio: string };

/** Times come from the beats. A shot covers consecutive beats; any beat the model forgot joins the shot before it. */
export function buildShots(model: ShotOut[], slots: Slot[], leadCamera: string, kind = "physical"): z.infer<typeof Shot>[] {
  const software = kind === "software";
  const order = slots.map((s) => s.id);
  const idx = (s: ShotOut) => Math.min(...s.covers.map((c) => order.indexOf(c)).filter((i) => i >= 0), 99);
  const shots = model.filter((s) => idx(s) < 99).sort((a, b) => idx(a) - idx(b));
  const owner = new Array<number>(order.length).fill(-1);
  shots.forEach((s, si) => s.covers.forEach((c) => { const i = order.indexOf(c); if (i >= 0 && owner[i] === -1) owner[i] = si; }));
  for (let i = 0; i < owner.length; i++) if (owner[i] === -1) owner[i] = i > 0 ? owner[i - 1] : 0;
  if (!shots.length) shots.push({ covers: [order[0]], framing: "Medium shot, phone locked off", action: leadCamera, placement: "", props: [], audio: "" });
  // Contiguous groups: split a shot whose beats are not adjacent.
  const groups: { shot: ShotOut; from: number; to: number }[] = [];
  owner.forEach((si, i) => { const last = groups.at(-1); if (last && owner[i - 1] === si && last.to === i - 1) last.to = i; else groups.push({ shot: shots[Math.max(0, si)], from: i, to: i }); });
  return groups.map((g, k) => {
    const start = slots[g.from].start, end = slots[g.to].end;
    return {
      n: k + 1, timestamp: `${start}-${end}s`, purpose: slots[g.from].purpose.replace("_", " "), framing: g.shot.framing || (software ? "Screen recording, steady" : "Medium shot, phone steady"),
      angle: software ? "Straight on to the screen" : "Eye level", action: k === 0 ? leadCamera : g.shot.action,
      // Defaults describe the kind of product, so a screen product is never told to show a label.
      product_placement: g.shot.placement || (software ? "On screen; no physical product in frame" : "Product in hand or in use, clear of the bottom fifth"),
      lighting: software ? "Screen brightness up, no glare" : "Soft natural light, no harsh shadows", props: g.shot.props ?? [],
      movement: software ? "Steady screen recording or locked-off phone" : "Locked off or steady handheld", edit_note: "",
      audio: g.shot.audio || "", duration_s: end - start,
    };
  });
}

export function buildHooks(rows: { says: string; camera: string; on_screen_text: string; angle: string }[], concept: Concept, gate: (s: string) => { pass: boolean; reasons: string[]; stakes: boolean }): z.infer<typeof Hook>[] {
  return rows.map((h) => {
    const g = gate(h.says);
    return {
      angle: (h.angle || concept.angle) as z.infer<typeof Hook>["angle"], says: h.says, camera: h.camera, on_screen_text: h.on_screen_text,
      why_relevant: concept.interesting_because, viewer_motivation: concept.motivation,
      four_s: { subject: g.pass || !g.reasons.some((r) => /name/.test(r)) ? "Names what is being tested." : g.reasons.find((r) => /name/.test(r))!, stakes: g.stakes ? "A question or test the footage can answer." : "Stakes depend on the viewer: reviewed by the editor step.", simple: g.reasons.some((r) => /plain/.test(r)) ? "Words are not plain enough." : "Plain words.", super_clear: g.reasons.some((r) => /idea/.test(r)) ? "More than one idea." : "One idea." },
    } as z.infer<typeof Hook>;
  });
}

const tokens = (s: string) => new Set((s.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []));

/** Three claim slots: the supported facts the script actually uses, best matches first. Empty slots say so. */
export function buildClaims(ledger: readonly ClaimRecord[], spoken: string, basis: readonly string[] = []) {
  const said = tokens(digits(spoken));
  const scored = ledger.filter((c) => c.status === "verified" || c.status === "customer_supplied").map((c) => {
    const t = tokens(`${c.statement} ${c.evidence.quote}`); let n = 0; t.forEach((w) => { if (said.has(w)) n++; });
    // The facts the story rests on come first, then the facts the script actually says.
    return { c, n: n + (basis.includes(c.id) ? 100 : 0) };
  }).filter((x) => x.n >= 2 && !x.c.kinds.some((k) => k === "price" || k === "availability")).sort((a, b) => b.n - a.n).slice(0, 3);
  const claims = scored.map(({ c }) => ({ wording: `The listing says: "${c.evidence.quote || c.statement}"`, evidence_ids: [c.fact_id], status: c.status as "verified" | "customer_supplied", qualification: c.qualifications.length ? `Keep the qualifier: ${c.qualifications.join(", ")}.` : "" }));
  while (claims.length < 3) claims.push({ wording: "", evidence_ids: [], status: "needs_confirmation" as never, qualification: "Not enough supported information. Add a confirmed fact." });
  return claims;
}

const RULE_TEXT: Record<string, string> = {
  dose: "Say the measured amount as the listing gives it. Do not turn it into a cap, scoop, spoon or cup, and do not say it works for every load.",
  quantity: "Say the listing's figure as the listing's own, lightly attributed. Don't promise it to the viewer.",
  price: "Quote the listed price and currency only. It can change. Don't call it cheap or a deal.",
  safety: "Read label wording as wording. Don't extend it to children, pets, skin, allergies or health.",
  ingredient: "State ingredients as listed. Don't add benefits to them.",
  availability: "Don't say where else the product can be bought.",
  performance: "Show what you do. Leave the result to the footage.",
};

const sentence = (s: string) => { const t = s.trim().replace(/\s+/g, " "); return t ? t[0].toUpperCase() + t.slice(1).replace(/[.!?]*$/, ".") : t; };

export function buildGuidance(c: { concept: Concept; ledger: readonly ClaimRecord[]; derived: readonly Derived[]; beats: BeatRow[]; shots: z.infer<typeof Shot>[]; input: BriefInput; slots: Slot[]; kind?: string }) {
  const kind = c.kind ?? "physical";
  const spokenAndShown = digits(c.beats.map((b) => `${b.says} ${b.on_screen_text}`).join(" ")).toLowerCase();
  const basis = new Set(c.concept.basis);
  // A restriction is only worth a creator's attention if the script or the concept actually touches that sort of fact.
  const touched = c.ledger.filter((x) => (x.status === "verified" || x.status === "customer_supplied") && (basis.has(x.id) || [...(x.evidence.quote || x.statement).toLowerCase().match(/[a-z0-9]{4,}/g) ?? []].filter((w) => spokenAndShown.includes(w)).length >= 2));
  const used = new Set(touched.flatMap((x) => x.kinds));
  if (c.ledger.some((x) => x.kinds.includes("price") && /\b\d+(?:\.\d{2})?\b/.test(x.statement) && spokenAndShown.includes((x.statement.match(/\d+(?:\.\d+)?/) ?? ["§"])[0]))) used.add("price"); else used.delete("price");
  used.delete("availability");
  const hasObservation = c.slots.some((s) => s.purpose === "observation");
  const all = [...new Set(c.shots.flatMap((s) => s.props).map((p) => p.trim()).filter(Boolean))];
  const props = all.filter((p) => !/^(?:the )?(?:product|item|it)$/i.test(p) && !all.some((q) => q !== p && q.toLowerCase().includes(p.toLowerCase())));
  const dos = [
    sentence(c.concept.demo),
    ...(props.length ? [`Have ready: ${props.join(", ")}.`] : []),
    ...(kind === "software" ? ["Record the screen steadily; hide notifications and personal data before you start."] : kind === "physical" ? ["Keep the product's name or label readable whenever it is in frame."] : []),
    `Speak in your own natural voice${c.input.creator_style ? ` (${c.input.creator_style.toLowerCase()})` : ""}. Contractions and a mix of short and longer lines help.`,
    ...(hasObservation ? ["In the observation moment, say one short, true sentence about what you actually see. Say only what you can see."] : []),
    ...(c.derived.some((d) => basis.has(d.id)) ? ["Show any calculation on screen and say where each figure comes from."] : []),
    "Show a clear paid-partnership disclosure if this is paid or gifted.",
  ];
  const donts = [
    ...c.concept.may_not_claim.map((m) => `Don't say or imply: ${m.replace(/^(claim|say)\s+/i, "").replace(/[.!?]+$/, "")}.`),
    ...[...used].filter((k) => RULE_TEXT[k]).map((k) => RULE_TEXT[k]),
    "Don't invent a history with the product, a customer's words, or a result you haven't filmed.",
    ...(c.concept.left_open?.trim() ? ["Don't edit inside the test, and don't show a result that isn't the real one."] : []),
  ];
  const can_adapt = [
    "Any line after the hook, in your own words. Keep every figure and its attribution exact.",
    ...(hasObservation ? ["The observation moment is entirely yours."] : []),
  ];
  return { dos: dos.slice(0, 8), donts: [...new Set(donts)].slice(0, 8), can_adapt, must_say_exact: (c.input.must_say ?? "").trim() && c.beats.some((b) => b.says.toLowerCase().includes((c.input.must_say ?? "").trim().toLowerCase())) ? [c.input.must_say!.trim()] : [] };
}

// Instructions to whoever reviews the brief, not to the creator on the day. They must never reach the checklist.
const REVIEWER_NOTE = /\b(en-[a-z]{2}|spelling|vocabulary|ledger|fact id|schema|json|prompt|beat \d|b\d\b|c\d+\b)\b|^(?:verify|confirm|ensure|check)\b[^.]*\b(fact|claim|stated|says|spelling|text|offer|trial|purchase|availability|mention|result|once|only|empty)\b/i;

export function buildChecklist(model: string[], shots: z.infer<typeof Shot>[], hasObservation: boolean, kind = "physical") {
  // Directions about a bottle or a label make no sense for a product that lives on a screen.
  const offKind = (m: string) => kind === "software" && /\b(label|bottle|packaging|in hand|natural daylight)\b/i.test(m);
  const mine = model.map((m) => m.trim()).filter((m) => m && !REVIEWER_NOTE.test(m) && !offKind(m)).slice(0, 4);
  const talks = shots.some((s) => /talk|voice|speak|camera/i.test(s.audio));
  const extra = [
    ...(kind === "software" ? ["Screen recording tool ready; notifications off"] : ["Lens wiped"]),
    ...(talks ? ["Quiet room for voice recording"] : []),
    ...(hasObservation ? ["Say only what you actually see in the observation moment"] : []),
  ];
  return [...new Set([...mine, ...extra])].slice(0, 7);
}
