import { $, $$, esc, each, safeUrl } from "../utils.js";
import { vinyl } from "./vinyl.js";
import { tilt } from "../tilt.js";

/** Projects: album sleeves whose records slide out on hover, optional filters, and a details dialog. */
export function renderCrate(projects) {
  const categories = ["All", ...new Set(projects.map((p) => p.category))];
  const filters = $("#filters");

  // Filters only earn their place once there are enough projects to filter.
  if (projects.length >= 5 && categories.length > 2) {
    filters.innerHTML = each(
      categories,
      (c, i) => `<button type="button" data-cat="${esc(c)}" aria-pressed="${i === 0}">${esc(c)}</button>`
    );
    filters.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const cat = btn.dataset.cat;
      $$("#filters button").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      $$("#crateGrid .record").forEach((r) =>
        r.classList.toggle("hidden", cat !== "All" && r.dataset.cat !== cat)
      );
    });
  } else {
    filters.remove();
  }

  $("#crateGrid").innerHTML = each(projects, (p, i) => `
    <article class="record reveal" data-i="${i}" data-cat="${esc(p.category)}"
      style="--c1:${esc(p.c1)};--c2:${esc(p.c2)}">
      <button type="button" class="deck" aria-label="Open project ${esc(p.title)}">
        <span class="disc"><span class="groove"></span></span>
        <span class="sleeve">
          <span class="art ${esc(p.pattern)}"></span>
          ${p.sticker ? `<span class="sticker">${esc(p.sticker)}</span>` : ""}
        </span>
      </button>
      <div class="info">
        <p class="meta">${esc(p.event)} · ${esc(p.year)}</p>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.blurb)}</p>
        <div class="chips">${each(p.stack, (s) => `<span class="chip">${esc(s)}</span>`)}</div>
        <button type="button" class="btn more">View details</button>
      </div>
    </article>`);

  $$("#crateGrid .deck").forEach((d) => tilt(d, { max: 7 }));

  $("#crateGrid").addEventListener("click", (e) => {
    if (!e.target.closest(".deck, .more")) return;
    const rec = e.target.closest(".record");
    if (rec) openProject(projects[+rec.dataset.i]);
  });

  const modal = $("#modal");
  modal.addEventListener("click", (e) => {
    if (e.target === modal || e.target.closest(".close")) modal.close();
  });
}

function openProject(p) {
  const body = $("#modalBody");
  body.style.cssText = `--c1:${p.c1};--c2:${p.c2}`;
  body.innerHTML = `
    <div class="left">
      <button class="close" aria-label="Close">×</button>
      ${vinyl({ title: p.title, subtitle: esc(p.year), labelColor: p.c2 })}
    </div>
    <div class="right">
      <p class="meta">${esc(p.event)} · ${esc(p.year)}</p>
      <h3 id="mTitle">${esc(p.title)}</h3>
      <p>${esc(p.blurb)}</p>
      <h4>Highlights</h4>
      <ul class="highlights">${each(p.highlights, (t) => `<li>${esc(t)}</li>`)}</ul>
      <h4>Tech stack</h4>
      <div class="chips">${each(p.stack, (s) => `<span class="chip">${esc(s)}</span>`)}</div>
      <div class="links">
        ${p.live ? `<a class="btn" href="${esc(safeUrl(p.live))}" target="_blank" rel="noopener">Live demo ↗</a>` : ""}
        ${p.code ? `<a class="btn" href="${esc(safeUrl(p.code))}" target="_blank" rel="noopener">Source code ↗</a>` : ""}
      </div>
    </div>`;
  $("#modal").showModal();
}
