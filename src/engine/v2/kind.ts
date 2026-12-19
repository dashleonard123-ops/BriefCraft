/**
 * Product-kind classification for the v2 engine: physical, software or service.
 *
 * The three kinds decide which research techniques may be offered, how a demonstration is judged, and which universal lesson applies, so a wrong
 * kind quietly changes a brief. The old rule (inferKind in techniques.ts, still used by the v1 engine, untouched) let one word decide: "studio",
 * "class", "repair" or "service" made a lamp, a ring and a repair kit services; "platform", "extension" or "plugin" made shoes, a cord and an air
 * freshener software; and a dog-walking service with no such word was a physical product by default.
 *
 * This classifier scores EVIDENCE. Several weak cues add up; a single ambiguous word cannot decide alone; a word that is a false friend in a
 * known compound ("platform shoes") is removed first; a hardware noun in the product's NAME outweighs service and software words in its facts
 * (a smart bulb that has an app is still a bulb). A digital product (an ebook, a template pack, a preset bundle, a recorded course) has no physical
 * form and nothing to hold, so it is classed as "software": it is shown on a screen. When the evidence is thin the answer stays "physical" (the
 * previous default) but the confidence is "low", and callers can see why.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const LEX = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "library", "product-kind-lexicon.json"), "utf8")) as { strongNouns: string; weakNouns: string; falseFriends: string };
export type ProductKind = "physical" | "software" | "service";
export type KindResult = { kind: ProductKind; confidence: "high" | "medium" | "low"; scores: Record<ProductKind, number>; reasons: string[] };

/** Compounds in which a service or software word is an adjective on a physical thing. Removed before scoring. */
const FALSE_FRIENDS = new RegExp(`\\b(?:${LEX.falseFriends})\\b`, "gi");
/** Nouns for things a person holds. STRONG ones decide the kind when they end the name (its head noun); WEAK ones are also used for non-physical things ("tool", "box", "kit"). */
const STRONG_NOUN = new RegExp(`\\b(?:${LEX.strongNouns})\\b`, "i");
const WEAK_NOUN = new RegExp(`\\b(?:${LEX.weakNouns})\\b`, "i");
const headWords = (name: string) => name.replace(/\(.*?\)/g, " ").replace(/\bwith (?:a |the |our )?[\w -]{0,30}$/i, " ").replace(/\b\d+[- ]?(?:pack|pcs?|piece|set)s?\b/gi, " ").trim().split(/\s+/).filter(Boolean);
/** A name that announces software or a digital product. */
const SOFT_NAME = /\b(?:project|workflow|analytics|automation|inbox|app|software|saas|platform|plug-?in|add-?on|widget|extension|editor|dashboard|browser|api|cloud|online|web|digital|ebook|e-book|template|templates|presets?|fonts?|course|newsletter|audiobook|manager|builder|database|crm|hosting|transcriber|assistant|monitor)\b/i;
const SOFT_STRONG_NAME = /\b(?:app|software|saas|plug-?in|add-?on|widget|extension|api|platform|database|crm|hosting|cloud)\b/i;
const MATERIAL = /\b(?:kg|g|ml|l|litres?|liters?|cm|mm|oz|lbs?|grams?|inch(?:es)?|fabric|cotton|linen|wool|leather|steel|stainless|ceramic|glass|plastic|silicone|bamboo|wood(?:en)?|oak|rattan|enamel|stoneware|canvas|brass|silver|aluminium|aluminum|rubber|foam|battery|charge|charging|mains|socket|usb|weighs?|sizes?|colou?rs?|folds?|machine washable|dishwasher|refill|zip|pockets?|straps?|handles?|lids?|sole|upper|water[- ](?:resistant|proof)|pack of|set of|per charge|shipped|ships|delivered|scent|flavou?r)\b/gi;

