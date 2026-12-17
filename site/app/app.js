// Briefcraft local app. Generated text is only ever inserted with textContent, never as HTML.
import { h, clear } from "./dom.js";
const $ = (s, r = document) => r.querySelector(s);
const root = $("#app");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

async function api(method, path, body) {
  const res = await fetch(path, { method, headers: body ? { "Content-Type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined, credentials: "same-origin" });
  const type = res.headers.get("content-type") || "";
  const data = type.includes("json") ? await res.json() : await res.text();
  if (!res.ok) { const e = new Error(data?.error?.message || "Something went wrong."); e.fields = data?.error?.fields; e.status = res.status; throw e; }
  return data;
}

let toastTimer;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), 3200); }
async function copy(text, what) {
  try { await navigator.clipboard.writeText(text); }
  catch { const a = h("textarea", { class: "sr" }); a.value = text; document.body.append(a); a.select(); try { document.execCommand("copy"); } catch {} a.remove(); }
  toast(`${what} copied`);
}

/* ---------- theme ---------- */
const themeBtn = $("#theme");
const dq = matchMedia("(prefers-color-scheme: dark)");
const isDark = () => (document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : dq.matches);
const ICON = { moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>' };
function paintTheme() {
  const d = isDark();
  themeBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d ? ICON.sun : ICON.moon}</svg>`;
  themeBtn.setAttribute("aria-label", d ? "Switch to light theme" : "Switch to dark theme");
}
themeBtn.addEventListener("click", () => { document.documentElement.dataset.theme = isDark() ? "light" : "dark"; try { localStorage.setItem("bc-theme", document.documentElement.dataset.theme); } catch {} paintTheme(); });
dq.addEventListener("change", paintTheme); paintTheme();

/* ---------- config ---------- */
let config = { mode: "mock", platforms: ["TikTok"], durations: [30] };
async function loadConfig() {
  config = await api("GET", "/api/config");
  const tag = $("#modeTag");
  tag.classList.toggle("live", config.mode !== "mock");
  tag.lastChild.textContent = config.mode === "mock" ? "Offline sample mode" : config.live_ready ? "Live generation" : "Live mode, key missing";
  const b = $("#banner");
  if (config.mode === "mock") { b.hidden = false; b.textContent = "Offline sample mode: no AI is called. Briefs show a fixed sample product (a canvas tote) so you can try the workspace. Your product details are not used to write the script."; }
  else if (!config.live_ready) { b.hidden = false; b.textContent = "Live generation is selected but NVIDIA_API_KEY isn't set on the server. Add it to your .env file and restart."; }
  else b.hidden = true;
}

/* ---------- new brief ---------- */
const TONES = ["Natural and conversational", "Calm and educational", "Playful and light", "Direct and no-nonsense", "Warm and personal"];
const OBJECTIVES = ["Awareness", "Consideration", "Conversion", "Education"];

async function viewNew() {
  document.title = "Briefcraft app: generate a creator brief";
  const f = {};
  const field = (id, label, control, hint) => h("div", { class: "field" }, h("label", { for: id }, label), control, hint ? h("p", { class: "hint", id: id + "-h" }, hint) : null, h("p", { class: "err", id: id + "-e", role: "alert" }));
  f.url = h("input", { type: "url", id: "url", name: "url", placeholder: "https://example.com/products/your-product", autocomplete: "off", inputmode: "url" });
  f.market = h("select", { id: "market", required: true }, h("option", { value: "" }, "Choose a market"), (config.markets || []).map((m) => h("option", { value: m.code }, m.name)));
  f.description = h("textarea", { id: "description", name: "description", placeholder: "What is it, what does it do, who is it for? Facts you can stand behind, such as size, materials, price or how it's used." });
  f.audience = h("input", { type: "text", id: "audience", maxlength: "300", placeholder: "For example: first-time buyers, students, busy parents" });
  f.duration_s = h("select", { id: "duration_s" }, config.durations.map((d) => h("option", { value: d, selected: d === 30 }, `${d} seconds`)));
  f.platform = h("select", { id: "platform" }, config.platforms.map((p) => h("option", { value: p }, p)));
  f.tone = h("select", { id: "tone" }, h("option", { value: "" }, "No preference"), TONES.map((t) => h("option", { value: t }, t)));
  f.objective = h("select", { id: "objective" }, h("option", { value: "" }, "No preference"), OBJECTIVES.map((t) => h("option", { value: t }, t)));
  f.talking_points = h("textarea", { id: "talking_points", maxlength: "1200", placeholder: "Anything the creator must say, one per line" });
  f.call_to_action = h("input", { type: "text", id: "call_to_action", maxlength: "300", placeholder: "For example: Try the free sample. Leave blank to let Briefcraft suggest a plain next step." });
  const submit = h("button", { class: "btn pri", type: "submit" }, "Generate brief");
  const status = h("p", { class: "err", id: "form-e", role: "alert" });
  const form = h("form", { class: "fgrid", novalidate: true, "aria-label": "New brief" },
    field("url", "Product link", f.url, "Paste the product page. Briefcraft reads it and labels each fact by where it came from."),
    field("market", "Campaign market", f.market, "Sets the language, currency, units and advertising guidance. It is never assumed."),
    field("description", "Product description", f.description, "Optional if you add a link. More detail gives a more specific script."),
    h("details", { class: "adv" }, h("summary", {}, "Advanced options"), h("div", { class: "body" },
      field("audience", "Target audience", f.audience), field("duration_s", "Video duration", f.duration_s),
      field("platform", "Platform", f.platform), field("tone", "Creative tone", f.tone),
      field("objective", "Campaign objective", f.objective),
      h("div", { class: "span2" }, field("talking_points", "Required talking points", f.talking_points)),
      h("div", { class: "span2" }, field("call_to_action", "Call to action", f.call_to_action)))),
    h("div", { class: "actions" }, submit, h("span", { class: "hint" }, config.mode === "mock" ? "Offline sample: nothing is sent to an AI provider." : "Generation takes a minute or two.")), status);
  const recent = h("section", { class: "recent", "aria-labelledby": "rh" }, h("h2", { id: "rh" }, "Your briefs"), h("ul", { class: "rl", id: "recent" }));
  clear(root).append(h("h1", {}, "Generate a creator brief"), h("p", { class: "lede" }, "Add a product link or a short description. Briefcraft drafts the research, five hooks, a timed script, a shot list and a creator handoff for you to review."), h("div", { class: "card" }, form), recent);

  let hintTimer;
  const suggest = async () => {
    const url = f.url.value.trim();
    if (!url) return;
    try {
      const r = await api("GET", "/api/market-hint?url=" + encodeURIComponent(url));
      if (r.market && !f.market.value) { f.market.value = r.market; $("#market-h").textContent = "Suggested from the link's domain. Change it if the campaign is for a different market."; }
    } catch { /* the hint is optional */ }
  };
  f.url.addEventListener("input", () => { clearTimeout(hintTimer); hintTimer = setTimeout(suggest, 400); });
  f.url.addEventListener("blur", suggest);
  let busy = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return; // a second click can't start a second generation
    busy = true; submit.disabled = true; submit.textContent = "Starting…";
    for (const el of form.querySelectorAll(".err")) el.textContent = "";
    for (const el of form.querySelectorAll("[aria-invalid]")) el.removeAttribute("aria-invalid");
    try {
      const body = Object.fromEntries(Object.entries(f).map(([k, el]) => [k, el.value]));
      const out = await api("POST", "/api/briefs", body);
      location.hash = `#/b/${out.id}`;
    } catch (err) {
      busy = false; submit.disabled = false; submit.textContent = "Generate brief";
      if (err.fields) {
        let first;
        for (const [k, msg] of Object.entries(err.fields)) {
          const el = f[k]; if (!el) continue;
          el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", k + "-e");
          $("#" + k + "-e").textContent = msg; first ||= el;
          if (["audience", "duration_s", "platform"].includes(k)) el.closest("details").open = true;
        }
        status.textContent = err.message; first?.focus();
      } else status.textContent = err.message;
    }
  });
  try {
    const { briefs } = await api("GET", "/api/briefs");
    const ul = $("#recent");
    if (!briefs.length) ul.append(h("li", { class: "hint" }, "Nothing yet. Your briefs are saved on this computer, in this browser's workspace."));
    for (const b of briefs.slice(0, 12)) ul.append(h("li", {}, h("a", { href: `#/b/${b.id}` }, h("span", {}, b.name, " ", h("small", {}, `${b.platform} · ${b.seconds}s`)), h("span", { class: "pill " + (b.status === "complete" ? "ok" : b.status === "failed" ? "warn" : "") }, b.status === "complete" ? "Complete" : b.status === "partial" ? "Partial draft" : b.status === "failed" ? "Failed" : "Running"))));
  } catch { /* the list is optional */ }
}

