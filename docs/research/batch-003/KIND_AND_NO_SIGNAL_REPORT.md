# Product-kind classification and products with no recognised signal

Offline only. No live call, no credit, no deployment, no merge. Tier 2 stays disabled. The sealed 24-product evaluation set was **neither opened nor run**; its checksum and an empty run log are asserted by tests. Nothing was added to the worked-example library, and no threshold or floor was changed.

## 1. What was wrong

### 1a. The dog-walking service was a physical product
The v2 engine decided a product's kind (physical, software or service) with a rule that let **one word** decide (`inferKind`): a service-sounding word made it a service, a software-sounding word made it software, and **everything else was physical by default**. I wrote 41 labelled products and scored that rule first: **19 of 41 (46%)**. Its mistakes were of three kinds:

| Failure | Examples (from the labelled set) |
|---|---|
| A service with no trigger word defaulted to **physical** | dog walking, window cleaning rounds, bookkeeping, pest control, mobile car wash, removalists |
| A trigger word on a physical thing changed its kind | a **studio** lamp, **gym** bag, tyre **repair** kit, **class** ring, **coaching** whistle (all "service"); **platform** trainers, **extension** cord (both "software") |
| Hardware with a companion app, and digital products | a smart bulb, fitness tracker and pet feeder ("software"); an ebook, presets, a printable, a template pack ("physical" or "service") |

The kind is not cosmetic. It decides which research techniques may be offered, how a demonstration is judged, and which universal lesson applies. In the dev fixtures it changed the lesson for the dog-walking service and, before the fixes below, would have changed the technique offer for a toothbrush holder and a custom print service.

### 1b. Products with no recognised signal got nothing
Through the full pipeline 2 of 38 products received no guidance: the dog-walking service (a consequence of 1a) and a two-fact handmade item (no signal at all). Across 67 fixture products (29 earlier research products and the 38 development products) only **3** have no specific signal.

## 2. The new classifier (`src/engine/v2/kind.ts`)
It **scores evidence** instead of letting a word decide, and records why. The old rule is **kept unchanged for the v1 engine** (tested); only the v2 engine uses the new one.
* A **false-friend list** of compounds in which a service or software word is only an adjective on a physical thing ("platform shoes", "extension cord", "studio lamp", "gym bag", "repair kit", "class ring") is removed first.
* A **hardware noun that ends the product's name** (its head noun) decides strongly; the same noun elsewhere, or a generic goods noun, counts less. Hardware with an app stays hardware.
* **Strong software or digital evidence** (a software word in the name; "instant download", templates, presets, recorded lessons, API, sync, dashboards) can outweigh a noun, so a brand word that is also a noun ("Field Light stock photo bundle") does not make it a lamp.
* A **service word as the name's last word**, and several service cues in the facts (book, quote, crew, technician, licensed, per hour, hire), add up. A "for ..." clause is read as who it is for, not what it is.
* **Digital products** (an ebook, a template pack, presets, a printable, a recorded course) are classed as **software**: they are shown on a screen and nothing is held. A live course with a tutor is a service.
* **Thin evidence** keeps the previous default (physical) and returns confidence **low**. The kind, confidence and reasons are recorded in the brief's meta (`v2.product_kind`).
* The noun lexicon is **data** (`src/engine/library/product-kind-lexicon.json`), not code, so extending it needs no code change.

### Measured (labelled products I wrote; ambiguous ones such as meal kits are excluded)
| Set | Clear products | Old rule | New, first run | New, final |
|---|---|---|---|---|
| DEV (used to design it) | 41 | 19 (46%) | n/a (designed on it) | 41 |
| HELD_OUT (written with DEV, not looked at until the design was frozen) | 37 | 23 (62%) | **37** | 37 |
| FRESH (written after) | 43 | 30 (70%) | 33 (77%) | 43 |
| FRESH2 (written before the revision it caused) | 36 | 17 (47%) | 32 (89%) | 36 |
| FRESH3 (written before the second revision) | 29 | 16 (55%) | 28 (97%) | 29 |
| **FRESH4 (frozen classifier, nothing changed in response)** | 30 | 15 (50%) | **26 (87%)** | 26 |
| **First-run total on unseen sets** | 175 | 101 (58%) | **156 (89%)** | |

