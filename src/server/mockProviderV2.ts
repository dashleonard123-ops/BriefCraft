import type { Provider } from "../engine/llm.js";
import { stageOfV2 } from "../engine/v2/replay.js";

/** Offline stand-in for the v2 engine: fixed, generic, valid replies built from what the prompt contains. No network, no credits. */
export function mockProviderV2(opts: { delayMs?: number } = {}): Provider {
  return {
    name: "mock", model: "offline-sample-v2",
    async chat(messages) {
      if (opts.delayMs) await new Promise((r) => setTimeout(r, opts.delayMs));
      const user = messages.find((m) => m.role === "user")?.content ?? "";
      const stage = stageOfV2(messages);
      const supplied = (() => { const m = user.match(/<source kind="user_supplied">([\s\S]*?)<\/source>/); try { return m ? String(JSON.parse(m[1].replace(/\\u003c/g, "<").replace(/\\u003e/g, ">"))) : ""; } catch { return ""; } })();
      const sentences = supplied.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => s.length > 8).slice(0, 4);
      const name = (user.match(/"Product name":"([^"]+)"/)?.[1] ?? supplied.split(/[,.]/)[0].split(" ").slice(0, 3).join(" ")) || "the product";
      let body: unknown = {};
      if (stage === "read") {
        body = { product: { name, brand: "", category: "product", summary: supplied.slice(0, 200) || "Sample product." },
          evidence: (sentences.length ? sentences : [supplied || "Sample product"]).map((s, i) => ({ id: `e${i + 1}`, fact: s.replace(/[.!?]+$/, ""), label: "customer_supplied", source: "user input", excerpt: s.slice(0, 120) })),
          assumptions: ["MOCK PROVIDER: sample output, not generated from your product."], interesting: [] };
      } else if (stage === "direct") {
        const ids = [...user.matchAll(/^(c\d+) [VC] /gm)].map((m) => m[1]);
        const angle = user.match(/ANGLES OFFERED FOR THIS PRODUCT[^\n]*\n- (\w+):/)?.[1] ?? "product_exploration";
        const concept = (id: string) => ({ id, angle, viewer: "Someone deciding whether this suits them", motivation: "Wants to see it before choosing", objection: "Will it do what the page says?", basis: ids.slice(0, 2).length ? ids.slice(0, 2) : ["c1"], interesting_because: "One documented detail, shown", tension: `What does ${name} do in use?`, technique: "Show one detail, then ask the question", opening_visual: "Hands hold the product to camera", hook_promise: "A look at one documented detail", story: ["hook", "setup", "proof", "payoff", "next_step"], product_entry: "Beat 2, in hand", demo: "Hold the product up and show the detail on camera", left_open: "", payoff: "What the page says, shown", cta_reason: "The viewer can compare with their own", may_not_claim: ["results"], lesson_use: { lesson: "none", principle: "", applies_as: "", shown_in_beat: 2 } });
        const offered = [...(user.split("ANGLES OFFERED FOR THIS PRODUCT")[1] ?? "").split("\n\n")[0].matchAll(/^- (\w+):/gm)].map((x) => x[1]);
        body = { concepts: [concept("A"), { ...concept("B"), angle: offered[1] ?? angle }].slice(0, Math.min(2, Math.max(1, offered.length))), recommended: "A",
          hooks: [`What does ${name} do?`, `Is ${name} worth a look?`, `Let's look at ${name}.`, `What's in ${name}?`, `Does ${name} fit?`].map((s) => ({ angle, says: s, camera: "Hands hold the product to camera", on_screen_text: "A closer look" })) };
      } else if (stage === "write") {
        const rows = [...user.matchAll(/^(B\d+) (\d+)-(\d+)s (\w+):/gm)].map((m) => ({ id: m[1], purpose: m[4] }));
        const words: Record<string, string> = { setup: `Here's ${name}. I'm holding it up so you can see the label.`, proof: "The page says what it says, so I'm reading it out and showing you the detail.", turn: "Now let's see how it looks in use.", payoff: "That's what the page shows, and nothing more.", observation: "", next_step: "Check the page against what you need." };
        body = { beats: rows.map((r) => ({ id: r.id, says: r.purpose === "hook" ? "x" : words[r.purpose] ?? "Let's see.", camera: "Creator holds the product to camera", on_screen_text: "", delivery_notes: "" })),
          shots: rows.map((r) => ({ covers: [r.id], framing: "Medium shot, phone steady", action: "Holds the product to camera", placement: "Label facing camera", props: ["the product"], audio: "talk to camera, quiet room" })),
          checklist: ["Product label readable", "Hands steady", "Quiet room"] };
      } else if (stage === "edit") {
        body = { verdicts: ["hook_curiosity", "promise_delivered", "beat_logic", "sounds_spoken", "product_natural", "filmable", "earns_place", "benefits_supported", "cta_reason", "lesson_applied"].map((c) => ({ criterion: c, verdict: "pass", quote: "", reason: "", fix_hint: "" })) };
      }
      return { text: JSON.stringify(body), usage: { prompt_tokens: 0, completion_tokens: 0 } };
    },
  };
}
