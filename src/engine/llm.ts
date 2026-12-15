/**
 * Provider-independent chat interface. One provider is wired up (NVIDIA's
 * OpenAI-compatible API); others implement the same `Provider` shape.
 * Keys are read server-side from the environment and never logged.
 */

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
export type ChatResult = { text: string; usage: { prompt_tokens: number; completion_tokens: number } };
/** thinking: false asks reasoning models to answer directly (faster, cheaper) for factual stages. */
export type ChatOptions = { temperature?: number; maxTokens?: number; timeoutMs?: number; thinking?: boolean };

export interface Provider {
  name: string;
  model: string;
  chat(messages: ChatMessage[], opts?: ChatOptions): Promise<ChatResult>;
}

export class ProviderError extends Error {
  constructor(message: string, public kind: "auth" | "rate_limit" | "overloaded" | "timeout" | "bad_model" | "empty" | "other", public retryable: boolean) {
    super(message);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** OpenAI-compatible chat completions (NVIDIA, DeepSeek and OpenAI all speak this). */
export function openAICompatible(cfg: { name: string; baseUrl: string; apiKey: string; model: string; supportsThinkingToggle?: boolean }): Provider {
  return {
    name: cfg.name,
    model: cfg.model,
    async chat(messages, opts = {}) {
      const maxAttempts = 3;
      let last: ProviderError | undefined;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 240_000);
        try {
          const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
            method: "POST",
            signal: ctrl.signal,
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${cfg.apiKey}` },
            body: JSON.stringify({
              model: cfg.model,
              messages,
              temperature: opts.temperature ?? 0.6,
              max_tokens: opts.maxTokens ?? 8000,
              ...(cfg.supportsThinkingToggle && opts.thinking !== undefined ? { chat_template_kwargs: { enable_thinking: opts.thinking } } : {}),
            }),
          });
          const body = await res.text();
          if (!res.ok) {
            const brief = body.slice(0, 300);
            if (res.status === 401 || res.status === 403) throw new ProviderError(`Provider rejected the API key (${res.status}).`, "auth", false);
            if (res.status === 404 || res.status === 410) throw new ProviderError(`Model "${cfg.model}" is not available (${res.status}): ${brief}`, "bad_model", false);
            if (res.status === 429) throw new ProviderError("Provider rate limit reached.", "rate_limit", true);
            if (res.status >= 500) throw new ProviderError(`Provider overloaded or failing (${res.status}): ${brief}`, "overloaded", true);
            throw new ProviderError(`Provider error ${res.status}: ${brief}`, "other", false);
          }
          const json = JSON.parse(body);
          const text: string = json?.choices?.[0]?.message?.content ?? "";
          if (!text.trim()) throw new ProviderError("Provider returned an empty response.", "empty", true);
          return {
            text,
            usage: {
              prompt_tokens: json?.usage?.prompt_tokens ?? 0,
              completion_tokens: json?.usage?.completion_tokens ?? 0,
            },
          };
        } catch (e: any) {
          last =
            e instanceof ProviderError
              ? e
              : e?.name === "AbortError"
                ? new ProviderError("Provider timed out.", "timeout", true)
                : new ProviderError(`Network error: ${e?.cause?.code ?? e?.message ?? e}`, "other", true);
          if (!last.retryable || attempt === maxAttempts) throw last;
          await sleep(2000 * 2 ** (attempt - 1));
        } finally {
          clearTimeout(timer);
        }
      }
      throw last!;
    },
  };
}

export function providerFromEnv(): Provider {
  const key = process.env.NVIDIA_API_KEY;
  if (!key) throw new ProviderError("NVIDIA_API_KEY is not set. Add it to your environment (never to client code).", "auth", false);
  return openAICompatible({
    name: "nvidia",
    baseUrl: process.env.NVIDIA_BASE_URL ?? "https://integrate.api.nvidia.com/v1",
    apiKey: key,
    model: process.env.BRIEFCRAFT_MODEL ?? "nvidia/nemotron-3.5-super-vl-120b-a12b",
    supportsThinkingToggle: true,
  });
}

/** Pull the JSON object out of a model reply (handles ```json fences and <think> blocks). */
export function extractJson(text: string): unknown {
  let t = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) t = fence[1];
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("No JSON object found in the model reply (it may be truncated).");
  return JSON.parse(t.slice(start, end + 1));
}
