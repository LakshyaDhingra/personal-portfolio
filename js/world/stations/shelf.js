// Projects: a record shelf. Each project is a record standing among filler records.
// Hover pulls it out a little; click pulls it out, floats the sleeve beside the turntable,
// slides the disc out and drops it on the platter, where it plays. The details card is
// anchored next to the turntable (see main.js). Picking another record puts this one back.
import * as THREE from "three";
import { box, mat, at, PALETTE } from "../kit.js";
import { sleeveTexture, vinylTexture, spineTexture, plainSpineTexture } from "../textures.js";
import { Spring, tween, wait, ease } from "../motion.js";
import { PROGRESSIONS } from "../../audio.js";

const S = 1.8;        // sleeve size
const T = 0.14;       // sleeve thickness (chunky, so spines are easy to click)
const R = 0.8;        // disc radius inside the sleeve
const PITCH = 0.19;   // spacing between records on the shelf
const FILLER = ["#d9c7a3", "#b9855a", "#7c4f31", "#e8c39b", "#9aa58a", "#c96f45", "#efe3cf", "#5b6b7a", "#d0b48c", "#8a5a3a"];

export function buildShelf(world, projects, turntable, app) {
  const root = new THREE.Group();
  root.position.set(-5.9, 0, 1.2);

  // pick evenly spread slots for the real records among filler ones
  const n = projects.length;
  const total = Math.max(13, n * 3 + 4);
  const realSlots = projects.map((_, i) => Math.round(((i + 1) * total) / (n + 1)) - 0);
  const W = total * PITCH + 0.36;
  const D = 2.05;
  const IN = S + 0.16; // inner height

  // cabinet
  const wood = mat(PALETTE.wood, { r: 0.8 });
  const dark = mat(PALETTE.woodDark, { r: 0.6 });
  const base = 0.22;
  root.add(at(box(W, base, D, dark, { radius: 0.04 }), 0, base / 2, 0));
  root.add(at(box(W + 0.12, 0.12, D + 0.1, wood, { radius: 0.04 }), 0, base + IN + 0.06, 0));
  for (const side of [-1, 1]) root.add(at(box(0.12, IN, D, wood, { radius: 0.03 }), side * (W / 2 - 0.06), base + IN / 2, 0));
  root.add(at(box(W - 0.2, IN, 0.08, mat("#a8774e", { r: 0.85 }), { radius: 0.01 }), 0, base + IN / 2, -D / 2 + 0.04));
  // brass label rail on the front edge
  root.add(at(box(W - 0.3, 0.06, 0.05, mat(PALETTE.accent2, { r: 0.3, m: 0.8 }), { radius: 0.02 }), 0, base + 0.05, D / 2 - 0.02));

  // the shelf opens the section; real records (registered after) are picked individually
  world.interactive(root, { label: "Projects", onClick: () => app.open("projects") });

  const slotX = (k) => -W / 2 + 0.18 + PITCH / 2 + k * PITCH;
  const restY = base + S / 2 + 0.02;

  // filler records
  for (let k = 0; k < total; k++) {
    if (realSlots.includes(k)) continue;
    const c = FILLER[(k * 7) % FILLER.length];
    const spine = new THREE.MeshStandardMaterial({ map: plainSpineTexture(c, FILLER[(k * 3 + 2) % FILLER.length]), roughness: 0.75 });
    const side = mat(c, { r: 0.75 });
    const rec = new THREE.Mesh(new THREE.BoxGeometry(T * 0.8, S, S), [side, side, side, side, spine, side]);
    rec.position.set(slotX(k), restY, 0.02 - (k % 3) * 0.04);
    rec.rotation.z = Math.sin(k * 12.9) * 0.05;
    rec.castShadow = rec.receiveShadow = true;
    root.add(rec);
  }

  // real records
  const records = projects.map((p, i) => {
    const g = new THREE.Group();
    const art = new THREE.MeshStandardMaterial({ map: sleeveTexture(p), roughness: 0.62 });
    const spine = new THREE.MeshStandardMaterial({ map: spineTexture(p), roughness: 0.6 });
    const edge = mat(p.c1, { r: 0.7 });
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(T, S, S), [art, art, edge, edge, spine, edge]);
    sleeve.castShadow = sleeve.receiveShadow = true;
    g.add(sleeve);

    // disc: cylinder axis along the group's y (flat when the group is unrotated)
    const vinylTex = vinylTexture({ title: p.title, subtitle: `${p.event} · ${p.year}`, label: p.c2 });
    const face = new THREE.MeshStandardMaterial({ map: vinylTex, roughness: 0.3 });
    const vSide = mat(PALETTE.vinyl, { r: 0.35 });
    const disc = new THREE.Group();
    const vinyl = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.022, 72), [vSide, face, face]);
    vinyl.castShadow = true;
    disc.add(vinyl);
    disc.visible = false;
    g.add(disc);

    const slot = realSlots[i];
    const home = {
      pos: new THREE.Vector3(slotX(slot), restY, 0.14),
      quat: new THREE.Quaternion(),
    };
    g.position.copy(home.pos);
    root.add(g);

    const rec = {
      g, disc, vinylTex, home, p, i,
      pull: new Spring(0, { stiffness: 200, damping: 15 }),
      hover: false,
      free: false, // true while out of the shelf (animated by tweens)
      track: { label: p.title, bpm: 70 + i * 7, seed: 31 + i * 5, chords: PROGRESSIONS.tapes[i % PROGRESSIONS.tapes.length] },
    };
    world.interactive(g, {
      label: () => (current === i ? `Put ${p.title} back on the shelf` : `${p.title} · ${p.event}`),
      onEnter: () => (rec.hover = true),
      onLeave: () => (rec.hover = false),
      // clicking the record that's out (its floating sleeve) puts it back
      onClick: () => (current === i && rec.free ? (app.open("projects"), putBackCurrent()) : app.open("projects", { project: i })),
    });
    return rec;
  });

  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // ---- poses (root has no rotation, so local = world - root.position)
  const toLocal = (v) => v.clone().sub(root.position);
  const floatPose = {
    pos: new THREE.Vector3(-2.95, 2.75, 1.25).sub(root.position),
    // turn the cover (+x face) toward the viewer, with a slight angle toward the turntable
    quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2 + 0.3, 0)),
  };
  const DISC_IN_SLEEVE = {
    pos: new THREE.Vector3(0, 0, 0),
    quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2)), // top face toward +x (cover side)
  };

  let current = -1;     // record on the turntable
  let busy = false;
  let pending = null;
  let mode = "shelf";   // shelf | play
  let focused = false;
  const listeners = new Set();
  // ready: the record is on the platter and nothing is moving
  const emit = (ready = !busy) => listeners.forEach((fn) => fn({ mode, project: current, ready: ready && current >= 0 }));

  const move = (obj, to, duration, { arc = 0, scale } = {}) => {
    const p0 = obj.position.clone(), q0 = obj.quaternion.clone(), s0 = obj.scale.x;
    return tween(duration, (e) => {
      obj.position.lerpVectors(p0, to.pos, e);
      obj.position.y += Math.sin(e * Math.PI) * arc;
      obj.quaternion.slerpQuaternions(q0, to.quat, e);
      if (scale != null) obj.scale.setScalar(s0 + (scale - s0) * e);
    }, { easing: ease.inOutCubic });
  };

  async function putBack() {
    if (current < 0) return;
    const rec = records[current];
    turntable.stop();
    await wait(0.35);
    // disc lifts off the platter and returns into the floating sleeve
    const platter = toLocal(turntable.recordPosition());
    root.attach(rec.disc);
    rec.disc.position.copy(platter).add(new THREE.Vector3(0, 0.02, 0));
    rec.disc.quaternion.identity();
    rec.disc.scale.setScalar(turntable.radius / R);
    rec.disc.visible = true;
    turntable.setRecordVisible(false);
    turntable.setRecord(null);
    const sleeveSide = rec.g.localToWorld(new THREE.Vector3(0, 0, -1.1)).sub(root.position);
    await move(rec.disc, { pos: sleeveSide, quat: rec.g.quaternion.clone().multiply(DISC_IN_SLEEVE.quat) }, 0.8, { arc: 0.8, scale: 1 });
    rec.g.attach(rec.disc);
    turntable.setRecordVisible(true);
    await move(rec.disc, DISC_IN_SLEEVE, 0.35);
    rec.disc.visible = false;
    // sleeve flies back into its slot
    const out = { pos: rec.home.pos.clone().add(new THREE.Vector3(0, 0.04, 1.95)), quat: rec.home.quat };
    await move(rec.g, out, 0.75, { arc: 0.4 });
    await move(rec.g, rec.home, 0.35);
    rec.free = false;
    current = -1;
  }

  async function play(i) {
    const rec = records[i];
    rec.free = true;
    current = i;
    mode = "play";
    emit(false);
    // slide out of the shelf, then float beside the turntable
    const out = { pos: rec.home.pos.clone().add(new THREE.Vector3(0, 0.04, 1.95)), quat: rec.home.quat };
    await move(rec.g, out, 0.4);
    await move(rec.g, floatPose, 0.9, { arc: 0.6 });
    // the disc slides out toward the turntable, then drops onto the platter
    rec.disc.visible = true;
    rec.disc.position.copy(DISC_IN_SLEEVE.pos);
    rec.disc.quaternion.copy(DISC_IN_SLEEVE.quat);
    rec.disc.scale.setScalar(1);
    await move(rec.disc, { pos: new THREE.Vector3(0, 0, -1.1), quat: DISC_IN_SLEEVE.quat }, 0.4);
    root.attach(rec.disc);
    const platter = toLocal(turntable.recordPosition()).add(new THREE.Vector3(0, 0.02, 0));
    turntable.setRecordVisible(false);
    await move(rec.disc, { pos: platter, quat: new THREE.Quaternion() }, 0.85, { arc: 0.9, scale: turntable.radius / R });
    turntable.setRecord(rec.vinylTex, rec.track);
    turntable.setRecordVisible(true);
    rec.disc.visible = false;
    rec.g.attach(rec.disc);
    turntable.play();
    emit(true);
  }

  /** Return the record on the turntable to its slot, and show the shelf. */
  async function putBackCurrent() {
    if (busy || current < 0) return;
    busy = true;
    mode = "shelf";
    emit(false);
    await putBack();
    busy = false;
    emit();
  }

  async function pick(i) {
    if (i === current && !busy) { mode = "play"; emit(); return; }
    if (busy) { pending = i; return; }
    busy = true;
    await putBack();
    await play(i);
    busy = false;
    if (pending != null && pending !== current) { const next = pending; pending = null; pick(next); }
    pending = null;
  }

  let time = 0;
  return {
    id: "projects",
    group: root,
    anchor: new THREE.Vector3(-5.9, 0, 2.35),
    get view() {
      return mode === "play"
        ? { target: [-0.4, 1.95, 0.9], distance: 11.5, azimuth: 0.08, polar: 1.18 }
        : { target: [-5.9, 1.25, 1.2], distance: 7.6, azimuth: 0.12, polar: 1.18 };
    },
    /** Where the details card points to (right of the turntable). */
    cardAnchor: new THREE.Vector3(1.9, 2.3, 0.6),
    pick,
    putBack: putBackCurrent,
    showShelf() { mode = "shelf"; emit(); },
    get mode() { return mode; },
    get current() { return current; },
    onChange(fn) { listeners.add(fn); },
    setFocused(on) {
      focused = on;
      if (on) mode = current >= 0 ? "play" : "shelf";
      emit();
    },
    get focused() { return focused; },
    update(dt) {
      time += dt;
      records.forEach((rec) => {
        if (rec.free) {
          // a gentle hover while it floats beside the turntable
          if (current === rec.i && !busy) rec.g.position.y = floatPose.pos.y + Math.sin(time * 1.4) * 0.06;
          return;
        }
        rec.pull.target = rec.hover ? 1 : 0;
        const k = rec.pull.update(dt);
        rec.g.position.copy(rec.home.pos);
        rec.g.position.z += k * 0.75;
        rec.g.position.y += k * 0.12;
        rec.g.rotation.set(0, 0, 0);
      });
    },
  };
}
