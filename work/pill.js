// prctamol · work section, left: the jelly pill.
// A soft rounded block seen from the top right (ref: TwelveLabs "$100M" key visual).
// The project image sits sharp on the block's front face; its colours carry on
// backwards through the jelly, blurring and going pastel, with holographic bands
// flowing front to back and a glowing green rim. Images inside cycle as a slideshow.
// Scroll (or pick a tablet): the pill springs up and out, the next one bounces in from below.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { P } from '../strip/panel.js';
import { S, initScrollPanel, forwardScrollKey } from '../strip/scrollcfg.js';
import { createWheelGate } from '../strip/wheelgate.js?v=20261128203000';
import { PROJECTS } from './projects.js';
const EMBEDDED = window.parent !== window;   // inside the landing page: it does the scrolling

const stage = document.getElementById('pillStage');
const HALF = new THREE.Vector3(P.pW, P.pH, P.pD);   // half size, from TUNE: a long slab by default

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
stage.append(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 100);

const rgb = (h) => new THREE.Vector3(((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255);
const PALETTE = [0xffb7c9, 0xffd29a, 0xfff2a0, 0xb0dcff, 0xd2bdff].map(rgb);   // peach, butter, sky, lilac: the ref's pastels

const VERT = /* glsl */ `
  varying vec3 vP; varying vec3 vNo; varying vec3 vN; varying vec3 vV;
  void main() {
    vP = position; vNo = normal;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }`;
const FRAG = /* glsl */ `
  uniform sampler2D uA, uB;
  uniform float uAspA, uAspB, uMix, uT, uJelly, uFlow, uScale, uFrost, uRim, uFade, uSide, uMilk, uDefocus, uShow, uGray;
  uniform vec3 uHalf, p0, p1, p2, p3, p4, uRimCol;
  varying vec3 vP; varying vec3 vNo; varying vec3 vN; varying vec3 vV;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.02 + 7.3; a *= 0.5; } return v; }
  vec2 cover(vec2 uv, float a, float box) {
    if (a > box) uv.x = (uv.x - 0.5) * box / a + 0.5; else uv.y = (uv.y - 0.5) * a / box + 0.5;
    return uv;
  }
  vec3 pastel(float x) {   // walk the palette smoothly
    x = fract(x) * 5.0;
    vec3 c = mix(p0, p1, smoothstep(0.0, 1.0, x));
    c = mix(c, p2, smoothstep(1.0, 2.0, x)); c = mix(c, p3, smoothstep(2.0, 3.0, x));
    c = mix(c, p4, smoothstep(3.0, 4.0, x)); c = mix(c, p0, smoothstep(4.0, 5.0, x));
    return c;
  }

  void main() {
    vec3 N = normalize(vN), V = normalize(vV);
    float f = 1.0 - abs(dot(N, V));
    float d = clamp((uHalf.z - vP.z) / (2.0 * uHalf.z), 0.0, 1.0);   // 0 at the front face, 1 at the back
    float face = smoothstep(0.6, 0.97, vNo.z);                        // 1 on the flat front

    // the image, projected through the block from the front, blurring as it goes back
    float box = uHalf.x / uHalf.y;
    vec2 uv = vP.xy / (2.0 * uHalf.xy) + 0.5;
    float lod = d * uFrost + (1.0 - face) * 1.6 + uDefocus * 5.5;   // + out of focus for the pills either side   // the sides show the picture's own edges, smeared back and blurring with depth
    float n0 = fbm(uv * 3.0 + uT * 0.05);
    float edge = uMix * 1.7 - 0.35;
    float w = smoothstep(edge - 0.12, edge + 0.12, d * 0.85 + n0 * 0.3 + 0.08);   // slide change: starts on the front face, travels back
    vec3 img = mix(textureLod(uB, cover(uv, uAspB, box), lod).rgb, textureLod(uA, cover(uv, uAspA, box), lod).rgb, w);
    // only the selected pill carries its picture: it flows in from the front face to the back;
    // every other pill is just its project's jelly colours
    float eS = uShow * 1.7 - 0.35;
    float wS = 1.0 - smoothstep(eS - 0.12, eS + 0.12, d * 0.85 + n0 * 0.3 + 0.08);
    vec3 jbase = pastel(fbm(uv * 1.4 + vec2(uT * 0.04, 0.0)) * 1.5 + vP.x * 0.06);
    img = mix(jbase, img, wS);

    // further back the colour goes milky and pastel
    vec3 milk = mix(img, vec3(1.0), uMilk * d);

    // holographic bands that travel from the front to the back, non-stop
    float flow = fbm(vec2(vP.x * 0.7 + vP.y * 0.9, d * 2.6 - uT * uFlow) * uScale);
    vec3 holo = pastel(flow * 1.6 + d * 0.5 - uT * uFlow * 0.25);
    vec3 body = mix(holo, milk, uSide);   // side image: how much of the picture's smear shows
    vec3 col = mix(body, holo, uJelly * smoothstep(0.0, 1.0, d) * (0.35 + 0.65 * flow));   // bands thicken toward the back

    // the front face stays a clear picture
    col = mix(col, img, face * (1.0 - pow(f, 1.4)));
    col += (1.0 - abs(w * 2.0 - 1.0)) * holo * 0.6;   // the change glows as it moves back through the jelly

    // the green jelly rim
    col = mix(col, uRimCol, clamp(pow(f, 2.0) * uRim, 0.0, 1.0));
    col += uRimCol * pow(f, 4.0) * 0.6 * uRim;

    // soft studio highlight
    vec3 L = normalize(vec3(-0.3, 0.8, 0.5)), H = normalize(L + V);
    float sp = max(dot(N, H), 0.0);
    col += pow(sp, 60.0) * 0.35 + pow(sp, 6.0) * 0.05;

    // out of focus: the picture melts into the jelly and the silhouette goes soft
    col = mix(col, mix(holo, milk, 0.45), uDefocus * 0.55);

    col = mix(col, vec3(dot(col, vec3(0.299, 0.587, 0.114))) * 0.8, uGray);   // the pills not in front go grey, so the selected one stands out (his call)
    gl_FragColor = vec4(col, 1.0);   // always fully opaque: no fades anywhere
  }`;

let roundness = -1;
let shapeKey = '';
function makeGeo() { roundness = P.pRound; HALF.set(P.pW, P.pH, P.pD); shapeKey = [P.pW, P.pH, P.pD].join(); return new RoundedBoxGeometry(HALF.x * 2, HALF.y * 2, HALF.z * 2, 10, Math.min(P.pRound, HALF.y * 0.98)); }
let geo = makeGeo();

function makePill(project) {
  const u = {
    uA: { value: null }, uB: { value: null }, uAspA: { value: 1 }, uAspB: { value: 1 }, uMix: { value: 0 }, uT: { value: 0 },
    uJelly: { value: 0 }, uFlow: { value: 0 }, uScale: { value: 1 }, uFrost: { value: 0 }, uRim: { value: 0 }, uFade: { value: 1 },
    uSide: { value: 1 }, uMilk: { value: 0 }, uDefocus: { value: 0 }, uShow: { value: 0 }, uGray: { value: 1 },
    uHalf: { value: HALF }, uRimCol: { value: rgb(0x8dff5a) },
    p0: { value: PALETTE[0] }, p1: { value: PALETTE[1] }, p2: { value: PALETTE[2] }, p3: { value: PALETTE[3] }, p4: { value: PALETTE[4] },
  };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, toneMapped: false }));
  mesh.userData.project = project;
  const holder = new THREE.Group();   // holder sits on the wheel; mesh sways and tilts
  holder.add(mesh); wheelG.add(holder);
  mesh.userData.pill = null;
  return { mesh, holder, u, project, k: 0, clock: 0, busy: false };
}
// The queue: every project is a pill, lined up on a diagonal. The current one is at the
// front; the ones after it step back along the line (up and to the right by default), the
// ones before it step forward and fade out. Angle, depth and spacing are all TUNE knobs.
const wheelG = new THREE.Group();
scene.add(wheelG);
// three laps of the projects: the row is endless and the wrap-around always happens off screen
// one round of the projects, no repeats: past the last one the page moves on to the next section
const N = PROJECTS.length;
// the projects, plus empty pills (no project, no picture, just the jelly) running off both ends,
// so the row reads as endless while the projects themselves play once
const work = Array.from({ length: N }, (_, k) => Object.assign(makePill(k), { slot: k, show: 0 }));
const FILL = 6, empties = [];
for (let k = 1; k <= FILL; k++) for (const slot of [-k, N - 1 + k]) {
  const e = Object.assign(makePill(-1), { slot, show: 0, empty: true });
  e.u.uRimCol.value = rgb(0xdfe6ff);   // a neutral holo rim: belongs to no project
  empties.push(e);
}
const pills = [...work, ...empties];

