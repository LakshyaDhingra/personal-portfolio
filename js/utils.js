// Small helpers shared by every section.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
/** Escape text before putting it into HTML. */
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESCAPES[c]);

/** Render a list with a template function and join the results. */
export const each = (list, fn) => (list || []).map(fn).join("");

/** Only allow http(s), mailto and relative links. */
export const safeUrl = (url) => (/^(https?:|mailto:|[./a-z0-9])/i.test(url || "") ? url : "#");

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
