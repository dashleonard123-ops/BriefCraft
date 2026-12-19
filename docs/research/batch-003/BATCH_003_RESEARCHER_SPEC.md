# Batch 003 research specification: fifty original worked teaching examples

For the advertising research process. Self-contained: you need this document, `EXAMPLE_SCHEMA.md` (the exact JSON), `TECHNIQUE_ID_REFERENCE.md` (the ids you may name) and, optionally, `bc-te-batch-003.schema.json` and `batch-003-example.template.json`. You do not need access to the BriefCraft code or to its products.

## 1. What this batch is for

BriefCraft turns a product page and a short description into a creator brief. When it writes a brief it can show its writer **one or two worked examples** of a creative problem being handled well, chosen because the example teaches the same *kind of challenge* the new product has. It never shows a whole library. Today the library has twenty worked examples (BC-TE-001 to BC-TE-020). They cover physical-product demonstrations well and leave gaps. This batch adds **fifty** to close those gaps, in the same format, and with one important change: **every new example declares which knowledge entries it teaches**, so the system never has to guess.

An example is a small teaching case: a fictional product, a weak line, a stronger line, why it is stronger, what evidence is needed, and what must never be copied. It is **not** an advertisement and **not** a result: nothing in it may be read as evidence that a product works.

## 2. What to deliver

One file, `BC-BATCH-003.json`, in the structure in `EXAMPLE_SCHEMA.md`: fifty examples, ids `BC-TE-021` to `BC-TE-070`. Do not edit or re-send the first twenty. Everything starts as `draft_pending_human_review`; a person approves later.

## 3. The nine groups (50 examples)

Each example belongs to exactly one group, named by the **first** entry of its `challengeTags`. Technique ids come from `TECHNIQUE_ID_REFERENCE.md`. "Primary" ids are the entries the group exists to teach; name at least one primary id in every example of the group, first in the list. "Supporting" ids may be added (up to four ids in all). Signals are the product facts that make an example relevant; declare at least one specific signal per example.

| # | Group (`challengeTags[0]`) | Count | Primary ids | Supporting ids | Recommended product signals | Kinds to cover | Avoid for (put in `notFor`) |
|---|---|---|---|---|---|---|---|
| 1 | `beginner_first_attempt` | 5 | BC-CP-004 | BC-CW-005, BC-HP-006 | beginner | physical 2, software 1, service 1 (+1 any) | health, children, safety, security |
| 2 | `break_up_specifications` | 5 | BC-CW-006 | BC-CW-003, BC-CW-004, BC-CW-008 | spec_dense, measured, modes | physical 3, software 2 | |
| 3 | `sensory_description` | 5 | BC-AF-005 | BC-CW-005, BC-CP-006 | sensory | physical 5 | health |
| 4 | `service_demonstration` | 5 | BC-CP-003, BC-CV-005 | BC-CV-003, BC-HP-004, BC-VS-001, BC-AF-001 | service_process, delay_record, recurring_use, condition | service 5 | |
| 5 | `minimal_information` | 10 | BC-CV-005 | BC-CW-002, BC-CW-008, BC-AF-001 | thin | physical 4, software 3, service 3 | |
| 6 | `offer_and_pricing` | 5 | BC-CV-004 | BC-HP-002, BC-CV-001, BC-CV-003 | offer_terms | physical 2, software 1, service 2 | health, children |
| 7 | `sound_demonstration` | 5 | BC-CW-007 | BC-CW-008, BC-VS-006 | audible | physical 4, software 1 | safety |
| 8 | `variation_choice` | 5 | BC-CP-006, BC-VS-004 | BC-CP-001, BC-VS-002, BC-AF-006 | choice_options, variants, modes | physical 4, software 1 | |
| 9 | `clothing_fit_sizing` | 5 | BC-AF-005, BC-VS-004 | BC-CP-001, BC-VS-003, BC-VS-002 | sizing | physical 5 | |

Notes on the ids (checked against the library, not guessed):
* **BC-CV-004** needs a customer-supplied offer, and **BC-CV-003 / BC-CV-005** need a customer-supplied destination. An example that names one must declare the matching `needs` (`offer` or `destination`) and its `requiredEvidence` must say what the customer has to supply.
* **BC-CP-003** (a duration on the inconvenience) rests on a record the *customer* wrote. The example must make clear that the figure is the customer's own, dated, and never an estimate.
* **BC-CP-001, BC-AF-001, BC-HP-001/002, BC-VS-001** are bound for physical and software products only. If an example transfers to services, it must also name at least one id bound for services (BC-CP-003, BC-CV-005, BC-CW-002 and the Batch 002 entries are).
* Several entries are blocked for risk classes (for example BC-CP-004 for health, children, safety and security). The importer applies these automatically; list them in `notFor` anyway.

