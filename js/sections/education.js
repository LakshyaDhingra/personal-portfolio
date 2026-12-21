import { $, $$, esc, each } from "../utils.js";
import { tilt } from "../tilt.js";

/** Education, drawn as a CD sliding out of its jewel case. */
export function renderEducation(education) {
  $("#edu").innerHTML = each(education, (e) => {
    const [degree, ...extra] = String(e.title).split(", ");
    const badges = String(e.note || "").split(" · ").filter(Boolean);
    const year = (String(e.time).match(/\d{4}/) || [""])[0];
    const cls = year ? `Class of ${year}` : esc(e.time);
    return `
    <article class="cd">
      <div class="cd-art" aria-hidden="true">
        <span class="cd-disc"><span class="cd-face"><span class="cd-hub"><b>${esc(degree)}</b><small>${cls}</small></span></span></span>
        <span class="cd-case">
          <span class="cd-booklet"><small>${cls}</small><b>${esc(e.where)}</b><i>${esc(degree)}</i></span>
        </span>
      </div>
      <div class="cd-text">
        <p class="meta">${esc(e.where)} · ${esc(e.time)}</p>
        <h3>${esc(degree)}</h3>
        ${extra.length ? `<p class="cd-minor">${esc(extra.join(", "))}</p>` : ""}
        <ul class="cd-badges">${each(badges, (b) => `<li${/gpa/i.test(b) ? ' class="hi"' : ""}>${esc(b)}</li>`)}</ul>
      </div>
    </article>`;
  });
  $$("#edu .cd-art").forEach((a) => tilt(a, { max: 10 }));
}