/* ---------- progress ---------- */
const CORE = ["Reading your product", "Researching the audience", "Finding creative angles", "Writing hooks", "Building the script", "Planning the shots", "Checking the claims", "Preparing your brief"];
let pollTimer;
const stopPoll = () => clearTimeout(pollTimer);

function renderProgress(data) {
  document.title = "Generating… · Briefcraft app";
  const seen = data.job.progress.map((p) => p.label);
  const start = Date.parse(data.job.created_at);
  // Order: what the engine reported, in order, then the core steps still to come.
  const reported = seen, upcoming = CORE.filter((c) => !seen.includes(c));
  const items = [...reported, ...upcoming];
  const li = items.map((label, i) => {
    const at = data.job.progress[i]?.at, next = data.job.progress[i + 1]?.at;
    const running = data.job.status === "running";
    const state = i < reported.length - (running ? 1 : 0) ? "done" : i === reported.length - 1 && running ? "now" : i < reported.length ? "done" : "";
    const secs = at && (next ? (Date.parse(next) - Date.parse(at)) / 1000 : running ? (Date.now() - Date.parse(at)) / 1000 : (Date.parse(data.job.finished_at || data.job.updated_at) - Date.parse(at)) / 1000);
    return h("li", { class: state }, h("span", { class: "dot", "aria-hidden": "true" }, state === "done" ? "✓" : ""), label, at ? h("time", {}, `${Math.max(0, Math.round(secs))}s`) : null);
  });
  clear(root).append(h("h1", {}, "Writing your brief"), h("p", { class: "lede" }, "Each step below is a real stage of the generation pipeline, shown as it finishes. A full brief usually takes a minute or two."),
    h("ol", { class: "steps", "aria-label": "Generation progress" }, li), h("p", { class: "hint", role: "status" }, `Elapsed ${Math.round((Date.now() - start) / 1000)}s. You can leave this page and come back to it from your briefs list.`),
    h("a", { class: "btn sec", href: "#/" }, "Back to your briefs"));
}

