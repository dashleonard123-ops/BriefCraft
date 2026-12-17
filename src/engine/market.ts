/**
 * Campaign market. One place decides language, spelling, currency, measurements and advertising-disclosure
 * guidance, so the prompt, the checks and the review all agree. The market is chosen by the customer. It is never
 * silently assumed, and where the product can be bought is never assumed at all.
 */
export type MarketCode = "AU" | "NZ" | "US" | "UK" | "CA";

export type MarketProfile = {
  code: MarketCode; name: string;
  language: string;        // BCP 47-style tag used in prompts
  spelling: "en-AU" | "en-NZ" | "en-US" | "en-GB" | "en-CA";
  currency: { code: string; symbol: string; spoken: string };
  measurement: "metric" | "us";
  /** Guidance only. These are not legal advice and are labelled that way in the brief. */
  disclosure: string;
  advertisingBodies: string[];
  culture: string;
};

const BASE = "Guidance, not legal advice.";
export const MARKETS: Record<MarketCode, MarketProfile> = {
  AU: {
    code: "AU", name: "Australia", language: "en-AU", spelling: "en-AU", currency: { code: "AUD", symbol: "$", spoken: "dollars" }, measurement: "metric",
    advertisingBodies: ["ACCC", "Ad Standards (AANA Code of Ethics)"],
    disclosure: `Make any paid or gifted relationship clear at the start of the video, for example "#ad" or "paid partnership with <brand>". Australian guidance comes from the ACCC and Ad Standards (AANA Code of Ethics): advertising must be clearly identifiable as advertising. ${BASE}`,
    culture: "Natural Australian English. Use ordinary words an Australian would; do not force slang such as 'arvo' or 'mate'.",
  },
  NZ: {
    code: "NZ", name: "New Zealand", language: "en-NZ", spelling: "en-NZ", currency: { code: "NZD", symbol: "$", spoken: "dollars" }, measurement: "metric",
    advertisingBodies: ["Advertising Standards Authority (NZ)", "Commerce Commission"],
    disclosure: `Make any paid or gifted relationship clear at the start of the video, for example "#ad" or "paid partnership with <brand>". New Zealand guidance comes from the Advertising Standards Authority and the Commerce Commission (Fair Trading Act): advertising must be identifiable and not misleading. ${BASE}`,
    culture: "Natural New Zealand English. Do not force slang.",
  },
  US: {
    code: "US", name: "United States", language: "en-US", spelling: "en-US", currency: { code: "USD", symbol: "$", spoken: "dollars" }, measurement: "us",
    advertisingBodies: ["FTC"],
    disclosure: `Disclose any material connection clearly and conspicuously near the start of the video, for example "#ad" or "paid partnership with <brand>", as the FTC's Endorsement Guides expect. ${BASE}`,
    culture: "Natural American English. Do not force slang.",
  },
  UK: {
    code: "UK", name: "United Kingdom", language: "en-GB", spelling: "en-GB", currency: { code: "GBP", symbol: "£", spoken: "pounds" }, measurement: "metric",
    advertisingBodies: ["ASA (CAP Code)", "CMA"],
    disclosure: `Label the video clearly as an ad at the start, for example "#ad", as the ASA and CAP Code and the CMA expect for paid or gifted content. ${BASE}`,
    culture: "Natural British English. Do not force slang.",
  },
  CA: {
    code: "CA", name: "Canada", language: "en-CA", spelling: "en-CA", currency: { code: "CAD", symbol: "$", spoken: "dollars" }, measurement: "metric",
    advertisingBodies: ["Ad Standards (Canada)", "Competition Bureau"],
    disclosure: `Disclose any material connection clearly at the start of the video, for example "#ad" or "paid partnership with <brand>". Canadian guidance comes from Ad Standards (influencer marketing disclosure guidelines) and the Competition Bureau. ${BASE}`,
    culture: "Natural Canadian English. Do not force slang.",
  },
};

export const MARKET_LIST = Object.values(MARKETS).map(({ code, name }) => ({ code, name }));

const ALIASES: Record<string, MarketCode> = {
  au: "AU", aus: "AU", australia: "AU", "en-au": "AU", nz: "NZ", "new zealand": "NZ", "en-nz": "NZ",
  us: "US", usa: "US", "united states": "US", america: "US", "en-us": "US", uk: "UK", gb: "UK", "united kingdom": "UK", britain: "UK", "en-gb": "UK",
  ca: "CA", canada: "CA", "en-ca": "CA",
};
export function marketCode(value?: string): MarketCode | undefined {
  return ALIASES[(value ?? "").trim().toLowerCase()];
}

/** A hint from the link's domain. It only suggests a market. The customer still chooses. */
export function marketFromUrl(url?: string): MarketCode | undefined {
  let host = "";
  try { host = new URL(url ?? "").hostname.toLowerCase(); } catch { return undefined; }
  if (/\.(com|net|org)\.au$|\.au$/.test(host)) return "AU";
  if (/\.(co|org|net)\.nz$|\.nz$/.test(host)) return "NZ";
  if (/\.(co|org)\.uk$|\.uk$/.test(host)) return "UK";
  if (/\.ca$/.test(host)) return "CA";
  return undefined;
}

