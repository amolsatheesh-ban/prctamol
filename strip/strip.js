// prctamol · work section, strip trial.
// A blister strip in real-time 3D: holographic foil (iridescent metal with a
// knurled diamond emboss and crinkles), clear star-shaped bubbles, red star
// tablets (placeholders for project logos), one bubble already popped.
// Drifts slowly when idle; tilts toward the pointer only while it is over the strip.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { P, initPanel } from './panel.js';

// <section id="stripStage" data-layout="horizontal"> lays the strip on its side: 4 across, 2 down
const HORIZONTAL = document.getElementById('stripStage')?.dataset.layout === 'horizontal';
const COLS = HORIZONTAL ? 4 : 2, ROWS = HORIZONTAL ? 2 : 4, CELL = 1.18, PAD = 0.32;
const W = COLS * CELL + PAD * 2, H = ROWS * CELL + PAD * 2;
const FOIL_D = 0.03;

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const stage = document.getElementById('stripStage') || document.body;
const halo = stage === document.body ? null : stage.querySelector('.halo');
const size = () => (stage === document.body ? [innerWidth, innerHeight] : [stage.clientWidth, stage.clientHeight]);
renderer.setSize(...size());
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.82;
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.append(renderer.domElement);

const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentRotation.set(-0.25, 0.6, 0);   // tip the studio's ceiling light back so tilting up does not flood the foil with glare
scene.environmentIntensity = 1.1;
const camera = new THREE.PerspectiveCamera(30, size()[0] / size()[1], 0.1, 100);
camera.position.set(0, 0, 13);

// coloured sweeping lights: they are what make the foil flash
const lights = [0x6af0ff, 0xff6ad5, 0xffe08a].map((c) => { const l = new THREE.PointLight(c, 0, 22, 1.4); scene.add(l); return l; });
scene.add(new THREE.AmbientLight(0xffffff, 0.15));

