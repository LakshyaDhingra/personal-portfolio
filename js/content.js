// HTML for each section. Used by the side panel (3D view) and by the text version,
// so both always show the same content from data.js.
import { esc, each, safeUrl } from "./utils.js";

export const ORDER = ["about", "projects", "experience", "skills", "education", "contact"];
export const TITLES = { about: "About", projects: "Projects", experience: "Experience", skills: "Skills", education: "Education", contact: "Contact" };

const ICONS = {
  email: '<path d="M3 6.5h18v11H3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m3.5 7 8.5 6.5L20.5 7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  linkedin: '<rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8 10.5V16M8 7.8v.1M11.5 16v-5.5M11.5 13c0-1.6 1-2.6 2.3-2.6s2.2.9 2.2 2.6V16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  github: '<path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4M13.2 6l-2.4 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
  resume: '<path d="M6 3.5h8l4 4v13H6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 3.5v4h4M9 12h6M9 15.5h6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
};
const icon = (k) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">${ICONS[k]}</svg>`;
const pretty = (url) => String(url).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
const chips = (list) => `<div class="chips">${each(list, (s) => `<span class="chip">${esc(s)}</span>`)}</div>`;
const out = 'target="_blank" rel="noopener"';

export function contactChannels(profile) {
  return [
    { k: "email", label: "Email", value: profile.email, href: `mailto:${profile.email}`, ext: false },
    { k: "linkedin", label: "LinkedIn", value: pretty(profile.linkedin), href: profile.linkedin, ext: true },
    { k: "github", label: "GitHub", value: pretty(profile.github), href: profile.github, ext: true },
    { k: "resume", label: "Resume", value: "PDF, one page", href: profile.resume, ext: true },
  ];
}

export function photoHtml(profile, photoUrl, cls = "portrait") {
  return photoUrl
    ? `<figure class="${cls}"><img src="${esc(photoUrl)}" alt="Photo of ${esc(profile.name)}"></figure>`
    : `<figure class="${cls} empty" aria-hidden="true"><span>${esc(profile.firstName[0] + profile.lastName[0])}</span></figure>`;
}

export function about(d, { photoUrl }) {
  const p = d.profile;
  return `
    <div class="about-head">
      ${photoHtml(p, photoUrl)}
      <div>
        <p class="status"><i></i>${esc(p.status)}</p>
        <p class="lead">${esc(p.role)} · ${esc(p.location)}</p>
      </div>
    </div>
    ${each(d.about.paragraphs, (t) => `<p>${esc(t)}</p>`)}
    <dl class="facts">${each(d.about.credits, (c) => `<div><dt>${esc(c.k)}</dt><dd>${esc(c.v)}</dd></div>`)}</dl>
    <div class="actions">
      <a class="btn primary" href="${esc(safeUrl(p.resume))}" ${out}>Resume ↗</a>
      <a class="btn" href="mailto:${esc(p.email)}">Email me</a>
    </div>`;
}

/** The floating card shown next to the turntable while a project record plays. */
export function projectCard(p) {
  return `
    <div class="pcard-head">
      <p class="meta">${esc(p.event)} · ${esc(p.year)}${p.sticker ? ` · <b>${esc(p.sticker)}</b>` : ""}</p>
      <button type="button" class="close" data-act="card-close" aria-label="Back to the room">×</button>
    </div>
    <h3 id="pcardTitle">${esc(p.title)}</h3>
    <p>${esc(p.blurb)}</p>
    <h4>Highlights</h4>
    <ul class="bullets">${each(p.highlights, (t) => `<li>${esc(t)}</li>`)}</ul>
    <h4>Tech stack</h4>
    ${chips(p.stack)}
    <div class="actions">
      ${p.live ? `<a class="btn primary small" href="${esc(safeUrl(p.live))}" ${out}>Live demo ↗</a>` : ""}
      ${p.code ? `<a class="btn small" href="${esc(safeUrl(p.code))}" ${out}>Source code ↗</a>` : ""}
    </div>
    <div class="card-foot">
      <button type="button" class="link-btn" data-act="card-putback">Put it back on the shelf</button>
      <button type="button" class="link-btn" data-act="card-shelf">Pick another record</button>
    </div>`;
}

/** Just the role on the plaque that was clicked. */
export function experience(d, { job = 0 } = {}) {
  const j = d.jobs[job] || d.jobs[0];
  const current = /now|present/i.test(j.time);
  return `
    <article class="job">
      <p class="meta">${esc(j.company)}${j.place ? ` · ${esc(j.place)}` : ""}</p>
      <h3>${esc(j.role)}</h3>
      <p class="co"><span class="time">${esc(j.time)}</span>
        <span class="tag">${esc(j.kind)}</span>${current ? '<span class="tag current">Current</span>' : ""}</p>
      <ul class="bullets">${each(j.points, (p) => `<li>${esc(p)}</li>`)}</ul>
      ${chips(j.tags)}
    </article>`;
}

export function education(d) {
  return each(d.education, (e) => {
    const [degree, ...extra] = String(e.title).split(", ");
    const badges = String(e.note || "").split(" · ").filter(Boolean);
    return `
    <article class="edu">
      <p class="meta">${esc(e.where)} · ${esc(e.time)}</p>
      <h3>${esc(degree)}</h3>
      ${extra.length ? `<p class="minor">${esc(extra.join(", "))}</p>` : ""}
      <ul class="badges">${each(badges, (b) => `<li${/gpa/i.test(b) ? ' class="hi"' : ""}>${esc(b)}</li>`)}</ul>
    </article>`;
  });
}

export function contact(d, { channel = null, playing = -1 } = {}) {
  const channels = contactChannels(d.profile);
  return `
    <p class="lead">${esc(d.profile.status)}. Email is the fastest way to reach me.</p>
    <ul class="channels">
      ${channels.map((c, i) => `
        <li class="channel${channel === i ? " hl" : ""}${playing === i ? " lit" : ""}">
          <a href="${esc(safeUrl(c.href))}" ${c.ext ? out : ""}>
            <span class="ch-icon">${icon(c.k)}</span>
            <span class="ch-text"><small>${esc(c.label)}</small><b>${esc(c.value)}</b></span>
            <span class="ch-go" aria-hidden="true">${c.ext ? "↗" : "→"}</span>
          </a>
          ${c.k === "email" ? `<button type="button" class="ch-copy" data-copy="${esc(c.value)}">Copy</button>` : ""}
        </li>`).join("")}
    </ul>`;
}

export const render = { about, experience, education, contact };
