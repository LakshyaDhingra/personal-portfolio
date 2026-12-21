// All sound on the site is synthesized live with the Web Audio API (no audio files).
// One source plays at a time: starting the tape deck stops the turntable, and so on.
// Components listen for the "audiostate" event to keep their visuals in sync.

let ctx = null;
let noiseBuf = null;

function getCtx() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function noise() {
  if (noiseBuf) return noiseBuf;
  const c = getCtx();
  noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

const midi = (m) => 440 * 2 ** ((m - 69) / 12);

/** Short filtered noise burst: the basis of every click, clack and hiss. */
function burst(out, t, { dur = 0.03, freq = 2500, q = 1, gain = 0.4, type = "bandpass" } = {}) {
  const c = getCtx();
  const src = c.createBufferSource();
  src.buffer = noise();
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(out);
  src.start(t, Math.random());
  src.stop(t + dur + 0.02);
}

/** A pitched thump (kicks, mechanism knocks). */
function thump(out, t, { from = 160, to = 50, dur = 0.12, gain = 0.5 } = {}) {
  const c = getCtx();
  const o = c.createOscillator();
  const g = c.createGain();
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/* ---------- One-shot mechanical sound effects ---------- */
function fxOut(gain = 0.9) {
  const c = getCtx();
  const g = c.createGain();
  g.gain.value = gain;
  g.connect(c.destination);
  return g;
}

export const sfx = {
  /** Cassette sliding into the deck, then seating with a clack. */
  insert() {
    const c = getCtx(), o = fxOut(), t = c.currentTime;
    burst(o, t, { dur: 0.22, freq: 900, q: 0.6, gain: 0.08, type: "lowpass" }); // plastic scrape
    burst(o, t + 0.2, { dur: 0.025, freq: 3200, q: 2, gain: 0.5 });
    thump(o, t + 0.2, { from: 220, to: 90, dur: 0.07, gain: 0.35 });
  },
  /** Cassette door snapping shut. */
  door() {
    const c = getCtx(), o = fxOut(), t = c.currentTime;
    burst(o, t, { dur: 0.02, freq: 4200, q: 3, gain: 0.35 });
    burst(o, t + 0.045, { dur: 0.03, freq: 2400, q: 2, gain: 0.3 });
    thump(o, t + 0.045, { from: 140, to: 70, dur: 0.06, gain: 0.25 });
  },
  /** A deck transport key being pressed down. */
  key() {
    const c = getCtx(), o = fxOut(), t = c.currentTime;
    burst(o, t, { dur: 0.018, freq: 3000, q: 2, gain: 0.3 });
    thump(o, t, { from: 110, to: 60, dur: 0.08, gain: 0.35 });
  },
  /** Eject: spring release and the door popping open. */
  eject() {
    const c = getCtx(), o = fxOut(), t = c.currentTime;
    thump(o, t, { from: 90, to: 50, dur: 0.1, gain: 0.4 });
    burst(o, t + 0.02, { dur: 0.04, freq: 1800, q: 1.5, gain: 0.35 });
    burst(o, t + 0.09, { dur: 0.18, freq: 1200, q: 0.5, gain: 0.06, type: "lowpass" });
  },
  /** Jukebox selection: button, then the record changer whirring and dropping. */
  select() {
    const c = getCtx(), o = fxOut(), t = c.currentTime;
    burst(o, t, { dur: 0.02, freq: 3600, q: 2, gain: 0.35 });
    const m = c.createOscillator(), mf = c.createBiquadFilter(), mg = c.createGain();
    m.type = "sawtooth";
    m.frequency.setValueAtTime(55, t + 0.05);
    m.frequency.linearRampToValueAtTime(85, t + 0.45);
    mf.type = "lowpass";
    mf.frequency.value = 380;
    mg.gain.setValueAtTime(0, t + 0.05);
    mg.gain.linearRampToValueAtTime(0.08, t + 0.15);
    mg.gain.linearRampToValueAtTime(0, t + 0.6);
    m.connect(mf).connect(mg).connect(o);
    m.start(t + 0.05);
    m.stop(t + 0.65);
    thump(o, t + 0.6, { from: 130, to: 55, dur: 0.1, gain: 0.4 });
    burst(o, t + 0.6, { dur: 0.03, freq: 2000, q: 1.5, gain: 0.3 });
  },
  /** Tonearm needle touching down on vinyl. */
  needle() {
    const c = getCtx(), o = fxOut(), t = c.currentTime;
    thump(o, t, { from: 80, to: 40, dur: 0.12, gain: 0.3 });
    burst(o, t, { dur: 0.06, freq: 1500, q: 0.8, gain: 0.2 });
  },
};

/* ---------- Generative lo-fi music ---------- */
// Each source gets its own chord progression and texture: tape hiss for the deck,
// crackle for the turntable, a brighter mix for the jukebox.
class Song {
  constructor({ chords, bpm = 76, texture = "tape", seed = 1 }) {
    this.chords = chords;
    this.bpm = bpm;
    this.texture = texture;
    this.rand = mulberry(seed);
  }

  start() {
    const c = getCtx();
    this.master = c.createGain();
    this.master.gain.setValueAtTime(0, c.currentTime);
    this.master.gain.linearRampToValueAtTime(0.32, c.currentTime + 0.8);
    this.tone = c.createBiquadFilter();
    this.tone.type = "lowpass";
    this.tone.frequency.value = this.texture === "tape" ? 2600 : this.texture === "vinyl" ? 4200 : 6000;
    this.tone.connect(this.master).connect(c.destination);

    // Tape wow & flutter: a slow LFO detunes every note slightly.
    this.wow = c.createOscillator();
    this.wow.frequency.value = this.texture === "tape" ? 0.55 : 0.3;
    this.wowDepth = c.createGain();
    this.wowDepth.gain.value = this.texture === "tape" ? 14 : 5;
    this.wow.connect(this.wowDepth);
    this.wow.start();

    this.bed = this.#surface();
    this.step = 0;
    this.next = c.currentTime + 0.15;
    this.timer = setInterval(() => this.#tick(), 40);
  }

  stop() {
    if (!this.master) return;
    const c = getCtx(), t = c.currentTime;
    clearInterval(this.timer);
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(0, t + 0.35);
    const m = this.master, w = this.wow, b = this.bed;
    setTimeout(() => { w.stop(); b?.stop(); m.disconnect(); }, 450);
    this.master = null;
  }

  /** Continuous surface noise: tape hiss or vinyl crackle. */
  #surface() {
    if (this.texture === "bright") return null;
    const c = getCtx();
    const len = c.sampleRate * 3;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    const vinyl = this.texture === "vinyl";
    for (let i = 0; i < len; i++) {
      let s = (Math.random() * 2 - 1) * (vinyl ? 0.02 : 0.05);
      if (vinyl && Math.random() < 0.0005) s += (Math.random() * 2 - 1) * 0.7;
      d[i] = s;
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = vinyl ? "bandpass" : "highpass";
    f.frequency.value = vinyl ? 2400 : 3500;
    const g = c.createGain();
    g.gain.value = vinyl ? 0.9 : 0.35;
    src.connect(f).connect(g).connect(this.master);
    src.start();
    return src;
  }

  #tick() {
    const c = getCtx();
    const eighth = 60 / this.bpm / 2;
    while (this.next < c.currentTime + 0.2) {
      const swing = this.step % 2 ? eighth * 0.14 : 0;
      this.#play(this.step, this.next + swing, eighth);
      this.next += eighth;
      this.step++;
    }
  }

  #play(step, t, eighth) {
    const s = step % 8;
    const chord = this.chords[Math.floor(step / 8) % this.chords.length];
    const out = this.tone;
    if (s === 0) chord.forEach((n, i) => this.#note(n, t + i * 0.012, eighth * 7.6, 0.05, "triangle"));
    if (s === 0 || s === 5) this.#note(chord[0] - 12, t, eighth * 2.5, 0.16, "sine");
    if (s === 0 || s === 4) thump(out, t, { from: 120, to: 42, dur: 0.22, gain: 0.55 });
    if (s === 2 || s === 6) burst(out, t, { dur: 0.12, freq: 1700, q: 0.7, gain: 0.16 });
    burst(out, t, { dur: 0.03, freq: 8000, q: 0.6, gain: s % 2 ? 0.035 : 0.06, type: "highpass" });
    if (s % 2 === 1 && this.rand() < 0.35) {
      const n = chord[Math.floor(this.rand() * chord.length)] + 12;
      this.#note(n, t, eighth * 1.6, 0.06, "sine");
    }
  }

  #note(m, t, dur, gain, type) {
    const c = getCtx();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = midi(m);
    this.wowDepth.connect(o.detune);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.tone);
    o.onended = () => this.wowDepth.disconnect(o.detune);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
}

function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- The single active source ---------- */
let current = null; // { id, label, song }

function emit() {
  document.dispatchEvent(
    new CustomEvent("audiostate", { detail: current ? { id: current.id, label: current.label } : null })
  );
}

export const audio = {
  /** Start a song for a source id; whatever was playing stops first. */
  play(id, label, songOptions, delay = 0) {
    this.stop();
    getCtx();
    const song = new Song(songOptions);
    current = { id, label, song };
    emit();
    const startIt = () => current?.song === song && song.start();
    delay ? setTimeout(startIt, delay) : startIt();
  },
  stop(id) {
    if (!current || (id && current.id !== id)) return;
    current.song.stop();
    current = null;
    emit();
  },
  get playingId() {
    return current?.id ?? null;
  },
};

/** Chord progressions (MIDI note numbers). */
export const PROGRESSIONS = {
  turntable: [[51, 55, 58, 62], [48, 51, 55, 58], [53, 56, 60, 63], [46, 50, 53, 56]],
  tapes: [
    [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]],
    [[57, 60, 64, 67], [50, 54, 57, 64], [55, 59, 62, 66], [48, 52, 55, 59]],
    [[50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59], [57, 61, 64, 67]],
  ],
  jukebox: [
    [[48, 52, 55, 60], [45, 48, 52, 55], [53, 57, 60, 65], [55, 59, 62, 65]],
    [[55, 59, 62, 66], [52, 55, 59, 62], [48, 52, 55, 59], [50, 54, 57, 60]],
    [[53, 57, 60, 64], [55, 58, 62, 65], [57, 60, 64, 67], [52, 56, 59, 62]],
    [[50, 54, 57, 61], [47, 50, 54, 57], [55, 59, 62, 66], [57, 61, 64, 67]],
  ],
};
