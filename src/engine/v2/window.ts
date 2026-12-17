/**
 * Keep the part of a page that describes the product. The extraction call used to read the first 15,000 characters,
 * and on a typical shop page most of that is the navigation menu. This keeps the meta description, the structured data
 * (price, availability, description) and every body line that mentions the product or carries a measurement, capped.
 * If too little survives, the whole text is returned: it never trades facts for tokens.
 */
export function windowProductText(text: string, title: string, opts: { cap?: number; minKept?: number } = {}): { text: string; windowed: boolean } {
  const cap = opts.cap ?? 6000, minKept = opts.minKept ?? 800;
  const lines = text.split("\n");
  const stop = new Set(["the", "and", "for", "with", "from", "this", "that", "your", "all", "our", "shop", "buy", "online"]);
  const toks = (title.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []).filter((w) => !stop.has(w));
  const keep: string[] = [];
  let inLd = false;
  for (const line of lines) {
    const l = line.trim();
    if (!l) continue;
    if (/^Structured data:/.test(l)) inLd = true;
    else if (inLd && !/^[\[\]{}",]|^\w+"\s*:/.test(l)) inLd = false;
    const head = /^(Meta description:|Structured data:)/.test(l) || inLd;
    const lower = l.toLowerCase();
    const hits = toks.filter((t) => lower.includes(t)).length;
    const measured = /\b\d+(?:\.\d+)?\s?(?:ml|l|g|kg|mg|oz|cm|mm|washes|loads|%|aud|usd|nzd|gbp|cad)\b|\$\s?\d/i.test(l);
    const prose = l.length > 60 && /[.!?]/.test(l) && /\b(is|are|has|have|made|suitable|contains|includes|ingredients|use|for)\b/i.test(l);
    if (head || (hits >= Math.min(2, toks.length) && l.length < 900) || (measured && l.length < 700) || (prose && hits >= 1 && l.length < 900)) keep.push(l);
  }
  const joined = keep.join("\n").slice(0, cap);
  if (joined.length < minKept) return { text, windowed: false };
  return { text: joined, windowed: joined.length < text.length };
}
