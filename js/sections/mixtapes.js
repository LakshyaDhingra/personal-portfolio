import { $, $$, esc, each, prefersReducedMotion } from "../utils.js";
import { audio, sfx, PROGRESSIONS } from "../audio.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Skills as cassettes and a tape deck.
 * The deck starts empty. Click a cassette: it flies from the shelf into the deck, the door
 * closes, Play engages and a generated track plays while the label lists that skill set.
 * Stop, Play and Eject on the deck all work; eject sends the tape back to its slot.
 */
export function renderMixtapes(skills) {
  const root = $("#tapes");
  root.innerHTML = `
    <div class="tape-shelf" role="group" aria-label="Skill sets">
      ${each(skills, (s, i) => `
        <div class="slot">
          <button type="button" class="mini-tape" data-i="${i}" aria-pressed="false" style="--tc:${esc(s.color)}"
            aria-label="Load ${esc(s.title)} into the deck">
            <span class="mt-lbl"><b>${esc(s.title)}</b><small>${s.items.length} skills</small></span>
            <span class="mt-window"><i></i><i></i></span>
          </button>
        </div>`)}
    </div>
    <div class="player" id="player" data-state="empty">
      <div class="pl-top">
        <span class="pl-brand">LD</span>
        <span class="pl-lcd" id="plLcd" aria-live="polite"></span>
      </div>
      <div class="pl-door">
        <div class="pl-bay" aria-hidden="true"><span class="hub"></span><span class="head"></span><span class="hub"></span></div>
        <div class="cassette" id="cassette" hidden></div>
        <div class="pl-glass" aria-hidden="true"></div>
      </div>
      <div class="pl-bottom">
        <div class="pl-keys" role="group" aria-label="Deck controls">
          <button type="button" data-act="play" aria-label="Play">▶</button>
          <button type="button" data-act="stop" aria-label="Stop">■</button>
          <button type="button" data-act="eject" aria-label="Eject">⏏</button>
        </div>
        <span class="pl-vu" aria-hidden="true">${"<i></i>".repeat(8)}</span>
      </div>
    </div>`;

  const player = $("#player");
  const cassette = $("#cassette");
  const lcd = $("#plLcd");
  const keys = Object.fromEntries($$(".pl-keys button", player).map((b) => [b.dataset.act, b]));
  let loaded = -1;
  let busy = false;

  const setState = (state) => {
    player.dataset.state = state;
    keys.play.classList.toggle("down", state === "playing");
    const s = skills[loaded];
    lcd.textContent =
      state === "empty" ? "No tape · select a skill set"
      : state === "playing" ? `▶ ${s.title} · ${s.items.length} skills`
      : state === "stopped" ? `■ ${s.title}`
      : state === "loading" ? "Loading…"
      : "Ejecting…";
  };
  setState("empty");

  const startTape = () => {
    const s = skills[loaded];
    audio.play("tape", `${s.title} tape`, {
      chords: PROGRESSIONS.tapes[loaded % PROGRESSIONS.tapes.length],
      bpm: 74 + loaded * 5, texture: "tape", seed: loaded + 1,
    });
  };

  /** Fly the cassette between the shelf slot and the deck (FLIP with the Web Animations API). */
  const fly = (i, direction) => {
    const from = $(`.mini-tape[data-i="${i}"]`, root).getBoundingClientRect();
    const to = cassette.getBoundingClientRect();
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const shelf = `translate(${dx}px, ${dy}px) scale(${from.width / to.width}) rotate(-2deg)`;
    const above = "translate(0, -38%) scale(1.02)";
    const frames = direction === "in"
      ? [{ transform: shelf }, { transform: above, offset: 0.68 }, { transform: "none" }]
      : [{ transform: "none" }, { transform: above, offset: 0.32 }, { transform: shelf }];
    const duration = prefersReducedMotion() ? 1 : 900;
    return cassette.animate(frames, { duration, easing: "cubic-bezier(.45,0,.2,1)" }).finished;
  };

  const insert = async (i) => {
    busy = true;
    loaded = i;
    const s = skills[i];
    setState("loading");
    cassette.style.setProperty("--tc", s.color);
    cassette.innerHTML = `
      <div class="c-lbl">
        <div class="c-head"><h3>${esc(s.title)}</h3><small>${s.items.length} skills</small></div>
        <ul class="c-items">${each(s.items, (it, j) => `<li style="--d:${j}">${esc(it)}</li>`)}</ul>
      </div>
      <div class="c-window"><span class="reel"></span><span class="ribbon"></span><span class="reel"></span></div>`;
    cassette.hidden = false;
    cassette.classList.add("flying");
    $(`.mini-tape[data-i="${i}"]`, root).setAttribute("aria-pressed", "true");
    root.querySelectorAll(".slot")[i].classList.add("empty");

    setTimeout(() => sfx.insert(), 620);
    await fly(i, "in");
    cassette.classList.remove("flying");
    player.classList.add("closed");
    sfx.door();
    await wait(380);
    sfx.key();
    startTape();
    busy = false;
  };

  const eject = async () => {
    if (loaded < 0) return;
    busy = true;
    const i = loaded;
    audio.stop("tape");
    setState("ejecting");
    sfx.eject();
    player.classList.remove("closed");
    await wait(260);
    cassette.classList.add("flying");
    await fly(i, "out");
    cassette.hidden = true;
    cassette.classList.remove("flying");
    root.querySelectorAll(".slot")[i].classList.remove("empty");
    $(`.mini-tape[data-i="${i}"]`, root).setAttribute("aria-pressed", "false");
    loaded = -1;
    setState("empty");
    busy = false;
  };

  root.addEventListener("click", async (e) => {
    const tape = e.target.closest(".mini-tape");
    if (tape && !busy) {
      const i = +tape.dataset.i;
      if (i === loaded) return;
      if (loaded >= 0) await eject();
      insert(i);
      return;
    }
    const key = e.target.closest(".pl-keys button");
    if (!key || busy) return;
    const act = key.dataset.act;
    if (loaded < 0) {
      sfx.key();
      lcd.textContent = "Insert a tape first";
      player.classList.remove("nudge"); void player.offsetWidth; player.classList.add("nudge");
      return;
    }
    if (act === "play" && player.dataset.state !== "playing") { sfx.key(); startTape(); }
    if (act === "stop" && player.dataset.state === "playing") { sfx.key(); audio.stop("tape"); }
    if (act === "eject") eject();
  });

  // Keep the deck in sync when audio is started or stopped elsewhere (status bar, turntable…).
  document.addEventListener("audiostate", (e) => {
    if (loaded < 0 || player.dataset.state === "ejecting") return;
    if (e.detail?.id === "tape") setState("playing");
    else if (player.dataset.state === "playing" || player.dataset.state === "loading") setState("stopped");
  });
}