/* ---------- results ---------- */
const LABEL = { verified: ["Verified", "ok"], customer_supplied: ["You told us", ""], external_observation: ["Web research", "ok"], creative_hypothesis: ["Hypothesis", "hyp"], needs_confirmation: ["Needs confirmation", "warn"] };
const pill = (label) => { const [t, c] = LABEL[label] || [label, ""]; return h("span", { class: "pill " + c }, t); };
const TABS = [["research", "Product research"], ["hooks", "Hooks"], ["script", "Script"], ["shots", "Shot list"], ["handoff", "Creator handoff"]];
const state = { id: null, data: null, tab: "research", dirty: {} };
const words = (s) => (s.match(/[A-Za-z0-9'’-]+/g) || []).length;

function openItems(data) {
  const b = data.brief, out = { blockers: [], claims: [], flags: [], notes: [] };
  out.blockers = b.meta.blockers || [];
  out.claims = (b.claims || []).filter((c) => c.status === "needs_confirmation");
  out.flags = (b.compliance?.flags || []).filter((x) => !out.blockers.includes(x));
  const skip = new Set([...out.blockers, ...out.flags]);
  out.notes = data.issues.filter((x) => !skip.has(x));
  return out;
}

function sidePanel(data) {
  const b = data.brief, o = openItems(data), ready = b.meta.creator_ready === true;
  const box = (cls, title, kids) => h("section", { class: "box " + cls, "aria-label": title }, h("h3", {}, title), ...kids);
  const items = [];
  if (data.mock) items.push(box("", "Sample content", [h("p", { class: "hint" }, "This brief comes from the offline sample provider. The script is about a canvas tote, not your product.")]));
  items.push(ready
    ? box("good", b.meta.status_label || "No unresolved blockers", [h("p", { class: "hint" }, b.meta.status_note || "Every automated check passed. A person should still read the script aloud and approve each claim before it goes to a creator.")])
    : box("bad", b.meta.status_label ? b.meta.status_label + ": resolve before sharing" : "Resolve before sharing", [o.blockers.length ? h("ul", {}, o.blockers.map((x) => h("li", {}, x))) : h("p", { class: "hint" }, "This brief is incomplete or hasn't been re-checked.")]));
  if (o.claims.length) items.push(box("bad", `Claims needing confirmation (${o.claims.length})`, [h("ul", {}, o.claims.map((c) => h("li", {}, h("b", {}, c.wording || "Unnamed claim"), c.qualification ? ` ${c.qualification}` : "")))]));
  if (o.flags.length) items.push(box("", "Compliance flags", [h("ul", {}, o.flags.map((x) => h("li", {}, x)))]));
  if (b.compliance?.disclosure) items.push(box("", "Disclosure", [h("p", { class: "hint" }, b.compliance.disclosure)]));
  if (o.notes.length) items.push(h("section", { class: "box" }, h("details", {}, h("summary", {}, `Review notes (${o.notes.length})`), h("ul", {}, o.notes.map((x) => h("li", {}, x))))));
  return h("aside", { class: "side", "aria-label": "Review" }, items);
}

function tabResearch(data) {
  const b = data.brief;
  return h("div", { class: "panel" },
    h("h2", {}, "Product research"),
    b.product ? h("div", { class: "kv" }, h("div", {}, h("b", {}, "Product"), `${b.product.name}${b.product.brand ? ` · ${b.product.brand}` : ""} · ${b.product.category}`), h("div", {}, h("b", {}, "Summary"), b.product.summary)) : h("p", {}, "Research didn't finish."),
    h("p", { class: "hint" }, b.meta.sources_mode === "url" ? `Source: ${b.meta.source_url}` : b.meta.sources_mode === "url_failed_supplied_only" ? "The product page couldn't be read, so this uses your description only." : "Built from the information you supplied. No independent web research was done."),
    h("h3", {}, "Facts and where they came from"),
    (b.evidence || []).map((e) => h("div", { class: "fact" }, h("span", {}, e.fact, h("small", {}, e.source || "")), pill(e.label))),
    b.audience ? h("div", { class: "kv" }, h("h3", {}, "Audience"), h("div", {}, h("b", {}, "Who and when"), `${b.audience.primary_viewer}. ${b.audience.situation}`), h("div", {}, h("b", {}, "Pain point"), b.audience.pain_point), h("div", {}, h("b", {}, "Main objection"), b.audience.main_objection)) : null,
    b.strategy ? h("div", { class: "kv" }, h("h3", {}, "Strategy"), h("div", {}, h("b", {}, "Concept"), b.strategy.concept), h("div", {}, h("b", {}, "Why it should work"), b.strategy.rationale), h("div", {}, h("b", {}, "Visual proof"), b.strategy.visual_proof)) : null,
    ledgerSection(b),
    (b.assumptions || []).length ? [h("h3", {}, "Assumptions"), h("ul", { class: "list" }, b.assumptions.map((a) => h("li", {}, a)))] : null,
    selectionSection(b),
    (b.claims || []).length ? [h("h3", {}, "Claims to approve"), (b.claims).map((c) => h("div", { class: "fact" }, h("span", {}, c.wording || "Unnamed claim", c.qualification ? h("small", {}, c.qualification) : null), pill(c.status)))] : null);
}

function ledgerSection(b) {
  if (!b.ledger?.length) return null;
  const tone = { verified: "ok", customer_supplied: "", needs_confirmation: "warn", hypothesis: "hyp" };
  return h("details", { class: "ledger" }, h("summary", {}, `Fact ledger (${b.ledger.length} claims)`),
    h("p", { class: "hint" }, "Every product fact has one record, and every stage reads the same one. The quote is what the source says. Restrictions are readings of it that the quote does not support."),
    b.ledger.map((c) => h("div", { class: "fact lg" }, h("span", {}, h("b", {}, `${c.id} · ${c.statement}`), h("small", {}, c.evidence.quote ? `“${c.evidence.quote}” · ${c.evidence.source}` : "No supporting quote"),
      c.permitted.length ? h("small", {}, "May say: " + c.permitted[0]) : null, c.restrictions.length ? h("small", {}, "Must not: " + c.restrictions[0]) : null), h("span", { class: "pill " + (tone[c.status] || "") }, c.status.replaceAll("_", " ")))));
}

function selectionSection(b) {
  const r = b.meta.retrieval, m = b.meta.market, a = b.meta.flag_audit;
  const bits = [];
  if (m) bits.push(h("p", {}, h("b", {}, "Market: "), `${m.name} (${m.source === "customer" ? "chosen by you" : m.source === "link" ? "from the link" : "default"}). `, m.note || ""));
  if (r) bits.push(h("p", {}, h("b", {}, "Writing lessons: "), r.fallback ? r.note : r.lessons.map((l) => `${l.id} (${l.role}: ${l.reasons[0]})`).join("; ")), h("p", {}, h("b", {}, "Techniques: "), r.techniques.map((t) => t.id).join(", "), ` · closing move ${r.closing}`));
  if (a && (a.dropped.length || a.corrected.length || a.guidance.removed.length || a.guidance.renumbered.length)) bits.push(h("details", {}, h("summary", {}, "Review corrections"), h("ul", { class: "list" },
    a.corrected.map((c) => h("li", {}, `Corrected: ${c.to} (${c.reason})`)), a.dropped.map((d) => h("li", {}, `Removed flag: ${d.flag} (${d.reason})`)),
    a.guidance.removed.map((d) => h("li", {}, `Removed instruction: ${d.text} (${d.reason})`)), a.guidance.renumbered.map((d) => h("li", {}, `Renumbered: ${d.to}`)))));
  return bits.length ? [h("h3", {}, "How this brief was built"), bits] : null;
}

function tabHooks(data) {
  const b = data.brief;
  if (!b.hooks) return h("p", {}, "Hooks didn't finish for this brief.");
  return h("div", { class: "panel" }, h("h2", {}, "Five hooks"), h("p", { class: "hint" }, "Ordered by how many of the 4 S's each hook passes (subject, stakes, simple, super clear). Choose a different lead and the opening line and shot change with it."),
    b.hooks.map((k, i) => h("article", { class: "hook" + (i === b.lead_hook_index ? " lead" : ""), "aria-label": `Hook ${i + 1}` },
      h("div", { class: "row" }, h("span", { class: "pill" }, `${i + 1} · ${k.angle.replaceAll("_", " ")}`), i === b.lead_hook_index ? h("span", { class: "pill ok" }, "Lead hook") : h("button", { class: "btn sec", type: "button", onclick: () => save({ lead_hook_index: i }, "Lead hook changed. Read the rest of the script to check it still flows.") }, "Use as lead hook")),
      h("p", { class: "say" }, `“${k.says}”`), h("p", {}, h("b", {}, "Opening shot: "), k.camera), k.on_screen_text ? h("p", {}, h("b", {}, "On screen: "), k.on_screen_text) : null, h("p", {}, h("b", {}, "Why: "), k.why_relevant))));
}

function tabScript(data) {
  const b = data.brief;
  if (!b.script) return h("p", {}, "The script didn't finish for this brief.");
  const spoken = b.script.beats.filter((x) => x.delivery !== "silence").map((x) => x.says.trim()).filter(Boolean);
  const total = spoken.reduce((n, s) => n + words(s), 0);
  const saveBtn = h("button", { class: "btn pri", type: "button", disabled: !Object.keys(state.dirty).length, onclick: saveEdits }, "Save changes");
  const rows = b.script.beats.map((x, i) => {
    const ta = h("textarea", { id: `says-${i}`, "aria-label": `Spoken line ${i + 1}`, maxlength: "700", disabled: x.delivery === "silence" || x.delivery === "creator_observation" }, "");
    ta.value = state.dirty[i]?.says ?? x.says;
    const ost = h("input", { type: "text", id: `ost-${i}`, maxlength: "200" }); ost.value = state.dirty[i]?.on_screen_text ?? x.on_screen_text ?? "";
    const touch = () => { state.dirty[i] = { ...(state.dirty[i] || {}), says: ta.value, on_screen_text: ost.value }; saveBtn.disabled = false; };
    ta.addEventListener("input", touch); ost.addEventListener("input", touch);
    return h("div", { class: "beat" }, h("div", { class: "t" }, `${x.start}–${x.end}s`),
      h("div", {}, h("label", { class: "sr", for: `says-${i}` }, `Spoken line ${i + 1}`), ta, h("p", { class: "dir" }, h("b", {}, "Creator does: "), x.camera), h("div", { class: "ost" }, h("label", { for: `ost-${i}` }, "On-screen text"), ost)));
  });
  return h("div", { class: "panel" }, h("h2", {}, "Timed spoken script"),
    h("div", { class: "bar" }, h("span", { class: "pill" }, `${total} words · about ${Math.round(total / 2.2)}s spoken in ${b.script.target_seconds}s`),
      h("button", { class: "btn sec", type: "button", onclick: () => copy(spoken.join("\n"), "Dialogue") }, "Copy dialogue"), saveBtn,
      data.edited ? h("button", { class: "btn sec", type: "button", onclick: resetEdits }, "Reset to generated version") : null),
    h("p", { class: "hint" }, "Edit any line. Saving re-runs the same checks that ran at generation, so new problems show up on the right."), rows);
}

function tabShots(data) {
  const b = data.brief;
  if (!b.shots) return h("p", {}, "The shot list didn't finish for this brief.");
  return h("div", { class: "panel" }, h("h2", {}, "Shot list"),
    b.shots.map((s) => h("div", { class: "shot" }, h("b", {}, s.n), h("span", { class: "t" }, s.timestamp), h("div", {}, h("strong", {}, s.action), h("div", { class: "d" }, `${s.framing} · ${s.angle} · ${s.lighting}${s.props?.length ? ` · Props: ${s.props.join(", ")}` : ""}`), h("div", { class: "d" }, s.purpose)))),
    h("h3", {}, "Filming checklist"), h("ul", { class: "list" }, (b.filming_checklist || []).map((c) => h("li", {}, c))));
}

/* creator handoff + phone preview, built from the generated (and edited) brief */
function tabHandoff(data) {
  const hd = data.handoff, b = data.brief;
  if (!hd) return h("p", {}, "There is no script to hand over yet.");
  const g = hd.guidance;
  const list = (title, arr) => arr?.length ? h("div", {}, h("h3", {}, title), h("ul", { class: "list" }, arr.map((x) => h("li", {}, x)))) : null;
  const text = [`${b.product?.name ?? "Brief"} · ${b.input.platform} · ${b.script.target_seconds}s`, "", "READ ALOUD", ...hd.read_aloud, "", "SHOTS", ...hd.shots.map((s) => `${s.n}. ${s.timestamp} ${s.action}`), "", "CHECKLIST", ...hd.checklist.map((c) => `- ${c}`), "", ...(g ? ["DO", ...g.dos.map((x) => `- ${x}`), "DON'T", ...g.donts.map((x) => `- ${x}`)] : []), "", `Disclosure: ${hd.disclosure}`].join("\n");
  return h("div", { class: "panel" }, h("h2", {}, "Creator handoff"),
    hd.shareable ? h("p", { class: "hint" }, "Nothing unsupported is left, so this can go to a creator after a person has read it aloud and approved the claims.") : h("p", { class: "err" }, "Not ready to share: resolve the items on the right first. The preview below shows the current draft."),
    h("div", { class: "bar" }, h("button", { class: "btn sec", type: "button", onclick: () => copy(hd.read_aloud.join("\n"), "Dialogue") }, "Copy dialogue"), h("button", { class: "btn sec", type: "button", onclick: () => copy(text, "Handoff") }, "Copy handoff"), h("a", { class: "btn sec", href: `/api/briefs/${state.id}/markdown`, download: "" }, "Download Markdown")),
    h("div", { class: "handoff" },
      h("div", {}, h("div", { class: "two" }, list("Do", g?.dos), list("Don't", g?.donts)), list("Can adapt", g?.can_adapt), list("Must say exactly", g?.must_say_exact), h("h3", {}, "Disclosure"), h("p", { class: "hint" }, hd.disclosure)),
      phone(hd)));
}

function phone(hd) {
  let tab = "prompter", on = false, raf = 0, last = 0, pos = 0, speed = 46, size = 22;
  const key = `bc-check-${state.id}`;
  let done = new Set(); try { done = new Set(JSON.parse(localStorage.getItem(key) || "[]")); } catch {}
  const tp = h("div", { class: "tp", id: "tp", tabindex: "0", "aria-label": "Teleprompter script" }), inner = h("div", {});
  inner.style.setProperty("--tps", size + "px");
  hd.read_aloud.forEach((line) => inner.append(h("p", {}, line))); tp.append(inner);
  const go = h("button", { class: "go", type: "button", "aria-label": "Start teleprompter" }, "▶");
  const hl = () => { const r = tp.getBoundingClientRect(), line = r.top + r.height * 0.36; let best, bd = 1e9; for (const p of inner.children) { const q = p.getBoundingClientRect(), d = Math.abs(q.top + q.height / 2 - line); if (d < bd) { bd = d; best = p; } } for (const p of inner.children) p.classList.toggle("on", p === best); };
  const stop = () => { on = false; cancelAnimationFrame(raf); go.textContent = "▶"; go.setAttribute("aria-label", "Start teleprompter"); };
  const tick = (t) => { if (!on) return; const dt = Math.min((t - last) / 1000, 0.1); last = t; pos += speed * dt; tp.scrollTop = pos; hl(); if (tp.scrollTop >= tp.scrollHeight - tp.clientHeight - 2) { stop(); return; } raf = requestAnimationFrame(tick); };
  const play = () => { if (tp.scrollTop >= tp.scrollHeight - tp.clientHeight - 2) tp.scrollTop = 0; pos = tp.scrollTop; on = true; last = performance.now(); go.textContent = "❚❚"; go.setAttribute("aria-label", "Pause teleprompter"); raf = requestAnimationFrame(tick); };
  go.addEventListener("click", () => (on ? stop() : play()));
  tp.addEventListener("scroll", () => { if (!on) hl(); });
  const spd = h("input", { type: "range", min: "20", max: "110", value: String(speed), "aria-label": "Scroll speed" }); spd.addEventListener("input", () => { speed = +spd.value; });
  const sz = (d) => () => { size = Math.max(16, Math.min(34, size + d)); inner.style.setProperty("--tps", size + "px"); hl(); };
  const controls = h("div", { class: "tpc" }, go, h("button", { type: "button", "aria-label": "Back to the start", onclick: () => { stop(); tp.scrollTop = 0; pos = 0; hl(); } }, "↺"), h("label", {}, "Speed", spd), h("button", { type: "button", "aria-label": "Smaller text", onclick: sz(-2) }, "A−"), h("button", { type: "button", "aria-label": "Larger text", onclick: sz(2) }, "A+"));
  const prompter = h("div", { class: "pv on", "data-v": "prompter" }, tp, controls);
  const film = h("div", { class: "pv", "data-v": "film" }, h("div", { class: "pscroll", tabindex: "0", role: "region", "aria-label": "Filming instructions" }, h("h3", {}, "Filming instructions"), hd.shots.map((s) => h("div", {}, h("p", {}, h("b", {}, `${s.n}. ${s.timestamp}`), " ", s.action), h("p", {}, `${s.framing} · ${s.lighting}`)))));
  const prog = h("p", {}); const items = hd.checklist.map((c, i) => { const b = h("button", { class: "ci", type: "button", role: "checkbox", "aria-checked": String(done.has(i)) }, h("i", {}, done.has(i) ? "✓" : ""), h("span", {}, c)); b.addEventListener("click", () => { done.has(i) ? done.delete(i) : done.add(i); b.setAttribute("aria-checked", String(done.has(i))); b.firstChild.textContent = done.has(i) ? "✓" : ""; try { localStorage.setItem(key, JSON.stringify([...done])); } catch {} paint(); }); return b; });
  const paint = () => { prog.textContent = `${done.size} of ${hd.checklist.length} ready`; }; paint();
  const check = h("div", { class: "pv", "data-v": "checklist" }, h("div", { class: "pscroll", tabindex: "0", role: "region", "aria-label": "Filming checklist" }, h("h3", {}, "Filming checklist"), prog, items));
  const tabs = h("div", { class: "ptabs", role: "tablist", "aria-label": "Phone screens" });
  const show = (t) => { if (t !== "prompter") stop(); tab = t; for (const v of [prompter, film, check]) v.classList.toggle("on", v.dataset.v === t); for (const b of tabs.children) b.setAttribute("aria-selected", String(b.dataset.k === t)); if (t === "prompter") hl(); };
  for (const [k, l] of [["prompter", "Prompter"], ["film", "Film"], ["checklist", "Checklist"]]) tabs.append(h("button", { type: "button", role: "tab", "data-k": k, "aria-selected": String(k === tab), onclick: () => show(k) }, l));
  queueMicrotask(hl);
  return h("div", { class: "phone", "aria-label": "Creator phone preview" }, h("div", { class: "scr" }, prompter, film, check, tabs));
}

async function save(patch, message) {
  try { state.data = await api("PUT", `/api/briefs/${state.id}`, patch); state.dirty = {}; renderResults(); toast(message); }
  catch (e) { toast(e.message); }
}
function saveEdits() {
  const beats = Object.entries(state.dirty).map(([i, v]) => ({ index: +i, says: v.says, on_screen_text: v.on_screen_text }));
  if (beats.length) save({ beats }, "Saved. The checks ran again.");
}
let resetArmed = false;
async function resetEdits(e) {
  if (!resetArmed) { resetArmed = true; e.target.textContent = "Click again to confirm reset"; setTimeout(() => { resetArmed = false; if (e.target.isConnected) e.target.textContent = "Reset to generated version"; }, 4000); return; }
  resetArmed = false;
  try { state.data = await api("POST", `/api/briefs/${state.id}/reset`); state.dirty = {}; renderResults(); toast("Back to the generated version"); } catch (err) { toast(err.message); }
}

function renderResults() {
  const data = state.data, b = data.brief;
  document.title = `${b.product?.name ?? "Brief"} · Briefcraft app`;
  const partial = data.job.status !== "complete";
  const tabsEl = h("div", { class: "tabs", role: "tablist", "aria-label": "Brief sections" }, TABS.map(([k, label]) => h("button", { type: "button", role: "tab", id: "tab-" + k, "aria-selected": String(state.tab === k), "aria-controls": "panel", onclick: () => { state.tab = k; renderResults(); $("#tab-" + k)?.focus(); } }, label)));
  tabsEl.addEventListener("keydown", (e) => { const i = TABS.findIndex(([k]) => k === state.tab), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); state.tab = TABS[(i + d + TABS.length) % TABS.length][0]; renderResults(); $("#tab-" + state.tab).focus(); } });
  const body = { research: tabResearch, hooks: tabHooks, script: tabScript, shots: tabShots, handoff: tabHandoff }[state.tab](data);
  clear(root).append(
    h("div", { class: "head" }, h("div", {}, h("h1", {}, b.product?.name ?? "Your brief"), h("div", { class: "meta" },
      h("span", { class: "pill " + (partial ? "warn" : "ok") }, partial ? "Partial draft" : "Complete"), h("span", { class: "pill" }, `${b.input.platform} · ${b.script?.target_seconds ?? b.input.duration_s}s`),
      h("span", { class: "pill " + (b.meta.creator_ready ? "ok" : "warn") }, b.meta.status_label || (b.meta.creator_ready ? "No blockers" : "Needs review")), data.edited ? h("span", { class: "pill hyp" }, "Edited") : null,
      data.mock ? h("span", { class: "pill hyp" }, "Offline sample") : null, h("span", { class: "pill" }, `${b.meta.elapsed_s}s to generate`))),
      h("div", { class: "bar" }, h("a", { class: "btn sec", href: "#/" }, "New brief"))),
    partial ? h("p", { class: "err" }, data.job.error?.message || "Some sections didn't finish.") : null,
    h("div", { class: "layout" }, h("div", {}, tabsEl, h("div", { id: "panel", role: "tabpanel", "aria-labelledby": "tab-" + state.tab }, body)), sidePanel(data)));
}

async function viewBrief(id) {
  stopPoll(); state.id = id; state.dirty = {}; state.tab = "research";
  const poll = async () => {
    let data;
    try { data = await api("GET", `/api/briefs/${id}`); }
    catch (e) { clear(root).append(h("h1", {}, "Brief not found"), h("p", { class: "lede" }, "It may belong to another browser workspace, or it was deleted."), h("a", { class: "btn pri", href: "#/" }, "Start a new brief")); return; }
    if (location.hash !== `#/b/${id}`) return;
    state.data = data;
    if (data.job.status === "running") { renderProgress(data); pollTimer = setTimeout(poll, 900); return; }
    if (data.job.status === "failed" && !data.brief) {
      document.title = "Generation failed · Briefcraft app";
      clear(root).append(h("h1", {}, "That didn't work"), h("p", { class: "err" }, data.job.error?.message || "Generation failed."), h("p", { class: "lede" }, "Your input was not lost. Go back, adjust it if you like, and try again."), h("a", { class: "btn pri", href: "#/" }, "Back to the form"));
      return;
    }
    renderResults(); root.focus({ preventScroll: true });
  };
  await poll();
}

/* ---------- routing ---------- */
async function route() {
  stopPoll();
  const m = location.hash.match(/^#\/b\/([a-f0-9]{24})$/);
  if (m) await viewBrief(m[1]); else await viewNew();
}
addEventListener("hashchange", () => { route(); scrollTo(0, 0); });
loadConfig().then(route).catch(() => { clear(root).append(h("h1", {}, "Can't reach the Briefcraft server"), h("p", { class: "lede" }, "Start it with npm run app, then reload this page.")); });
