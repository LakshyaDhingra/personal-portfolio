import { prefersReducedMotion } from "./utils.js";

const canHover = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/**
 * Pseudo-3D tilt: the element leans toward the cursor and a soft light (glare) follows it.
 * Writes --rx/--ry (rotation) and --gx/--gy (glare position) for the CSS in style.css (.tilt).
 */
export function tilt(el, { max = 8 } = {}) {
  if (!el) return;
  el.classList.add("tilt");
  if (prefersReducedMotion() || !canHover()) return;

  let frame = 0;
  const set = (rx, ry, gx, gy) => {
    el.style.setProperty("--rx", `${rx}deg`);
    el.style.setProperty("--ry", `${ry}deg`);
    el.style.setProperty("--gx", `${gx}%`);
    el.style.setProperty("--gy", `${gy}%`);
  };

  el.addEventListener("pointermove", (e) => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() =>
      set((-y * max).toFixed(2), (x * max).toFixed(2), ((x + 0.5) * 100).toFixed(1), ((y + 0.5) * 100).toFixed(1))
    );
  });
  el.addEventListener("pointerleave", () => {
    cancelAnimationFrame(frame);
    set(0, 0, 50, 30);
  });
}