const SOFT = /\b(?:app|apps|software|saas|platform|plug-?in|extension|browser|chrome|firefox|safari|api|dashboard|sync(?:s|ed)?|log ?in|logins?|accounts?|cloud|ios|android|windows|macos|mac|linux|web ?app|integrations?|integrates|export(?:s)? to|import(?:s)?|free plan|per[- ]user|users?|editor|workspace|notifications?|alerts?|autofill|encrypt\w*|ai|offline|online (?:editor|tool|form)|hosted|embed(?:s|ded)?|plans?|upload|subscription plan|drag-and-drop|real-time|uptime|bank feed|connects to|permissions?|collaborat\w+|seats?|free for up to \d+|up to \d+ (?:people|users|members)|managed|backups?|pay per use|pay as you \w+|postgres|sql|server|hosting|ssl|deploy|conversations|integrates|screen sharing|video calls?|calls up to \d+|desktop|timelines?|reports on|transcripts?|summar(?:y|ise|ises|ize))\b/gi;
const DIGITAL = /\b(?:instant (?:digital )?download|digital download|downloadable|download(?:s)? after purchase|pdf|ebook|e-book|templates?|presets?|printables?|fonts?|wav|mp3|royalty[- ]free|self[- ]paced|video (?:lessons?|course)|recorded|recordings|lifetime access|editable|audiobook|sample packs?|sound packs?|stock (?:photos?|music|video)|spreadsheet|notion|figma|canva|lightroom|digital files?|no physical item|newsletter|archive access|jpg|svg|png|stl|3d models?|model files|sprites?|wallpapers?|download after purchase|access any time|commercial licen[cs]e|high-resolution (?:images|downloads))\b/gi;
const SERVICE = /\b(?:book(?:ing|ed|s)?|appointments?|quotes?|visits?|technicians?|crew|sessions?|lessons?|tutors?|tutoring|coach(?:es|ing)?|instructors?|trainers?|stylists?|therapists?|cleaners?|plumb(?:er|ers|ing)|electricians?|bookkeep\w*|accountants?|accounting|conveyanc\w*|solicitors?|lawyers?|agency|consultations?|consultant|call-?outs?|walkers?|walks|rounds|classes|daycare|salon|clinic|licensed|qualified|per hour|hourly|monthly report|fixed[- ](?:price|fee)|free quote|removalists?|pest control|errands?|educators|teachers?|designers? (?:build|will)|school|studio|callback|same-day|we (?:come|visit|clean|repair|build)|comes to your|come to you|on-site|mobile (?:car wash|service)|deposit secures|free first session|trial lesson|meet and greet|photograph(?:er|s) (?:the|each)|per session|per visit|written report|satisfaction check|discovery call|tour|walkers?|chef|catering|photography|dj|boarding|overnight stays|stays|vet|dentists?|hire|packages?|per[- ](?:event|day|class)|meet before|while you wait|(?:book|reserve|pick) a slot|time slots?|gardener|groom(?:ers?|ing)|painters?|inspectors?|installers?|drivers?|photographers?|pick a date|gift vouchers|check-ups|vaccinations|emergency line|coverage|gallery (?:delivered|in)|set up by|registered agent|solicitors?|term bookings|pickup|collect on)\b/gi;
const SERVICE_HEAD = /^(?:repairs?|repairing|walking|walkers?|cleaning|cleaners?|lessons?|classes|tuition|tutoring|coaching|photography|boarding|hire|catering|removals?|removalists?|painters?|plumbing|painting|mowing|washing|installation|servicing|maintenance|consulting|consultancy|training|therapy|massage|grooming|sitting|salon|clinic|studio|school|agency|practice|rounds|transfers|inspections?|styling|accounting|bookkeeping|conveyancing|tiling|detailing|errands|membership|visits|sessions|tinting|dj|chef|care|service|services)$/i;
const LIVE_HUMAN = /\b(?:one-to-one|1:1|live|tutor|coach|instructor|trainer|qualified|licensed|crew|technician|walker|stylist|with a (?:coach|tutor|trainer)|weekly video sessions|appointment|in[- ]person)\b/i;

