// Turntable on a low cabinet. Click the tonearm (or the start button) to drop the needle:
// the platter spins up, the arm tracks inward, and a generated track with crackle plays.
import * as THREE from "three";
import { box, cylinder, mat, at, group, PALETTE } from "../kit.js";
import { vinylTexture } from "../textures.js";
import { Spring, damp } from "../motion.js";
import { audio, sfx, PROGRESSIONS } from "../../audio.js";

export function buildTurntable(world, profile) {
  const root = new THREE.Group();
  root.position.set(0, 0, 0.6);

  // cabinet
  const cab = at(box(4.2, 0.95, 3.1, mat(PALETTE.cream, { r: 0.8 }), { radius: 0.08 }), 0, 0.475, 0);
  const legs = [-1.8, 1.8].flatMap((x) => [-1.25, 1.25].map((z) =>
    at(cylinder(0.08, 0.06, 0.2, mat(PALETTE.woodDark)), x, 0.02, z)));
  const drawerLine = at(box(3.9, 0.02, 0.02, mat(PALETTE.trim)), 0, 0.5, 1.56);
  const knobs = [-1, 1].map((x) => at(cylinder(0.06, 0.06, 0.06, mat(PALETTE.woodDark, { r: 0.4 }), 16), x, 0.72, 1.56));
  knobs.forEach((k) => (k.rotation.x = Math.PI / 2));
  root.add(cab, drawerLine, ...legs, ...knobs);

  // plinth
  const top = new THREE.Group();
  top.position.y = 0.95;
  root.add(top);
  const plinth = at(box(3.4, 0.36, 2.6, mat(PALETTE.woodDark, { r: 0.55 }), { radius: 0.07 }), 0, 0.18, 0);
  const plate = at(box(3.3, 0.03, 2.5, mat("#2b2622", { r: 0.5, m: 0.2 }), { radius: 0.01 }), 0, 0.37, 0);
  const feet = [-1.45, 1.45].flatMap((x) => [-1.05, 1.05].map((z) => at(cylinder(0.12, 0.14, 0.06, mat("#2b2622")), x, -0.02, z)));
  top.add(plinth, plate, ...feet);

  // platter + record
  const center = new THREE.Vector3(-0.3, 0.39, 0.05);
  const spin = new THREE.Group();
  spin.position.copy(center);
  top.add(spin);
  const platter = at(cylinder(1.16, 1.16, 0.09, mat(PALETTE.metal, { r: 0.28, m: 0.9 }), 72), 0, 0.045, 0);
  const vinylTex = vinylTexture({ title: profile.firstName, subtitle: profile.role, label: PALETTE.accent });
  const vinylSide = new THREE.MeshStandardMaterial({ color: PALETTE.vinyl, roughness: 0.3 });
  const vinylTop = new THREE.MeshStandardMaterial({ map: vinylTex, roughness: 0.32, metalness: 0.05 });
  const record = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.025, 96), [vinylSide, vinylTop, vinylSide]);
  record.position.y = 0.105;
  record.castShadow = true;
  record.receiveShadow = true;
  const spindle = at(cylinder(0.025, 0.025, 0.14, mat(PALETTE.metal, { r: 0.2, m: 1 }), 12), 0, 0.13, 0);
  spin.add(platter, record, spindle);

  // tonearm: pivot (yaw) > lift (pitch) > arm along +z
  const base = at(cylinder(0.2, 0.24, 0.12, mat(PALETTE.metal, { r: 0.3, m: 0.9 })), 1.35, 0.44, -0.95);
  top.add(base);
  const pivot = new THREE.Group();
  pivot.position.set(1.35, 0.66, -0.95);
  top.add(pivot);
  const lift = new THREE.Group();
  pivot.add(lift);
  const post = at(cylinder(0.05, 0.05, 0.16, mat(PALETTE.metal, { r: 0.25, m: 1 }), 16), 0, -0.06, 0);
  const tube = cylinder(0.028, 0.028, 1.65, mat(PALETTE.metal, { r: 0.22, m: 1 }), 16);
  tube.rotation.x = Math.PI / 2;
  tube.position.set(0, 0, 0.82);
  const head = at(box(0.16, 0.05, 0.3, mat("#1f1a15", { r: 0.4 }), { radius: 0.015 }), 0, -0.03, 1.72);
  const stylus = at(box(0.04, 0.08, 0.04, mat(PALETTE.accent2, { r: 0.3, m: 0.5 }), { radius: 0 }), 0, -0.09, 1.76);
  const weight = cylinder(0.11, 0.11, 0.22, mat("#3b3530", { r: 0.35, m: 0.6 }), 24);
  weight.rotation.x = Math.PI / 2;
  weight.position.set(0, 0, -0.32);
  lift.add(post, tube, head, stylus, weight);

  // a rest for the arm and the start button
  const rest = at(cylinder(0.04, 0.04, 0.22, mat("#1f1a15")), 1.35, 0.52, 0.75);
  const button = at(cylinder(0.12, 0.12, 0.06, mat(PALETTE.cream, { r: 0.5 })), -1.4, 0.41, 1.0);
  const lamp = at(cylinder(0.05, 0.05, 0.03, new THREE.MeshStandardMaterial({ color: "#3a2a1a", emissive: "#ff7a2e", emissiveIntensity: 0 }), 16), -1.05, 0.4, 1.0);
  top.add(rest, button, lamp);

  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // ---- behaviour
  const REST = 0.05, START = -0.47, END = -0.6;
  const yaw = new Spring(REST, { stiffness: 30, damping: 10 });
  const pitch = new Spring(-0.12, { stiffness: 60, damping: 11 });
  const press = new Spring(0, { stiffness: 400, damping: 18 });
  let speed = 0;
  let playing = false;
  let playStart = 0;
  let hover = false;
  let elapsed = 0;

  // the record on the platter: the default one, or a project record placed by the shelf
  let track = { label: `${profile.firstName}'s turntable`, bpm: 72, seed: 7, chords: PROGRESSIONS.turntable };
  const defaultTrack = track;

  const playTrack = () => {
    audio.play("turntable", track.label, { chords: track.chords, bpm: track.bpm, texture: "vinyl", seed: track.seed }, 900);
    setTimeout(() => audio.playingId === "turntable" && sfx.needle(), 850);
  };
  const toggle = () => {
    press.kick(-1.2);
    if (audio.playingId === "turntable") return audio.stop("turntable");
    playTrack();
  };

  document.addEventListener("audiostate", (e) => {
    const now = e.detail?.id === "turntable";
    if (now && !playing) playStart = elapsed;
    playing = now;
  });

  const label = () => (playing ? "Stop the record" : "Play the record");
  world.interactive(root, {
    label,
    onEnter: () => (hover = true),
    onLeave: () => (hover = false),
    onClick: toggle,
  });

  return {
    id: "turntable",
    /** World position of the centre of the record's top face. */
    recordPosition: (v = new THREE.Vector3()) => record.getWorldPosition(v).add(new THREE.Vector3(0, 0.0125, 0)),
    radius: 1.1,
    /** Put a record on the platter (texture + track), or null for the default record. */
    setRecord(tex, t) {
      vinylTop.map = tex || vinylTex;
      vinylTop.needsUpdate = true;
      track = t || defaultTrack;
    },
    setRecordVisible(on) { record.visible = on; },
    play: playTrack,
    stop: () => audio.stop("turntable"),
    get playing() { return playing; },
    group: root,
    anchor: new THREE.Vector3(0, 2.2, 0.6),
    view: { target: [0, 1.2, 0.6], distance: 7.5, azimuth: 0.25, polar: 0.92 },
    update(dt) {
      elapsed += dt;
      speed += ((playing ? 3.46 : 0) - speed) * damp(playing ? 1.6 : 1.1, dt);
      spin.rotation.y -= speed * dt;
      // arm swings out, then the needle lowers onto the groove and tracks inward
      const t = playing ? Math.min(1, (elapsed - playStart) / 90) : 0;
      yaw.target = playing ? START + (END - START) * t : REST;
      const swinging = Math.abs(yaw.value - yaw.target) > 0.02;
      pitch.target = playing && !swinging ? 0.012 : -0.12 - (hover && !playing ? 0.05 : 0);
      pivot.rotation.y = yaw.update(dt);
      lift.rotation.x = pitch.update(dt);
      button.position.y = 0.41 + press.update(dt) * 0.03;
      lamp.material.emissiveIntensity += ((playing ? 2.2 : 0) - lamp.material.emissiveIntensity) * damp(6, dt);
    },
  };
}
