// Entry point: builds every section from data.js, then wires up the interactions.
import * as data from "./data.js";
import { $, esc } from "./utils.js";
import { renderHero } from "./sections/hero.js";
import { renderAbout } from "./sections/about.js";
import { renderCrate } from "./sections/crate.js";
import { renderExperience } from "./sections/experience.js";
import { renderMixtapes } from "./sections/mixtapes.js";
import { renderEducation } from "./sections/education.js";
import { renderContact } from "./sections/contact.js";
import { initNowPlaying, initReveal } from "./nowPlaying.js";

const { profile } = data;

document.title = `${profile.name} · ${profile.role}`;
$("#marquee").innerHTML = [...data.marquee, ...data.marquee].map((w) => `<span>${esc(w)}</span>`).join("");

renderHero(profile);
renderAbout(profile, data.about);
renderCrate(data.projects);
renderExperience(data.jobs);
renderMixtapes(data.skills);
renderEducation(data.education);
renderContact(profile);

initNowPlaying(profile.name);
initReveal();
