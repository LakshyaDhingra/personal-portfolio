// Every printed surface in the scene (labels, sleeves, posters, signs) is drawn on a canvas,
// so all text comes from data.js and stays in the site's two fonts.
import * as THREE from "three";

export const SERIF = '"Times New Roman", Times, serif';
export const SANS = "Arial, Helvetica, sans-serif";

/** Make a canvas texture. `draw(ctx, w, h)` paints it; `tex.redraw(draw)` repaints it later. */
export function canvasTexture(w, h, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.redraw = (fn) => {
    ctx.clearRect(0, 0, w, h);
    fn(ctx, w, h);
    tex.needsUpdate = true;
  };
  tex.redraw(draw);
  return tex;
}

/** Fit text into maxWidth by shrinking the font size. Returns the size used. */
export function fitText(ctx, text, maxWidth, size, family, weight = "bold") {
  let s = size;
  do {
    ctx.font = `${weight} ${s}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    s -= 2;
  } while (s > 10);
  return s;
}

/** Word-wrap text. Returns the y after the last line. */
export function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = String(text).split(/\s+/);
  let line = "";
  let lines = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      if (lines === maxLines - 1) { ctx.fillText(`${line}…`, x, y); return y + lineHeight; }
      ctx.fillText(line, x, y);
      line = words[i];
      y += lineHeight;
      lines++;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
  return y + lineHeight;
}

/** Relative luminance, used to pick black or white text on a colour. */
export function isDark(hex) {
  const n = parseInt(String(hex).replace("#", "").slice(0, 6), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 140;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/* ---------- Vinyl record face (top cap of a cylinder) ---------- */
export function vinylTexture({ title, subtitle = "", label = "#c4531a" }) {
  return canvasTexture(1024, 1024, (ctx, w) => drawVinyl(ctx, w, { title, subtitle, label }));
}

export function drawVinyl(ctx, w, { title, subtitle, label }) {
  const c = w / 2;
  ctx.fillStyle = "#131111";
  ctx.fillRect(0, 0, w, w);
  // grooves
  for (let r = c * 0.36; r < c * 0.98; r += 2.2) {
    ctx.strokeStyle = `rgba(255,255,255,${0.025 + Math.random() * 0.035})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // track gaps
  [0.52, 0.66, 0.8].forEach((k) => {
    ctx.strokeStyle = "rgba(0,0,0,.8)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(c, c, c * k, 0, Math.PI * 2);
    ctx.stroke();
  });
  // soft sheen wedges
  const sheen = ctx.createConicGradient(0.6, c, c);
  sheen.addColorStop(0, "rgba(255,255,255,0)");
  sheen.addColorStop(0.08, "rgba(255,255,255,.07)");
  sheen.addColorStop(0.16, "rgba(255,255,255,0)");
  sheen.addColorStop(0.5, "rgba(255,255,255,0)");
  sheen.addColorStop(0.58, "rgba(255,255,255,.07)");
  sheen.addColorStop(0.66, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.98, 0, Math.PI * 2);
  ctx.fill();
  // centre label
  ctx.fillStyle = label;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.33, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.18)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.3, 0, Math.PI * 2);
  ctx.stroke();
  const ink = isDark(label) ? "#fffaf1" : "#1f1a15";
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  fitText(ctx, title, c * 0.5, 52, SERIF);
  ctx.fillText(title, c, c - c * 0.12);
  if (subtitle) {
    fitText(ctx, subtitle, c * 0.5, 24, SANS, "normal");
    ctx.fillText(subtitle, c, c + c * 0.14);
  }
  ctx.fillStyle = "#e9e2d6";
  ctx.beginPath();
  ctx.arc(c, c, 9, 0, Math.PI * 2);
  ctx.fill();
}

/* ---------- Album sleeve artwork (projects) ---------- */
export function sleeveTexture(p) {
  return canvasTexture(1024, 1024, (ctx, s) => {
    const { c1, c2 } = p;
    ctx.fillStyle = c1;
    ctx.fillRect(0, 0, s, s);
    ctx.save();
    drawPattern(ctx, s, p.pattern, c1, c2);
    ctx.restore();
    // title block
    const ink = isDark(c1) ? "#fffaf1" : "#1f1a15";
    const grad = ctx.createLinearGradient(0, s * 0.62, 0, s);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, isDark(c1) ? "rgba(0,0,0,.45)" : "rgba(255,250,240,.55)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, s * 0.62, s, s * 0.38);
    ctx.fillStyle = ink;
    ctx.textBaseline = "alphabetic";
    ctx.font = `bold 30px ${SANS}`;
    ctx.fillText(`${p.event} · ${p.year}`.toUpperCase(), 64, s - 170);
    fitText(ctx, p.title, s - 128, 128, SERIF);
    ctx.fillText(p.title, 60, s - 70);
    if (p.sticker) {
      ctx.save();
      ctx.translate(s - 150, 150);
      ctx.rotate(0.2);
      ctx.fillStyle = "#fff3c4";
      ctx.beginPath();
      ctx.arc(0, 0, 96, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1f1a15";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      fitText(ctx, p.sticker, 150, 40, SANS);
      ctx.fillText(p.sticker, 0, 0);
      ctx.restore();
    }
    // edge wear
    ctx.strokeStyle = "rgba(0,0,0,.12)";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, s - 10, s - 10);
  });
}