// ---------------------------------------------------------------- procedural foil maps
function noise2(seed) {
  const p = new Uint8Array(512);
  const r = mulberry(seed);
  const perm = [...Array(256).keys()].sort(() => r() - 0.5);
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const g = (h, x, y) => ((h & 1) ? x : -x) + ((h & 2) ? y : -y);
  const f = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
    x -= Math.floor(x); y -= Math.floor(y);
    const u = f(x), v = f(y), a = p[X] + Y, b = p[X + 1] + Y;
    const l = (t, m, n) => m + t * (n - m);
    return l(v, l(u, g(p[a], x, y), g(p[b], x - 1, y)), l(u, g(p[a + 1], x, y - 1), g(p[b + 1], x - 1, y - 1)));
  };
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function foilMaps() {
  const PX = 760, w = PX, h = Math.round(PX * H / W);
  const n1 = noise2(7), n3 = noise2(31), rnd = mulberry(5);
  // creases: random straight folds across the foil, each a sharp ridge or valley
  const folds = Array.from({ length: 16 }, () => {
    const a = rnd() * Math.PI, nx = Math.cos(a), ny = Math.sin(a);
    return { nx, ny, c: (rnd() - 0.5) * (W + H) * 0.5 + (nx * W / 2 + ny * H / 2) * 0, w: 0.03 + rnd() * 0.08, s: (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd()), len: 0.4 + rnd() * 1.4, cx: (rnd() - 0.5) * W, cy: (rnd() - 0.5) * H };
  });
  // short wrinkles: mostly around the bubble rims (the foil puckers where it was pressed), some loose
  const centres = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) centres.push([(c - (COLS - 1) / 2) * CELL, ((ROWS - 1) / 2 - r) * CELL]);
  const small = Array.from({ length: 70 }, () => {
    let cx, cy, a;
    if (rnd() < 0.75) {
      const [bx, by] = centres[Math.floor(rnd() * centres.length)], th = rnd() * Math.PI * 2, rr = 0.5 + rnd() * 0.16;
      cx = bx + Math.cos(th) * rr; cy = by + Math.sin(th) * rr; a = th + (rnd() - 0.5) * 0.9;   // roughly radial
    } else { cx = (rnd() - 0.5) * W; cy = (rnd() - 0.5) * H; a = rnd() * Math.PI; }
    const len = 0.1 + rnd() * 0.28;
    return { cx, cy, nx: -Math.sin(a), ny: Math.cos(a), w: 0.025 + rnd() * 0.045, s: (rnd() < 0.5 ? -1 : 1) * (0.3 + rnd() * 0.5), len, reach: len + 0.04 };
  });
  const height = new Float32Array(w * h), thick = new Uint8ClampedArray(w * h * 4);
  const k = (Math.PI * 2) / 9;   // knurl period in px
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w * W, v = y / h * H;
    // diamond knurl
    const kn = Math.abs(Math.sin((x + y) * k)) + Math.abs(Math.sin((x - y) * k));
    // crinkles: ridged noise, two scales
    let fold = 0;
    const px = u - W / 2, py = v - H / 2;
    for (const f of folds) {
      const d = (px - f.cx) * f.nx + (py - f.cy) * f.ny;                 // distance across the fold
      if (d > f.w || d < -f.w) continue;
      const along = Math.abs((px - f.cx) * -f.ny + (py - f.cy) * f.nx);  // distance along it
      if (along > f.len) continue;
      fold += f.s * (1 - Math.abs(d) / f.w) * (1 - along / f.len);
    }
    for (const f of small) {
      const dx = px - f.cx, dy = py - f.cy;
      if (dx > f.reach || dx < -f.reach || dy > f.reach || dy < -f.reach) continue;
      const d = dx * f.nx + dy * f.ny, along = Math.abs(dx * -f.ny + dy * f.nx);
      if (along > f.len || Math.abs(d) > f.w) continue;
      const e = 1 - along / f.len;
      fold += f.s * (1 - Math.abs(d) / f.w) * e * e * 1.4;   // soft pucker: tapers out at both ends
    }
    // perforation between the cells: dashed pressed lines
    let perf = 0;
    const inside = Math.abs(px) < W / 2 - PAD * 0.6 && Math.abs(py) < H / 2 - PAD * 0.6;
    let nearRow = 9, nearCol = 9;   // distance to the nearest line between cells
    for (let k = 1; k < ROWS; k++) nearRow = Math.min(nearRow, Math.abs(py - (k - ROWS / 2) * CELL));
    for (let k = 1; k < COLS; k++) nearCol = Math.min(nearCol, Math.abs(px - (k - COLS / 2) * CELL));
    if (inside) perf = Math.max(0, 1 - nearCol / 0.02, 1 - nearRow / 0.02);   // shallow pressed grooves between cells
    height[y * w + x] = kn * 0.14 + fold * 1.1 - perf * 0.5 + n1(u * 0.6 + 9, v * 0.6) * 0.9 + n1(u * 4 + 3, v * 4) * 0.12;
    // patchy rainbow: iridescence thickness lives in G
    const t = 0.5 + 0.5 * n3(u * 0.9, v * 0.9);
    const i = (y * w + x) * 4;
    thick[i] = thick[i + 1] = thick[i + 2] = t * 255; thick[i + 3] = 255;
  }
  const nrm = new Uint8ClampedArray(w * h * 4), S = 2.2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const hx = height[y * w + Math.min(w - 1, x + 1)] - height[y * w + Math.max(0, x - 1)];
    const hy = height[Math.min(h - 1, y + 1) * w + x] - height[Math.max(0, y - 1) * w + x];
    let nx = -hx * S, ny = hy * S, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * w + x) * 4;
    nrm[i] = (nx * 0.5 + 0.5) * 255; nrm[i + 1] = (ny * 0.5 + 0.5) * 255; nrm[i + 2] = (nz * 0.5 + 0.5) * 255; nrm[i + 3] = 255;
  }
  const tex = (data, srgb) => {
    const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
    t.flipY = true; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.repeat.set(1 / W, 1 / H); t.offset.set(0.5, 0.5);   // shape coords (-W/2..W/2) → 0..1
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
    return t;
  };
  const th = tex(thick);
  th.wrapS = th.wrapT = THREE.MirroredRepeatWrapping;   // the rainbow slides with the tilt; mirroring hides the seam
  return { normal: tex(nrm), thick: th };
}

