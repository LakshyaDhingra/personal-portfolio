import { $, esc, each } from "../utils.js";

export function renderAbout(profile, about) {
  const photo = profile.photo
    ? `<img src="${esc(profile.photo)}" alt="Photo of ${esc(profile.name)}">`
    : esc(profile.firstName[0]);

  $("#liner").innerHTML = `
    <div class="polaroid"><div class="photo">${photo}</div><p>${esc(profile.name)}</p></div>
    <div class="liner-text">
      ${each(about.paragraphs, (p) => `<p>${esc(p)}</p>`)}
      <dl class="credits">
        ${each(about.credits, (c) => `<div><dt>${esc(c.k)}</dt><dd>${esc(c.v)}</dd></div>`)}
      </dl>
    </div>`;
}