function drawPattern(ctx, s, pattern, c1, c2) {
  ctx.fillStyle = c2;
  ctx.strokeStyle = c2;
  switch (pattern) {
    case "sun": {
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 14;
      for (let i = 0; i < 18; i++) {
        const a = Math.PI + (i / 17) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(s / 2, s * 0.62);
        ctx.lineTo(s / 2 + Math.cos(a) * s, s * 0.62 + Math.sin(a) * s);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(s / 2, s * 0.62, s * 0.26, Math.PI, 0);
      ctx.fill();
      break;
    }
    case "stripes":
      ctx.translate(s / 2, s / 2);
      ctx.rotate(-Math.PI / 4);
      for (let x = -s; x < s; x += 90) ctx.fillRect(x, -s, 45, s * 2);
      break;
    case "circles":
      ctx.lineWidth = 22;
      for (let r = 60; r < s * 0.7; r += 70) {
        ctx.beginPath();
        ctx.arc(s * 0.62, s * 0.38, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    case "grid":
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 3;
      for (let i = 0; i <= s; i += 64) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(s, i); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.72);
      for (let x = 0; x <= s; x += 64) ctx.lineTo(x, s * 0.72 - Math.abs(Math.sin(x * 0.011)) * s * 0.4);
      ctx.stroke();
      break;
    case "waves":
      ctx.lineWidth = 18;
      for (let y = 80; y < s * 0.7; y += 70) {
        ctx.beginPath();
        for (let x = 0; x <= s; x += 16) ctx.lineTo(x, y + Math.sin(x / 70 + y) * 22);
        ctx.stroke();
      }
      break;
    default: // split
      ctx.beginPath();
      ctx.moveTo(s, 0);
      ctx.lineTo(s, s);
      ctx.lineTo(0, s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(s * 0.5, s * 0.42, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
  }
}

/* ---------- Cassette front label (skills) ---------- */
export function cassetteTexture({ title, items, color }) {
  return canvasTexture(1024, 660, (ctx, w, h) => {
    ctx.fillStyle = "#fbf6ec";
    roundRect(ctx, 0, 0, w, h, 40);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, 170);
    ctx.fillStyle = isDark(color) ? "#fffaf1" : "#1f1a15";
    ctx.textBaseline = "middle";
    fitText(ctx, title, w - 300, 84, SERIF);
    ctx.fillText(title, 60, 88);
    ctx.font = `bold 36px ${SANS}`;
    ctx.textAlign = "right";
    ctx.fillText(`${items.length} skills`, w - 60, 88);
    ctx.textAlign = "left";
    // ruled lines
    ctx.strokeStyle = "rgba(31,26,21,.14)";
    ctx.lineWidth = 3;
    for (let y = 220; y < h - 40; y += 60) {
      ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(w - 60, y); ctx.stroke();
    }
    // the reel window
    ctx.fillStyle = "#2a2520";
    roundRect(ctx, 210, 260, w - 420, 200, 100);
    ctx.fill();
    ctx.fillStyle = "#4a3f35";
    roundRect(ctx, 380, 290, w - 760, 140, 20);
    ctx.fill();
    ctx.fillStyle = "#1f1a15";
    ctx.font = `30px ${SANS}`;
    ctx.fillText(items.slice(0, 4).join(" · "), 60, h - 70);
  });
}

/* ---------- Framed poster for a job (experience) ---------- */
export function jobTexture(job, color) {
  return canvasTexture(1024, 860, (ctx, w, h) => {
    ctx.fillStyle = "#fffaf1";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, 300);
    const ink = isDark(color) ? "#fffaf1" : "#1f1a15";
    ctx.fillStyle = ink;
    ctx.font = `bold 34px ${SANS}`;
    ctx.fillText(job.kind.toUpperCase(), 70, 90);
    if (/now|present/i.test(job.time)) {
      ctx.textAlign = "right";
      ctx.fillText("CURRENT", w - 70, 90);
      ctx.textAlign = "left";
    }
    const company = job.company.split(" · ")[0];
    fitText(ctx, company, w - 140, 120, SERIF);
    ctx.fillText(company, 66, 230);
    ctx.fillStyle = "#1f1a15";
    ctx.font = `bold 46px ${SANS}`;
    let y = wrapText(ctx, job.role, 70, 400, w - 140, 58, 2);
    ctx.fillStyle = "#625a50";
    ctx.font = `38px ${SANS}`;
    ctx.fillText(job.time, 70, y + 20);
    ctx.fillStyle = color;
    ctx.fillRect(70, h - 120, 120, 10);
    ctx.fillStyle = "#625a50";
    ctx.font = `32px ${SANS}`;
    ctx.fillText(job.tags.slice(0, 3).join(" · "), 70, h - 60);
  });
}

/* ---------- Photo placeholder ---------- */
export function photoPlaceholder(profile) {
  return canvasTexture(700, 900, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#efe2cc");
    g.addColorStop(1, "#dcc3a0");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // head-and-shoulders silhouette
    ctx.fillStyle = "rgba(124,79,49,.22)";
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.4, w * 0.19, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.92, w * 0.36, h * 0.28, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#7c4f31";
    ctx.textAlign = "center";
    ctx.font = `bold 120px ${SERIF}`;
    ctx.fillText(`${profile.firstName[0]}${profile.lastName[0]}`, w / 2, h * 0.45);
  });
}

/* ---------- Shop sign with the name ---------- */
export function signTexture(profile) {
  return canvasTexture(2048, 362, (ctx, w, h) => {
    ctx.fillStyle = "#1f1a15";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#a8700f";
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.fillStyle = "#f6efe4";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `bold 150px ${SERIF}`;
    ctx.letterSpacing = "14px";
    ctx.fillText(profile.name.toUpperCase(), w / 2, h * 0.44);
    ctx.letterSpacing = "10px";
    ctx.fillStyle = "#e0b46a";
    ctx.font = `bold 40px ${SANS}`;
    ctx.fillText(`${profile.role.toUpperCase()}  ·  ${profile.location.toUpperCase()}`, w / 2, h * 0.8);
  });
}

/** Glowing "open" sign for availability. */
export function openSignTexture(profile) {
  return canvasTexture(900, 520, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#2a201a";
    roundRect(ctx, 6, 6, w - 12, h - 12, 40);
    ctx.fill();
    ctx.shadowColor = "#ff8a3d";
    ctx.shadowBlur = 40;
    ctx.fillStyle = "#ffb070";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `bold 200px ${SERIF}`;
    ctx.fillText("OPEN", w / 2, h * 0.38);
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#ffe0bf";
    ctx.font = `bold 38px ${SANS}`;
    const words = profile.status.replace(/^Open to /i, "");
    wrapText(ctx, `to ${words}`, w / 2, h * 0.7, w - 100, 50, 2);
  });
}

