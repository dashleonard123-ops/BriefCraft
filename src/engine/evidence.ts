import type { Brief, BriefInput } from "./schema.js";
import type { Issue } from "./checks.js";

type Fact = NonNullable<Brief["evidence"]>[number];
type Claim = NonNullable<Brief["claims"]>[number];
type Page = { url: string; title: string; text: string };
const clean = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Check where a quote actually occurred. This is a provenance check, not a
 * judgement that the quoted words fully support the model's interpretation.
 * Never promote a customer-supplied fact to page-verified.
 */
export function groundFacts(facts: Fact[], input: BriefInput, page?: Page) {
  const details = [input.product_info, input.product_name, input.brand, input.category, input.price, input.offer]
    .map(s => clean(s ?? "")).filter(Boolean);
  const official = page ? [clean(page.title), clean(page.text)] : [];
  const ids = new Set<string>();
  const duplicated = new Set<string>();
  for (const f of facts) {
    if (ids.has(f.id)) duplicated.add(f.id);
    ids.add(f.id);
  }
  const issues: Issue[] = [];
  const evidence = facts.map((f): Fact => {
    const excerpt = clean(f.excerpt);
    const onPage = page && excerpt && official.some(s => s.includes(excerpt));
    const supplied = excerpt && details.some(s => s.includes(excerpt));
    if (duplicated.has(f.id)) {
      issues.push({ code: "duplicate_id", message: `Duplicate evidence ID ${f.id}. Assign a unique ID to each fact.` });
    } else if (f.label === "creative_hypothesis" || f.label === "needs_confirmation") {
      return f;
    } else if (f.label === "verified" && page && onPage) {
      return { ...f, source: page.url };
    } else if (supplied && (f.label === "customer_supplied" || f.label === "verified")) {
      return { ...f, source: "user input", label: "customer_supplied" };
    } else {
      issues.push({ code: "source", message: `Fact ${f.id} needs a matching product excerpt. Use the exact words from a single source, omit it or mark it needs_confirmation.` });
    }
    return { ...f, label: "needs_confirmation", source: "", excerpt: "" };
  });
  return { evidence, issues };
}

/** Derive conservative claim labels. Missing, ambiguous and hypothetical evidence cannot approve copy. */
export function groundClaims(rows: Claim[], facts: Fact[]) {
  const issues: Issue[] = [];
  const claims = rows.map((c, i): Claim => {
    if (c.status === "needs_confirmation") return c;
    const refs = c.evidence_ids.map(id => facts.filter(f => f.id === id));
    if (!c.wording.trim() || !refs.length || refs.some(r => r.length !== 1 ||
      !r[0].excerpt.trim() || !r[0].source.trim() ||
      (r[0].label !== "verified" && r[0].label !== "customer_supplied"))) {
      issues.push({ code: "claim_source", message: `Claim ${i + 1} needs existing, supported evidence IDs or an empty needs_confirmation slot.` });
      return { wording: "", status: "needs_confirmation", evidence_ids: [], qualification: "No unambiguous supporting evidence. Confirm with the brand." };
    }
    const status = refs.every(r => r[0].label === "verified") ? "verified" : "customer_supplied";
    return { ...c, status };
  });
  return { claims, issues };
}