// ---------------------------------------------------------------- project stickers, stuck on the pills
// Each project pill wears its blister sticker (work/stk/p<n>.png) as a decal that hugs the surface, so near an
// edge it wraps round the curve. Spot and angle are random per project (seeded: the same every visit), always on
// the front face so it reads from the front; it is there whether or not the pill is showing its pictures.
const stkTex = new Map();
function stickerTex(n) {
  if (!stkTex.has(n)) stkTex.set(n, new Promise((res) => {
    const img = new Image();
    img.onload = () => {   // crop to the artwork's bounds (the exports carry empty margins)
      const Wd = img.width, Ht = img.height, c0 = Object.assign(document.createElement('canvas'), { width: Wd, height: Ht }).getContext('2d', { willReadFrequently: true });
      c0.drawImage(img, 0, 0); const d = c0.getImageData(0, 0, Wd, Ht).data;
      let x0 = Wd, y0 = Ht, x1 = 0, y1 = 0;
      for (let y = 0; y < Ht; y += 2) for (let x = 0; x < Wd; x += 2) if (d[(y * Wd + x) * 4 + 3] > 16) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const cw = x1 - x0 + 2, ch = y1 - y0 + 2, c = Object.assign(document.createElement('canvas'), { width: cw, height: ch });
      c.getContext('2d').drawImage(img, x0, y0, cw, ch, 0, 0, cw, ch);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      res({ t, aspect: cw / ch });
    };
    img.onerror = () => res(null);
    img.src = `stk/p${n}.png`;
  }));
  return stkTex.get(n);
}
const seeded = (k) => { let s = (k + 1) * 48271 % 2147483647; return () => (s = s * 16807 % 2147483647) / 2147483647; };
async function placeSticker(p) {
  if (p.empty) return;
  const st = await stickerTex(p.project + 1);
  if (!st) return;
  if (p.decal) { p.mesh.remove(p.decal); p.decal.geometry.dispose(); p.decal.material.dispose(); }
  const r = seeded(p.project);
  // keep it off the picture and off the tight curves (a planar projection stretches there): sized to the flat
  // band of the face, pushed out to the left or right end, only a little of it running round the end
  const rr = Math.min(P.pRound, HALF.y * 0.98), flatX = HALF.x - rr, flatY = Math.max(0.12, HALF.y - rr);
  let h = HALF.y * (0.95 + r() * 0.15), w = h * st.aspect;
  if (w > flatX * 0.95) { w = flatX * 0.95; h = w / st.aspect; }
  r(); const side = 1, ang = (r() * 2 - 1) * 0.22;   // right end: the left end hides behind the pill in front
  const pos = new THREE.Vector3(side * (flatX - w * 0.42), (r() * 2 - 1) * Math.max(0, HALF.y - h / 2 - 0.06), HALF.z);
  const rot = new THREE.Euler(0, 0, ang);
  const shape = new THREE.Mesh(geo); shape.updateMatrixWorld();   // project onto the bare shape, so the decal lives in the pill's own space
  const g = new DecalGeometry(shape, pos, rot, new THREE.Vector3(w, h, HALF.z));
  const mat = new THREE.MeshBasicMaterial({ map: st.t, transparent: true, alphaTest: 0.35, depthWrite: false, toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  mat.userData.gray = { value: 1 };   // the sticker greys out with its pill
  mat.onBeforeCompile = (sh) => { sh.uniforms.uGray = mat.userData.gray;
    sh.fragmentShader = 'uniform float uGray;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114))) * 0.8, uGray);'); };
  p.decal = new THREE.Mesh(g, mat); p.decal.renderOrder = 2; p.mesh.add(p.decal);
}
work.forEach(placeSticker);
const mod = (a, m) => ((a % m) + m) % m;
const W = { current: 0, pos: 0, vel: 0 };   // pos springs toward current, exactly as the TUNE graph draws

let cur = work[0];

// ---------------------------------------------------------------- images
const loader = new THREE.TextureLoader(), cache = new Map();
function tex(url) {
  if (!cache.has(url)) cache.set(url, new Promise((res) => loader.load(url, (t) => {
    t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace;
    t.userData.aspect = t.image.width / t.image.height; res(t);
  }, undefined, () => res(null))));
  return cache.get(url);
}
async function setImage(pill, project, k, wipe) {
  const t = await tex(PROJECTS[project].images[k]);
  if (!t) return;
  const u = pill.u;
  if (!wipe || !u.uA.value) { u.uA.value = u.uB.value = t; u.uAspA.value = u.uAspB.value = t.userData.aspect; u.uMix.value = 0; return; }
  u.uB.value = t; u.uAspB.value = t.userData.aspect; pill.busy = true;
  const start = performance.now(), dur = 1400;
  await new Promise((res) => {
    const step = (now) => {
      const x = Math.min(1, (now - start) / dur);
      u.uMix.value = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      x < 1 ? requestAnimationFrame(step) : res();
    };
    requestAnimationFrame(step);
  });
  u.uA.value = t; u.uAspA.value = t.userData.aspect; u.uMix.value = 0; pill.busy = false;
}

// ---------------------------------------------------------------- colours per project
// The rim and the pastel bands come from the project's first image: its strongest hues,
// a saturated one for the rim, light pastel versions for the bands. projects.js can override with rim: 0xRRGGBB.
const hsl = (h, s, l) => {
  const k = (n) => (n + h * 12) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return new THREE.Vector3(f(0), f(8), f(4));
};
const colourCache = new Map();
async function coloursFor(project) {
  if (colourCache.has(project)) return colourCache.get(project);
  const t = await tex(PROJECTS[project].images[0]);
  const c = Object.assign(document.createElement('canvas'), { width: 48, height: 48 }), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(t.image, 0, 0, 48, 48);
  const d = g.getImageData(0, 0, 48, 48).data, buckets = new Array(18).fill(0);
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), v = mx, s = mx ? (mx - mn) / mx : 0;
    if (s < 0.25 || v < 0.2) continue;
    let h = mx === mn ? 0 : mx === r ? ((gg - b) / (mx - mn)) % 6 : mx === gg ? (b - r) / (mx - mn) + 2 : (r - gg) / (mx - mn) + 4;
    h = ((h * 60) + 360) % 360;
    buckets[Math.floor(h / 20)] += s * v;
  }
  const order = buckets.map((w, i) => [w, i]).sort((a, b) => b[0] - a[0]).filter(([w]) => w > 1).map(([, i]) => (i * 20 + 10) / 360);
  const hues = order.length ? order : [0.28, 0.9, 0.55];   // a grey image falls back to lime / pink / sky
  const h0 = hues[0], h1 = hues[1] ?? (h0 + 0.12) % 1, h2 = hues[2] ?? (h0 + 0.88) % 1;
  const own = PROJECTS[project].rim;
  const out = {
    rim: own != null ? new THREE.Vector3(((own >> 16) & 255) / 255, ((own >> 8) & 255) / 255, (own & 255) / 255) : hsl(h0, 0.9, 0.6),
    pal: [h0, h1, h2, (h0 + 0.07) % 1, (h1 + 0.93) % 1].map((h) => hsl(h, 0.75, 0.82)),
  };
  colourCache.set(project, out);
  return out;
}
async function paint(pill, project) {
  const c = await coloursFor(project);
  if (pill.project !== project) return;
  pill.u.uRimCol.value = c.rim;
  c.pal.forEach((v, i) => (pill.u['p' + i].value = v));
  if (pill === cur) {
    const hex = '#' + c.rim.toArray().map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
    document.documentElement.style.setProperty('--pillglow', hex);
  }
}