/* ---------- LCD for the tape deck ---------- */
export function lcdTexture() {
  return canvasTexture(768, 160, (ctx, w, h) => drawLcd(ctx, w, h, "No tape"));
}
export function drawLcd(ctx, w, h, text) {
  ctx.fillStyle = "#231b13";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#ffb347";
  ctx.shadowColor = "#ff9a2e";
  ctx.shadowBlur = 14;
  ctx.textBaseline = "middle";
  fitText(ctx, text, w - 60, 58, SANS);
  ctx.fillText(text, 30, h / 2);
}

/** Small printed button cap: an icon or short text. */
export function capTexture(text, { bg = "#f3e9d8", fg = "#1f1a15", size = 120, w = 256, h = 256, font = SANS } = {}) {
  return canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    fitText(ctx, text, w - 30, size, font);
    ctx.fillText(text, w / 2, h / 2 + 4);
  });
}

/* ---------- CD print (education) ---------- */
export function cdTexture(e) {
  return canvasTexture(1024, 1024, (ctx, s) => {
    const c = s / 2;
    ctx.fillStyle = "#d9d6d0";
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = "#f7f2ea";
    ctx.beginPath();
    ctx.arc(c, c, c * 0.97, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8c1d40";
    ctx.beginPath();
    ctx.arc(c, c, c * 0.97, Math.PI * 1.05, Math.PI * 1.95);
    ctx.arc(c, c, c * 0.36, Math.PI * 1.95, Math.PI * 1.05, true);
    ctx.fill();
    ctx.fillStyle = "#ffc627";
    ctx.textAlign = "center";
    ctx.font = `bold 52px ${SERIF}`;
    ctx.fillText(e.where, c, c * 0.42);
    ctx.fillStyle = "#1f1a15";
    const [degree] = String(e.title).split(", ");
    fitText(ctx, degree, s * 0.6, 50, SERIF);
    ctx.fillText(degree, c, c * 1.5);
    ctx.font = `34px ${SANS}`;
    ctx.fillText(e.time, c, c * 1.64);
    // clear hub
    ctx.fillStyle = "#bdb8b0";
    ctx.beginPath();
    ctx.arc(c, c, c * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e9e5de";
    ctx.beginPath();
    ctx.arc(c, c, c * 0.12, 0, Math.PI * 2);
    ctx.fill();
  });
}

export function bookletTexture(e) {
  return canvasTexture(1024, 900, (ctx, w, h) => {
    ctx.fillStyle = "#8c1d40";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ffc627";
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.3, 190, 0, Math.PI * 2);
    ctx.fill();
    const year = (String(e.time).match(/\d{4}/) || [""])[0];
    ctx.fillStyle = "#fffaf1";
    ctx.font = `bold 34px ${SANS}`;
    ctx.fillText(year ? `CLASS OF ${year}` : e.time.toUpperCase(), 70, 110);
    ctx.font = `bold 92px ${SERIF}`;
    wrapText(ctx, e.where, 66, h - 260, w - 140, 96, 2);
    ctx.font = `38px ${SANS}`;
    ctx.fillText(String(e.title).split(", ")[0], 70, h - 70);
  });
}

/* ---------- Floor tiles ---------- */
export function floorTexture() {
  const tex = canvasTexture(512, 512, (ctx, s) => {
    const n = 4;
    const t = s / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        ctx.fillStyle = (x + y) % 2 ? "#e9dcc6" : "#f3eadb";
        ctx.fillRect(x * t, y * t, t, t);
      }
    }
    ctx.strokeStyle = "rgba(120,90,60,.08)";
    ctx.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      ctx.beginPath(); ctx.moveTo(i * t, 0); ctx.lineTo(i * t, s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * t); ctx.lineTo(s, i * t); ctx.stroke();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Speaker grille slats. */
export function grilleTexture() {
  return canvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = "#3a2a20";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#d9b98a";
    for (let x = 18; x < w; x += 34) ctx.fillRect(x, 14, 12, h - 28);
  });
}