**How to read this.** "First run" is the honest figure: the score when a set was scored for the first time, on the classifier as it was then (the classifier changed between sets, so they are different versions). "Final" figures are fitted, because each set was used to improve the classifier after it was scored; they are regression guards, not estimates. **The estimate is about 87 to 90% on products I invent, against about 58% for the old rule.** I do not know how it performs on real product pages, which are messier than my fixtures. The four FRESH4 misses are pinned in a test: a baby monitor read as software ("monitor"), a cast-iron skillet called "Master Chef" read as a service, a "photo filters pack" read as physical ("pack"), and a salon booking system read as a service ("booking", "studio").

Against the kinds the 67 fixtures already declared, the new classifier agrees on 65; the two it does not are the two meal-kit subscriptions I had labelled "service" (reasonably arguable either way). The old rule agreed on 63.

### Effect on retrieval
The kind changed for 3 of the 38 development products on the way and the offers changed for none after the last two corrections: the dog-walking service is now a service and gets a service-appropriate lesson; the toothbrush holder and the custom print service kept their techniques (they briefly lost them, which I caught through the fixture agreement check and fixed: "slots" is no longer a booking word, "holder" is a hardware noun, "service" at the end of a name counts as a service). Configuration D and E comparisons are otherwise unchanged (offers, examples, tokens, calls).

## 3. Products with no recognised signal: what can be said safely
**The question:** if nothing about a product opens any technique, is there guidance that is true whatever the product is and needs no product fact?

| Candidate | Needs a product fact? | Verdict |
|---|---|---|
| Lesson: stop at the last decision the evidence supports (`evidence_stop`) | No: it is about the writing, and is most relevant when facts are few | **Safe. Given as a fallback.** |
| Lesson: place a visible reference and change one state | Presupposes something to measure or move | Not given |
| Lesson: ask for a prediction, reveal the deciding detail | Presupposes a detail to reveal | Not given |
| Lesson: words point at the next inspection | Presupposes something to look at | Not given |
| Lesson: stay in the scene until the next question is answered | Presupposes a scene | Not given |
| Dialogue principles: contractions and no false hesitation; a quiet beat after the event; give a brand one job; honest uncertainty is a good line; end on something useful | No | **Safe; given to a low-evidence brief** |
| Dialogue principles: point at one physical detail; name what to watch instead of a spec; define a term with a visible consequence; turn a feature into a situation; let the action carry the answer | Yes: each could push the writer to invent a detail, a term or a feature | Withheld from a low-evidence brief |
| Any worked example | Always shows a product | **Never forced** |

**What was built.** When the product has no specific signal (or only the generic ones), the writer gets the honesty lesson alone, marked as a fallback in the meta (`low_evidence`, `lesson_fallback`), and only the five signal-free dialogue principles. No example, no technique and no product information is added. If any real signal exists the ordinary tiers apply unchanged.

**Measured.** 38 of 38 development products now receive guidance (5 a worked example, 33 a general lesson, none nothing), against 36 of 38 before. The five examples are the same five, so example relevance is unchanged (4 fit, 1 weak, 0 wrong). Of the 33 lessons, 24 matched a lesson I would have chosen (73%).

**What this does not mean.** "38 of 38" is coverage of *guidance*, not of *examples*. The honesty lesson is universal and cannot invent anything, but whether it improves a brief for a nearly empty product is untested; for such a product the engine also already asks the customer for more information, which is the better remedy.

## 4. What is not done
* **The four FRESH4 misses and wider real-world accuracy.** The lexicon and cues will need extending as real pages are seen. The classifier records its confidence, so a later step could route low-confidence products to a clarifying question.
* **A fourth kind for digital products** was considered and not added: it would ripple through every binding and technique. Digital products are classed as software, which is how they are demonstrated.
* **Sealed set:** untouched, as instructed.