// ---------------------------------------------------------------- shapes
// the strip outline: a rounded rect sampled finely, then pushed in and out a little
// so the cut edge is never perfect (small dents, a slightly wavy side)
function roughRect(w, h, r) {
  const base = roundRect(w, h, r).getSpacedPoints(420), n = noise2(77), rnd = mulberry(13);
  const dents = Array.from({ length: 5 }, () => ({ t: 0.04 + rnd() * 0.92, s: 0.008 + rnd() * 0.016, wd: 0.00002 + rnd() * 0.00006 }));
  const pts = base.map((p, i) => {
    const t = i / base.length, q = base[(i + 1) % base.length];
    const nx = q.y - p.y, ny = -(q.x - p.x), l = Math.hypot(nx, ny) || 1;   // outward normal
    let off = n(t * 18, 0.5) * 0.018 + n(t * 70, 3.1) * 0.005;
    for (const d of dents) off -= d.s * Math.exp(-(((t - d.t + 1.5) % 1 - 0.5) ** 2) / d.wd);
    return new THREE.Vector2(p.x + nx / l * off, p.y + ny / l * off);
  });
  return new THREE.Shape(pts);
}
function roundRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
// a classic five-point star with softly rounded corners, slanted like the reference
function star(rOut, rIn, tilt = -0.2, round = 0.06) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + tilt + (i * Math.PI) / 5, r = i % 2 ? rIn : rOut;
    pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  const s = new THREE.Shape();
  pts.forEach((p, i) => {
    const prev = pts[(i + 9) % 10], next = pts[(i + 1) % 10];
    const d1 = p.clone().sub(prev).normalize(), d2 = next.clone().sub(p).normalize();
    const k = i % 2 ? round * 0.6 : round;
    const a1 = p.clone().addScaledVector(d1, -k), a2 = p.clone().addScaledVector(d2, k);
    i ? s.lineTo(a1.x, a1.y) : s.moveTo(a1.x, a1.y);
    s.quadraticCurveTo(p.x, p.y, a2.x, a2.y);
  });
  return s;
}

// ---------------------------------------------------------------- the strip
const t0 = performance.now();
const maps = foilMaps();
const mapsMs = performance.now() - t0;
const foilMat = new THREE.MeshPhysicalMaterial({
  color: 0xd9dee5, metalness: 1, roughness: 0.26, envMapIntensity: 1.0,
  normalMap: maps.normal, normalScale: new THREE.Vector2(0.9, 0.9),
  iridescence: 1, iridescenceIOR: 2.1, iridescenceThicknessRange: [260, 1200], iridescenceThicknessMap: maps.thick,
  clearcoat: 0.6, clearcoatRoughness: 0.15,
});
const strip = new THREE.Group();
scene.add(strip);
const outline = roughRect(W, H, 0.2);
const foil = new THREE.Mesh(
  new THREE.ExtrudeGeometry(outline, { depth: FOIL_D, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }),
  foilMat,
);
strip.add(foil);

// The back: flat foil printed with _prctamol. (ink is matte and non-metal, the
// foil around it keeps the holographic shine). Seen from behind, so the print is mirrored in UV.
function backPrint() {
  const cw = 1024, ch = Math.round(cw * H / W);
  const make = (bg, ink) => {
    const c = Object.assign(document.createElement('canvas'), { width: cw, height: ch }), g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
    g.fillStyle = ink;
    // the name, big, running down the length of the strip
    const tall = H > W, long = tall ? ch : cw, short = tall ? cw : ch;
    g.save(); g.translate(cw / 2, ch / 2); if (tall) g.rotate(-Math.PI / 2);
    let size = 400; g.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
    size *= (long * 0.82) / g.measureText('_prctamol.').width; g.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('_prctamol.', 0, size * 0.04);
    // pharma small print along both long edges
    g.font = '26px Consolas, monospace'; g.globalAlpha = 0.75;
    const line = 'PRCTAMOL TABLETS IP 500 MG · BATCH GHM24 · EXP. NEVER · TAKE ONE · ';
    for (const yy of [-short * 0.4, -short * 0.34, short * 0.34, short * 0.4]) g.fillText(line.repeat(3), 0, yy);
    g.restore();
    const t = new THREE.CanvasTexture(c);
    t.repeat.set(-1 / W, 1 / H); t.offset.set(0.5, 0.5); t.anisotropy = 8;
    return t;
  };
  const color = make('#ffffff', '#050506'); color.colorSpace = THREE.SRGBColorSpace;
  const rm = make('rgb(255,41,255)', 'rgb(0,170,0)');   // R = rainbow + gloss, G = roughness, B = metalness: ink gets none
  return { color, rm };
}
const print = backPrint();
const backMat = foilMat.clone();
Object.assign(backMat, { map: print.color, roughnessMap: print.rm, metalnessMap: print.rm, iridescenceMap: print.rm, clearcoatMap: print.rm, roughness: 1, metalness: 1, side: THREE.BackSide });
const back = new THREE.Mesh(new THREE.ShapeGeometry(outline), backMat);
back.position.z = -0.012;   // just behind the foil's bevel
strip.add(back);

// clear plastic: a thin glossy shell (not a refracting transmission pass, which blurred the stickers inside)
const bubbleMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff, metalness: 0, roughness: 0.02, transparent: true, opacity: 0.16, depthWrite: false,
  clearcoat: 1, clearcoatRoughness: 0.03, iridescence: 0.35, iridescenceIOR: 1.3, specularIntensity: 1.4,
});
const pillMat = new THREE.MeshPhysicalMaterial({ color: 0xd60d16, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.2, sheen: 0.4, sheenColor: 0xff7a7a });
const bubbleGeo = new THREE.ExtrudeGeometry(new THREE.Shape().absarc(0, 0, 0.5, 0, Math.PI * 2),   // a round blister: each holds one project sticker
   { depth: 0.04, bevelEnabled: true, bevelThickness: 0.17, bevelSize: 0.075, bevelSegments: 12 });