/* ---------- Record spine (projects shelf) ---------- */
export function spineTexture({ title, year = "", c1, c2 }) {
  return canvasTexture(128, 1536, (ctx, w, h) => {
    ctx.fillStyle = c1;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = c2;
    ctx.fillRect(0, 0, w, 90);
    ctx.fillRect(0, h - 40, w, 40);
    ctx.save();
    ctx.translate(w / 2, h / 2 + 30);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = isDark(c1) ? "#fffaf1" : "#1f1a15";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    fitText(ctx, title, h - 420, 78, SERIF);
    ctx.fillText(title, -60, 0);
    ctx.font = `bold 40px ${SANS}`;
    ctx.fillText(year, h / 2 - 160, 0);
    ctx.restore();
  });
}

/** A plain spine for the filler records on the shelf. */
export function plainSpineTexture(color, stripe) {
  return canvasTexture(64, 512, (ctx, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = stripe;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, 60, w, 10);
    ctx.fillRect(14, 120, w - 28, h * 0.45);
  });
}

/* ---------- Floating tags (skills) ---------- */
/** Returns { tex, aspect } for a pill-shaped tag. Title tags are dark and larger. */
export function tagTexture(text, { title = false } = {}) {
  const h = title ? 150 : 112;
  const pad = 16; // room for the soft shadow
  const font = title ? `bold 92px ${SERIF}` : `bold 54px ${SANS}`;
  const probe = document.createElement("canvas").getContext("2d");
  probe.font = font;
  const w = Math.ceil(probe.measureText(text).width + (title ? 110 : 84)) + pad * 2;
  const H = h + pad * 2;
  const tex = canvasTexture(w, H, (ctx) => {
    ctx.shadowColor = "rgba(40,25,10,.35)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = title ? "#c4531a" : "#1f1a15";
    roundRect(ctx, pad, pad, w - pad * 2, h, h / 2);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#fffaf1";
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, w / 2, pad + h / 2 + 3);
  });
  return { tex, aspect: w / H };
}
