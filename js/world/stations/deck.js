// Skills: a counter with a top-loading tape deck and a stepped rack of cassettes (one per
// skill set). Click a cassette: it arcs into the deck, the lid closes, Play goes down and the
// reels turn while a track plays. The deck's Play / Stop / Eject keys all work.
import * as THREE from "three";
import { box, cylinder, mat, at, PALETTE } from "../kit.js";
import { cassetteTexture, lcdTexture, drawLcd, capTexture, tagTexture } from "../textures.js";
import { Spring, tween, wait, damp, ease } from "../motion.js";
import { audio, sfx, PROGRESSIONS } from "../../audio.js";

const TOP = 1.3; // counter height

function cassette(skill) {
  const g = new THREE.Group();
  const shell = mat(skill.color, { r: 0.45 });
  g.add(box(1.0, 0.64, 0.14, shell, { radius: 0.035 }));
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.58), new THREE.MeshStandardMaterial({ map: cassetteTexture(skill), roughness: 0.7 }));
  label.position.z = 0.072;
  g.add(label);
  const hubs = [-0.235, 0.235].map((x) => {
    const hub = new THREE.Group();
    hub.position.set(x, -0.025, 0.074);
    const ring = cylinder(0.065, 0.065, 0.012, mat("#f3e9d8", { r: 0.5 }), 6);
    ring.rotation.x = Math.PI / 2;
    const core = cylinder(0.03, 0.03, 0.014, mat("#2a2520"), 12);
    core.rotation.x = Math.PI / 2;
    hub.add(ring, core);
    g.add(hub);
    return hub;
  });
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { g, hubs };
}

