/**
 * Offline provider for local development and tests. It speaks the same Provider interface as the NVIDIA
 * provider, so the real pipeline (stage order, schema validation, 4 S's ranking, claim grounding, craft checks,
 * timing validation, readiness) runs unchanged on its replies.
 *
 * It does not read the customer's product. Every reply describes one fixed sample product (a canvas tote),
 * and the script is sized to the requested duration. The app labels mock briefs clearly.
 */
import type { ChatMessage, Provider } from "../engine/llm.js";
import { WORDS_PER_SECOND, wordCount } from "../engine/checks.js";

export const MOCK_PRODUCT = "Sample canvas tote";

const sampleFacts = ["Yellow canvas tote", "Open top", "Two straps"];

/** Quote up to three sentences from what the customer typed, so every fact has an exact excerpt. */
function researchFor(supplied: string) {
  const sentences = supplied.split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter((x) => x.length > 2).slice(0, 3);
  const facts = sentences.length ? sentences : sampleFacts;
  const fromUser = sentences.length > 0;
  return {
    product: { name: MOCK_PRODUCT, brand: "", category: "Bag", summary: "A yellow canvas tote with an open top and two straps." },
    evidence: facts.map((f, i) => ({ id: `e${i + 1}`, fact: f.replace(/[.!?]+$/, ""), label: fromUser ? "customer_supplied" : "needs_confirmation",
      source: "user input", excerpt: fromUser ? f.replace(/[.!?]+$/, "") : "" })),
    assumptions: ["MOCK PROVIDER: the script below is a fixed sample about a canvas tote, not written from your product."],
  };
}

const plan = {
  audience: { primary_viewer: "An art student", situation: "Packing for class", pain_point: "Not knowing if a sketchbook fits",
    desired_outcome: "Carry the sketchbook flat", main_objection: "Will it be big enough?" },
  strategy: { concept: "The sketchbook test", supporting_feature: "Open top", visual_proof: "Slide a sketchbook through the opening",
    emotional_motivation: "Confidence before buying", angle: "Demonstration", rationale: "A fit question the footage can answer.",
    cta: "Hold your own sketchbook up to the bag before you decide", test_variation: "Try the two straps instead" },
  testing_recommendations: ["Test the sketchbook opening against a question opening", "Compare a flat-lay ending with a walking ending"],
};

const hooks = {
  hooks: [
    ["social_proof_or_question", "Will this tote fit my sketchbook?", "Hold a sketchbook above the open tote.", "Sketchbook test"],
    ["comparison", "Tall sketchbook or wide tote?", "Hold the sketchbook in one hand and lift the tote with the other.", "Tall or wide?"],
    ["curiosity", "Where do sketchbook corners land in this tote?", "Slow close-up of the book's corner at the opening.", "Where do corners land?"],
    ["demonstration", "Can this tote carry my sketchbook flat?", "Lower the book flat through the opening.", "Flat or not?"],
    ["problem", "Sketchbook sticking out of your bag?", "Show a book that sticks out of a small bag, then the tote.", "Sticking out?"],
  ].map(([angle, says, camera, on_screen_text]) => ({
    angle, says, camera, on_screen_text, why_relevant: "The footage can answer the question.", viewer_motivation: "Knowing it fits before buying",
    four_s: { subject: "Names the tote and the sketchbook", stakes: "Fit is the decision", simple: "Everyday words", super_clear: "One idea" },
  })),
};

const POOLS: Record<string, string[]> = {
  setup: ["Here is the sketchbook I'm testing it with.", "It's a yellow canvas tote with an open top.", "The question is whether a sketchbook goes in flat.",
    "I'll hold the book above the tote first so you can see the size.", "This canvas tote has two straps and an open top.", "Will the sketchbook go in flat?"],
  action: ["Now I put the book straight through the open top.", "I'll slide it in slowly so you can see each edge.", "Watch the corners against the sides of the tote.",
    "I'm not adjusting anything between takes.", "The opening is the part to watch.", "I'll keep the book flat the whole way down."],
  detail: ["Here's where the corners sit against the edge of the tote.", "Next, the two straps. I'll lift it by both and walk a few steps.",
    "Then I'll check whether the book moves while I walk.", "Same book, same tote, one continuous take.", "I'll turn the tote to show the side view.", "Whatever happens here is what you see."],
  compare: ["Compare that with the book you actually carry.", "Your sketchbook might be taller or wider than mine.", "Measure yours before you decide.",
    "The size you need depends on your book.", "A bigger book may sit differently.", "Check your own measurements against what you see."],
  cta: ["Measure your own sketchbook against the opening before you decide.", "Check the tote's size on the product page, then compare it with your book.",
    "Try the same test with the book you carry.", "Compare your book with the opening before you decide."],
};

/** Pick the whole sentences whose total length is closest to the beat's word budget (never padded, never cut mid-sentence). */
function fill(pool: string[], budget: number, offset: number): string {
  const rot = pool.map((_, i) => pool[(i + offset) % pool.length]);
  let best: string[] = [rot[0]], bestGap = Infinity;
  for (let mask = 1; mask < 1 << rot.length; mask++) {
    const pick = rot.filter((_, i) => mask & (1 << i));
    const gap = Math.abs(pick.reduce((n, x) => n + wordCount(x), 0) - budget) + pick.length * 0.01;
    if (gap < bestGap) { best = pick; bestGap = gap; }
  }
  return best.join(" ");
}

