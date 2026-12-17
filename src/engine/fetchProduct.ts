import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/**
 * Fetch a product page safely. Page content is untrusted DATA: it is passed
 * to the model inside <source> tags and the model is told to ignore any
 * instructions inside it.
 */

const MAX_BYTES = 2_000_000;
const MAX_TEXT = 15_000;

function isPrivateIp(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80")) return true;
    const m = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    return m ? isPrivateIp(m[1]) : false;
  }
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224
  );
}

export async function assertPublicUrl(raw: string): Promise<URL> {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new Error("That doesn't look like a valid URL.");
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error("Only http and https links are supported.");
  if (u.username || u.password) throw new Error("Links with embedded credentials are not allowed.");
  if (u.port && !["80", "443", ""].includes(u.port)) throw new Error("Only standard web ports are allowed.");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".localhost"))
    throw new Error("Private or internal addresses are not allowed.");
  if (isIP(host)) {
    if (isPrivateIp(host)) throw new Error("Private or internal addresses are not allowed.");
    return u;
  }
  try {
    const addrs = await lookup(host, { all: true });
    if (addrs.some((a) => isPrivateIp(a.address))) throw new Error("Private or internal addresses are not allowed.");
  } catch (e: any) {
    // Behind an outbound proxy, local DNS may not resolve public hosts; the proxy resolves them instead.
    if (e?.message?.startsWith("Private")) throw e;
    if (!process.env.HTTPS_PROXY && !process.env.https_proxy) throw new Error(`Couldn't find that website (${host}).`);
  }
  return u;
}

export function htmlToText(html: string): { title: string; text: string } {
  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").trim();
  // Keep JSON-LD product data: it often has the cleanest specs.
  const ld = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1].trim()).join("\n");
  const metaDesc = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i)?.[1] ?? "";
  const body = html
    .replace(/<(script|style|noscript|svg|iframe)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|li|h\d|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
  const text = [metaDesc && `Meta description: ${metaDesc}`, ld && `Structured data: ${ld.slice(0, 4000)}`, body].filter(Boolean).join("\n\n");
  return { title, text: text.slice(0, MAX_TEXT) };
}

export async function fetchProductPage(raw: string): Promise<{ url: string; title: string; text: string }> {
  let url = await assertPublicUrl(raw);
  for (let hop = 0; hop < 4; hop++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12_000);
    try {
      const res = await fetch(url, {
        redirect: "manual",
        signal: ctrl.signal,
        headers: { "User-Agent": "Mozilla/5.0 (compatible; BriefcraftBot/0.1)", Accept: "text/html,application/xhtml+xml" },
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
        url = await assertPublicUrl(new URL(res.headers.get("location")!, url).toString());
        continue;
      }
      if (!res.ok) throw new Error(`The page returned an error (${res.status}).`);
      const type = res.headers.get("content-type") ?? "";
      if (!type.includes("html") && !type.includes("text")) throw new Error("That link isn't a web page.");
      const reader = res.body!.getReader();
      const chunks: Uint8Array[] = [];
      let size = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > MAX_BYTES) { await reader.cancel(); break; }
        chunks.push(value);
      }
      const html = Buffer.concat(chunks).toString("utf8");
      const { title, text } = htmlToText(html);
      if (text.length < 200) throw new Error("The page didn't have enough readable text (it may need JavaScript to load).");
      return { url: url.toString(), title, text };
    } catch (e: any) {
      if (e?.name === "AbortError") throw new Error("The page took too long to load.");
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error("Too many redirects.");
}

/**
 * Facts that sit in the page's own structured data and can be quoted exactly: the listed price and currency, and the
 * listed availability. The model sometimes leaves a price on the page unmarked ("needs confirmation"), so these are
 * read deterministically from the same text the model sees, with the matching quote as the excerpt.
 */
export function structuredFacts(text: string): { fact: string; excerpt: string; kind: "price" | "availability" }[] {
  const out: { fact: string; excerpt: string; kind: "price" | "availability" }[] = [];
  const price = text.match(/"price"\s*:\s*"?(\d+(?:\.\d{1,2})?)"?/);
  const cur = text.match(/"priceCurrency"\s*:\s*"([A-Z]{3})"/);
  if (price && Number(price[1]) > 0) out.push({ kind: "price", fact: `Listed price: ${price[1]}${cur ? ` ${cur[1]}` : ""}`, excerpt: price[0] });
  const av = text.match(/"availability"\s*:\s*"https?:\/\/schema\.org\/(InStock|OutOfStock|PreOrder|SoldOut|Discontinued|LimitedAvailability)"/i);
  if (av) out.push({ kind: "availability", fact: `Listed availability at this shop: ${av[1].replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase()}`, excerpt: av[0] });
  return out;
}
