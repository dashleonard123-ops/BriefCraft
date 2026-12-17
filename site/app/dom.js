// Small DOM helper. Generated text is only ever inserted as text nodes, never as HTML.
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "text") el.textContent = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  // Children may be nested arrays to any depth. Flatten them all, or a nested list is turned into text.
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return el;
}
export function clear(el) {
  while (el.firstChild) el.firstChild.remove();
  if (!el.__bcAppend) {
    el.__bcAppend = true;
    const append = el.append.bind(el);
    el.append = (...k) => append(...k.flat(Infinity).filter((x) => x != null && x !== false));
  }
  return el;
}