### 3.1 What each group must teach

**1. Beginner's first attempt (5).** A person new to the product tries it unrehearsed and the film shows what happened, including an ordinary or imperfect result. The weak line promises ease ("anyone can do it in minutes"); the stronger line makes room for the beginner ("first go, no practice; here is how far I got"). Evidence: a genuine, consented, uncoached attempt and a safe stopping point. Never imply the viewer will succeed; never mock the beginner; do not use for anything with a physical or financial risk of failure. Mix: a physical kit, a physical tool or piece of equipment, an app, a service (a first lesson or session), and one more.

**2. Breaking up specification-heavy dialogue (5).** A product with many figures. The weak script reads the specification sheet aloud. The stronger script turns one figure at a time into something the creator does or sees, ranks two figures ("the one that matters first is..."), or breaks a run of figures with a short human aside that gives a technical term a reference. Never invent a benefit from a figure ("5000mAh means it lasts all day") unless a supplied fact states the consequence. At least three examples must break up **four or more figures**.

**3. Sensory product descriptions (5).** A product whose appeal is how it feels, tastes, smells or sounds. The weak script uses empty adjectives or a result claim ("luxurious, calming"). The stronger script reports what the creator notices, keeps the checkable fact (weight, ingredients, scent notes as supplied) apart from the felt impression, and says it is an impression. No health, mood, performance or comparison claims. Food and cosmetics must not make health claims; say so in `transferRestrictions`.

**4. Demonstrating services (5).** A service has nothing to hold. Show it through something observable and documented: a booking step, a returned file, a sample report, a record the customer supplied, a completed visit with a photo. Evidence must be real and consented, and the film never shows a result the customer did not document. **Known gap:** the library has no entry that is specifically about proving a service happened. Name the closest ids (see the table) and say in `requiredEvidence` what the example relies on that the library does not teach. If you think the library needs a new knowledge entry for this (see section 6), say so in your cover note.

**5. Products with minimal information (10).** Very few facts: a name, a colour, one line. The weak script pads the gap with generic claims ("the perfect addition to your life"). The stronger script says only what the facts support, uses honest uncertainty, and stops at the last decision the evidence supports; it may turn the thinness into the opening ("here's all I know, and what I'd check first"). Of the ten, give each of the three kinds at least three examples, and make at least four examples a product with **one or two facts only**. These are the commonest case the system meets and the one it currently teaches least. **Known gap:** only BC-CV-005 (match the ask to the evidence) is close; nothing teaches the opening and middle of a brief written from very few facts. Say in your cover note whether you recommend a new entry.

**6. Natural offer and pricing explanations (5).** A customer-supplied offer or price explained in plain speech: who is eligible, what is included, dates and terms, with the value kept separate from the condition. The weak script is a bargain shout ("huge savings, hurry"). The stronger script states the terms exactly as supplied, in the order a person would ask them. Never invent, round, estimate or compare an offer; never add urgency that was not supplied. At least two examples must use a **price the product itself states** (not an offer).

**7. Sound-based demonstrations (5).** The thing worth showing can be heard: a click when a latch closes, a beep, a seal, a hum. The creator hands the sentence to the real sound and says nothing the sound does not show. Evidence: the real product and an accurately recorded sound; never a sound effect or an edited sound. Do not use for anything where a sound suggests a safety state, a mechanical result or a health outcome.

**8. Choosing between product variations (5).** Two or more real variants (colour, size, finish, mode, pattern) set out on one axis so a viewer can choose, after the practical case is made. The weak script says "something for everyone". The stronger script names the axis, keeps start and finish positions matched, states any price difference, and does not let a colour stand in for a state or a safety signal. Every option named is supplied.

**9. Clothing fit and sizing (5).** Fit is shown as a measurement or a visible position on a body, kept apart from how it feels, using the supplied size information. The weak script promises a fit ("true to size, flatters everyone"). The stronger script reads the size chart, shows where a measured edge lands, and says what it cannot tell the viewer. No claim that it will fit the viewer, flatter, or suit a body type; no comments on bodies.

## 4. The six knowledge entries that have no example yet

Each of these must be named in `techniqueIds` by the examples shown. The importer enforces the first five; the sixth is optional.

