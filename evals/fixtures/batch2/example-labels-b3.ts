/**
 * Relevance labels for the fifty Batch 003 examples against the 38 development products. Written BEFORE any retrieval was run with Batch 003
 * installed (the commit that adds this file precedes the first comparison). Same convention as example-labels.ts:
 *   fits = the example teaches a creative challenge the product really has;  weak = a partial or neighbouring fit.
 * Labels say what is RELEVANT, not what is ELIGIBLE: an example can be relevant and still correctly withheld because the product lacks something the
 * example requires (a destination, an offer, the customer's notes). Those are reported separately as legitimate abstentions, not misses.
 * Judgements are mine, from the examples' creative challenge text and the products' facts; they are not independent of me.
 * The sealed 24-product set is not used and not opened.
 */
const T = (...n: string[]) => n.map((x) => `BC-TE-${x}`);
export const LABELS_B3: Record<string, { fits: string[]; weak: string[] }> = {
  p01: { fits: [], weak: T("064", "061") }, p02: { fits: T("061"), weak: T("059") }, p05: { fits: T("062"), weak: [] },
  p07: { fits: T("021"), weak: T("025", "022") }, p10: { fits: [], weak: T("022", "021") }, p12: { fits: [], weak: T("026", "063") },
  p15: { fits: T("023"), weak: T("021", "022") }, p16: { fits: [], weak: T("064") }, p17: { fits: [], weak: T("051", "052", "055") },
  p18: { fits: T("038"), weak: [] }, p19: { fits: T("039"), weak: [] }, p20: { fits: T("040"), weak: [] },
  p21: { fits: T("028"), weak: T("026", "030") }, p22: { fits: T("060"), weak: T("057", "056") }, p24: { fits: [], weak: T("027") },
  p25: { fits: T("031", "032"), weak: [] }, p26: { fits: T("066", "070"), weak: T("064") }, p27: { fits: [], weak: T("041", "042", "047") },
  p28: { fits: T("045"), weak: [] }, h01: { fits: [], weak: T("064") }, h03: { fits: T("052"), weak: T("055") }, h05: { fits: [], weak: T("027") }, h08: { fits: T("043"), weak: T("041", "042") },
};
export const labelsB3 = (id: string) => LABELS_B3[id] ?? { fits: [], weak: [] };
