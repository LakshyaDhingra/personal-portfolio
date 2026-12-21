import { $, esc, safeUrl } from "../utils.js";
import { vinyl } from "./vinyl.js";
import { audio, sfx, PROGRESSIONS } from "../audio.js";
import { tilt } from "../tilt.js";

export function renderHero(profile) {
  $("#hero").innerHTML = `
    <div>
      <p class="status"><i></i>${esc(profile.status)}</p>
      <h1>${esc(profile.firstName)}<br><span>${esc(profile.lastName)}</span></h1>
      <p class="role">${esc(profile.role)}. ${esc(profile.tagline)}</p>
      <div class="cta">
        <a class="btn primary" href="#projects">View projects</a>
        <a class="btn" href="${esc(safeUrl(profile.resume))}" target="_blank" rel="noopener">Résumé ↗</a>
      </div>
    </div>
    <div class="turntable paused" id="turntable">
      <div class="platter">
        ${vinyl({ id: "heroVinyl", title: profile.firstName, subtitle: esc(profile.role) })}
      </div>
      <button type="button" class="tonearm" id="tonearm" aria-pressed="false" aria-label="Drop the tonearm to play the record"><i></i></button>
      <span class="needle-hint" id="needleHint" aria-hidden="true">Click the tonearm to play</span>
    </div>`;

  wireTurntable(profile);
  tilt($("#turntable"), { max: 6 });
}

/** The tonearm is the only control: drop it to spin the record and start the music, lift it to stop. */
function wireTurntable(profile) {
  const deck = $("#turntable");
  const record = $("#heroVinyl");
  const arm = $("#tonearm");
  const hint = $("#needleHint");

  const show = (playing) => {
    deck.classList.toggle("paused", !playing);
    record.style.setProperty("--play", playing ? "running" : "paused");
    arm.setAttribute("aria-pressed", String(playing));
    arm.setAttribute("aria-label", playing ? "Lift the tonearm to stop" : "Drop the tonearm to play the record");
    hint.textContent = playing ? "Click the tonearm to stop" : "Click the tonearm to play";
  };
  show(false);

  arm.addEventListener("click", () => {
    if (audio.playingId === "turntable") return audio.stop("turntable");
    show(true);
    setTimeout(() => sfx.needle(), 650); // the needle lands as the arm finishes its swing
    audio.play("turntable", `${profile.firstName}'s turntable`,
      { chords: PROGRESSIONS.turntable, bpm: 72, texture: "vinyl", seed: 7 }, 700);
  });

  // Stop the platter if something else starts playing (or Stop is pressed in the status bar).
  document.addEventListener("audiostate", (e) => show(e.detail?.id === "turntable"));
}