export type Resolved = { profile: MarketProfile; source: "customer" | "link" | "default"; note?: string };

/** `given` is what the customer chose, if anything. Without a choice the link's domain decides; with neither the engine's legacy default (US) is used and said so. */
export function resolveMarket(given: string | undefined, explicit: boolean, url?: string): Resolved {
  const chosen = explicit ? marketCode(given) : undefined;
  if (chosen) {
    const hint = marketFromUrl(url);
    return { profile: MARKETS[chosen], source: "customer", note: hint && hint !== chosen ? `The link looks like a ${MARKETS[hint].name} site, but the campaign market is ${MARKETS[chosen].name}. Check the product is sold there.` : undefined };
  }
  const hint = marketFromUrl(url);
  if (hint) return { profile: MARKETS[hint], source: "link", note: `No market was chosen, so ${MARKETS[hint].name} was taken from the link's domain.` };
  return { profile: MARKETS.US, source: "default", note: "No market was chosen and the link doesn't show one, so United States settings were used. Choose a market to change this." };
}

/** What the writing stages need to know, as data. */
export function marketBlock(p: MarketProfile): string {
  return [
    `CAMPAIGN MARKET: ${p.name}.`,
    `- Write ${p.spelling} spelling and vocabulary. ${p.culture}`,
    `- Currency is ${p.currency.code} (${p.currency.symbol}); say "${p.currency.spoken}" aloud. Never convert or invent a price.`,
    `- Use ${p.measurement === "metric" ? "metric units (ml, g, cm)" : "US units"} exactly as the supplied facts give them.`,
    "- Never say or imply where, how or whether the product can be bought unless a supplied fact says so. A shop's country is not evidence of availability elsewhere.",
  ].join("\n");
}

const US_TO_UK: [RegExp, string][] = [
  [/\bcolor(s|ed|ful)?\b/i, "colour"], [/\bflavor(s|ed|ful)?\b/i, "flavour"], [/\borganiz(e|es|ed|ing|er|ers)\b/i, "organise"],
  [/\bfavorite(s)?\b/i, "favourite"], [/\bliter(s)?\b/i, "litre"], [/\bmeter(s)?\b/i, "metre"], [/\bcenter(s|ed)?\b/i, "centre"],
  [/\bgray\b/i, "grey"], [/\bmom\b/i, "mum"], [/\brealiz(e|es|ed|ing)\b/i, "realise"], [/\bmoisturiz(e|er|ers|ing)\b/i, "moisturis"],
  [/\bcookies?\b/i, "biscuit"], [/\bdiaper(s)?\b/i, "nappy"], [/\bsneakers?\b/i, "trainers"], [/\bfall\b(?= (season|clothes|colou?rs))/i, "autumn"],
];
const UK_TO_US: [RegExp, string][] = [
  [/\bcolour(s|ed|ful)?\b/i, "color"], [/\bflavour(s|ed|ful)?\b/i, "flavor"], [/\borganis(e|es|ed|ing|er|ers)\b/i, "organize"],
  [/\bfavourite(s)?\b/i, "favorite"], [/\blitre(s)?\b/i, "liter"], [/\bmetre(s)?\b/i, "meter"], [/\bcentre(s|d)?\b/i, "center"],
  [/\bgrey\b/i, "gray"], [/\bmum\b/i, "mom"], [/\brealis(e|es|ed|ing)\b/i, "realize"], [/\bmoisturis(e|er|ers|ing)\b/i, "moisturiz"],
];

/** Spelling that doesn't match the market. A warning, never a blocker: product names and quoted wording keep their own spelling. */
export function spellingWarnings(lines: readonly string[], p: MarketProfile): string[] {
  const table = p.spelling === "en-US" ? UK_TO_US : p.spelling === "en-CA" ? [] : US_TO_UK;
  const out: string[] = [];
  lines.forEach((line, i) => { for (const [re, want] of table) { const m = line.match(re); if (m) out.push(`Beat ${i + 1} uses "${m[0]}"; ${p.name} copy would use "${want}".`); } });
  return out;
}

const NON_METRIC = /\b(ounces?|oz|inch(es)?|feet|foot|pounds?|lbs?|fahrenheit|gallons?|fluid ounces?)\b/i;
/** US units in the dialogue of a metric market, unless a supplied fact uses them. */
export function unitWarnings(lines: readonly string[], facts: readonly string[], p: MarketProfile): string[] {
  if (p.measurement !== "metric") return [];
  const factText = facts.join(" ");
  const out: string[] = [];
  lines.forEach((line, i) => { const m = line.match(NON_METRIC); if (m && !new RegExp(`\\b${m[0]}\\b`, "i").test(factText)) out.push(`Beat ${i + 1} uses "${m[0]}", but ${p.name} copy uses metric units.`); });
  return out;
}
