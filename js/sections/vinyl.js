import { esc } from "../utils.js";

/** A spinning vinyl record with a printed centre label. */
export function vinyl({ title, subtitle, labelColor = "var(--accent)", id = "" }) {
  return `
    <div class="vinyl" ${id ? `id="${id}"` : ""} style="--label:${esc(labelColor)}">
      <div class="label"><div><b>${esc(title)}</b><span>${subtitle}</span></div></div>
    </div>`;
}