function script(seconds: number) {
  const roles = seconds >= 45 ? ["setup", "action", "detail", "detail", "compare", "cta"] : seconds >= 20 ? ["setup", "action", "detail", "compare", "cta"] : ["setup", "action", "detail", "cta"];
  const first = 3, rest = seconds - first;
  const edges = [0, first, ...roles.slice(0, -1).map((_, i) => first + Math.round((rest * (i + 1)) / roles.length)), seconds];
  const hookWords = wordCount(hooks.hooks[0].says);
  const target = Math.round(seconds * WORDS_PER_SECOND) - hookWords;
  const beats = [{ start: 0, end: first, delivery: "to_camera" as const, says: hooks.hooks[0].says, camera: hooks.hooks[0].camera, on_screen_text: hooks.hooks[0].on_screen_text, broll: "", delivery_notes: "" }];
  roles.forEach((role, i) => {
    const start = edges[i + 1], end = edges[i + 2];
    const budget = Math.round((target * (end - start)) / rest);
    beats.push({ start, end, delivery: "to_camera", says: fill(POOLS[role], budget, i), camera: role === "cta" ? "Hold your own sketchbook against the tote opening." : "Film the sketchbook test in one continuous take.",
      on_screen_text: role === "cta" ? "Try it with your book" : "", broll: "", delivery_notes: "" });
  });
  const shots = beats.map((b, i) => ({ n: i + 1, timestamp: `${b.start}-${b.end}s`, duration_s: b.end - b.start,
    purpose: i === 0 ? "Open on the question" : "Show the fit", framing: "Close", angle: "Overhead", action: b.camera,
    product_placement: "Centre of frame", lighting: "Window light", props: ["Sketchbook"], movement: "Still", audio: "Spoken line" }));
  return { beats, shots, filming_checklist: ["Wipe the camera lens", "Use window light", "Have the sketchbook ready", "Film the test in one continuous take"] };
}

const review = {
  claims: [
    { wording: "Open top", evidence_ids: [] as string[], status: "needs_confirmation", qualification: "Confirm against the product." },
    { wording: "Two straps", evidence_ids: [] as string[], status: "needs_confirmation", qualification: "Confirm against the product." },
    { wording: "Holds a sketchbook flat", evidence_ids: [], status: "needs_confirmation", qualification: "Film the test and show the real result. Do not say it fits until it does." },
  ],
  script_fixes: [],
  creator_guidance: {
    dos: ["Film in window light", "Show the sketchbook against the opening", "Say what actually happens", "Mention a paid partnership if there is one"],
    donts: ["Say it fits every sketchbook", "Invent a result", "Promise a size the product page doesn't state", "Use another brand's bag"],
    can_adapt: ["Which sketchbook you use"], must_say_exact: [],
  },
  compliance: { disclosure: "If this is a paid partnership, show a clear disclosure such as #ad near the start. General guidance, not legal advice.", flags: ["MOCK PROVIDER: sample content, not generated from your product."] },
};

/** The pipeline sends the same first user message to a stage on every retry, so it identifies the stage. */
function stageOf(messages: ChatMessage[]): "research" | "strategy" | "hooks" | "script" | "review" | "polish" | "other" {
  const m = messages.find((x) => x.role === "user")?.content ?? "";
  if (m.includes("TASK: Extract the product facts")) return "research";
  if (m.includes("Product facts already extracted")) return "strategy";
  if (m.includes("Script beats (index from 0)")) return "review";
  if (/Supplied product facts \(the only product claims allowed\)/.test(m)) return "polish";
  if (m.includes("Chosen opening hook")) return "script";
  if (m.includes("Strategy:") && m.includes("Facts:")) return "hooks";
  return "other";
}

export function mockProvider(opts: { delayMs?: number } = {}): Provider {
  const delay = opts.delayMs ?? 0;
  return {
    name: "mock", model: "offline-sample",
    async chat(messages) {
      if (delay) await new Promise((r) => setTimeout(r, delay));
      const joined = messages.map((x) => x.content).join("\n");
      const seconds = Number(joined.match(/Video duration \(seconds\)"?\s*:?\s*"?(\d+)/)?.[1] ?? joined.match(/(\d+)\s*(?:seconds|s)\b/)?.[1] ?? 20);
      const stage = stageOf(messages);
      const userText = (() => { const m = joined.match(/<source kind="user_supplied">([\s\S]*?)<\/source>/); try { return m ? String(JSON.parse(m[1].replace(/\\u003c/g, "<").replace(/\\u003e/g, ">"))) : ""; } catch { return ""; } })();
      const body: unknown = stage === "research" ? researchFor(userText) : stage === "strategy" ? plan : stage === "hooks" ? hooks
        : stage === "script" ? script(seconds) : stage === "review" ? review
        : stage === "polish" ? { beats: script(seconds).beats.map((b, i) => ({ beat: i + 1, says: b.says, camera: b.camera })).slice(1) } : {};
      return { text: JSON.stringify(body), usage: { prompt_tokens: 0, completion_tokens: 0 } };
    },
  };
}
