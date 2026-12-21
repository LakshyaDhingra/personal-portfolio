import { $, $$, esc, safeUrl } from "../utils.js";
import { vinyl } from "./vinyl.js";
import { tilt } from "../tilt.js";
import { audio, sfx, PROGRESSIONS } from "../audio.js";

const ICONS = {
  email: '<path d="M3 6.5h18v11H3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m3.5 7 8.5 6.5L20.5 7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  linkedin: '<rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8 10.5V16M8 7.8v.1M11.5 16v-5.5M11.5 13c0-1.6 1-2.6 2.3-2.6s2.2.9 2.2 2.6V16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  github: '<path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4M13.2 6l-2.4 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
  resume: '<path d="M6 3.5h8l4 4v13H6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 3.5v4h4M9 12h6M9 15.5h6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
};
const icon = (k) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${ICONS[k]}</svg>`;
const pretty = (url) => String(url).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/**
 * Contact: a plain list of channels (the real links), next to a jukebox whose selection
 * buttons work: pick one and the record changer swaps the disc and plays a track,
 * while the matching contact channel lights up.
 */
export function renderContact(profile) {
  const year = new Date().getFullYear();
  const channels = [
    { k: "email", label: "Email", value: profile.email, href: `mailto:${profile.email}`, ext: false },
    { k: "linkedin", label: "LinkedIn", value: pretty(profile.linkedin), href: profile.linkedin, ext: true },
    { k: "github", label: "GitHub", value: pretty(profile.github), href: profile.github, ext: true },
    { k: "resume", label: "Résumé", value: "PDF, one page", href: profile.resume, ext: true },
  ];
  const out = 'target="_blank" rel="noopener"';

  $("#contactBody").innerHTML = `
    <div class="contact-copy">
      <p class="lead">${esc(profile.status)}. Email is the fastest way to reach me.</p>
      <ul class="channels">
        ${channels.map((c, i) => `
          <li class="channel" data-i="${i}">
            <a href="${esc(safeUrl(c.href))}" ${c.ext ? out : ""}>
              <span class="ch-icon">${icon(c.k)}</span>
              <span class="ch-text"><small>${esc(c.label)}</small><b>${esc(c.value)}</b></span>
              <span class="ch-go" aria-hidden="true">${c.ext ? "↗" : "→"}</span>
            </a>
            ${c.k === "email" ? `<button type="button" class="ch-copy" data-copy="${esc(c.value)}">Copy</button>` : ""}
          </li>`).join("")}
      </ul>
    </div>
    <div class="jukebox" id="jbox">
      <span class="jb-tube l" aria-hidden="true"></span><span class="jb-tube r" aria-hidden="true"></span>
      <div class="jb-dome">
        <div class="jb-window">
          <span class="jb-rays" aria-hidden="true"></span>
          <div class="jb-changer" id="jbChanger">
            ${vinyl({ id: "jbVinyl", title: profile.firstName, subtitle: "Select 1–4", labelColor: "var(--accent-2)" })}
          </div>
        </div>
      </div>
      <div class="jb-panel" role="group" aria-label="Jukebox selections">
        ${channels.map((c, i) => `
          <button type="button" class="jb-sel" data-i="${i}" aria-pressed="false">
            <span class="lamp" aria-hidden="true"></span><em>${i + 1}</em><span>${esc(c.label)}</span>
          </button>`).join("")}
      </div>
      <div class="jb-grille" aria-hidden="true"></div>
      <div class="jb-base" aria-hidden="true"><span class="jb-coin"><i></i></span><span class="jb-plate">LD</span><span class="jb-coin"><i></i></span></div>
    </div>`;

  wireJukebox(channels);
  $("#foot").textContent = `© ${year} ${profile.name}. Built with HTML, CSS and JavaScript.`;
}

function wireJukebox(channels) {
  const box = $("#jbox");
  const changer = $("#jbChanger");
  const title = $("#jbVinyl .label b");
  const sub = $("#jbVinyl .label span");
  const sels = $$(".jb-sel", box);
  const rows = $$(".channel");
  let selected = -1;

  const light = (i, cls) => {
    rows.forEach((r, j) => r.classList.toggle(cls, j === i));
    sels.forEach((s, j) => s.classList.toggle(cls, j === i));
  };

  const show = (playingIndex) => {
    sels.forEach((s, j) => s.setAttribute("aria-pressed", String(j === playingIndex)));
    box.classList.toggle("playing", playingIndex >= 0);
    light(playingIndex, "lit");
  };

  const pick = (i) => {
    if (selected === i && audio.playingId === "jukebox") return audio.stop("jukebox");
    selected = i;
    sfx.select();
    // The changer lowers the old disc and raises the new one; swap the label while it's hidden.
    changer.classList.remove("swap"); void changer.offsetWidth; changer.classList.add("swap");
    setTimeout(() => { title.textContent = channels[i].label; sub.textContent = `Selection ${i + 1}`; }, 330);
    audio.play("jukebox", `Jukebox · ${channels[i].label}`,
      { chords: PROGRESSIONS.jukebox[i % PROGRESSIONS.jukebox.length], bpm: 92 + i * 4, texture: "bright", seed: 11 + i }, 700);
  };

  sels.forEach((s, i) => {
    s.addEventListener("click", () => pick(i));
    s.addEventListener("mouseenter", () => light(i, "hint"));
    s.addEventListener("mouseleave", () => light(-1, "hint"));
  });
  rows.forEach((r, i) => {
    r.addEventListener("mouseenter", () => light(i, "hint"));
    r.addEventListener("mouseleave", () => light(-1, "hint"));
  });

  document.addEventListener("audiostate", (e) => show(e.detail?.id === "jukebox" ? selected : -1));

  $(".ch-copy")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.textContent = "Copied";
    } catch {
      btn.textContent = "Press ⌘C";
    }
    setTimeout(() => (btn.textContent = "Copy"), 1600);
  });

  tilt(box, { max: 5 });
}