// ---------------------------------------------------------------- details under the pill
const $ = (id) => document.getElementById(id);
function details(i, dir) {
  const p = PROJECTS[i], card = $('meta');
  card.dataset.dir = dir < 0 ? 'down' : 'up';
  card.classList.add('swap'); void card.offsetWidth;   // jump the lines out of view, then let them slide back
  $('mTitle').textContent = p.line || p.title;   // his call: a one-liner in place of the title
  $('mYear').textContent = p.year;
  $('mKind').textContent = p.kind;
  $('mYear').closest('.ln').hidden = !p.year && !p.kind;   // nothing known yet: no empty line
  $('mAbout').textContent = '';   // his call: titles only, for every project (GHM included)
  $('mAboutLn').hidden = true;
  $('mTags').replaceChildren();
  $('mLink').href = p.url;
  card.classList.remove('swap');
}

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tilt = { x: 0, y: 0 };

// ---------------------------------------------------------------- switching projects
let started = false;
// The section after the work. Not built yet: until it exists the last project just stays put.
const NEXT_SECTION = null;
let leaving = false;
function leave(url) {
  if (EMBEDDED && url && url.includes('landing')) { window.parent.postMessage({ prct: 'up' }, '*'); return; }
  if (!url || leaving) return;
  leaving = true; document.documentElement.classList.add('leave');
  setTimeout(() => { location.href = url; }, 450);
}
// i counts forever in both directions: the row never runs out
function show(i) {
  i = Math.max(0, Math.min(N - 1, i));
  if (started && i === W.current) return;
  const dir = i >= W.current ? 1 : -1;
  started = true;
  W.current = i; cur = work[i]; cur.clock = 0;
  const project = mod(i, N);
  details(project, dir);
  dispatchEvent(new CustomEvent('prct:current', { detail: project }));
  if (EMBEDDED) window.parent.postMessage({ prct: 'proj', i: project, n: N }, '*');   // the nav fill follows
  PROJECTS[project].images.forEach(tex);
  paint(cur, project);
}
// a tablet on the strip: go to that project the short way round
addEventListener('prct:select', (e) => show(e.detail));
if (EMBEDDED) forwardScrollKey(); else initScrollPanel();   // Alt+8: the scroll tuning panel
// phone: a swipe is one wheel step (same rules: through the projects, then on to the page above / below)
if (matchMedia('(max-width: 760px), (pointer: coarse)').matches) {
  let ty = null, acc = 0;
  addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; acc = 0; }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (ty === null) return;
    const y = e.touches[0].clientY; acc += ty - y; ty = y;
    if (Math.abs(acc) > S.swipeNeed) { dispatchEvent(new WheelEvent('wheel', { deltaY: Math.sign(acc) * 400 })); acc = 0; ty = null; }
  }, { passive: true });
  addEventListener('touchend', () => { ty = null; }, { passive: true });
}
// click a pill on the wheel behind: it comes to the front
addEventListener('click', (e) => {
  if (e.target instanceof Element && e.target.closest('#stripStage, .card, .tune, .tune-btn, .theme, a')) return;
  const b = renderer.domElement.getBoundingClientRect();
  ndc.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(pills.filter((p) => p.holder.visible).map((p) => p.mesh))[0];
  if (!hit) return;
  const q = work.find((x) => x.mesh === hit.object || x.mesh === hit.object.parent);   // the sticker on a pill counts as the pill
  if (!q) return;   // empty pills do nothing
  if (q === cur) window.open(PROJECTS[q.project].url, '_blank', 'noopener');   // his call: the pill in front opens the project on Behance
  else show(q.slot);
});

