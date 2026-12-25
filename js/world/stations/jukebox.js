// Contact: a jukebox with glowing tubes. Its four selection buttons are the contact
// channels; pressing one swaps the record in the window and plays a track.
import * as THREE from "three";
import { box, cylinder, mat, at, PALETTE } from "../kit.js";
import { vinylTexture, drawVinyl, capTexture, grilleTexture } from "../textures.js";
import { Spring, damp } from "../motion.js";
import { audio, sfx, PROGRESSIONS } from "../../audio.js";

export function buildJukebox(world, profile, channels, app) {
  const root = new THREE.Group();
  root.position.set(-8.3, 0, -4.5);
  root.rotation.y = 0.22;

  const W = 2.3, R = W / 2, BODY = 1.7, D = 1.2;
  // cabinet: rectangle + arch, extruded
  const shape = new THREE.Shape();
  shape.moveTo(-R, 0);
  shape.lineTo(-R, BODY);
  shape.absarc(0, BODY, R, Math.PI, 0, true);
  shape.lineTo(R, 0);
  shape.closePath();
  const cabGeo = new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 4, curveSegments: 48 });
  cabGeo.translate(0, 0.06, -D / 2);
  const cab = new THREE.Mesh(cabGeo, mat("#8a4b2c", { r: 0.45 }));
  root.add(cab);
  const front = D / 2 + 0.06;

  // window: dark arch with a record inside
  const win = new THREE.Shape();
  win.moveTo(-0.72, 1.35);
  win.absarc(0, BODY + 0.05, 0.72, Math.PI, 0, true);
  win.lineTo(0.72, 1.35);
  win.closePath();
  const winMesh = new THREE.Mesh(new THREE.ShapeGeometry(win, 48), mat("#1d1612", { r: 0.3 }));
  winMesh.position.z = front + 0.005;
  root.add(winMesh);
  const disc = new THREE.Group();
  disc.position.set(0, 1.92, front + 0.02);
  root.add(disc);
  const recTex = vinylTexture({ title: profile.firstName, subtitle: "Select 1–4", label: PALETTE.accent2 });
  const record = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.02, 72),
    [mat(PALETTE.vinyl), new THREE.MeshStandardMaterial({ map: recTex, roughness: 0.3 }), mat(PALETTE.vinyl)]);
  record.rotation.x = Math.PI / 2;
  disc.add(record);
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(win, 48), new THREE.MeshPhysicalMaterial({ color: "#fff", transparent: true, opacity: 0.12, roughness: 0.05, clearcoat: 1 }));
  glass.position.z = front + 0.06;
  root.add(glass);

  // glowing tubes: around the arch and down both sides
  const tubeMat = new THREE.MeshStandardMaterial({ color: "#ffd2a8", emissive: "#ff8a3d", emissiveIntensity: 0.6, roughness: 0.3, toneMapped: false });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(R - 0.12, 0.07, 16, 64, Math.PI), tubeMat);
  arc.position.set(0, BODY, front + 0.04);
  root.add(arc);
  for (const side of [-1, 1]) root.add(at(cylinder(0.07, 0.07, BODY - 0.25, tubeMat, 16), side * (R - 0.12), BODY / 2 + 0.12, front + 0.04));
  const light = new THREE.PointLight("#ff9a4d", 3, 6, 2);
  light.position.set(0, 1.9, front + 1);
  root.add(light);

  // selection panel
  const panel = at(box(1.8, 0.42, 0.14, mat(PALETTE.cream, { r: 0.6 }), { radius: 0.03 }), 0, 1.1, front);
  panel.rotation.x = -0.35;
  root.add(panel);
  const buttons = channels.map((c, i) => {
    const b = new THREE.Group();
    const x = (i - (channels.length - 1) / 2) * 0.42;
    b.position.set(x, 1.12, front + 0.09);
    b.rotation.x = -0.35;
    const capMat = new THREE.MeshStandardMaterial({ map: capTexture(`${i + 1} ${c.label}`, { w: 320, h: 160, size: 64, bg: "#fffaf1" }), roughness: 0.5, emissive: "#ffb070", emissiveIntensity: 0 });
    const cap = box(0.36, 0.2, 0.08, mat("#fffaf1", { r: 0.5 }), { radius: 0.02 });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), capMat);
    face.position.z = 0.041;
    b.add(cap, face);
    root.add(b);
    const press = new Spring(0, { stiffness: 420, damping: 18 });
    world.interactive(b, { label: `${c.label} · ${c.value}`, onClick: () => app.open("contact", { channel: i }) });
    return { b, capMat, press, base: b.position.clone() };
  });

  // grille and base
  const grille = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.7), new THREE.MeshStandardMaterial({ map: grilleTexture(), roughness: 0.8 }));
  grille.position.set(0, 0.55, front + 0.005);
  root.add(grille);
  root.add(at(box(W + 0.3, 0.14, D + 0.3, mat(PALETTE.woodDark, { r: 0.5 }), { radius: 0.04 }), 0, 0.07, 0));
  root.add(at(box(W + 0.05, 0.08, 0.1, mat(PALETTE.metal, { r: 0.25, m: 1 }), { radius: 0.02 }), 0, 1.4, front + 0.02));

  root.traverse((o) => { if (o.isMesh && o !== glass) { o.castShadow = true; o.receiveShadow = true; } });
  glass.castShadow = false;

  // the cabinet opens Contact; the buttons (registered first) keep their own handlers
  world.interactive(root, { label: "Contact", onClick: () => app.open("contact") }, { keep: true });

  // ---- behaviour
  let selected = -1;
  let playing = false;
  let spinV = 0;
  let swap = 0; // 0..1 record swap progress
  let pendingLabel = null;
  const listeners = new Set();

  function select(i) {
    if (selected === i && audio.playingId === "jukebox") { audio.stop("jukebox"); return; }
    selected = i;
    buttons[i].press.kick(-40);
    sfx.select();
    swap = 0.0001;
    pendingLabel = channels[i];
    audio.play("jukebox", `${channels[i].label} track`,
      { chords: PROGRESSIONS.jukebox[i % PROGRESSIONS.jukebox.length], bpm: 92 + i * 4, texture: "bright", seed: 11 + i }, 700);
  }

  document.addEventListener("audiostate", (e) => {
    playing = e.detail?.id === "jukebox";
    listeners.forEach((fn) => fn({ selected: playing ? selected : -1 }));
  });

  let t = 0;
  return {
    id: "contact",
    group: root,
    anchor: new THREE.Vector3(-8.3, 3.1, -4.5),
    labelAbove: true,
    view: { target: [-8.2, 1.6, -4.3], distance: 8.4, azimuth: 0.1, polar: 1.3 },
    select,
    onChange(fn) { listeners.add(fn); },
    update(dt) {
      t += dt;
      spinV += ((playing && swap === 0 ? 3.46 : 0) - spinV) * damp(2, dt);
      record.rotation.y -= spinV * dt;
      // swap: the changer pulls the record back and flips in the new one
      if (swap > 0) {
        swap = Math.min(1, swap + dt / 0.75);
        const k = Math.sin(swap * Math.PI);
        disc.scale.setScalar(Math.max(0.001, 1 - k));
        disc.rotation.y = swap * Math.PI * 2;
        if (swap > 0.5 && pendingLabel) {
          const c = pendingLabel;
          recTex.redraw((ctx, w) => drawVinyl(ctx, w, { title: c.label, subtitle: `Selection ${selected + 1}`, label: PALETTE.accent2 }));
          pendingLabel = null;
        }
        if (swap >= 1) swap = 0;
      }
      const pulse = playing ? 1.6 + Math.sin(t * 6) * 0.5 : 0.6 + Math.sin(t * 1.2) * 0.1;
      tubeMat.emissiveIntensity += (pulse - tubeMat.emissiveIntensity) * damp(8, dt);
      light.intensity = tubeMat.emissiveIntensity * 2.2;
      tubeMat.emissive.setHSL(playing ? (0.06 + Math.sin(t * 0.8) * 0.03) : 0.06, 1, 0.6);
      buttons.forEach((btn, i) => {
        const on = playing && selected === i;
        btn.press.target = on ? -1 : 0;
        const v = THREE.MathUtils.clamp(btn.press.update(dt), -1.4, 0.3);
        btn.b.position.copy(btn.base);
        btn.b.translateZ(v * 0.04);
        btn.capMat.emissiveIntensity += ((on ? 0.7 : 0) - btn.capMat.emissiveIntensity) * damp(8, dt);
      });
    },
  };
}
