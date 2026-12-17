# Baseline re-audit: the saved live brief seen through the new foundations

Offline. No provider call. The saved brief (`docs/live-test/stored-original.json`) is read and never changed.

## Readiness
- Saved result: creator_ready = true, blockers = none.
- Now: creator_ready = false.
  - Beat 2 says "one cap", but no supplied fact says how much that is. Use the measured amount from the listing, or show the measuring cup, instead of a household unit.

## Fact ledger
| id | status | kinds | quote | restriction |
|---|---|---|---|---|
| c1 | verified | identity | Kin Kin - Ultra Concentrated Laundry Liquid - Eucalyptus (1050ml) | Use the source's wording. Do not generalise beyond it. |
| c2 | verified | attribute | Kin Kin | Use the source's wording. Do not generalise beyond it. |
| c3 | verified | safety | Kin Kin have created a vegan friendly, all natural and ultra concentra | Wording from the listing, not an independent safety finding. Do not extend it to children, pets, allergies, sk |
| c4 | verified | dose, quantity | never requiring more than 35ml per load, giving you approximately 30 w | Say it as the listing's own figure ("the listing says approximately 30 washes"). It is not a promise that any  |
| c5 | verified | safety | This completely non toxic plant based product is safe for both people  | Wording from the listing, not an independent safety finding. Do not extend it to children, pets, allergies, sk |
| c6 | verified | safety, performance | Infused with organic Eucalyptus and Lemon Myrtle essential oils to lea | Wording from the listing, not an independent safety finding. Do not extend it to children, pets, allergies, sk |
| c7 | verified | compatibility | Suitable for both front and top loaders. | Use the source's wording. Do not generalise beyond it. |
| c8 | verified | safety | It is grey water safe and septic safe. | Wording from the listing, not an independent safety finding. Do not extend it to children, pets, allergies, sk |
| c9 | verified | ingredient | Contains no phosphorus | State ingredients exactly as listed. Do not add benefits to an ingredient. |
| c10 | verified | ingredient, safety | Ingredients:Coconut-derived anionic and nonionic surfactants (no alcoh | Wording from the listing, not an independent safety finding. Do not extend it to children, pets, allergies, sk |
| c11 | needs_confirmation | price |  | Not established by any source. Keep it out of the script until the brand confirms it. |
| c12 | needs_confirmation | attribute |  | Not established by any source. Keep it out of the script until the brand confirms it. |
| c13 | needs_confirmation | attribute |  | Not established by any source. Keep it out of the script until the brand confirms it. |

## Review flags and guidance after reconciliation
**Kept:**
- Hook 2 'Does your laundry liquid go too fast?' invents a creator habit or past behavior.
- Hook 3 'Kin Kin dose or big pour?' implies a comparison with another product not supplied.
**Corrected:**
- Hook 2 opening shot shows pouring from 'a different bottle,' which could imply a competitor product.  
  Reason: It names shot 2, but the quoted wording is in Hook 2.
**Dropped:**
- The CTA 'Check the bottle size and dosage on the product page' implies a specific link or shop not supplied by the customer.  
  Reason: The customer supplied the product link, and the closing line only points at that page.
- Claim '30 washes per bottle' is in the source but marked needs_confirmation; do not state it unless verified.  
  Reason: Contradicts ledger c4 (verified: "never requiring more than 35ml per load, giving you approximately 30 washes"). The wording is supported. Attribution rules are in the ledger instead.
**Blocking (point at copy the creator will use):** none
**Guidance removed:**
- Do not claim a specific number of washes per bottle unless confirmed.  
  Reason: Contradicts ledger c4 (verified). Replaced with its attribution rule.
**Guidance renumbered:**
- Beat 1: 'This bottle is ultra concentrated, so I'm pouring just one cap into the machine.' -> Beat 2: 'This bottle is ultra concentrated, so I'm pouring just one cap into the machine.'
- Beat 3: 'It's vegan, all natural, ultra concentrated, and grey water safe.' -> Beat 4: 'It's vegan, all natural, ultra concentrated, and grey water safe.'
- Beat 4: 'Eucalyptus and lemon myrtle essential oils for the scent.' -> Beat 5: 'Eucalyptus and lemon myrtle essential oils for the scent.'
- Beat 5: 'Check the bottle size and dosage on the product page.' -> Beat 6: 'Check the bottle size and dosage on the product page.'

## Interpretation issues in the saved script
- [unsupported_dosage] Beat 2 says "one cap", but no supplied fact says how much that is. Use the measured amount from the listing, or show the measuring cup, instead of a household unit.

## Knowledge retrieval
- Old selector: `general` (the general fallback: empty spoken example).
- New selector: No category match. Transferable lesson chosen from the product's own characteristics.
  - food (transfer, limit, score 10): the product's facts and worries show a measurable amount or limit to show (strength 4); the "food" lesson teaches that principle (limit); shared traits: consumable, liquid, dose, quantity, everyday, measure
  - pets (transfer, prediction, score 6): the product's facts and worries show an open question about whether it works that footage can answer (strength 4); the "pets" lesson teaches that principle (prediction); shared traits: everyday, consumable
- Characteristics found: {"measurable":4,"uncertain":4,"visual":1,"decision":1,"placement":4}

## Market
- Saved: market "US" (an application default).
- With no choice, the link alone now gives: Australia (link). No market was chosen, so Australia was taken from the link's domain.
