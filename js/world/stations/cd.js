// Education: a jewel case on a pedestal, with an iridescent CD sliding out of it.
import * as THREE from "three";
import { box, cylinder, mat, at, PALETTE } from "../kit.js";
import { cdTexture, bookletTexture } from "../textures.js";
import { Spring } from "../motion.js";

export function buildCd(world, education, app) {
  const e = education[0];
  const root = new THREE.Group();
  root.position.set(6.4, 0, 3.4);
  root.rotation.y = -0.45;

  root.add(at(cylinder(0.78, 0.86, 1.0, mat(PALETTE.cream, { r: 0.8 }), 48), 0, 0.5, 0));
  root.add(at(cylinder(0.84, 0.84, 0.08, mat(PALETTE.woodDark, { r: 0.5 }), 48), 0, 1.04, 0));

  // easel-tilted holder
  const holder = new THREE.Group();
  holder.position.set(0, 1.08, 0);
  root.add(holder);
  holder.add(at(box(1.5, 0.08, 0.3, mat(PALETTE.woodDark, { r: 0.5 }), { radius: 0.02 }), 0, 0.04, 0.12));
  const stand = new THREE.Group();
  stand.rotation.x = -0.2;
  stand.position.set(0, 0.08, 0.1);
  holder.add(stand);

  // CD (behind the case, slides out to the right)
  const disc = new THREE.Group();
  disc.position.set(0, 0.68, -0.02);
  stand.add(disc);
  const cdFace = new THREE.MeshPhysicalMaterial({
    map: cdTexture(e), metalness: 0.65, roughness: 0.2, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 700],
  });
  const cdSide = new THREE.MeshStandardMaterial({ color: "#d9d6d0", metalness: 0.9, roughness: 0.25 });
  const cd = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.015, 96), [cdSide, cdFace, cdSide]);
  cd.rotation.x = Math.PI / 2;
  cd.castShadow = true;
  disc.add(cd);

  // jewel case
  const caseG = new THREE.Group();
  caseG.position.set(0, 0.68, 0.06);
  stand.add(caseG);
  const booklet = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 1.12), new THREE.MeshStandardMaterial({ map: bookletTexture(e), roughness: 0.6 }));
  booklet.position.z = 0.03;
  booklet.castShadow = true;
  caseG.add(booklet);
  const shellMat = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.05, transparent: true, opacity: 0.22, clearcoat: 1 });
  const shell = box(1.38, 1.2, 0.1, shellMat, { radius: 0.02 });
  shell.castShadow = false;
  caseG.add(shell);
  caseG.add(at(box(0.08, 1.2, 0.11, mat("#1f1a15", { r: 0.4 }), { radius: 0.01 }), -0.69, 0, 0)); // spine

  const slide = new Spring(0.35, { stiffness: 80, damping: 12 });
  let hover = false;
  let focused = false;
  world.interactive(root, {
    label: "Education",
    onEnter: () => (hover = true),
    onLeave: () => (hover = false),
    onClick: () => app.open("education"),
  });

  return {
    id: "education",
    group: root,
    anchor: new THREE.Vector3(6.1, 0, 4.3),
    view: { target: [6.4, 1.7, 3.5], distance: 7.6, azimuth: -0.4, polar: 1.15 },
    setFocused(on) { focused = on; },
    update(dt) {
      slide.target = focused ? 0.95 : hover ? 0.7 : 0.35;
      disc.position.x = slide.update(dt);
      cd.rotation.y += dt * (focused || hover ? 2.2 : 0.4);
    },
  };
}