// an extrusion bevels both ways; a blister dome only bulges out the front, so flatten its back onto the foil
function flatBack(geo) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0) p.setZ(i, 0);
  geo.computeVertexNormals();
  return geo;
}
flatBack(bubbleGeo);
// each blister holds that project's sticker (stuff/PROJECT STICS → work/stk/p<n>.png), a die-cut flat with a little gloss
const stkLoader = new THREE.TextureLoader();
const STK_BASE = document.getElementById('stripStage') ? 'stk/' : '../work/stk/';
function stickerMesh(n) {
  const mat = new THREE.MeshBasicMaterial({ alphaTest: 0.5, toneMapped: false,   // exactly the file's colours
  side: THREE.DoubleSide });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.96), mat);
  mat.visible = false;   // hidden until its picture is in (no white square while it loads)
  const img = new Image();
  img.onload = () => {   // crop to the artwork's own bounds (the exports carry empty margins), keep its shape
    const W = img.width, H = img.height, c0 = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true });
    c0.drawImage(img, 0, 0); const d = c0.getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 16) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const cw = x1 - x0 + 2, ch = y1 - y0 + 2, c = Object.assign(document.createElement('canvas'), { width: cw, height: ch });
    c.getContext('2d').drawImage(img, x0, y0, cw, ch, 0, 0, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; mat.map = t; mat.needsUpdate = true; mat.visible = true;
    const a = cw / ch; m.scale.set(a >= 1 ? 1 : a, a >= 1 ? 1 / a : 1, 1);
  };
  img.src = STK_BASE + `p${n}.png`;
  return m;
}

const slots = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  const x = (c - (COLS - 1) / 2) * CELL, y = ((ROWS - 1) / 2 - r) * CELL;
  const bubble = new THREE.Mesh(bubbleGeo, bubbleMat);
  bubble.position.set(x, y, FOIL_D + 0.008);
  strip.add(bubble);
  const empty = r === ROWS - 1 && c === COLS - 1;   // 7 projects, one popped
  let pill = null;
  if (empty) { bubble.scale.set(1, 1, 0.82); bubble.rotation.z = 0.06; }
  else {
    pill = stickerMesh(slots.filter((q) => q.pill).length + 1);
    pill.position.set(x, y, FOIL_D + 0.06);
    pill.rotation.z = (Math.random() - 0.5) * 0.12;
    strip.add(pill);
  }
  if (pill) { pill.userData = { tablet: true, z: pill.position.z, index: slots.filter((x) => x.pill).length }; bubble.userData = { tablet: true, pill }; }
  slots.push({ bubble, pill });
}