| Entry | Name | Where it is covered | Minimum |
|---|---|---|---|
| BC-CW-006 | Interrupt a specification with a short aside | group 2 | 3 |
| BC-CV-004 | Separate offer eligibility from value | group 6 | 3 |
| BC-AF-005 | Separate the label answer from the lived question | groups 3 and 9 | 4 (at least 2 in each) |
| BC-CW-007 | Hand the sentence to a prop | group 7 | 4 |
| BC-CV-003 | Deliver the CTA over fresh evidence | groups 4 and 6 | 2 (needs `destination`) |
| BC-AF-004 | Build a comic reversal in three beats | **none of the nine groups** | 0 to 2, your choice |

BC-AF-004 is not part of the planned nine groups. If you can teach it safely (a self-evident, low-stakes physical fact; no health, security, cost or instruction humour) inside group 7 or 8, you may name it as a secondary id in up to two examples. Otherwise leave it, and say so in your cover note. Do not force it.

## 5. The kinds of product that currently receive no relevant example

These are the situations the existing twenty cannot help with. They are described by type only; write original, fictional products that fit, and do not try to match any real or earlier product.

| Situation (product type) | Group |
|---|---|
| A home-repair booking service whose customer waited days and kept a dated record | 4, using BC-CP-003 |
| An online tutoring service with recorded lessons and a trial | 4 |
| A recurring neighbourhood pet-care service that sends proof-of-visit photos | 4 |
| A scented decorative object (a candle or soap) where the appeal is the scent | 3 |
| A caffeine-free drink where the appeal is the flavour | 3 |
| A small accessory listed with only a name and a colour | 5 |
| A software dashboard described in one line | 5 |
| A handmade item with two facts ("handmade", "limited run") | 5 |
| A mobile on-site service with a first-booking offer | 4 and 6 |
| Bedding sold in warmth grades; a linen shirt in three colours and a size chart; a toddler's stacking toy; a tin of crayons; a beginner language app | 8, 9, 1 and 3 as fits (products with only a partial fit today) |

## 6. Gaps in the knowledge library (optional, but please flag)

The examples can only teach what the knowledge entries describe. Two gaps are known: **service demonstration** (group 4) and **writing from minimal information** (group 5). If you think either needs a new knowledge entry rather than an example, say so in a separate cover note with a proposed name, a one-line objective and the evidence it would need. Do not put new ids in `techniqueIds`; only ids in the reference are accepted.

## 7. Quality bar

* **Original.** Original wording; no six-word run shared with another example, any knowledge-entry example, a creator handoff script or a benchmark. The importer checks this.
* **Fictional.** Invented products, by type. No real brand or product names (the importer rejects a list of them). Do not reuse the products of the first twenty (Compact drill, Laundry concentrate, Packing cube, Cable tie, Fishing tray, Note app, Desk drawer, Snack box, Socks, Toothbrush case, Dog pouch, Coffee scoop, Running belt, Recipe subscription, Notebook, Portable speaker, Refillable soap dispenser, Photo service, Garden hose reel, Invoice template).
* **Fifty different products.** No product type repeats within a group; across the batch no more than two share a type.
* **No result is shown as achieved.** `weakScript` and `improvedScript` contain no invented measurement, customer, testimonial, statistic or outcome. Figures in the scripts must be in `productFacts`.
* **Brief.** The weak script about 25 words or fewer; the improved script about 45 words or fewer, spoken, not instructions to a camera operator. (The system shows a shortened version to the writer.)
* **Honest evidence.** `requiredEvidence` names what must exist before it can be filmed; `transferRestrictions` names what must never be copied.
* **Distinct challenges.** Two examples in the same group must teach different challenges and so have different `pattern` values.
* **Declare the retrieval block carefully.** It decides when the example is shown. Do not list signals the example does not need; do not name techniques it does not show.

## 8. Independence of the evaluation

BriefCraft holds a separate set of products that has never been shown to the retrieval or to you, to test how well the new examples are found. Do not try to guess it. Write for the situations in section 5, not for specific products.

## 9. Delivery checklist

1. One file, `BC-BATCH-003.json`, fifty examples, ids 021 to 070.
2. Every example has a complete `retrieval` block with only ids and tags from the reference.
3. Group counts 5, 5, 5, 5, 10, 5, 5, 5, 5 by first challenge tag.
4. The five required entries are each named as in section 4.
5. A short cover note: gaps you found (section 6), anything you could not teach safely, and AF-004.
6. If you can, run `npm run research:import-examples -- BC-BATCH-003.json --expect-batch-003`; otherwise it will be run for you and every problem sent back with the example id and the rule.
