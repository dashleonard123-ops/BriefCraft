import { assertPublicUrl } from "../engine/fetchProduct.js";
import type { BriefInput } from "../engine/schema.js";
import { marketCode, marketFromUrl } from "../engine/market.js";

export const PLATFORMS = ["TikTok", "Instagram Reels", "YouTube Shorts", "Facebook and Instagram ads"] as const;
export const DURATIONS = [15, 20, 30, 40, 60] as const;

const clean = (v: unknown, max: number): string => {
  if (typeof v !== "string") return "";
  // Drop control characters except newlines and tabs, then trim and cap the length.
  return v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max);
};

export type Checked = { ok: true; input: BriefInput } | { ok: false; errors: Record<string, string> };

/** Turn the form body into engine input. Only known fields pass through, and every field is length-capped. */
export async function checkRequest(body: unknown): Promise<Checked> {
  const errors: Record<string, string> = {};
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false, errors: { form: "Send the form fields as a JSON object." } };
  const b = body as Record<string, unknown>;
  const url = clean(b.url, 2048);
  const description = clean(b.description, 4000);
  const audience = clean(b.audience, 300);
  const tone = clean(b.tone, 200);
  const objective = clean(b.objective, 300);
  const talking = clean(b.talking_points, 1200);
  const cta = clean(b.call_to_action, 300);
  const platform = clean(b.platform, 60) || "TikTok";
  const market = marketCode(clean(b.market, 40));
  const duration = b.duration_s === undefined || b.duration_s === "" ? 30 : Number(b.duration_s);

  if (!url && description.length < 10) errors.description = "Add a product link, or describe the product in a sentence or two.";
  if (description && description.length < 10) errors.description = "Add a little more detail about the product.";
  if (!Number.isInteger(duration) || duration < 10 || duration > 90) errors.duration_s = "Choose a length between 10 and 90 seconds.";
  if (!market) errors.market = marketFromUrl(url) ? "Confirm the market this campaign is for." : "Choose the market this campaign is for.";
  if (!(PLATFORMS as readonly string[]).includes(platform)) errors.platform = "Choose one of the listed platforms.";
  if (url) {
    try { await assertPublicUrl(url); } catch (e: any) { errors.url = String(e?.message ?? "That link can't be used."); }
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  const input: BriefInput = {
    platform, duration_s: duration, market: market!,
    ...(url ? { url } : {}), ...(description ? { product_info: description } : {}),
    ...(audience ? { audience } : {}), ...(tone ? { creator_style: tone } : {}), ...(objective ? { objective } : {}),
    ...(talking ? { must_say: talking } : {}),
    // The engine treats notes as customer-supplied text, so a destination written here counts as supplied.
    ...(cta ? { notes: `Requested call to action: ${cta}` } : {}),
  };
  return { ok: true, input };
}
