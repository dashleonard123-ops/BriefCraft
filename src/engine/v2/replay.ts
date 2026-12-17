import { ProviderError, type ChatMessage, type Provider } from "../llm.js";

export type V2Stage = "read" | "direct" | "write" | "edit" | "rewrite" | "hookfix" | "other";

export function stageOfV2(messages: ChatMessage[]): V2Stage {
  const m = messages.find((x) => x.role === "user")?.content ?? "";
  if (m.startsWith("TASK 1 of 4")) return "read";
  if (m.startsWith("TASK 2 of 4")) return "direct";
  if (m.startsWith("TASK 3 of 4")) return "write";
  if (m.startsWith("TASK 4 of 4")) return "edit";
  if (m.startsWith("TASK: REWRITE")) return "rewrite";
  if (m.startsWith("TASK: REPLACE")) return "hookfix";
  return "other";
}

export type Script = Partial<Record<V2Stage, unknown | unknown[] | ((n: number, prompt: string) => unknown)>>;

/**
 * A provider that replays recorded or hand-written replies by stage. It never touches the network.
 * Token counts are estimated at 3.9 characters per token, the ratio that reproduced the logged usage of a live run.
 */
export function replayProvider(script: Script, opts: { missing?: "error" | "unavailable" } = {}) {
  const seen: { stage: V2Stage; prompt: string; system: string }[] = [];
  const counts: Partial<Record<V2Stage, number>> = {};
  const provider: Provider = {
    name: "replay", model: "offline-replay",
    async chat(messages) {
      const stage = stageOfV2(messages);
      const n = (counts[stage] = (counts[stage] ?? 0) + 1);
      const user = messages.find((x) => x.role === "user")?.content ?? "";
      seen.push({ stage, prompt: user, system: messages.find((x) => x.role === "system")?.content ?? "" });
      let reply = script[stage];
      if (typeof reply === "function") reply = (reply as (n: number, p: string) => unknown)(n, user);
      else if (Array.isArray(reply)) reply = reply[Math.min(n - 1, reply.length - 1)];
      if (reply === undefined) {
        // "unavailable" models a stage the recorded run never made: the engine sees a provider that cannot answer, as it would if a model were down.
        if (opts.missing === "unavailable") throw new ProviderError(`no recorded reply for the ${stage} step`, "other", false);
        throw new Error(`no scripted reply for ${stage}`);
      }
      const text = typeof reply === "string" ? reply : JSON.stringify(reply);
      const inChars = messages.reduce((a, m) => a + m.content.length, 0);
      return { text, usage: { prompt_tokens: Math.round(inChars / 3.9), completion_tokens: Math.round(text.length / 3.9) }, ms: 1 };
    },
  };
  return { provider, seen, counts };
}
