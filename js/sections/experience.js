import { $, esc, each } from "../utils.js";

/** Work and leadership experience, newest first. The current role gets a "Current" badge. */
export function renderExperience(jobs) {
  $("#jobs").innerHTML = each(jobs, (j, i) => {
    const current = /now|present/i.test(j.time);
    return `
    <li class="job">
      <span class="num">${String(i + 1).padStart(2, "0")}</span>
      <div>
        <h3>${esc(j.role)}${j.kind ? `<span class="kind">${esc(j.kind)}</span>` : ""}${
          current ? `<span class="kind current">Current</span>` : ""
        }</h3>
        <div class="co">${esc(j.company)}${j.place ? " · " + esc(j.place) : ""}</div>
        <ul>${each(j.points, (p) => `<li>${esc(p)}</li>`)}</ul>
        <div class="tags">${each(j.tags, (t) => `<span>${esc(t)}</span>`)}</div>
      </div>
      <span class="time">${esc(j.time)}</span>
    </li>`;
  });
}