export function buildDeck(world, skills, app) {
  const root = new THREE.Group();
  root.position.set(5.4, 0, -0.9);

  // counter
  root.add(at(box(4.8, TOP - 0.08, 1.9, mat(PALETTE.cream, { r: 0.85 }), { radius: 0.08 }), 0, (TOP - 0.08) / 2, 0));
  root.add(at(box(5.0, 0.1, 2.05, mat(PALETTE.woodDark, { r: 0.5 }), { radius: 0.04 }), 0, TOP - 0.05, 0));
  for (let k = -1; k <= 1; k++) root.add(at(box(1.3, 0.75, 0.03, mat("#eadfcb", { r: 0.85 }), { radius: 0.02 }), k * 1.5, 0.55, 0.96));

  // deck body
  const deck = new THREE.Group();
  deck.position.set(-0.85, TOP, 0);
  root.add(deck);
  // body with a recessed bay on top for the cassette
  const shell = mat("#2b2622", { r: 0.45, m: 0.15 });
  deck.add(at(box(2.6, 0.4, 1.5, shell, { radius: 0.06 }), 0, 0.2, 0));
  const rim = (x0, x1, z0, z1) => at(box(x1 - x0, 0.2, z1 - z0, shell, { radius: 0.02 }), (x0 + x1) / 2, 0.47, (z0 + z1) / 2);
  deck.add(rim(-1.3, -1.05, -0.75, 0.75), rim(0.15, 1.3, -0.75, 0.75), rim(-1.05, 0.15, -0.75, -0.47), rim(-1.05, 0.15, 0.37, 0.75));
  deck.add(at(box(1.1, 0.012, 1.45, mat(PALETTE.metal, { r: 0.35, m: 0.8 }), { radius: 0.004 }), 0.72, 0.575, 0));
  const bay = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.84), mat("#141110", { r: 0.9 }));
  bay.rotation.x = -Math.PI / 2;
  bay.position.set(-0.45, 0.401, -0.05);
  deck.add(bay);
  // lid: hinged at the back of the bay
  const hinge = new THREE.Group();
  hinge.position.set(-0.45, 0.6, -0.48);
  deck.add(hinge);
  const lidMat = new THREE.MeshPhysicalMaterial({ color: "#d8e6ee", roughness: 0.08, transparent: true, opacity: 0.32, metalness: 0, clearcoat: 1 });
  const lid = at(box(1.32, 0.05, 0.92, lidMat, { radius: 0.02 }), 0, 0.02, 0.46);
  lid.castShadow = false;
  hinge.add(lid);
  hinge.add(at(box(1.32, 0.06, 0.05, mat("#2b2622")), 0, 0.02, 0.9));
  // keys
  const keyDefs = [["play", "▶"], ["stop", "■"], ["eject", "⏏"]];
  const keys = Object.fromEntries(keyDefs.map(([act, icon], k) => {
    const key = new THREE.Group();
    key.position.set(0.42 + k * 0.3, 0.6, 0.38);
    const cap = box(0.24, 0.1, 0.32, mat("#e9e1d3", { r: 0.5 }), { radius: 0.025 });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.28), new THREE.MeshStandardMaterial({ map: capTexture(icon, { bg: "#e9e1d3", size: 110 }), roughness: 0.5 }));
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.051;
    key.add(cap, top);
    deck.add(key);
    const spring = new Spring(0, { stiffness: 500, damping: 20 });
    return [act, { key, spring, held: false }];
  }));
  // LCD + VU meter on the front
  const lcd = lcdTexture();
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.23), new THREE.MeshBasicMaterial({ map: lcd, toneMapped: false }));
  screen.position.set(0.55, 0.3, 0.752);
  deck.add(screen);
  const vu = Array.from({ length: 8 }, (_, k) => {
    const m = new THREE.MeshStandardMaterial({ color: "#3a2a1a", emissive: k > 5 ? "#ff4a2e" : "#ffb347", emissiveIntensity: 0 });
    const led = at(box(0.07, 0.07, 0.02, m, { radius: 0 }), -1.05 + k * 0.1, 0.3, 0.752);
    deck.add(led);
    return m;
  });
  const brand = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.14), new THREE.MeshBasicMaterial({ map: capTexture("LD", { bg: "#2b2622", fg: "#e0b46a", w: 300, h: 100, size: 70, font: '"Times New Roman", Times, serif' }) }));
  brand.position.set(-0.85, 0.13, 0.752);
  deck.add(brand);

  // stepped cassette rack
  const rackX = 1.45;
  skills.forEach((_, i) => root.add(at(box(1.25, 0.12 + i * 0.14, 0.36, mat(PALETTE.wood, { r: 0.8 }), { radius: 0.02 }), rackX, TOP + (0.12 + i * 0.14) / 2, 0.5 - i * 0.42)));

  root.traverse((o) => { if (o.isMesh && o !== lid) { o.castShadow = true; o.receiveShadow = true; } });

  const shelfPose = (i) => ({
    pos: new THREE.Vector3(rackX, TOP + 0.12 + i * 0.14 + 0.32, 0.5 - i * 0.42),
    quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.08, 0, 0)),
  });
  const deckPose = {
    pos: new THREE.Vector3(deck.position.x - 0.45, TOP + 0.4 + 0.075, -0.05),
    quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)),
  };

  // the deck body and counter open the section; tapes and keys (registered after) override it
  world.interactive(root, { label: "Skills", onClick: () => app.open("skills") });

  const tapes = skills.map((s, i) => {
    const t = cassette(s);
    const pose = shelfPose(i);
    t.g.position.copy(pose.pos);
    t.g.quaternion.copy(pose.quat);
    root.add(t.g);
    const hover = new Spring(0, { stiffness: 220, damping: 15 });
    const tape = { ...t, i, s, hover, hovering: false, home: pose, moving: false };
    world.interactive(t.g, {
      label: () => (loaded === i ? `${s.title} · loaded` : `Load ${s.title}`),
      onEnter: () => (tape.hovering = true),
      onLeave: () => (tape.hovering = false),
      onClick: () => app.open("skills", { load: i }),
    });
    return tape;
  });

  for (const [act, k] of Object.entries(keys)) {
    world.interactive(k.key, { label: act[0].toUpperCase() + act.slice(1), onClick: () => press(act) });
  }

  // ---- state machine
  let loaded = -1;
  let state = "empty"; // empty | loading | playing | stopped | ejecting
  let busy = false;
  let reelSpeed = 0;
  const lidAngle = new Spring(0, { stiffness: 90, damping: 11 });
  const listeners = new Set();

  const setLcd = (text) => lcd.redraw((ctx, w, h) => drawLcd(ctx, w, h, text));
  const setState = (st) => {
    state = st;
    const s = skills[loaded];
    setLcd(st === "empty" ? "No tape · pick a cassette"
      : st === "loading" ? "Loading…"
      : st === "ejecting" ? "Ejecting…"
      : st === "playing" ? `▶ ${s.title}`
      : `■ ${s.title}`);
    keys.play.held = st === "playing";
    listeners.forEach((fn) => fn({ loaded, state }));
  };
  setState("empty");

  const fly = (tape, from, to, duration = 0.95) => {
    tape.moving = true;
    const p0 = from.pos.clone(), p1 = to.pos.clone();
    return tween(duration, (e) => {
      tape.g.position.lerpVectors(p0, p1, e);
      tape.g.position.y += Math.sin(e * Math.PI) * 0.9;
      tape.g.quaternion.slerpQuaternions(from.quat, to.quat, e);
    }, { easing: ease.inOutCubic }).then(() => { tape.moving = false; });
  };

  const startTape = () => {
    const s = skills[loaded];
    audio.play("tape", `${s.title} tape`, {
      chords: PROGRESSIONS.tapes[loaded % PROGRESSIONS.tapes.length],
      bpm: 74 + loaded * 5, texture: "tape", seed: loaded + 1,
    });
  };

  async function load(i) {
    if (busy || i === loaded) return;
    if (loaded >= 0) await eject();
    busy = true;
    loaded = i;
    setState("loading");
    lidAngle.target = -1.15;
    const tape = tapes[i];
    await wait(0.15);
    setTimeout(() => sfx.insert(), 700);
    await fly(tape, tape.home, deckPose);
    lidAngle.target = 0;
    await wait(0.18);
    sfx.door();
    await wait(0.3);
    keys.play.spring.kick(-30);
    sfx.key();
    startTape();
    busy = false;
  }

  async function eject() {
    if (loaded < 0 || busy) return;
    busy = true;
    const tape = tapes[loaded];
    audio.stop("tape");
    setState("ejecting");
    keys.eject.spring.kick(-30);
    sfx.eject();
    lidAngle.target = -1.15;
    await wait(0.3);
    await fly(tape, deckPose, tape.home, 0.85);
    lidAngle.target = 0;
    sfx.door();
    loaded = -1;
    setState("empty");
    busy = false;
  }

  function press(act) {
    if (act !== "eject") keys[act].spring.kick(-30);
    if (loaded < 0 || busy) {
      sfx.key();
      if (loaded < 0) setLcd("Insert a tape first");
      return;
    }
    if (act === "play" && state !== "playing") { sfx.key(); startTape(); }
    if (act === "stop" && state === "playing") { sfx.key(); audio.stop("tape"); }
    if (act === "eject") eject();
  }

  document.addEventListener("audiostate", (e) => {
    if (loaded < 0 || state === "ejecting") return;
    if (e.detail?.id === "tape") setState("playing");
    else if (state === "playing" || state === "loading") setState("stopped");
  });

  /* ---- floating tags: the loaded set's skills hover above the deck (Skills view only) */
  const VIEW = { target: [5.25, 2.2, -0.8], distance: 8.4, azimuth: -0.1, polar: 1.12 };
  // once a tape plays, the camera turns east and the tags float in front of the east wall
  const EAST = { target: [8.0, 2.85, -0.7], distance: 8.6, azimuth: -1.22, polar: 1.34 };
  const clouds = new Map();
  let focused = false;
  let shownAt = 0;
  let showing = false;

  function cloudFor(i) {
    if (clouds.has(i)) return clouds.get(i);
    const s = skills[i];
    const g = new THREE.Group();
    // root sits at (5.4, 0, -0.9): this puts the tags about a metre off the east wall
    g.position.set(3.55, 3.05, 0.1);
    g.rotation.set(-0.12, EAST.azimuth, 0, "YXZ");
    root.add(g);
    const make = (text, h, title) => {
      const { tex, aspect } = tagTexture(text, { title });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(h * aspect, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false }));
      m.userData.w = h * aspect;
      m.scale.setScalar(0.001);
      g.add(m);
      return m;
    };
    const tags = [];
    const title = make(s.title, 0.4, true);
    title.position.set(0, 0.52, 0);
    tags.push(title);
    // wrap the skills into centred rows
    const H = 0.27, GAP = 0.14, MAX = 4.0;
    const items = s.items.map((it) => make(it, H, false));
    const rows = [[]];
    let width = 0;
    items.forEach((m) => {
      if (width + m.userData.w > MAX && rows.at(-1).length) { rows.push([]); width = 0; }
      rows.at(-1).push(m);
      width += m.userData.w + GAP;
    });
    rows.forEach((row, r) => {
      const rowW = row.reduce((a, m) => a + m.userData.w, 0) + GAP * (row.length - 1);
      let x = -rowW / 2;
      row.forEach((m) => {
        m.position.set(x + m.userData.w / 2, -r * (H + 0.13), 0.02 * (r % 2));
        x += m.userData.w + GAP;
        tags.push(m);
      });
    });
    const entry = {
      g,
      tags: tags.map((m, k) => ({ m, spring: new Spring(0, { stiffness: 160, damping: 13 }), delay: 0.7 + k * 0.045, base: m.position.clone(), phase: m.position.x * 1.4 })),
    };
    clouds.set(i, entry);
    return entry;
  }

  // build every tag cloud up front so the scene compiles their shaders behind the loader
  skills.forEach((_, i) => cloudFor(i));

  let t = 0;
  return {
    id: "skills",
    group: root,
    anchor: new THREE.Vector3(4.2, 0, 0.12),
    get view() { return loaded >= 0 && (state === "playing" || state === "stopped") ? EAST : VIEW; },
    setFocused(on) { focused = on; },
    load, eject, press,
    get loaded() { return loaded; },
    get state() { return state; },
    onChange(fn) { listeners.add(fn); },
    update(dt) {
      t += dt;
      const want = focused && loaded >= 0 && (state === "playing" || state === "stopped");
      if (want && !showing) shownAt = t;
      showing = want;
      for (const [i, c] of clouds) {
        const on = showing && i === loaded;
        let any = false;
        c.tags.forEach((tag) => {
          tag.spring.target = on && t - shownAt > tag.delay ? 1 : 0;
          const s = Math.max(0.001, tag.spring.update(dt));
          tag.m.scale.setScalar(s);
          tag.m.position.copy(tag.base);
          tag.m.position.y += Math.sin(t * 1.5 + tag.phase) * 0.025; // a slow wave across the rows
          any ||= s > 0.01;
        });
        c.g.visible = any;
      }
      hinge.rotation.x = lidAngle.update(dt);
      reelSpeed += ((state === "playing" ? 5 : 0) - reelSpeed) * damp(3, dt);
      tapes.forEach((tape) => {
        tape.hover.target = tape.hovering && !tape.moving && loaded !== tape.i ? 1 : 0;
        const h = tape.hover.update(dt);
        if (!tape.moving && loaded !== tape.i) {
          tape.g.position.copy(tape.home.pos);
          tape.g.position.y += h * 0.22;
          tape.g.position.z += h * 0.06;
        }
        if (loaded === tape.i) tape.hubs.forEach((hub) => (hub.rotation.z -= reelSpeed * dt));
      });
      for (const k of Object.values(keys)) {
        k.spring.target = k.held ? -1 : 0;
        k.key.position.y = 0.6 + THREE.MathUtils.clamp(k.spring.update(dt), -1.3, 0.3) * 0.045;
      }
      vu.forEach((m, k) => {
        const level = state === "playing" ? (Math.sin(t * 9 + k * 0.7) * 0.5 + 0.5) * (Math.sin(t * 3.1) * 0.3 + 0.8) * 8 : 0;
        m.emissiveIntensity += ((k < level ? 2 : 0) - m.emissiveIntensity) * damp(18, dt);
      });
    },
  };
}
