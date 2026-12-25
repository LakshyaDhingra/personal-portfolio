// Entry point. Builds the 3D shop and connects it to the navigation, deep links, the
// side panel (About, Experience, Education, Contact), the in-scene Projects and Skills
// stations, and the audio bar.
import * as data from "./data.js";
import { $, $$, esc, safeUrl } from "./utils.js";
import { findPhoto } from "./photo.js";
import { render, projectCard, contactChannels, ORDER, TITLES } from "./content.js";
import { audio } from "./audio.js";

const { profile } = data;
document.title = `${profile.name} · ${profile.role}`;

// Sections shown in the side panel. Projects and Skills play out in the scene itself.
const PANELS = new Set(["about", "experience", "education", "contact"]);

const panel = $("#panel");
const panelBody = $("#panelBody");
const hud = $("#hud");
const card = $("#projectCard");
let world = null;
let photoUrl = null;
let contactPlaying = -1;

/* ---------- app: one place that opens and closes sections ---------- */
const app = {
  current: null,
  opts: {},

  open(id, opts = {}) {
    if (!TITLES[id] || !world) return;
    const same = this.current === id;
    this.current = id;
    this.opts = opts;
    world.focus(id);
    const s = world.stations;
    if (id === "experience") { opts.job ??= 0; s.experience.select(opts.job); }
    if (id === "skills" && opts.load != null) {
      s.skills.loaded === opts.load ? s.skills.eject() : s.skills.load(opts.load);
    }
    if (id === "contact" && opts.channel != null) s.contact.select(opts.channel);
    if (id === "projects" && opts.project != null) s.projects.pick(opts.project);

    if (PANELS.has(id)) { showHud(false); renderPanel(!same || id === "experience"); }
    else { hidePanel(); showHud(true); }
    if (id !== "projects") showCard(null);
    updateNav();
    history.replaceState(null, "", `#${id}`);
  },

  close() {
    if (!this.current) return;
    this.current = null;
    hidePanel();
    showHud(false);
    showCard(null);
    world.focus(null);
    updateNav();
    history.replaceState(null, "", location.pathname + location.search);
  },
};

/* ---------- side panel ---------- */
function renderPanel(scrollTop = true) {
  const id = app.current;
  $("#panelTitle").textContent = TITLES[id];
  const state = id === "contact" ? { ...app.opts, playing: contactPlaying } : app.opts;
  panelBody.innerHTML = render[id](data, { ...state, photoUrl });
  if (scrollTop) panelBody.scrollTop = 0;
  panel.classList.add("open");
  panel.setAttribute("aria-hidden", "false");
  syncInset();
}

function hidePanel() {
  panel.classList.remove("open");
  panel.setAttribute("aria-hidden", "true");
  world?.setInset(0, 0);
}

function syncInset() {
  if (!world || !PANELS.has(app.current)) return;
  const wide = matchMedia("(min-width: 900px)").matches;
  const top = $(".topbar").getBoundingClientRect().bottom;
  // offsetLeft/Top ignore the slide-in transform, so this is the panel's final position
  world.setInset(wide ? innerWidth - panel.offsetLeft : 0, wide ? 0 : innerHeight - panel.offsetTop, wide ? 0 : top);
}
new ResizeObserver(syncInset).observe(panel);
addEventListener("resize", syncInset);

async function copyButton(t) {
  try { await navigator.clipboard.writeText(t.dataset.copy); t.textContent = "Copied"; }
  catch { t.textContent = "Press ⌘C"; }
  setTimeout(() => (t.textContent = "Copy"), 1600);
}

panel.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  if (t.id === "panelClose") return app.close();
  if (t.dataset.copy) copyButton(t);
});

/* ---------- "Full view" button for the in-scene sections (Projects, Skills) ---------- */
function showHud(on) { hud.hidden = !on; }
hud.addEventListener("click", () => app.close());