// ---------------------------------------------------------------- motion
const root = document.documentElement;
// Idle: a slow, small drift. Tilt: only while the pointer is over the strip,
// towards where it is on the strip, and it eases back out when it leaves.
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
let pointer = null;
const toNdc = (e) => { const b = renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); };
addEventListener('pointermove', (e) => { pointer = e; });
addEventListener('pointerleave', () => { pointer = null; });
// Click the strip anywhere but a tablet: it flips to the printed back, and back again.
// Click a tablet: it presses in (the project opens from here later).
const flip = { angle: 0, target: 0, vel: 0 };
let pressed = null;
addEventListener('click', (e) => {
  toNdc(e);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(strip, true)[0];
  if (!hit) return;
  const pill = hit.object.userData.tablet && (hit.object.userData.pill || hit.object);
  if (pill && !flip.target) {
    pressed = { pill, t: 0 };
    dispatchEvent(new CustomEvent('prct:select', { detail: pill.userData.index }));
    return;
  }
  flip.target = flip.target ? 0 : Math.PI;
});
addEventListener('prct:current', (e) => {
  const slot = slots.find((x) => x.pill && x.pill.userData.index === e.detail);
  if (slot && !flip.target) pressed = { pill: slot.pill, t: 0 };
});
const timer = new THREE.Timer();
renderer.setAnimationLoop((now) => {
  if (window.__prctAsleep) return;   // off screen inside the landing
  timer.update(now);
  const t = timer.getElapsed();
  tilt.tx = tilt.ty = 0;
  if (pointer) {
    toNdc(pointer);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(strip, true)[0];
    renderer.domElement.style.cursor = hit ? 'pointer' : '';
    if (hit) {
      const local = strip.worldToLocal(hit.point.clone());
      tilt.ty = THREE.MathUtils.clamp(local.x / (W / 2), -1, 1) * P.tiltLR;
      tilt.tx = THREE.MathUtils.clamp(-local.y / (H / 2), -1, 1) * P.tiltUD;   // keep up/down small: tilting up catches the glare
    }
  }
  tilt.x += (tilt.tx - tilt.x) * P.tiltEase; tilt.y += (tilt.ty - tilt.y) * P.tiltEase;
  flip.vel = (flip.vel + (flip.target - flip.angle) * 0.022) * 0.84;   // spring: a little overshoot, then settles
  flip.angle += flip.vel;
  strip.rotation.y = flip.angle + P.driftY * Math.sin(t * P.driftSpeed) + tilt.y;
  // the rainbow is a reflection: slide it across the foil as the strip turns
  const turnY = strip.rotation.y - flip.angle, turnX = strip.rotation.x + 0.06;
  maps.thick.offset.set(0.5 + turnY * P.holoShift, 0.5 - turnX * P.holoShift);
  if (pressed) {
    pressed.t += 0.06;
    const k = Math.sin(Math.min(1, pressed.t) * Math.PI);
    pressed.pill.position.z = pressed.pill.userData.z - k * 0.05;
    const bs = pressed.pill.userData.bs || (pressed.pill.userData.bs = pressed.pill.scale.clone()); pressed.pill.scale.copy(bs).multiplyScalar(1 - k * 0.06);
    if (pressed.t >= 1) { pressed.pill.position.z = pressed.pill.userData.z; pressed.pill.scale.copy(pressed.pill.userData.bs); pressed = null; }
  }
  strip.rotation.x = -0.06 + P.driftX * Math.cos(t * P.driftSpeed * 0.82) + tilt.x;
  strip.position.y = Math.sin(t * P.floatSpeed) * P.float;
  if (stage !== document.body) {
    // work page: size from TUNE, right edge pinned to the right margin so it grows to the left
    strip.scale.setScalar(P.stripScale);
    camera.position.z = (H * 1.3 / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));   // at size 1 the strip fills its box
    const [cw, ch] = size(), wpp = (2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / ch;   // world units per pixel at the strip
    strip.position.x = (cw / 2 - P.margin) * wpp - (W / 2) * P.stripScale;
    if (halo) halo.style.left = `${cw - P.margin - (W / 2) * P.stripScale / wpp}px`;   // the glow follows the strip
  }
  lights.forEach((l, i) => {
    const a = t * 0.35 + i * 2.1;
    l.position.set(Math.cos(a) * 6, Math.sin(a * 1.3) * 5, 6);
  });
  // dark needs less exposure: the foil flashes white against black
  renderer.toneMappingExposure += ((root.dataset.theme === 'dark' ? P.expDark : P.expLight) - renderer.toneMappingExposure) * 0.08;
  renderer.render(scene, camera);
});

addEventListener('resize', () => {
  const [w, h] = size();
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});

// ---------------------------------------------------------------- theme
root.dataset.theme = localStorage.getItem('prct.theme') || 'dark';
addEventListener('storage', (e) => { if (e.key === 'prct.theme') root.dataset.theme = e.newValue || 'dark'; });   // one theme for the whole site
document.getElementById('theme').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('prct.theme', root.dataset.theme);
  if (window.parent !== window) window.parent.postMessage({ prct: 'theme', t: root.dataset.theme }, '*');   // the hero follows
};
addEventListener('message', (e) => { if (e.data?.prct === 'theme') root.dataset.theme = e.data.t; });
// ---------------------------------------------------------------- tune panel
(() => {
  foilMat.iridescence = P.holo; foilMat.iridescenceIOR = P.holoIOR;
  foilMat.iridescenceThicknessRange = [P.holoMin, Math.max(P.holoMin + 10, P.holoMax)];
  foilMat.roughness = P.foilRough; foilMat.envMapIntensity = P.foilReflect;
  Object.assign(backMat, { iridescence: P.holo, iridescenceIOR: P.holoIOR, iridescenceThicknessRange: foilMat.iridescenceThicknessRange, envMapIntensity: P.foilReflect });
  scene.environmentIntensity = P.env; scene.environmentRotation.set(P.envRotX, P.envRotY, 0);
  lights.forEach((l) => (l.intensity = P.sweep));
  root.style.setProperty('--glow', P.glow);
})();   // run once with the final values; the TUNE panel is gone
window.__strip = { strip, tilt, renderer, mapsMs, P, flip };   // for screenshots
