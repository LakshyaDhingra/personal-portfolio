import { $, $$, esc } from "./utils.js";
import { audio } from "./audio.js";

const SECTIONS = {
  top: "Home",
  about: "About",
  projects: "Projects",
  experience: "Experience",
  skills: "Skills",
  education: "Education",
  contact: "Contact",
};

/**
 * Bottom status bar: shows the section you're reading, a scroll progress line, and,
 * while any audio is playing, what is playing plus a Stop button.
 */
export function initNowPlaying(name) {
  const bar = $(".nowbar");
  const text = $("#nowText");
  const stop = $("#nbStop");
  let section = "top";
  let playing = null;

  const render = () => {
    text.innerHTML = playing
      ? `<b>Playing</b> ${esc(playing.label)}`
      : `<b>${esc(SECTIONS[section] || SECTIONS.top)}</b> · ${esc(name)}`;
    stop.hidden = !playing;
    bar.classList.toggle("is-playing", !!playing);
  };

  const observer = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { section = e.target.id; render(); }
    }),
    { rootMargin: "-45% 0px -50% 0px" }
  );
  $$("section[id]").forEach((s) => observer.observe(s));

  document.addEventListener("audiostate", (e) => { playing = e.detail; render(); });
  stop.addEventListener("click", () => audio.stop());
  render();

  const progress = $("#progress");
  const onScroll = () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    progress.style.width = `${max > 0 ? (h.scrollTop / max) * 100 : 0}%`;
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/** Fade sections in as they scroll into view. */
export function initReveal() {
  const observer = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          observer.unobserve(e.target);
        }
      }),
    { threshold: 0.12 }
  );
  $$(".reveal").forEach((el) => observer.observe(el));
}