// scroll: you can keep scrolling through every project and back. Scroll has to add up to
// "scroll needed" before a pill changes (the sensitivity), and while the new pill is still
// coming in the wheel is ignored, so a flick's momentum does not skip ahead. Stops at both ends.
let acc = 0, lastStep = 0, lastWheel = 0, lastAbs = 0, locked = false, gSteps = 0, tail = false;   // gSteps: moves made by the current gesture (never more than 2)
const IS_MAC = /Mac/.test(navigator.platform || navigator.userAgent);
// One gesture = one project, with no dead time (his calls, 28 Nov):
//  - a mouse-wheel notch is a gesture of its own, so every notch moves one project (at most one per 180 ms);
//  - a trackpad flick fires a long decaying tail of events: that tail is ignored, but a new swipe (the deltas
//    jump up again) or a short pause starts a new gesture straight away. Nothing ever waits for a fixed break.
addEventListener('wheel', (e) => {
  if (e.target instanceof Node && document.querySelector('.tune')?.contains(e.target)) return;
  const d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1), ad = Math.abs(d);
  const now = performance.now(), quiet = now - lastWheel; lastWheel = now;
  // a mouse notch arrives on its own (trackpad events come every ~16 ms). Windows reports a notch as 100 px; Chrome on
  // a Mac reports it as a few px, so there it is told apart from the trackpad by Chrome's legacy wheelDelta
  // (a Mac trackpad gives wheelDeltaY = -3 x deltaY exactly; a mouse does not)
  const macPad = e.wheelDeltaY !== undefined && e.wheelDeltaY !== 0 && Math.abs(e.wheelDeltaY) === Math.abs(e.deltaY) * 3;
  const notch = quiet > S.notchGap && (ad >= 50 || (IS_MAC && ad > 0 && !macPad));
  const newGesture = quiet > S.gesturePause || ad > lastAbs * S.swipeJump + 3 || (notch && now - lastStep > Math.max(S.minStep, 180));
  // once the pill has finished gliding in, the next scroll is accepted straight away (no waiting for a Mac trackpad's
  // long fading tail to end); the tail itself is not counted, only what comes after the glide (his call, 28 Nov)
  const settled = Math.abs(W.pos - W.current) < 0.06 && now - lastStep > 200;
  const rising = ad > lastAbs * 1.15 + 0.5;   // the scroll is speeding up again: a fresh push, not a fading tail
  lastAbs = ad;
  if (newGesture) { gSteps = 0; tail = false; }
  if (locked && !newGesture && !settled) return;
  if (locked) { locked = false; if (!newGesture) { acc = 0; tail = true; } }
  if (tail) { if (rising) { tail = false; gSteps = 0; } else return; }   // a fading tail never moves a pill on its own; a fresh push is a new gesture
  if (gSteps >= 2) return;   // one gesture never moves more than two projects
  if (now - lastStep < S.minStep) return;   // two steps never land in the same instant
  acc += d;
  if (notch) acc = Math.sign(d) * Math.max(Math.abs(acc), S.flickNeed);   // a mouse-wheel notch is always one whole project
  if (Math.abs(acc) < S.flickNeed) return;
  const dir = Math.sign(acc); acc = 0;
  const to = W.current + dir;
  if (to < 0 && EMBEDDED) { lastStep = now; locked = true; window.parent.postMessage({ prct: 'wheel', dy: -window.innerHeight * 0.35 }, '*'); return; }   // above the first project: the page scrolls up to the hero
  if (to < 0) { leave('../landing/index.html?hero'); return; }   // up from the first project: back to the hero
  if (to >= N && EMBEDDED) { lastStep = now; locked = true; window.parent.postMessage({ prct: 'wheel', dy: window.innerHeight * 0.35 }, '*'); return; }   // past the last project: the page scrolls on to the about card
  if (to >= N) { leave(NEXT_SECTION); return; }                  // down from the last: on to the next section
  lastStep = now; locked = true; gSteps++;
  show(to);
}, { passive: true });
addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'PageDown') W.current + 1 >= N ? leave(NEXT_SECTION) : show(W.current + 1);
  if (e.key === 'ArrowUp' || e.key === 'PageUp') W.current - 1 < 0 ? leave('../landing/index.html?hero') : show(W.current - 1);
});

