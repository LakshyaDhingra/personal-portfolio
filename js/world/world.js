// The 3D record shop. Owns the renderer, lights, camera rig, picking (hover + click),
// the intro, and builds every station.
import * as THREE from "three";
import { RoomEnvironment } from "../vendor/RoomEnvironment.js";
import { buildRoom } from "./room.js";
import { buildTurntable } from "./stations/turntable.js";
import { buildShelf } from "./stations/shelf.js";
import { buildAbout, buildExperience } from "./stations/wall.js";
import { buildDeck } from "./stations/deck.js";
import { buildCd } from "./stations/cd.js";
import { buildJukebox } from "./stations/jukebox.js";
import { updateTweens, tween, ease, damp, Spring } from "./motion.js";
import { prefersReducedMotion } from "../utils.js";

const OVERVIEW = { target: [0, 1.5, -0.6], distance: 25, azimuth: 0, polar: 1.0 };

export function createWorld({ canvas, tipEl, data, photoUrl, channels, app }) {
  /* ---------- renderer & scene ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  // start at up to 1.5x; frame timing below lowers it on slower machines
  let pixelRatio = Math.min(devicePixelRatio, 1.5);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 120);

  // warm daylight from the front-right, with a cool sky fill
  scene.add(new THREE.HemisphereLight("#fff7ec", "#c9a982", 1.25));
  const sun = new THREE.DirectionalLight("#fff0da", 2.6);
  sun.position.set(8, 15, 10);
  sun.target.position.set(0, 0, -1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 11, bottom: -11, near: 2, far: 45 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  const { dust } = buildRoom(scene);

  /* ---------- picking ---------- */
  const hits = [];
  /** Make every mesh under `obj` respond to hover/click with `handler`. Later calls win unless keep. */
  function interactive(obj, handler, { keep = false } = {}) {
    obj.traverse((m) => {
      if (!m.isMesh) return;
      if (keep && m.userData.h) return;
      m.userData.h = handler;
      if (!m.userData.reg) { m.userData.reg = true; hits.push(m); }
    });
  }
  const world = { interactive };

  /* ---------- stations ---------- */
  const turntable = buildTurntable(world, data.profile);
  const st = {
    turntable,
    projects: buildShelf(world, data.projects, turntable, app),
    about: buildAbout(world, data.profile, photoUrl, app),
    experience: buildExperience(world, data.jobs, app),
    skills: buildDeck(world, data.skills, app),
    education: buildCd(world, data.education, app),
    contact: buildJukebox(world, data.profile, channels, app),
  };
  const list = Object.values(st);
  list.forEach((s) => scene.add(s.group));

  /* ---------- camera rig ---------- */
  const cur = { target: new THREE.Vector3(...OVERVIEW.target), distance: OVERVIEW.distance * 1.5, azimuth: -0.5, polar: 0.75 };
  let focused = null;
  let started = false;
  const goalView = () => (started && focused ? st[focused].view : OVERVIEW);
  const inset = { right: 0, bottom: 0, top: 0 };
  const shift = { x: 0, y: 0 };
  const drag = { az: new Spring(0, { stiffness: 20, damping: 9 }), polar: new Spring(0, { stiffness: 20, damping: 9 }) };
  let zoom = 1;
  const pointer = { x: 0, y: 0, nx: 0, ny: 0, inside: false, moved: false };

  /**
   * Distance that keeps a view's subject in the part of the screen the panel leaves free.
   * Each view's distance is tuned for a free area about `need` times wider than tall.
   */
  function fitDistance(view) {
    const H = innerHeight;
    const freeW = Math.max(1, innerWidth - inset.right);
    const freeH = Math.max(1, H - inset.bottom - inset.top);
    const overview = view === OVERVIEW;
    const need = overview ? 1.75 : 1.35;
    const k = Math.max(1, (need * H) / freeW, H / freeH);
    // on narrow screens the overview frames the middle of the room; dragging pans to the sides
    return view.distance * Math.min(overview ? 2.1 : 3.2, k) * (overview ? zoom : 1);
  }

  const camPrev = new THREE.Vector3();
  let cameraMoving = false;

  function updateCamera(dt) {
    const goal = goalView();
    const k = damp(focused ? 2.6 : 2.2, dt);
    cur.target.lerp(new THREE.Vector3(...goal.target), k);
    cur.distance += (fitDistance(goal) - cur.distance) * k;
    cur.azimuth += (goal.azimuth - cur.azimuth) * k;
    const portrait = innerWidth < innerHeight && goal === OVERVIEW ? -0.18 : 0;
    cur.polar += (goal.polar + portrait - cur.polar) * k;
    const par = prefersReducedMotion() || !pointer.inside ? 0 : 1;
    const az = cur.azimuth + drag.az.update(dt) + pointer.nx * 0.035 * par;
    const po = THREE.MathUtils.clamp(cur.polar + drag.polar.update(dt) - pointer.ny * 0.02 * par, 0.35, 1.52);
    camera.position.set(
      cur.target.x + cur.distance * Math.sin(po) * Math.sin(az),
      cur.target.y + cur.distance * Math.cos(po),
      cur.target.z + cur.distance * Math.sin(po) * Math.cos(az),
    );
    camera.lookAt(cur.target);
    cameraMoving = camPrev.distanceToSquared(camera.position) > 1e-5;
    camPrev.copy(camera.position);
    // keep the scene centred in the area not covered by the panel
    shift.x += (inset.right / 2 - shift.x) * k;
    shift.y += ((inset.bottom - inset.top) / 2 - shift.y) * k;
    if (Math.abs(shift.x) + Math.abs(shift.y) > 0.5) camera.setViewOffset(innerWidth, innerHeight, shift.x, shift.y, innerWidth, innerHeight);
    else camera.clearViewOffset();
  }

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize);
  resize();

  /* ---------- pointer ---------- */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hovered = null;
  let down = null;

  function pick() {
    ndc.set((pointer.x / innerWidth) * 2 - 1, -(pointer.y / innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(hits, false).find((h) => h.object.visible && h.object.userData.h);
    return hit ? hit.object.userData.h : null;
  }

  function setHover(h) {
    if (h === hovered) return;
    hovered?.onLeave?.();
    hovered = h;
    hovered?.onEnter?.();
    canvas.style.cursor = h ? "pointer" : down?.dragging ? "grabbing" : "grab";
  }

  function updateTip() {
    if (!hovered || down?.dragging) { tipEl.classList.remove("on"); return; }
    const text = typeof hovered.label === "function" ? hovered.label() : hovered.label;
    if (tipEl.textContent !== text) tipEl.textContent = text;
    tipEl.style.transform = `translate(${pointer.x + 16}px, ${pointer.y + 18}px)`;
    tipEl.classList.add("on");
  }

  canvas.addEventListener("pointermove", (e) => {
    pointer.x = e.clientX; pointer.y = e.clientY;
    pointer.nx = (e.clientX / innerWidth) * 2 - 1;
    pointer.ny = (e.clientY / innerHeight) * 2 - 1;
    pointer.inside = true;
    pointer.moved = true;
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.dragging && Math.hypot(dx, dy) > 6) { down.dragging = true; setHover(null); canvas.style.cursor = "grabbing"; }
      if (down.dragging) {
        const lim = focused ? 0.35 : 0.75;
        drag.az.target = THREE.MathUtils.clamp(down.az - dx * 0.0045, -lim, lim);
        drag.polar.target = THREE.MathUtils.clamp(down.polar - dy * 0.003, -0.35, focused ? 0.15 : 0.35);
      }
    }
  });
  canvas.addEventListener("pointerleave", () => { pointer.inside = false; setHover(null); tipEl.classList.remove("on"); });
  // move the tooltip with the pointer directly, without waiting for a pick
  canvas.addEventListener("pointermove", () => { if (hovered) tipEl.style.transform = `translate(${pointer.x + 16}px, ${pointer.y + 18}px)`; });
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointer.x = e.clientX; pointer.y = e.clientY;
    down = { x: e.clientX, y: e.clientY, az: drag.az.target, polar: drag.polar.target, dragging: false, h: pick() };
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!down) return;
    const wasDrag = down.dragging;
    const h = down.h;
    down = null;
    canvas.style.cursor = hovered ? "pointer" : "grab";
    if (wasDrag) return;
    pointer.x = e.clientX; pointer.y = e.clientY;
    const now = pick();
    if (now && now === h) now.onClick?.();
    // touch has no hover: show the tooltip briefly on tap
    if (e.pointerType !== "mouse") setHover(null);
  });
  canvas.addEventListener("wheel", (e) => {
    if (focused) return;
    zoom = THREE.MathUtils.clamp(zoom * (1 + e.deltaY * 0.0012), 0.62, 1.2);
  }, { passive: true });

  /* ---------- intro: everything drops in with a bounce ---------- */
  // compile every shader now (behind the loader) so nothing stutters when it first appears
  resize();
  renderer.compile(scene, camera);
  renderer.render(scene, camera);
  const pieces = list.map((s) => ({ g: s.group, y: s.group.position.y }));
  pieces.forEach((p) => { p.g.position.y = p.y + 8; p.g.visible = false; });

  function start() {
    if (started) return;
    started = true;
    const order = ["about", "turntable", "projects", "experience", "skills", "education", "contact"];
    order.forEach((id, i) => {
      const p = pieces[list.indexOf(st[id])];
      p.g.visible = true;
      tween(0.9, (e) => (p.g.position.y = p.y + (1 - e) * 8), { easing: ease.outBack, delay: 0.15 + i * 0.11 });
    });
  }

  function focus(id) {
    if (focused === id) return;
    if (focused) st[focused].setFocused?.(false);
    focused = id;
    if (id) st[id].setFocused?.(true);
    drag.az.target = 0;
    drag.polar.target = 0;
  }

  /* ---------- loop ---------- */
  const frameHooks = new Set();
  const clock = new THREE.Clock();
  const v = new THREE.Vector3();
  let time = 0;
  let pickTick = 0;
  function frame() {
    const dt = Math.min(0.05, clock.getDelta());
    time += dt;
    updateTweens(dt);
    list.forEach((s) => s.update?.(dt, time));
    dust.update(dt, time);
    updateCamera(dt);
    // pick only when the pointer moved, or now and then while the camera glides under it
    if (pointer.inside && !down?.dragging && (pointer.moved || (cameraMoving && ++pickTick % 6 === 0))) {
      pointer.moved = false;
      setHover(pick());
      updateTip();
    }
    renderer.render(scene, camera);
    frameHooks.forEach((fn) => fn());
    adaptQuality(dt);
  }

  // drop the pixel ratio if frames are consistently slow
  let slowTime = 0, sampleTime = 0;
  function adaptQuality(dt) {
    sampleTime += dt;
    if (dt > 1 / 45) slowTime += dt;
    if (sampleTime < 2) return;
    if (slowTime / sampleTime > 0.5 && pixelRatio > 1) {
      pixelRatio = Math.max(1, pixelRatio - 0.25);
      renderer.setPixelRatio(pixelRatio);
      resize();
    }
    slowTime = sampleTime = 0;
  }
  renderer.setAnimationLoop(frame);

  return {
    start,
    focus,
    stations: st,
    /** Run fn after every rendered frame. */
    onFrame(fn) { frameHooks.add(fn); },
    /** Project a world point to screen pixels. */
    toScreen(p) {
      v.copy(p).project(camera);
      return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, visible: v.z < 1 };
    },
    setInset(right, bottom, top = 0) { inset.right = right; inset.bottom = bottom; inset.top = top; },
  };
}
