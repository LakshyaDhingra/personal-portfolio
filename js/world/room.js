// The shop floor: a floating rounded slab, tiled floor, back wall with trim, rugs, plants
// and drifting dust in the light. Purely decorative.
import * as THREE from "three";
import { box, cylinder, mat, at, PALETTE } from "./kit.js";
import { floorTexture } from "./textures.js";

export const ROOM = { w: 21, d: 12, z: -0.55, wallZ: -6.3, wallH: 5.6, eastX: 10.1 };

export function buildRoom(scene) {
  const room = new THREE.Group();
  const { w, d, z, wallZ, wallH } = ROOM;

  // slab
  const slab = at(box(w, 1.0, d, mat(PALETTE.platform, { r: 0.9 }), { radius: 0.45, segments: 5 }), 0, -0.5, z);
  room.add(slab);
  const tex = floorTexture();
  tex.repeat.set((w - 0.6) / 2.4, (d - 0.6) / 2.4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.6, d - 0.6), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.002, z);
  floor.receiveShadow = true;
  room.add(floor);

  // back wall with skirting and a picture rail
  room.add(at(box(w, wallH, 0.4, mat(PALETTE.wall, { r: 0.95 }), { radius: 0.12 }), 0, wallH / 2, wallZ));
  room.add(at(box(w - 0.1, 0.32, 0.12, mat(PALETTE.trim, { r: 0.7 }), { radius: 0.03 }), 0, 0.16, wallZ + 0.24));
  room.add(at(box(w - 0.1, 0.08, 0.1, mat(PALETTE.trim, { r: 0.7 }), { radius: 0.02 }), 0, wallH - 0.5, wallZ + 0.23));

  // east wall (the right side): the skills tags are shown against it
  const ex = w / 2 - 0.2;
  const eastD = d - 0.4;
  const eastZ = z + 0.2 - 0.0;
  // faces away from the sun, so a little self-light keeps it the same warm white as the back wall
  room.add(at(box(0.4, wallH, eastD, mat(PALETTE.wall, { r: 0.95, emissive: "#f6efe4", emissiveIntensity: 0.32 }), { radius: 0.12 }), ex, wallH / 2, eastZ));
  room.add(at(box(0.12, 0.32, eastD - 0.5, mat(PALETTE.trim, { r: 0.7 }), { radius: 0.03 }), ex - 0.24, 0.16, eastZ + 0.2));
  room.add(at(box(0.1, 0.08, eastD - 0.5, mat(PALETTE.trim, { r: 0.7 }), { radius: 0.02 }), ex - 0.23, wallH - 0.5, eastZ + 0.2));

  // rugs
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.03, 64), mat("#d9a679", { r: 1 }));
  rug.scale.z = 0.62;
  rug.position.set(0, 0.016, 1.2);
  rug.receiveShadow = true;
  const rugInner = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 0.032, 64), mat("#e8c39b", { r: 1 }));
  rugInner.scale.z = 0.6;
  rugInner.position.set(0, 0.018, 1.2);
  rugInner.receiveShadow = true;
  room.add(rug, rugInner);

  room.add(plant(9.3, -5.1, 1.15), plant(9.3, 1.2, 0.9), plant(-5.9, -5.3, 0.8));

  // a stool by the counter
  const stool = new THREE.Group();
  stool.add(at(cylinder(0.42, 0.42, 0.1, mat(PALETTE.accent, { r: 0.6 })), 0, 1.0, 0));
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const leg = at(cylinder(0.04, 0.04, 1.0, mat(PALETTE.woodDark)), Math.cos(a) * 0.28, 0.5, Math.sin(a) * 0.28);
    leg.rotation.z = Math.cos(a) * 0.08;
    leg.rotation.x = -Math.sin(a) * 0.08;
    stool.add(leg);
  }
  stool.position.set(3.4, 0, 2.5);
  room.add(stool);

  room.traverse((o) => { if (o.isMesh) { o.castShadow = o !== floor && o !== rug && o !== rugInner; o.receiveShadow = true; } });
  scene.add(room);
  return { room, dust: addDust(scene) };
}

function plant(x, z, s) {
  const g = new THREE.Group();
  g.add(at(cylinder(0.42, 0.32, 0.8, mat("#c96f45", { r: 0.8 }), 32), 0, 0.4, 0));
  g.add(at(cylinder(0.44, 0.44, 0.1, mat("#b75f38", { r: 0.8 }), 32), 0, 0.82, 0));
  const leaf = mat("#6f8a4a", { r: 0.8, flatShading: true });
  const leafDark = mat("#5b7640", { r: 0.8, flatShading: true });
  const blobs = [[0, 1.45, 0, 0.55], [0.32, 1.9, 0.1, 0.42], [-0.3, 1.8, -0.1, 0.45], [0.05, 2.3, -0.05, 0.36]];
  blobs.forEach(([bx, by, bz, r], i) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), i % 2 ? leaf : leafDark);
    m.position.set(bx, by, bz);
    m.rotation.set(i, i * 2, 0);
    g.add(m);
  });
  g.position.set(x, 0, z);
  g.scale.setScalar(s);
  return g;
}

/** Slow motes of dust in the light. */
function addDust(scene) {
  const n = 160;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * ROOM.w;
    pos[i * 3 + 1] = Math.random() * 6;
    pos[i * 3 + 2] = ROOM.z + (Math.random() - 0.5) * ROOM.d;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const c = sprite.getContext("2d");
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,240,215,1)");
  g.addColorStop(1, "rgba(255,240,215,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  const material = new THREE.PointsMaterial({
    size: 0.09, map: new THREE.CanvasTexture(sprite), transparent: true, depthWrite: false, opacity: 0.7,
  });
  const points = new THREE.Points(geo, material);
  scene.add(points);
  return {
    update(dt, t) {
      const a = geo.attributes.position.array;
      for (let i = 0; i < n; i++) {
        a[i * 3 + 1] += dt * 0.06;
        a[i * 3] += Math.sin(t * 0.3 + i) * dt * 0.03;
        if (a[i * 3 + 1] > 6) a[i * 3 + 1] = 0;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
