// Back wall stations.
//  About: the name sign, a framed photo (assets/photo.* or a placeholder) and a lit "open" sign.
//  Experience: one framed poster per role, hung in a grid. Hover makes a frame swing.
import * as THREE from "three";
import { box, mat, at, PALETTE } from "../kit.js";
import { ROOM } from "../room.js";
import { signTexture, photoPlaceholder, openSignTexture, jobTexture } from "../textures.js";
import { Spring, damp } from "../motion.js";

const WALL = ROOM.wallZ + 0.2; // front face of the wall

/** A frame that hangs from a nail and swings on hover. */
function hangingFrame(world, w, h, material, { frame = PALETTE.woodDark, depth = 0.12, matBorder = 0.14, label, onClick }) {
  const pivot = new THREE.Group(); // at the nail
  const body = new THREE.Group();
  body.position.y = -h / 2 - 0.15;
  pivot.add(body);
  body.add(at(box(w, h, depth, mat(frame, { r: 0.5 }), { radius: 0.03 }), 0, 0, depth / 2));
  body.add(at(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.1), mat("#fbf7ef", { r: 0.9 })), 0, 0, depth + 0.002));
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(w - matBorder * 2, h - matBorder * 2), material);
  pic.position.z = depth + 0.004;
  pic.receiveShadow = true;
  body.add(pic);
  body.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const swing = new Spring(0, { stiffness: 40, damping: 2.6 });
  const pop = new Spring(0, { stiffness: 200, damping: 16 });
  let hover = false;
  world.interactive(pivot, {
    label,
    onEnter: () => { hover = true; swing.kick(0.6); },
    onLeave: () => (hover = false),
    onClick,
  });
  return {
    pivot, pic,
    setHighlight(on) { if (on && !this.hl) swing.kick(0.8); this.hl = on; },
    update(dt) {
      pivot.rotation.z = swing.update(dt) * 0.12;
      pop.target = hover || this.hl ? 1 : 0;
      body.position.z = pop.update(dt) * 0.18;
    },
  };
}

export function buildAbout(world, profile, photoUrl, app) {
  const root = new THREE.Group();

  // name sign
  const sign = new THREE.Group();
  const signMat = new THREE.MeshStandardMaterial({ map: signTexture(profile), roughness: 0.6 });
  const board = box(5.3, 0.95, 0.14, mat("#1f1a15", { r: 0.6 }), { radius: 0.04 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(5.22, 0.92), signMat);
  face.position.z = 0.072;
  sign.add(board, face);
  sign.position.set(-0.6, 4.4, WALL + 0.1);
  root.add(sign);

  // photo
  const placeholder = photoPlaceholder(profile);
  const photoMat = new THREE.MeshStandardMaterial({ map: placeholder, roughness: 0.75 });
  const FW = 1.9, FH = 2.35;
  const frame = hangingFrame(world, FW, FH, photoMat, {
    label: "About", frame: "#3b2a1e", matBorder: 0.18, onClick: () => app.open("about"),
  });
  frame.pivot.position.set(-1.25, 3.55, WALL);
  root.add(frame.pivot);
  if (photoUrl) {
    new THREE.TextureLoader().load(photoUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      // cover-fit the photo inside the frame opening
      const aspect = (FW - 0.36) / (FH - 0.36);
      const img = tex.image.width / tex.image.height;
      if (img > aspect) { tex.repeat.set(aspect / img, 1); tex.offset.set((1 - aspect / img) / 2, 0); }
      else { tex.repeat.set(1, img / aspect); tex.offset.set(0, (1 - img / aspect) * 0.75); }
      photoMat.map = tex;
      photoMat.needsUpdate = true;
    });
  }

  // lit "open" sign
  const openMat = new THREE.MeshBasicMaterial({ map: openSignTexture(profile), transparent: true, toneMapped: false });
  const open = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.16), openMat);
  open.position.set(1.0, 2.55, WALL + 0.06);
  const glow = new THREE.PointLight("#ff9a4d", 2.5, 4, 2);
  glow.position.set(1.0, 2.55, WALL + 0.8);
  root.add(open, glow);
  world.interactive(open, { label: "Contact", onClick: () => app.open("contact") });

  // a gallery spotlight over the photo
  const spot = new THREE.SpotLight("#fff1dc", 18, 7, 0.55, 0.7, 1.6);
  spot.position.set(-1.25, 5.4, WALL + 1.8);
  spot.target.position.set(-1.25, 2.4, WALL);
  root.add(spot, spot.target);

  let t = 0;
  return {
    id: "about",
    group: root,
    anchor: new THREE.Vector3(-1.25, 0, WALL + 0.45),
    view: { target: [-0.5, 3.1, WALL], distance: 11.5, azimuth: 0.02, polar: 1.44 },
    setFocused(on) { frame.setHighlight(on); },
    update(dt) {
      t += dt;
      frame.update(dt);
      openMat.color.setScalar(0.92 + Math.sin(t * 2.1) * 0.04 + (Math.random() < 0.004 ? -0.3 : 0));
      glow.intensity += (2.5 - glow.intensity) * damp(4, dt);
    },
  };
}

const JOB_COLORS = ["#c4531a", "#24435a", "#a8700f", "#6f4a7a", "#3f6b4a", "#7a2e2e"];

export function buildExperience(world, jobs, app) {
  const root = new THREE.Group();
  const cols = 2;
  const rows = Math.ceil(jobs.length / cols);
  const W = 2.15, H = 1.8;
  const left = 4.7, top = 5.0;
  const gapX = 2.55;
  const gapY = Math.min(2.25, 4.5 / rows);
  const scale = Math.min(1, gapY / 2.25);

  const frames = jobs.map((job, i) => {
    const material = new THREE.MeshStandardMaterial({ map: jobTexture(job, JOB_COLORS[i % JOB_COLORS.length]), roughness: 0.8 });
    const f = hangingFrame(world, W * scale, H * scale, material, {
      label: `${job.company.split(" · ")[0]} · ${job.role}`, frame: "#2b2622", matBorder: 0.1,
      onClick: () => app.open("experience", { job: i }),
    });
    f.pivot.position.set(left + (i % cols) * gapX, top - Math.floor(i / cols) * gapY, WALL);
    root.add(f.pivot);
    return f;
  });

  return {
    id: "experience",
    group: root,
    anchor: new THREE.Vector3(left + gapX / 2, top + 0.12, WALL + 0.3),
    labelAbove: true,
    view: { target: [left + gapX / 2, 3.05, WALL], distance: 11.5, azimuth: -0.1, polar: 1.42 },
    select(i) { frames.forEach((f, k) => f.setHighlight(k === i)); },
    setFocused(on) { if (!on) this.select(-1); },
    update(dt) { frames.forEach((f) => f.update(dt)); },
  };
}