// ---------------------------------------------------------------- view + motion
let pointer = null;
addEventListener('pointermove', (e) => { pointer = e; });
function fit() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
}
// The row: one straight line, rigid. rowAngle turns it on screen, rowBack sends it into depth.
// Pills sit one spacing apart, and the spacing never goes below what keeps two pills from
// touching (the pill's own extent along the line), so they can never pass through each other.
const anchor = new THREE.Vector3(), corner = new THREE.Vector3();
const camRight = new THREE.Vector3(), camUp = new THREE.Vector3(), camBack = new THREE.Vector3();
const step = new THREE.Vector3(), lat = new THREE.Vector3();   // one pill to the next
const relOf = (q) => q.slot - W.pos;
function pin() {
  const w = stage.clientWidth, h = stage.clientHeight;
  camera.updateMatrixWorld();
  camRight.setFromMatrixColumn(camera.matrixWorld, 0); camUp.setFromMatrixColumn(camera.matrixWorld, 1);
  camBack.setFromMatrixColumn(camera.matrixWorld, 2).negate();
  const a = THREE.MathUtils.degToRad(P.stackAngle);
  // Spacing is measured on screen (in the camera's plane) and can go well below a pill's width,
  // so neighbours overlap in the picture. Each pill then sits far enough back in depth that the two
  // boxes do not touch: the step has to leave a box twice the pill's size on at least one axis.
  lat.copy(camRight).multiplyScalar(Math.cos(a)).addScaledVector(camUp, Math.sin(a));
  const G = P.rowSpacing * P.pScale;
  let need = Infinity;
  for (const k of ['x', 'y', 'z']) {
    const wall = 2 * HALF[k] * P.pScale * 1.03, s = G * lat[k], b = camBack[k];
    if (Math.abs(s) >= wall) { need = 0; break; }                 // already clear side by side
    if (Math.abs(b) > 1e-4) need = Math.min(need, (wall - Math.sign(b) * s) / Math.abs(b));
  }
  const D = Math.max(P.rowBack, need === Infinity ? 0 : need);
  step.copy(lat).multiplyScalar(G).addScaledVector(camBack, D);
  // centre the selected pill on screen, then x/y move it from there
  let fx = 0, fy = 0;
  for (let i = 0; i < 8; i++) {
    corner.set(i & 1 ? HALF.x : -HALF.x, i & 2 ? HALF.y : -HALF.y, i & 4 ? HALF.z : -HALF.z).multiplyScalar(P.pScale * P.stackScale).project(camera);
    fx += ((corner.x * 0.5 + 0.5) * w) / 8; fy += ((-corner.y * 0.5 + 0.5) * h) / 8;
  }
  const wpp = (2 * camera.position.length() * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / h;
  const dx = w / 2 + P.posX - fx, dy = h / 2 + P.posY - fy;
  anchor.copy(camRight).multiplyScalar(dx * wpp).addScaledVector(camUp, -dy * wpp);
  const glow = stage.querySelector('.jelly-glow');
  if (glow) { glow.style.left = `${w / 2 + P.posX}px`; glow.style.top = `${h / 2 + P.posY}px`; }
}
function aim() {
  // the camera sits up and to the right, looking down at the block's front face
  const r = 14;
  camera.position.set(Math.sin(P.viewYaw) * Math.cos(P.viewPitch) * r, Math.sin(P.viewPitch) * r, Math.cos(P.viewYaw) * Math.cos(P.viewPitch) * r);
  camera.lookAt(0, -P.pLift, 0);   // looking a little below the pill lifts it up the column, above the text
}
fit(); addEventListener('resize', fit);

const timer = new THREE.Timer();
let last = 0;
renderer.setAnimationLoop((now) => {
  if (window.__prctAsleep) { last = timer.update(now).getElapsed(); return; }   // off screen inside the landing: skip the frame
  timer.update(now);
  const t = timer.getElapsed(), realDt = t - last, dt = Math.min(0.1, realDt); last = t;
  aim(); pin();
  document.documentElement.style.setProperty('--margin', P.margin + 'px');
  if (Math.abs(P.pRound - roundness) > 0.004 || [P.pW, P.pH, P.pD].join() !== shapeKey) {   // shape changed in TUNE: rebuild it
    const old = geo; geo = makeGeo(); pills.forEach((p) => (p.mesh.geometry = geo)); old.dispose(); work.forEach(placeSticker);
  }

  // hover: tilt toward the pointer while it is over the current pill
  let tx = 0, ty = 0;
  if (pointer) {
    const b = renderer.domElement.getBoundingClientRect();
    ndc.set((pointer.clientX - b.left) / b.width * 2 - 1, -((pointer.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(cur.mesh)[0];
    if (hit) { const l = cur.mesh.worldToLocal(hit.point.clone()); ty = (l.x / HALF.x) * P.pTiltLR; tx = (-l.y / HALF.y) * P.pTiltUD; }
  }
  tilt.x += (tx - tilt.x) * P.pTiltEase; tilt.y += (ty - tilt.y) * P.pTiltEase;

  // the wheel turns on the scroll spring
  // his call (28 Nov): no spring bounce; the row glides to the next pill and settles without overshooting
  W.pos += (W.current - W.pos) * (1 - Math.exp(-dt * S.glide)); W.vel = 0;
  wheelG.position.copy(anchor);
  wheelG.scale.setScalar(P.stackScale);   // the whole row, the selected pill centred on screen
  for (const p of pills) {
    const rel = relOf(p), far = Math.abs(rel);
    p.holder.position.copy(step).multiplyScalar(rel);   // rigid: the row only slides
    p.holder.position.y += Math.sin(t * P.pFloatSpeed + p.slot) * P.pFloat;
    p.holder.rotation.set(0, 0, 0);
    p.holder.scale.setScalar(P.pScale * (1 - (1 - P.enterScale) * Math.min(1, far)));
    const front = p === cur;
    p.mesh.rotation.y = P.pSway * Math.sin(t * P.pSwaySpeed + p.slot) + (front ? tilt.y : 0);
    p.mesh.rotation.x = P.pSway * 0.6 * Math.cos(t * P.pSwaySpeed * 0.8 + p.slot) + (front ? tilt.x : 0);
    const u = p.u;
    u.uJelly.value = P.jelly; u.uFlow.value = P.jellyFlow; u.uScale.value = P.jellyScale;
    u.uFrost.value = P.frost; u.uRim.value = P.rim; u.uT.value = t; u.uSide.value = P.sideImage; u.uMilk.value = P.milk;
    u.uDefocus.value = 0;
    p.show += ((front ? 1 : 0) - p.show) * (1 - Math.exp(-Math.min(0.5, realDt) * 2.7));   // real time: done in ~1 s even if frames are slow   // time-based: same speed at any frame rate   // the picture flows in on the selected pill and back out of the others
    u.uShow.value = p.show;
    u.uGray.value = 0;   // (grey-out tried and undone, his call 28 Nov)
    if (p.decal) p.decal.material.userData.gray.value = 0;
    // slideshow only on the pill at the front
    if (front && !p.busy && u.uA.value && far < 0.2) {
      p.clock += dt;
      if (p.clock > P.slideSec) { p.clock = 0; p.k = (p.k + 1) % PROJECTS[p.project].images.length; setImage(p, p.project, p.k, true); }
    }
  }
  renderer.render(scene, camera);
});

// every pill gets its project's first picture and colours up front
work.forEach((p) => { setImage(p, p.project, 0, false); paint(p, p.project); });
show(0);
window.__pill = { pills, show, W, get cur() { return cur; } };
