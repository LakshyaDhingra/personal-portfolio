// Small modelling kit: every object in the scene is built from these rounded primitives.
import * as THREE from "three";
import { RoundedBoxGeometry } from "../vendor/RoundedBoxGeometry.js";

export const PALETTE = {
  floorA: "#efe4d2",
  floorB: "#e5d4ba",
  platform: "#d8c1a0",
  wall: "#f6efe4",
  trim: "#c9a77f",
  wood: "#b9855a",
  woodDark: "#7c4f31",
  cream: "#f3e9d8",
  ink: "#1f1a15",
  accent: "#c4531a",
  accent2: "#a8700f",
  metal: "#c9c4bc",
  vinyl: "#141212",
};

const cache = new Map();

/** Shared standard material. r = roughness, m = metalness. */
export function mat(color, { r = 0.72, m = 0, ...extra } = {}) {
  const key = JSON.stringify([color, r, m, extra]);
  if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m, ...extra }));
  return cache.get(key);
}

function shadowed(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Rounded box. Pass radius 0 for a sharp one. */
export function box(w, h, d, material, { radius = 0.04, segments = 3 } = {}) {
  const r = Math.min(radius, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const geo = r > 0.002 ? new RoundedBoxGeometry(w, h, d, segments, r) : new THREE.BoxGeometry(w, h, d);
  return shadowed(new THREE.Mesh(geo, material));
}

export function cylinder(rTop, rBottom, h, material, segments = 48) {
  return shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, segments), material));
}

export function plane(w, h, material) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.receiveShadow = true;
  return m;
}

export function at(obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z);
  return obj;
}

/** Group helper: group(child, child, ...). */
export function group(...children) {
  const g = new THREE.Group();
  children.forEach((c) => c && g.add(c));
  return g;
}