const count = (re: RegExp, t: string) => (t.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g")) ?? []).length;

export function classifyKind(name: string, facts: string, category = ""): KindResult {
  const strip = (s: string) => s.replace(FALSE_FRIENDS, " ");
  // "for personal trainers" names who it is for, not what it is, so a trailing for/by clause is not evidence about the product itself
  const stripped = name.replace(/\s+(?:for|by)\s+.*$/i, ""); const core = stripped.trim().split(/\s+/).length >= 3 ? stripped : name;
  const n = strip(core), cat = strip(category), f = strip(facts);
  const all = `${n} ${cat} ${f}`;
  const reasons: string[] = []; const scores: Record<ProductKind, number> = { physical: 0, software: 0, service: 0 };
  const nameForNouns = core.replace(/\bwith (?:a |the |our )?(?:companion |free |mobile |phone )?app\b/gi, " ").replace(/\b(?:app[- ](?:controlled|linked|connected|enabled)|smart)\b/gi, " ");
  const words = headWords(nameForNouns); const tail = words.slice(-2).join(" "); const front = words.slice(0, -2).join(" ");
  const nsoft = strip(nameForNouns); const softName = SOFT_NAME.test(nsoft) || SOFT_NAME.test(cat);
  const strongTail = STRONG_NOUN.test(tail), strongFront = STRONG_NOUN.test(front), weakTail = WEAK_NOUN.test(tail);
  const hardwareInName = strongTail || (strongFront && !softName);
  // the evidence for software and digital products is measured first, so a brand word that is also a noun ("Field Light stock photo bundle") cannot outweigh it
  const nsn = (t: string) => Math.max(count(SOFT, t), count(SOFT_NAME, t));
  const sn0 = nsn(nsoft) + nsn(cat), sf0 = count(SOFT, f), dg0 = Math.min(4, count(DIGITAL, all) * 2);
  const softEvidence = (SOFT_STRONG_NAME.test(nsoft) ? 6 : sn0 ? 3 : 0) + Math.min(4, sf0) + dg0;
  const lastWord = words[words.length - 1] ?? ""; if (SERVICE_HEAD.test(lastWord) && dg0 < 4) { scores.service += 5; reasons.push("the name ends in a service word"); }
  if (strongTail && !(SERVICE_HEAD.test(lastWord) && dg0 < 4)) { const w = softEvidence >= 4 ? 2 : 5; scores.physical += w; reasons.push(softEvidence >= 4 ? "a hardware noun ends the name, but there is strong software evidence" : "a hardware noun ends the name"); }
  else if (strongFront && !(SERVICE_HEAD.test(lastWord) && dg0 < 4)) { scores.physical += 2; reasons.push("a hardware noun in the name"); }
  else if (weakTail) { scores.physical += 2; reasons.push("a generic goods noun ends the name"); }
  const factNouns = Math.min(3, count(STRONG_NOUN, f)); if (factNouns && !softName && dg0 < 4) { scores.physical += factNouns; reasons.push(`${factNouns} physical noun(s) in the facts`); }
  const mat = Math.min(4, count(MATERIAL, all)); if (mat) { scores.physical += mat; reasons.push(`${mat} material or measure cue(s)`); }
  if (FALSE_FRIENDS.test(`${name} ${category} ${facts}`)) { scores.physical += 2; reasons.push("a physical compound (a service or software word on a physical thing)"); }
  FALSE_FRIENDS.lastIndex = 0;
  // software and digital products
  const sn = nsn(nsoft) + nsn(cat), sf = count(SOFT, f);
  const dg = Math.min(4, count(DIGITAL, all) * 2);
  if (SOFT_STRONG_NAME.test(nsoft)) { scores.software += 6; reasons.push("the name says app, software, plugin, widget, platform or similar"); }
  else if (sn) { scores.software += 3 * Math.min(2, sn); reasons.push("a software word in the name or category"); }
  if (sf) { scores.software += Math.min(4, sf); reasons.push(`${Math.min(4, sf)} software cue(s) in the facts`); }
  if (dg) { scores.software += dg; reasons.push("a digital-product cue (download, template, preset, ebook, recorded course)"); }
  // service
  const vn = count(SERVICE, n) + count(SERVICE, cat), vf = count(SERVICE, f);
  if (vn) { scores.service += 3 * Math.min(2, vn); reasons.push("a service word in the name or category"); }
  if (vf) { scores.service += Math.min(5, vf * 1.5); reasons.push(`${Math.min(5, vf)} service cue(s) in the facts`); }
  if (LIVE_HUMAN.test(all) && vf + vn >= 1) { scores.service += 1; reasons.push("a person delivers it"); }
  // a recorded or downloadable course is a digital product even though "lessons" is a service word
  if (dg && /\b(?:self[- ]paced|recorded|recordings|video (?:lessons?|course)|lifetime access|downloadable|instant download)\b/i.test(all)) { scores.service = Math.max(0, scores.service - 4); reasons.push("recorded or downloadable, so not delivered live"); }
  // hardware with a companion app stays hardware: software cues in the facts cannot outweigh a hardware noun in the name
  if (strongTail && softEvidence < 6) scores.software = Math.min(scores.software, 3);
  const order: ProductKind[] = ["physical", "software", "service"];
  const ranked = order.map((k) => ({ k, s: scores[k] })).sort((a, b) => b.s - a.s);
  const lead = ranked[0].s - ranked[1].s; const top = ranked[0];
  // Thin or evenly matched evidence: keep the previous default (physical) unless one kind leads at all, and say the confidence is low.
  const nameCue = (k: ProductKind) => (k === "software" ? SOFT_STRONG_NAME.test(nsoft) : k === "service" ? count(SERVICE, n) > 0 : false);
  if (top.s > 0 && lead < 1.5 && top.k !== "physical" && ranked[1].k !== "physical" && nameCue(top.k) !== nameCue(ranked[1].k)) return { kind: nameCue(top.k) ? top.k : ranked[1].k, confidence: "low", scores, reasons };
  // an explicit software word in the name beats a service word that happens to be in it ("bookkeeping software")
  if (top.s > 0 && lead < 1.5 && SOFT_STRONG_NAME.test(nsoft) && top.k !== "physical" && ranked[1].k !== "physical") return { kind: "software", confidence: "low", scores, reasons };
  if (top.s <= 0 || lead < 1.5) return { kind: top.s > 0 && lead >= 0.5 ? top.k : "physical", confidence: "low", scores, reasons: reasons.length ? reasons : ["no cue either way; defaulted to physical"] };
  return { kind: top.k, confidence: lead >= 4 ? "high" : "medium", scores, reasons };
}
export const kindOf = (name: string, facts: string, category = ""): ProductKind => classifyKind(name, facts, category).kind;