/* ---------- project card, anchored beside the turntable ---------- */
let cardFor = -1;
function showCard(i) {
  if (i == null || i < 0) {
    card.classList.remove("on");
    card.setAttribute("aria-hidden", "true");
    cardFor = -1;
    return;
  }
  if (cardFor !== i) {
    card.innerHTML = projectCard(data.projects[i]);
    card.scrollTop = 0;
    cardFor = i;
  }
  card.classList.add("on");
  card.setAttribute("aria-hidden", "false");
}
card.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (t?.dataset.act === "card-close") app.close();
  if (t?.dataset.act === "card-shelf") world.stations.projects.showShelf();
  if (t?.dataset.act === "card-putback") world.stations.projects.putBack();
});
function placeCard() {
  if (!card.classList.contains("on") || matchMedia("(max-width: 699px)").matches) return;
  const p = world.toScreen(world.stations.projects.cardAnchor);
  const w = card.offsetWidth, h = card.offsetHeight;
  const x = Math.min(innerWidth - w - 20, Math.max(20, p.x));
  const y = Math.min(innerHeight - h - 90, Math.max(90, p.y - h / 2));
  card.style.setProperty("--x", `${Math.round(x)}px`);
  card.style.setProperty("--y", `${Math.round(y)}px`);
}

/* ---------- top navigation ---------- */
$("#nav").innerHTML = ORDER.map((id) => `<button type="button" data-open="${id}">${TITLES[id]}</button>`).join("");
$("#nav").addEventListener("click", (e) => {
  const b = e.target.closest("[data-open]");
  if (!b) return;
  app.current === b.dataset.open ? app.close() : app.open(b.dataset.open);
});
function updateNav() {
  $$("#nav button").forEach((b) => b.setAttribute("aria-current", String(b.dataset.open === app.current)));
}
$("#brand").addEventListener("click", (e) => { e.preventDefault(); app.close(); });
addEventListener("keydown", (e) => { if (e.key === "Escape") app.close(); });

/* ---------- audio bar ---------- */
document.addEventListener("audiostate", (e) => {
  $("#nowbar").hidden = !e.detail;
  if (e.detail) $("#nowText").innerHTML = `<b>Playing</b> ${esc(e.detail.label)}`;
});
$("#nbStop").addEventListener("click", () => audio.stop());

/* ---------- boot ---------- */
function webglAvailable() {
  try { return !!(window.WebGL2RenderingContext && document.createElement("canvas").getContext("webgl2")); }
  catch { return false; }
}
const progress = (p, text) => {
  $("#loadBar").style.transform = `scaleX(${p})`;
  if (text) $("#loadText").textContent = text;
};

async function boot() {
  progress(0.15, "Loading");
  if (!webglAvailable()) return unsupported();
  photoUrl = await findPhoto(profile.photo);
  try {
    progress(0.4, "Building the scene");
    const { createWorld } = await import("./world/world.js");
    progress(0.75, "Building the scene");
    await new Promise((r) => requestAnimationFrame(r));
    world = createWorld({
      canvas: $("#world"), tipEl: $("#tip"),
      data, photoUrl, channels: contactChannels(profile), app,
    });
  } catch (err) {
    console.error(err);
    return unsupported();
  }

  const s = world.stations;
  s.projects.onChange(({ mode, project, ready }) => {
    if (app.current !== "projects") return;
    showCard(mode === "play" && ready ? project : null);
  });
  s.contact.onChange(({ selected }) => {
    contactPlaying = selected;
    if (app.current === "contact") renderPanel(false);
  });
  world.onFrame(placeCard);

  progress(1, "Ready");
  $("#loader").classList.add("ready");
  $("#enter").focus();
}

$("#enter").addEventListener("click", () => {
  $("#loader").classList.add("gone");
  document.body.classList.add("entered");
  world.start();
  const id = location.hash.slice(1);
  if (TITLES[id]) setTimeout(() => app.open(id), 900);
  setTimeout(() => $("#hint").classList.add("on"), 1600);
  setTimeout(() => $("#hint").classList.remove("on"), 9000);
});

/** No WebGL: say so on the loader and offer the direct contact links instead. */
function unsupported() {
  const links = contactChannels(profile)
    .map((c) => `<a class="btn small" href="${esc(safeUrl(c.href))}" ${c.ext ? 'target="_blank" rel="noopener"' : ""}>${esc(c.label)}</a>`)
    .join("");
  $("#loader").classList.add("ready");
  $("#loadText").textContent = "";
  $(".loader-actions").innerHTML = links;
  $(".loader-note").textContent = "This portfolio is a 3D scene and needs WebGL, which this browser doesn't support. You can still reach me here.";
}

boot();
