// prctamol · landing, step 1: the pill and the explosion.
// A round, shiny white tablet floats in the dark, carrying the same flowing holographic bands
// and rim glow as the project pills. Click anywhere: for about a second, jagged flame spikes
// burst out behind it in stop motion (ref: JetBrains 25th anniversary fire), with shards and a
// glow. Everything grows and shrinks away; nothing fades.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { P, initPanel } from '../strip/panel.js';
import { S, initScrollPanel } from '../strip/scrollcfg.js';
import { initDraw } from './pills.js';
import { makeObject, IDS, setInk } from './objects.js';
import { initStickers } from './stickers.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);   // the page is black; text sits under the canvas
(document.getElementById('stage') || document.body).prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0, 12);
const rgb = (h) => new THREE.Vector3(((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255);

// ---------------------------------------------------------------- the pill
// A real tablet: chalky, matte, fine grain, a deep score line and lettering pressed into the
// face (ref: the "CHILL 250.000 mg" pill). Lit by a studio environment so it reads as an object.
// The holographic part is a thin-film rainbow sheen over the chalk that throbs: it swells and
// settles on a slow pulse. Its size is set in screen pixels so it can become the "o" of _prctamol.
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-2, 3, 4); scene.add(key);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a8a, 1.6));   // the comic pills need plenty of flat light to read
const fill = new THREE.DirectionalLight(0xffffff, 0.5); fill.position.set(3, -1, 2); scene.add(fill);

function tabletGeometry() {
  const R = 1, H = P.lpThick / 2, rc = Math.min(P.lpEdge, H * 0.98), dome = P.lpDome, pts = [];
  const flat = R - rc;
  for (let i = 0; i <= 24; i++) { const q = i / 24, x = q * flat; pts.push(new THREE.Vector2(x, H + dome * (1 - q * q))); }
  for (let i = 1; i <= 16; i++) { const th = Math.PI / 2 - (i / 16) * Math.PI / 2; pts.push(new THREE.Vector2(flat + Math.cos(th) * rc, H - rc + Math.sin(th) * rc)); }
  for (let i = 1; i <= 16; i++) { const th = -(i / 16) * Math.PI / 2; pts.push(new THREE.Vector2(flat + Math.cos(th) * rc, -H + rc + Math.sin(th) * rc)); }
  for (let i = 1; i <= 24; i++) { const q = 1 - i / 24, x = q * flat; pts.push(new THREE.Vector2(x, -H - dome * (1 - q * q))); }
  const g = new THREE.LatheGeometry(pts.reverse(), 160);
  g.rotateX(Math.PI / 2);   // face the camera
  // flat UVs straight through the face, so the pressed lettering sits where it should
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / (2 * R) + 0.5; uv[i * 2 + 1] = p.getY(i) / (2 * R) + 0.5; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// The face: a height map (score line, arched lettering, grain) turned into a normal map,
// with the grooves darker for the shadow that collects in them.
const FACE = 1024;
function faceMaps(top, bottom) {
  const c = Object.assign(document.createElement('canvas'), { width: FACE, height: FACE }), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, FACE, FACE);
  const C = FACE / 2, rr = FACE * 0.5;
  // score line: a soft-walled groove right across the middle
  const sg = g.createLinearGradient(0, C - FACE * 0.045, 0, C + FACE * 0.045);   // a wide V groove
  sg.addColorStop(0, '#fff'); sg.addColorStop(0.5, '#151515'); sg.addColorStop(1, '#fff');
  g.fillStyle = sg; g.fillRect(0, C - FACE * 0.045, FACE, FACE * 0.09);
  // arched lettering, pressed in
  const arch = (text, radius, centreAngle, flip, size) => {
    g.save(); g.translate(C, C); g.fillStyle = '#1e1e1e';
    g.font = `900 ${size}px "Arial Black", "Arial", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const widths = [...text].map((ch) => g.measureText(ch).width + size * 0.06), total = widths.reduce((x, y) => x + y, 0);
    let ang = centreAngle - (flip ? -1 : 1) * (total / 2) / radius;
    for (let i = 0; i < text.length; i++) {
      const w = widths[i], mid = ang + (flip ? -1 : 1) * (w / 2) / radius;
      g.save(); g.rotate(mid); g.translate(0, flip ? radius : -radius);   // bottom letters stay upright, tops toward the centre
      g.fillText(text[i], 0, 0); g.restore();
      ang += (flip ? -1 : 1) * w / radius;
    }
    g.restore();
  };
  arch(top, rr * 0.56, 0, false, FACE * 0.105);
  arch(bottom, rr * 0.6, 0, true, FACE * 0.072);
  const img = g.getImageData(0, 0, FACE, FACE).data, h = new Float32Array(FACE * FACE);
  // chalk grain on top of the shapes
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < FACE * FACE; i++) h[i] = img[i * 4] / 255 + (rnd() - 0.5) * 0.035;
  // a light blur so the walls of the grooves are rounded, like pressed powder
  const blur = (src) => { const out = new Float32Array(src.length); for (let y = 1; y < FACE - 1; y++) for (let x = 1; x < FACE - 1; x++) { let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += src[(y + dy) * FACE + x + dx]; out[y * FACE + x] = s / 9; } return out; };
  const hb = blur(blur(h));
  const nrm = new Uint8Array(FACE * FACE * 4), ao = new Uint8Array(FACE * FACE * 4), S = 7;
  for (let y = 1; y < FACE - 1; y++) for (let x = 1; x < FACE - 1; x++) {
    const i = y * FACE + x;
    let nx = (hb[i - 1] - hb[i + 1]) * S, ny = (hb[i + FACE] - hb[i - FACE]) * S, nz = 1; const l = Math.hypot(nx, ny, nz);
    nrm.set([(nx / l * 0.5 + 0.5) * 255, (ny / l * 0.5 + 0.5) * 255, (nz / l * 0.5 + 0.5) * 255, 255], i * 4);
    const shade = 255 * (0.4 + 0.6 * Math.pow(Math.max(0, Math.min(1, hb[i])), 1.4));   // shadow collects in the grooves
    ao.set([shade, shade, shade, 255], i * 4);
  }
  const tex = (data, srgb) => { const t = new THREE.DataTexture(data, FACE, FACE); t.flipY = true; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
  return { normal: tex(nrm), shade: tex(ao, true) };
}
const maps = faceMaps('PRCTAMOL', '500 mg');
const pillMat = new THREE.MeshPhysicalMaterial({
  color: 0xefede8, map: maps.shade, normalMap: maps.normal, normalScale: new THREE.Vector2(2.2, 2.2),
  roughness: 0.68, metalness: 0, clearcoat: 0.18, clearcoatRoughness: 0.5, sheen: 0.4, sheenRoughness: 0.8, sheenColor: 0xffffff,
  iridescence: 0, iridescenceIOR: 1.9, iridescenceThicknessRange: [220, 820],
});
let tabletKey = '';
const pill = new THREE.Mesh(tabletGeometry(), pillMat);
scene.add(pill);
const filmU = { uT: { value: 0 }, uAmt: { value: 0 }, uPulse: { value: 0 } };
const film = new THREE.Mesh(pill.geometry, new THREE.ShaderMaterial({
  uniforms: filmU, transparent: true, depthWrite: false, toneMapped: false,
  vertexShader: /* glsl */ `
    varying vec3 vP; varying vec3 vN; varying vec3 vV;
    void main() { vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: /* glsl */ `
    uniform float uT, uAmt, uPulse; varying vec3 vP; varying vec3 vN; varying vec3 vV;
    vec3 hue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
    void main() {
      vec3 N = normalize(vN), V = normalize(vV);
      float f = 1.0 - abs(dot(N, V));
      // thin-film colour: depends on the viewing angle and drifts across the face, so it moves with the pill
      float h = dot(N, vec3(0.9, 0.6, 0.0)) * 0.8 + (vP.x + vP.y) * 0.35 + uT * 0.05 + uPulse * 0.25;
      vec3 c = mix(vec3(1.0), hue(h), 0.55);
      float a = uAmt * (0.12 + 0.55 * uPulse) * (0.45 + 0.9 * f);
      gl_FragColor = vec4(c, clamp(a, 0.0, 0.9));
    }`,
}));
film.scale.setScalar(1.004);
pill.add(film);
// world units per screen pixel at the pill's depth: the pill is sized in pixels
const unitsPerPx = () => (2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / innerHeight;
let pillWorld = 1;   // the pill's radius in world units, updated every frame from its pixel size

// ---------------------------------------------------------------- the explosion
// Flame spikes: thin triangles from a ring around the pill out to a tip, peach at the base,
// red at the tip. Redrawn on every stop-motion frame so the fire flickers like hand-drawn cels.
const fire = new THREE.Group();
fire.position.z = -1.2;   // behind the pill
scene.add(fire);
const flameMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false });
const spikeGeo = new THREE.BufferGeometry();
spikeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9 * 64), 3));
spikeGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(9 * 64), 3));
const spikes = new THREE.Mesh(spikeGeo, flameMat);
fire.add(spikes);
const shardGeo = new THREE.BufferGeometry();
shardGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9 * 64), 3));
shardGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(9 * 64), 3));
const shards = new THREE.Mesh(shardGeo, flameMat);
fire.add(shards);
// the glow: a soft radial disc that swells and shrinks with the blast
const glowTex = (() => {
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
})();
const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
glow.position.z = -0.4;
fire.add(glow);

const rand = (seed) => { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// colours picked as sRGB so they land on screen as chosen (saturated peach to coral red)
const flameCol = (hueShift, k, sat = 0.95) => new THREE.Color().setHSL(((P.exHue + hueShift + 360) % 360) / 360, sat, k, THREE.SRGBColorSpace);
const blast = { t: -1, seed: 1 };
const ease = (x) => (x < 0.22 ? 1 - Math.pow(1 - x / 0.22, 3) : 1 - Math.pow((x - 0.22) / 0.78, 2.2));   // burst out fast, shrink away

function drawFire(age) {
  const x = Math.min(1, age / P.exDur), env = Math.max(0, ease(x));
  const frame = Math.floor(age * P.exFps);   // stop motion: the shapes only change on whole frames
  const R = rand(blast.seed * 977 + frame * 131), base = 0.95 * pillWorld;
  // spikes
  const pos = spikeGeo.attributes.position.array, col = spikeGeo.attributes.color.array, n = Math.min(64, P.exSpikes);
  const cBase = flameCol(-6, 0.52), cTip = flameCol(16, 0.78, 1);   // deep coral at the root, glowing peach at the tip
  for (let i = 0; i < 64; i++) {
    const o = i * 9;
    if (i >= n || env <= 0) { pos.fill(0, o, o + 9); continue; }
    const a = (i / n) * Math.PI * 2 + (R() - 0.5) * P.exJag * (Math.PI * 2 / n);
    const short = i % 2 && R() < 0.5 + P.exJag * 0.4;   // a ragged crown: long and short spikes mixed
    const len = base + env * P.exLen * P.exSize * (short ? 0.18 + R() * 0.35 : 0.5 + R() * (0.4 + P.exJag * 0.9));
    const w = P.exWidth * (0.6 + R() * 0.8) * Math.min(1, env * 1.6);
    const lean = (R() - 0.5) * P.exJag * 0.5;   // tips lean, like the reference's ragged crown
    const b0 = [Math.cos(a - w) * base, Math.sin(a - w) * base], b1 = [Math.cos(a + w) * base, Math.sin(a + w) * base];
    const tip = [Math.cos(a + lean) * len, Math.sin(a + lean) * len];
    pos.set([b0[0], b0[1], 0, tip[0], tip[1], 0, b1[0], b1[1], 0], o);
    col.set([cBase.r, cBase.g, cBase.b, cTip.r, cTip.g, cTip.b, cBase.r, cBase.g, cBase.b], o);
  }
  spikeGeo.attributes.position.needsUpdate = spikeGeo.attributes.color.needsUpdate = true;
  // shards: small triangles thrown outward, shrinking as they go
  const sp = shardGeo.attributes.position.array, sc = shardGeo.attributes.color.array, m = Math.min(64, P.exShards);
  const RS = rand(blast.seed * 31), stepped = frame / P.exFps;
  for (let i = 0; i < 64; i++) {
    const o = i * 9, a = RS() * Math.PI * 2, v = P.exShardSpeed * (0.5 + RS()), sz = 0.12 * (0.5 + RS()) * P.exSize, spin = (RS() - 0.5) * 12;
    if (i >= m || x >= 1) { sp.fill(0, o, o + 9); continue; }
    const d = base + v * stepped, s = sz * Math.max(0, 1 - x), r0 = spin * stepped;
    const cx = Math.cos(a) * d, cy = Math.sin(a) * d;
    for (let k = 0; k < 3; k++) { const q = r0 + k * 2.094; sp[o + k * 3] = cx + Math.cos(q) * s; sp[o + k * 3 + 1] = cy + Math.sin(q) * s; sp[o + k * 3 + 2] = 0; }
    const c = flameCol(14, 0.72, 1); sc.set([c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b], o);
  }
  shardGeo.attributes.position.needsUpdate = shardGeo.attributes.color.needsUpdate = true;
  // glow
  const gs = Math.max(0.0001, env * P.exGlow * P.exSize * 2);
  glow.scale.set(gs, gs, 1);
  glow.material.color.copy(flameCol(-4, 0.32));
  pillMat.emissive.copy(flameCol(10, 0.5)).multiplyScalar(env * 0.45);   // the blast lights the pill
  return env;
}

addEventListener('click', (e) => {
  if (hero.on || wm.shown) return;   // once is enough (a phone may send both a tap and a click)
  if (!(e.target instanceof Element && e.target.closest('.tune, .tune-btn'))) setTimeout(revealThenHero, P.wmDelay * 1000);
  if (e.target instanceof Element && e.target.closest('.tune, .tune-btn')) return;
  blast.t = performance.now(); blast.seed = (blast.seed * 7 + 3) % 10007;
});
// no click needed (his call, 28 Nov): one second on "Sick?", then the same reveal runs by itself
setTimeout(() => {
  if (hero.on || wm.shown) return;
  setTimeout(revealThenHero, P.wmDelay * 1000);
  blast.t = performance.now(); blast.seed = (blast.seed * 7 + 3) % 10007;
}, 1000);

// ---------------------------------------------------------------- palette (ref: Martin Naumann, NYT)
const NAU = { lime: rgb(0x7cf03a), yellow: rgb(0xf3f25a), orange: rgb(0xffc23d), red: rgb(0xff9a3c),   /* no red: off identity (his call); the 'red' slot is warm orange */ teal: rgb(0x9ad6d2), white: rgb(0xeef4f2) };

// ---------------------------------------------------------------- the ripple
// Rings of the same flowing pastel holographic gradient the project pills use, spreading out
// from behind the pill until they leave the screen. They never fade: they travel out of frame.
const rippleU = {
  uT: { value: 0 }, uAge: { value: -1 }, uRings: { value: 3 }, uSpeed: { value: 3 }, uWidth: { value: 0.5 }, uGap: { value: 0.18 },
  uFlow: { value: 0.4 }, uBand: { value: 1 }, uGain: { value: 1 }, uCentre: { value: new THREE.Vector2() },
  cLime: { value: NAU.lime }, cYellow: { value: NAU.yellow }, cOrange: { value: NAU.orange }, cRed: { value: NAU.red }, cTeal: { value: NAU.teal }, cWhite: { value: NAU.white },
  p0: { value: rgb(0xffb7c9) }, p1: { value: rgb(0xffd29a) }, p2: { value: rgb(0xfff2a0) }, p3: { value: rgb(0xb0dcff) }, p4: { value: rgb(0xd2bdff) },
};
const ripple = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShaderMaterial({
  uniforms: rippleU, transparent: true, depthWrite: false, toneMapped: false,
  vertexShader: /* glsl */ `varying vec2 vW; void main() { vW = (modelMatrix * vec4(position, 1.0)).xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform float uT, uAge, uRings, uSpeed, uWidth, uGap, uFlow, uBand, uGain; uniform vec2 uCentre;
    uniform vec3 p0, p1, p2, p3, p4, cLime, cYellow, cOrange, cRed, cTeal, cWhite; varying vec2 vW;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.02 + 7.3; a *= 0.5; } return v; }
    vec3 pastel(float x) { x = fract(x) * 5.0;
      vec3 c = mix(p0, p1, smoothstep(0.0, 1.0, x)); c = mix(c, p2, smoothstep(1.0, 2.0, x));
      c = mix(c, p3, smoothstep(2.0, 3.0, x)); c = mix(c, p4, smoothstep(3.0, 4.0, x)); return mix(c, p0, smoothstep(4.0, 5.0, x)); }
    void main() {
      if (uAge < 0.0) discard;
      vec2 p = vW - uCentre;
      float d = length(p), a = atan(p.y, p.x);
      // the same domain-warped flow as the jelly pills, pushed outward with the rings
      vec2 q = vec2(fbm(p * uBand * 0.6 + uT * uFlow), fbm(p * uBand * 0.6 - uT * uFlow + 5.2));
      float n = fbm((vec2(cos(a), sin(a)) * 0.9 + vec2(uT * 0.1)) * uBand + 0.6 * q);   // slow, smooth shape changes, seamless all the way round
      // soft, blurred swells of light (ref: Martin Naumann, NYT). Each ring is a wide gaussian
      // whose colour runs through the palette across its width: pale teal/white leading edge,
      // then red, orange, yellow and a lime core trailing behind.
      vec3 col = vec3(0.0); float alpha = 0.0;
      for (int k = 0; k < 8; k++) {
        if (float(k) >= uRings) break;
        float age = uAge - float(k) * uGap;
        if (age <= 0.0) continue;
        float r = age * uSpeed * (1.0 + 0.25 * float(k)), w = uWidth * (0.8 + age * 0.9);
        float x = (d - r - (n - 0.5) * w * 0.22) / w;         // -: behind the front, +: ahead of it (a gentle wobble only)
        float g = x > 0.0 ? exp(-x * x * 1.4) : exp(-x * x * 0.22);   // soft leading edge, light fills in behind
        vec3 c = x > 0.0 ? mix(cRed, cTeal, smoothstep(0.0, 0.9, x)) : mix(cRed, cOrange, smoothstep(0.0, 0.5, -x));
        c = x > 0.0 ? mix(c, cWhite, smoothstep(0.6, 1.4, x)) : mix(c, mix(cYellow, cLime, smoothstep(0.9, 1.6, -x)), smoothstep(0.4, 1.0, -x));
        col = mix(col, c, g * (1.0 - alpha * 0.5)); alpha = max(alpha, g);
      }
      float k = alpha;
      if (k < 0.004) discard;
      col *= uGain;
      gl_FragColor = vec4(col, k);
    }`,
}));
ripple.position.z = -2;
scene.add(ripple);

// ---------------------------------------------------------------- the 2D pill
// A flat circle of gradient light: lime core, yellow, orange, a red halo and a thin bright rim,
// breathing slowly (the holographic throb). Always faces the camera.
const discU = { uT: { value: 0 }, uPulse: { value: 0 }, uSoft: { value: 0 }, uDim: { value: 1 }, uBg: { value: new THREE.Vector3() }, uLime: { value: NAU.lime }, uYellow: { value: NAU.yellow }, uOrange: { value: NAU.orange }, uRed: { value: NAU.red }, uWhite: { value: NAU.white } };
const disc = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: discU, transparent: true, depthWrite: false, toneMapped: false,
  vertexShader: /* glsl */ `varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform float uT, uPulse, uSoft, uDim; uniform vec3 uBg, uLime, uYellow, uOrange, uRed, uWhite; varying vec2 vU;
    void main() {
      float d = length(vU), aa = fwidth(d) * 1.5 + uSoft;
      if (d > 1.0 + aa) discard;
      // the core drifts a little, so the light inside moves
      vec2 c = vec2(0.12 * sin(uT * 0.7), 0.18 + 0.1 * sin(uT * 0.5));
      float g = length(vU - c) / (0.95 + 0.25 * uPulse);
      vec3 col = mix(uLime, uYellow, smoothstep(0.15, 0.55, g));
      col = mix(col, uOrange, smoothstep(0.5, 0.85, g));
      col = mix(col, uRed, smoothstep(0.8, 1.05, g));
      col = mix(col, uWhite, smoothstep(0.9, 1.0, d) * 0.55 * (0.6 + 0.4 * uPulse));   // the bright rim
      gl_FragColor = vec4(mix(uBg, col, uDim), 1.0 - smoothstep(1.0 - aa, 1.0 + aa, d));   // set-back tablets sink toward the page colour
    }`,
}));
disc.position.z = 0.2;
scene.add(disc);
disc.visible = false;   // his call (28 Nov): the landing pill is his spark sticker (.lp-stk), drawn in HTML on the same spot
pill.visible = false;

// ---------------------------------------------------------------- the wordmark
// "_prctam" and "l" sit in clipped boxes whose inner edges are the pill's edges; on reveal they
// slide out from under the pill. JS keeps the boxes on the pill's screen position every frame.
const root = document.documentElement, ask = document.getElementById('askWrap');
const MOBILE = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
root.classList.toggle('mobile', MOBILE);
const wmL = document.querySelector('.wm.l span'), wmR = document.querySelector('.wm.r span');
const wm = { shown: false, t: -1 };
function reveal() {
  wm.shown = true;
  root.classList.add('reveal');
}
function reset() {
  wm.shown = false; blast.t = -1; rippleU.uAge.value = -1;
  clearTimeout(hero?.timer); if (hero) { hero.on = false; hero.k = 0; } leaving = false;
  root.classList.remove('reveal', 'final', 'leave');
}
addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'r' && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) reset(); });
const screenPos = new THREE.Vector3();

// ---------------------------------------------------------------- frame 3: the hero
// His Figma frame 2169:219 (1280 x 832). A while after the wordmark, it blur-swaps into
// "your sick dose of design."; the pill grows into the centre tablet of a row of five; the other
// four grow out from behind it, set back (smaller, softer, darker). Then scrolling goes to the work.
const FRAME = { w: 1280, h: 832 };
const ROW = [   // centre x, centre y, diameter, in frame pixels; [0] is the pill itself
  [640, 532.5, 233, 1, 0], [505.5, 532.5, 166, 0.62, 0.012], [774.5, 532.5, 166, 0.62, 0.012], [434.5, 533, 110, 0.38, 0.03], [845.5, 533, 110, 0.38, 0.03],
];
const BG_DARK = new THREE.Vector3(0, 0, 0), BG_LIGHT = rgb(0xf4f3ef);
const hero = { on: false, k: 0, t0: 0, timer: 0 };
const side = ROW.slice(1).map(([, , , dim, soft], i) => {
  const m = disc.clone(); m.material = disc.material.clone();
  m.material.uniforms.uDim.value = dim; m.material.uniforms.uSoft.value = soft;
  m.position.z = i < 2 ? 0.1 : 0.05; m.scale.setScalar(0.0001); scene.add(m);
  return m;
});
const frameS = () => matchMedia('(max-width: 760px), (pointer: coarse)').matches
  ? Math.min(innerWidth / 780, innerHeight / FRAME.h)   // phone: the home's frame scaled up so text stays readable
  : Math.min(innerWidth / FRAME.w, innerHeight / FRAME.h);
const toWorld = (fx, fy, out) => {   // a point in the Figma frame -> world units at the pill's depth
  const u = unitsPerPx(), sc = frameS();
  out.x = (fx - FRAME.w / 2) * sc * u; out.y = -(fy - FRAME.h / 2) * sc * u;
  return out;
};
function goHero() {
  if (hero.on) return;
  // (the work frame is already loading: see below)
  hero.on = true; hero.t0 = performance.now();
  root.classList.add('final');
}
const _reveal = reveal;
// the hero follows the wordmark by f3Delay
function revealThenHero() { _reveal(); clearTimeout(hero.timer); hero.timer = setTimeout(goHero, P.f3Delay * 1000); }
// scroll (or arrow down) from the hero: to the work section
let leaving = false;
const workFrame = document.getElementById('work');
// Load the work section while the page sits on "Sick?": building it blocks the main thread for a
// moment, and doing that during the click → wordmark → hero transition is what made the pill stutter.
setTimeout(() => loadWork(), 700);
workFrame.addEventListener('load', () => { workFrame.contentWindow.postMessage({ prct: 'cursor', on: !!car?.curOn }, '*'); workFrame.contentWindow.postMessage({ prct: 'awake', on: !!car?.workAwake }, '*'); });   // a late-loading frame still hears the cursor state
const loadWork = () => { if (!workFrame.src) workFrame.src = '../work/index.html?embedded&v=' + Date.now(); };   // load it early, while the hero shows
// Natural scrolling, like any site: the wheel / trackpad moves a target, the page eases after it
// (scroll smoothing knob). 0 = hero, 1 screen = work. While the work is not fully in place the
// landing takes the wheel; once it is, the work page does (its pill row), and scrolling up past
// its first project hands the wheel back here.
const scroll = { y: 0, target: 0 };
const stickerHost = document.getElementById('stickers');
const stickers = initStickers({ host: stickerHost.querySelector('.stk-gl') });
const vh = () => innerHeight;
const STK_H = () => (MOBILE ? 0.62 : P.stkH) * vh();   // the sticker band's height (taller on a phone: the stickers stack in a grid)
let heroExtra = 0;                          // how far the illustration hangs below the first screen
const STK_AT = () => vh() + heroExtra;      // the hero is a screen plus that
const WORK_AT = () => STK_AT() + STK_H();   // hero, then the sticker band, then the work
const ABOUT_AT = () => WORK_AT() + vh();   // the ID card arrives a screen after the work
const FLIP_LEN = () => 0.9 * vh();          // and then this much more scroll turns it over
const END = () => ABOUT_AT() + FLIP_LEN();
const atWork = () => Math.abs(scroll.y - WORK_AT()) < 2;
function nudge(dy, fromWork = false) {
  if (!hero.on || hero.k < 0.95) return;
  loadWork();
  let nt = scroll.target + dy * S.pageSpeed;
  const W0 = WORK_AT();   // the work is a stop both ways: its own wheel steps through the projects
  if (scroll.target < W0 - 1 && nt > W0) nt = W0;
  if (scroll.target > W0 + 1 && nt < W0) nt = W0;
  // parked on the work: only the work itself can let go (past its last project, or above its first),
  // so leftover wheel / trackpad momentum while it settles never skips the projects
  if (Math.abs(scroll.target - W0) < 1 && !fromWork) nt = W0;
  scroll.target = Math.max(0, Math.min(END(), nt));
}
addEventListener('message', (e) => { if (e.data?.prct === 'wheel') nudge(e.data.dy, true); if (e.data?.prct === 'up') scroll.target = 0; });
let carAcc = 0, carLast = 0;
addEventListener('wheel', (e) => {
  if (wardWheel(e)) return;
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {   // sideways (trackpad swipe or shift + wheel): through the objects
    if (!carOn()) return;
    carAcc += e.deltaX;
    const now = performance.now();
    if (Math.abs(carAcc) > 60 && now - carLast > 180) { stepCar(Math.sign(carAcc)); carAcc = 0; carLast = now; }
    return;
  }
  if (false && carOn() && overPicker(e.clientY)) {   // (off, his call 28 Nov: the wheel always scrolls the page; pick with click, arrows or the wardrobe)
    carAcc += e.deltaY;
    const now = performance.now();
    if (Math.abs(carAcc) > 60 && now - carLast > 180) { stepCar(Math.sign(carAcc)); carAcc = 0; carLast = now; }
    return;
  }
  nudge(e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1));
}, { passive: true });
function overPicker(y) {   // the band the arc sits in, on screen
  const sc = frameS(), top = (innerHeight - 832 * sc) / 2 - scroll.y;
  return y > top + (P.arcY - P.carSize * 0.6) * sc && y < top + (P.arcY + P.carSize * 0.8) * sc;
}
addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'PageDown') nudge(vh());
  if (e.key === 'ArrowUp' || e.key === 'PageUp') nudge(-vh());
});
const aboutEl = document.getElementById('about'), idCard = document.getElementById('idCard');
const tiltC = { x: 0, y: 0, tx: 0, ty: 0 };
idCard.addEventListener('pointermove', (e) => {
  const r = idCard.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width, my = (e.clientY - r.top) / r.height;
  tiltC.tx = (0.5 - my) * 12; tiltC.ty = (mx - 0.5) * 16;
  idCard.style.setProperty('--mx', mx.toFixed(3)); idCard.style.setProperty('--my', my.toFixed(3));
});
idCard.addEventListener('pointerleave', () => { tiltC.tx = 0; tiltC.ty = 0; });
idCard.addEventListener('click', () => {   // once the card is up, a click turns it over
  if (scroll.y < ABOUT_AT() - 2) return;
  scroll.target = scroll.y > ABOUT_AT() + FLIP_LEN() / 2 ? ABOUT_AT() : END();
});
// ---------------------------------------------------------------- contact stickers round the card
// Each is a die-cut sticker from his Figma (about/stickers/<id>.png). Their white border is recoloured to #FFFDF3
// on load (his call), so any export works. Spots and angles are shuffled on every visit. A missing file just hides.
const RESUME_URL = 'https://drive.google.com/file/d/19K8YP7T6TRa7db-KtDvhmKXk8_3Cipp2/view?usp=sharing';
const CONTACT = [
  { id: 'mail', href: 'mailto:amol.satheesh@gmail.com' },
  { id: 'behance', href: 'https://www.behance.net/amolsatheeshps' },
  { id: 'phone', pop: true },
  { id: 'resume', href: RESUME_URL },
];
// a set composition (his: better spaced, balanced): one per corner zone, clear of the card, mirrored weight; in CONTACT order
const SPOTS = MOBILE ? [[16, -36], [80, -38], [24, 138], [84, 136]]          // phone: two above, two below
                    : [[-19, 14], [119, 30], [-15, 92], [117, 96]];        // desktop: mail top-left, behance right-high, phone low-left, resume low-right
const phonePop = document.getElementById('phonePop');
phonePop.addEventListener('click', () => phonePop.classList.remove('on'));
addEventListener('keydown', (e) => { if (e.key === 'Escape') phonePop.classList.remove('on'); });
function cream(img) {   // white border -> #FFFDF3
  const c = Object.assign(document.createElement('canvas'), { width: img.naturalWidth, height: img.naturalHeight }), g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  try {
    const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) if (a[i + 3] > 0 && a[i] > 232 && a[i + 1] > 232 && a[i + 2] > 232) { a[i] = 255; a[i + 1] = 253; a[i + 2] = 243; }
    g.putImageData(d, 0, 0); return c.toDataURL('image/png');
  } catch { return img.src; }
}
{
  const wrap = document.getElementById('cardWrap');
  const spots = SPOTS.map(([x, y]) => [x + (Math.random() * 2 - 1) * 2, y + (Math.random() * 2 - 1) * 2]);   // a touch of jitter, the layout holds
  CONTACT.forEach((c, i) => {
    const el = Object.assign(document.createElement(c.href ? 'a' : 'button'), { className: 'c-stk', title: c.id });
    if (c.href) { el.href = c.href; if (c.href.startsWith('http')) { el.target = '_blank'; el.rel = 'noopener'; } }
    else Object.assign(el.style, { border: 0, padding: 0, background: 'none' });
    const [x, y] = spots[i];
    el.style.left = `${x}%`; el.style.top = `${y}%`; el.style.setProperty('--r', `${(i % 2 ? 1 : -1) * (6 + Math.random() * 8)}deg`);   // alternate lean, so the set feels stuck on by hand
    el.innerHTML = '<span class="soon">soon</span>';
    const img = new Image();
    img.onload = () => { const out = new Image(); out.src = cream(img); out.alt = c.id; el.style.width = `${(17 * Math.sqrt(img.naturalWidth / img.naturalHeight)).toFixed(2)}%`; el.prepend(out); wrap.append(el); };   // same area each, whatever the shape
    img.src = `../about/stickers/${c.id}.png`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (c.pop) { e.preventDefault(); phonePop.classList.add('on'); }
      else if (!c.href) { e.preventDefault(); el.classList.add('say'); setTimeout(() => el.classList.remove('say'), 1400); }
    });
  });
}
function scrollStep(dt) {
  scroll.y += (scroll.target - scroll.y) * (1 - Math.exp(-dt * S.pageEase * 60));
  if (Math.abs(scroll.target - scroll.y) < 0.3) scroll.y = scroll.target;
  const y = scroll.y;
  document.getElementById('stage').style.transform = `translate3d(0, ${-y}px, 0)`;
  workFrame.style.transform = `translate3d(0, ${WORK_AT() - y}px, 0)`;
  stickerHost.style.transform = `translate3d(0, ${STK_AT() - y}px, 0)`;
  // the ID card: slides up after the work, pins, then the extra scroll flips it
  aboutEl.style.transform = `translate3d(0, ${Math.max(0, ABOUT_AT() - y)}px, 0)`;
  const f = Math.min(1, Math.max(0, (y - ABOUT_AT()) / FLIP_LEN()));
  idCard.style.setProperty('--flip', (f * f * (3 - 2 * f)).toFixed(4));
  root.classList.toggle('atabout', y > ABOUT_AT() - vh() * 0.5);
  const k = 1 - Math.exp(-dt * 8);   // hover tilt, eased
  tiltC.x += (tiltC.tx - tiltC.x) * k; tiltC.y += (tiltC.ty - tiltC.y) * k;
  idCard.style.setProperty('--rx', `${tiltC.x.toFixed(2)}deg`); idCard.style.setProperty('--ry', `${tiltC.y.toFixed(2)}deg`);
  const there = atWork();
  if (there !== root.classList.contains('atwork')) {
    root.classList.toggle('atwork', there);
    if (there) workFrame.focus(); else window.focus();
  }
}
// coming back (or a direct link): ?hero opens straight on frame 3
if (new URLSearchParams(location.search).has('hero')) { loadWork(); wm.shown = true; root.classList.add('reveal', 'final', 'instant'); hero.on = true; hero.k = 1; requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('instant'))); }
const hp = new THREE.Vector3();

// ---------------------------------------------------------------- theme: one for the whole site
// Stored as prct.theme; every page listens, so the hero, the work and the strip always agree.
const applyTheme = (t) => { root.dataset.theme = t; setInk(t); };
applyTheme(localStorage.getItem('prct.theme') || 'dark');
addEventListener('storage', (e) => { if (e.key === 'prct.theme') applyTheme(e.newValue || 'dark'); });
function toggleTheme() {
  const t = root.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('prct.theme', t); applyTheme(t);
  document.getElementById('work')?.contentWindow?.postMessage({ prct: 'theme', t }, '*');   // tell the work section directly
}
addEventListener('message', (e) => { if (e.data?.prct === 'theme') applyTheme(e.data.t); });

// ---------------------------------------------------------------- motion + loop
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tilt = { x: 0, y: 0 };

// ---------------------------------------------------------------- the 3D carousel + the 3D cursor
// Every object is a real 3D model. The chosen one sits big in the centre under the headline; the
// rest step out to the sides, smaller and darker (ref: the green tablets). Click one, or use the
// left/right arrows, to choose; it slides to the centre and becomes your cursor.
// phone version (his, 28 Nov): no pill picker / wardrobe / 3D cursor / drawing; the nav stays open; touch scrolls
if (MOBILE) {
  let ty = null, tx = null, moved = 0, vel = 0, lastT = 0, coast = 0;
  const push = (dy, y) => dispatchEvent(new WheelEvent('wheel', { deltaY: dy, clientX: tx, clientY: y }));
  addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; tx = e.touches[0].clientX; moved = 0; vel = 0; lastT = performance.now(); cancelAnimationFrame(coast); }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (ty === null) return;
    const y = e.touches[0].clientY, now = performance.now(), dy = (ty - y) * S.touchSpeed; ty = y; moved += Math.abs(dy);
    vel = 0.7 * vel + 0.3 * (dy / Math.max(8, now - lastT)) * 16; lastT = now;   // px per frame, smoothed
    push(dy, y);
  }, { passive: true });
  const glide = () => { vel *= S.touchGlide; if (Math.abs(vel) < 0.6) return; push(vel, ty ?? innerHeight / 2); coast = requestAnimationFrame(glide); };   // momentum after the finger lifts
  addEventListener('touchend', () => {
    ty = null; if (moved >= 12) coast = requestAnimationFrame(glide);
    // a tap on the landing: iOS Safari never sends a click to the page for a tap on empty space, so start it here
    if (moved < 12 && !hero.on && !wm.shown) { setTimeout(revealThenHero, P.wmDelay * 1000); blast.t = performance.now(); }
  }, { passive: true });
}
const car = { chosen: 'prct', pos: 0, vel: 0, items: [], cursors: {} };   // every visit opens on the gradient pill (his call); choosing still saves prct.cursor for the work frame
if (!IDS.includes(car.chosen)) car.chosen = 'prct';
const carG = new THREE.Group(); scene.add(carG);
carG.visible = !MOBILE;
IDS.forEach((id, i) => { const o = makeObject(id); o.userData.id = id; o.userData.i = i; carG.add(o); car.items.push(o); });
car.pos = IDS.indexOf(car.chosen);
// The cursor gets its own renderer on a canvas above everything on the page (the work section,
// text, buttons, the panel), so it is always in front and works on every element.
const curRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
curRenderer.setPixelRatio(Math.min(devicePixelRatio, 2)); curRenderer.setClearColor(0x000000, 0);
curRenderer.toneMapping = THREE.ACESFilmicToneMapping; curRenderer.outputColorSpace = THREE.SRGBColorSpace;
curRenderer.domElement.className = 'cursor-layer'; document.body.append(curRenderer.domElement);
const curScene = new THREE.Scene(), curCam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
curCam.position.set(0, 0, 12);
curScene.environment = new THREE.PMREMGenerator(curRenderer).fromScene(new RoomEnvironment(), 0.04).texture;
{ const k = new THREE.DirectionalLight(0xffffff, 1.6); k.position.set(-2, 3, 4); curScene.add(k); curScene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a8a, 1.6)); }
const curFit = () => { curRenderer.setSize(innerWidth, innerHeight); curCam.aspect = innerWidth / innerHeight; curCam.updateProjectionMatrix(); };
curFit(); addEventListener('resize', curFit);
const curObj = (id) => {   // one extra instance of each object, used as the cursor
  if (!car.cursors[id]) { const o = makeObject(id); o.visible = false; curScene.add(o); car.cursors[id] = o; }
  return car.cursors[id];
};
IDS.forEach(curObj);
{   // compile them now (all visible for a moment), not on the frame the hero arrives
  const all = [...car.items, ...Object.values(car.cursors)], was = all.map((o) => o.visible);
  all.forEach((o) => (o.visible = true));
  renderer.compile(scene, camera); curRenderer.compile(curScene, curCam);
  all.forEach((o, i) => (o.visible = was[i]));
}
const wrapRel = (i) => { const n = IDS.length; let r = ((i - car.pos) % n + n) % n; if (r > n / 2) r -= n; return r; };
// the nav capsule's fill: the work pill's jelly gradient, recoloured for each cursor object
const NAV_PAL = {
  prct: ['#ffb7c9', '#ffd29a', '#fff2a0', '#b0dcff', '#d2bdff'],   // the pill's own pastels
  smiley: ['#fff27a', '#ffd23f', '#ffb300', '#ffe9a8', '#ffc94d'],
  skull: ['#f3ead6', '#d9ccaf', '#bfae8c', '#efe6d2', '#a89a7c'],
  cat: ['#ffd1e2', '#ffa8c8', '#ff7fae', '#ffe3ee', '#ffb8d2'],
  coin: ['#ffe46b', '#ffcc1a', '#ffb000', '#c86a00', '#ffd84a'],
  googly: ['#ffffff', '#d8d8d8', '#9a9a9a', '#f0f0f0', '#bdbdbd'],
  button: ['#b8d0ff', '#6aa0ff', '#1f5fe0', '#4f86f0', '#8fb4ff'],
  cherry: ['#ff9aa8', '#ff4060', '#a8001a', '#e0233f', '#ff6b81'],
  eight: ['#b0b0cc', '#6a6a88', '#22222e', '#4a4a60', '#8a8aa8'],
};
function navColours(id) { (NAV_PAL[id] || NAV_PAL.prct).forEach((c, i) => root.style.setProperty('--c' + i, c)); }
function choose(id) { car.chosen = id; localStorage.setItem('prct.cursor', id); navColours(id); }
navColours(car.chosen);
const carOn = () => hero.on && hero.k > 0.9 && (car.away ?? 0) < 0.5;
function stepCar(d) { const n = IDS.length, i = IDS.indexOf(car.chosen); choose(IDS[(i + d + n) % n]); }
addEventListener('keydown', (e) => {
  if (!carOn()) return;
  if (e.key === 'ArrowRight') stepCar(1);
  if (e.key === 'ArrowLeft') stepCar(-1);
});
document.getElementById('carPrev')?.addEventListener('click', (e) => { e.stopPropagation(); stepCar(-1); });
document.getElementById('carNext')?.addEventListener('click', (e) => { e.stopPropagation(); stepCar(1); });
addEventListener('pointerdown', (e) => {
  car.blink = performance.now();
  if (!carOn()) return;
  const b = renderer.domElement.getBoundingClientRect();
  ndc.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(car.items, true)[0];
  if (!hit) return;
  let o = hit.object; while (o && o.userData.id === undefined) o = o.parent;
  if (o) { e.__onObject = true; choose(o.userData.id); }
}, true);
const ptr = { x: -999, y: -999, vx: 0, vy: 0 }, pupilState = [{ x: 0, y: 0.5, vx: 0, vy: 0 }, { x: 0, y: 0.5, vx: 0, vy: 0 }];
addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; });
addEventListener('message', (e) => {   // the work section passes its pointer up (its frame sits below by innerHeight - scroll)
  if (e.data?.prct !== 'ptr' || e.data.up) return;
  ptr.x = e.data.x; ptr.y = e.data.y + (WORK_AT() - scroll.y);
  if (e.data.down) car.blink = performance.now();
});
const tmpV = new THREE.Vector3();
function carouselStep(t, dt, e, sc) {
  const target = IDS.indexOf(car.chosen), n = IDS.length;
  let d = ((target - car.pos) % n + n) % n; if (d > n / 2) d -= n;   // the short way round
  car.vel = (car.vel + d * 0.09) * 0.72; car.pos += car.vel;
  const u = unitsPerPx(), dark = root.dataset.theme !== 'light';
  car.items.forEach((o) => {
    const rel = wrapRel(o.userData.i), a = Math.abs(rel);
    o.visible = e > 0.9 && a < 2.6;
    if (!o.visible) return;
    // the slot along the row: size, spacing and brightness fall off with distance from the centre
    const size = P.carSize * (a < 1 ? 1 - 0.38 * a : a < 2 ? 0.62 - 0.2 * (a - 1) : 0.42 - 0.3 * (a - 2));
    // along an arc (a rainbow): the further out, the lower it sits
    const along = Math.sign(rel) * (a < 1 ? a * P.carSpace : a < 2 ? P.carSpace + (a - 1) * P.carSpace * 0.62 : P.carSpace * 1.62 + (a - 2) * P.carSpace * 0.4);
    const th = along / P.arcR, x = 640 + Math.sin(th) * P.arcR, y = P.arcY + (1 - Math.cos(th)) * P.arcR;
    toWorld(x, y, tmpV);
    const grow = THREE.MathUtils.smoothstep(e, 0.9, 1);
    o.position.set(tmpV.x, tmpV.y, -0.4 * a);
    const isChosen = o.userData.id === car.chosen, away = car.away ?? 0;
    // scrolling down: the others shrink away; the chosen one is handed to the badge (top centre)
    o.visible = o.visible && !(isChosen && away > 0.001);
    o.scale.setScalar(Math.max(0.0001, (size * sc / 2) * u * grow * (isChosen ? 1 : 1 - away)));
    o.rotation.set(0.25 + 0.08 * Math.sin(t * 0.7 + o.userData.i), -rel * 0.45 + 0.35 * Math.sin(t * 0.5 + o.userData.i), 0.05 * Math.sin(t * 0.4));
    const b = a < 1 ? 1 - 0.12 * a : a < 2 ? 0.88 - 0.1 * (a - 1) : 0.78;   // set back = a touch darker, still readable
    for (const { mat, base } of o.userData.mats) { const k = dark ? b : 0.55 + 0.45 * b; mat.color.copy(base).multiplyScalar(k); mat.envMapIntensity = (mat.userData.env ?? 1) * k; if (mat.emissiveIntensity !== undefined && mat.userData.glow) mat.emissiveIntensity = mat.userData.glow * k; }
  });
  // the cursor: the chosen object, following the pointer, in front of everything
  const on = hero.on && hero.k > 0.9;   // from the hero on, everywhere: hero, work, every element
  if (on !== car.curOn) {
    car.curOn = on; root.classList.toggle('pill-cursor-on', on);
    document.getElementById('work')?.contentWindow?.postMessage({ prct: 'cursor', on }, '*');
  }
  const nvx = ptr.x - (ptr.px ?? ptr.x), nvy = ptr.y - (ptr.py ?? ptr.y);
  const ax = nvx - ptr.vx, ay = nvy - ptr.vy; ptr.vx = nvx; ptr.vy = nvy; ptr.px = ptr.x; ptr.py = ptr.y;
  for (const id of IDS) {
    const c = car.cursors[id]; c.visible = on && id === car.chosen && !MOBILE;
    if (!c.visible) continue;
    const cu = (2 * curCam.position.z * Math.tan(THREE.MathUtils.degToRad(curCam.fov / 2))) / innerHeight;
    c.position.set((ptr.x - innerWidth / 2) * cu, -(ptr.y - innerHeight / 2) * cu, 0);
    c.scale.setScalar((P.curSize / 2) * cu);
    const cl = (v) => Math.max(-0.35, Math.min(0.35, v));   // movement tilts it a little, never edge-on
    c.rotation.set(0.25 + cl(-nvy * 0.01), 0.3 + cl(nvx * 0.012), cl(-nvx * 0.01));
    // googly: the pupils lag behind the pointer's acceleration and fall back down
    (c.userData.pupils || []).forEach((p, k) => {
      const s = pupilState[k];
      s.vx += -ax * 0.05 - s.x * 0.08; s.vy += ay * 0.05 + (-0.6 - s.y) * 0.05;
      s.vx *= 0.86; s.vy *= 0.86; s.x += s.vx; s.y += s.vy;
      const m = Math.hypot(s.x, s.y); if (m > 1) { s.x /= m; s.y /= m; s.vx *= -0.4; s.vy *= -0.4; }
      p.position.x = s.x * 0.4; p.position.y = s.y * 0.4;
    });
    // cat: a blink on every click
    const bl = Math.max(0, 1 - Math.abs(performance.now() - (car.blink || 0) - 90) / 90);
    (c.userData.eyes || []).forEach((eye) => (eye.scale.y = Math.max(0.08, 1 - bl)));
  }
}
// ---------------------------------------------------------------- hero v2: illustration, side stickers, badge
const art = document.getElementById('heroArt'), h1 = document.querySelector('.f3 h1 span');
const sideHost = document.getElementById('heroStickers');
const sideStk = initStickers({ host: sideHost, files: ['visual.png', 'uiux.png'], peelAt: [2, 0], tilt: 1 });
const badges = {};   // the chosen object, small, in the top-centre slot: one instance per object, on the cursor layer
IDS.forEach((id) => { const o = makeObject(id); o.visible = false; curScene.add(o); badges[id] = o; });
// the nav (v3): a small glass pill that opens on hover (CSS); the half-moon in its middle is the light / dark switch
const nav = document.getElementById('nav');
document.getElementById('navTheme').addEventListener('click', (e) => { e.stopPropagation(); toggleTheme(); });
// a click folds the nav straight back to the pill; it opens again once the pointer has left and come back
nav.addEventListener('click', () => { nav.classList.add('shut'); document.activeElement?.blur?.(); });
nav.addEventListener('pointerleave', () => nav.classList.remove('shut'));
// its progress fill: the work pill's jelly, drawn small into a canvas every frame (value noise, domain-warped)
const navWave = document.getElementById('navWave'), nwx = navWave.getContext('2d');
const NW = navWave.width, NH = navWave.height, nwImg = nwx.createImageData(NW, NH);
const hsh = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
const vnoise = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hsh(ix, iy), b = hsh(ix + 1, iy), c = hsh(ix, iy + 1), d = hsh(ix + 1, iy + 1); return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy; };
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 5.2, y * 2.1 + 1.3) * 0.3 + vnoise(x * 4.3 + 9.1, y * 4.3 + 4.7) * 0.15;
const hexRGB = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function navWaveStep(t) {
  if (!root.classList.contains('nav-on')) return;
  const pal = (NAV_PAL[car.chosen] || NAV_PAL.prct).map(hexRGB), d = nwImg.data;
  for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) {
    const u = x / NH * 0.9, v = y / NH * 0.9;
    const wx = fbm(u + t * 0.25, v - t * 0.1), wy = fbm(u - t * 0.15 + 3.1, v + t * 0.2 + 7.7);   // warp: the waves roll through each other
    const k = ((fbm(u + wx * 1.6 + t * 0.12, v + wy * 1.6) * 1.5 + u * 0.08) % 1) * 5;
    const i = Math.floor(k), f = k - i, sm = f * f * (3 - 2 * f), A = pal[i % 5], B = pal[(i + 1) % 5], o = (y * NW + x) * 4;
    d[o] = A[0] + (B[0] - A[0]) * sm; d[o + 1] = A[1] + (B[1] - A[1]) * sm; d[o + 2] = A[2] + (B[2] - A[2]) * sm; d[o + 3] = 255;
  }
  nwx.putImageData(nwImg, 0, 0);
}
// the wardrobe: a circle top right on the nav line. Hover it and every pill comes round it on a ring; the wheel
// turns the ring. The one at the bottom-left of the circle is the one you wear (a little bigger). Pills that end
// up off screen go faint. The circle never moves.
const wardEl = document.getElementById('wardrobe');
const ward = { open: false, k: 0, pos: IDS.indexOf(car.chosen), acc: 0, last: 0, close: 0, objs: {} };
IDS.forEach((id) => {
  const o = makeObject(id); o.visible = false;
  o.traverse((m) => { if (m.material) { const src = m.material; m.material = src.clone(); m.material.onBeforeCompile = src.onBeforeCompile; m.material.customProgramCacheKey = src.customProgramCacheKey; m.material.transparent = true; } });
  curScene.add(o); ward.objs[id] = o;
});
const wardZone = Object.assign(document.createElement('div'), { className: 'ward-zone' });   // catches the pointer over the ring (it can hang over the work frame)
wardZone.style.cssText = 'position:fixed;z-index:2147483000;border-radius:50%;pointer-events:none;';
document.body.append(wardZone);
const wardC = () => { const r = wardEl.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; };
const WARD_R = () => 64 * frameS();
const inWard = (x, y) => { const c = wardC(), dd = Math.hypot(x - c.x, y - c.y); return dd < c.r + 4 || (ward.open && dd < WARD_R() + 30 * frameS()); };
function wardCheck(x, y) {
  const on = root.classList.contains('nav-on') && inWard(x, y);
  if (on) { clearTimeout(ward.close); ward.close = 0; ward.open = true; }
  else if (ward.open) { ward.open = false; ward.close = 0; }
}
// over the work section the pointer is inside the work frame, so the page itself hears nothing: take the frame's own
// pointer reports too, and close as soon as the pointer leaves the ring (his bug: the ring stayed stuck on the projects)
addEventListener('message', (e) => { if (e.data?.prct === 'ptr' && !e.data.up && e.data.x !== undefined) wardCheck(e.data.x, e.data.y + (WORK_AT() - scroll.y)); });
wardZone.addEventListener('pointerleave', (e) => wardCheck(e.clientX, e.clientY));
wardEl.addEventListener('pointerleave', (e) => wardCheck(e.clientX, e.clientY));
addEventListener('pointermove', (e) => {
  const on = root.classList.contains('nav-on') && inWard(e.clientX, e.clientY);
  if (on) { clearTimeout(ward.close); ward.close = 0; ward.open = true; }
  else if (ward.open) { ward.open = false; ward.close = 0; }   // off the ring: straight back into the wardrobe
});
function wardWheel(e) {   // true when the wardrobe took the wheel
  if (MOBILE) return false;
  if (!ward.open || !inWard(e.clientX, e.clientY)) return false;
  ward.acc += e.deltaY + e.deltaX;
  const now = performance.now();
  if (Math.abs(ward.acc) > 40 && now - ward.last > 160) { stepCar(Math.sign(ward.acc)); ward.acc = 0; ward.last = now; }
  return true;
}
addEventListener('click', (e) => {   // click a pill on the ring to wear it
  if (!ward.open) return;
  for (const id of IDS) { const o = ward.objs[id]; if (o.visible && o.userData.sx !== undefined && Math.hypot(e.clientX - o.userData.sx, e.clientY - o.userData.sy) < o.userData.sr) { choose(id); break; } }
}, true);
function wardStep(t, dt) {
  const n = IDS.length, target = IDS.indexOf(car.chosen);
  let dd = ((target - ward.pos) % n + n) % n; if (dd > n / 2) dd -= n;
  ward.pos += dd * (1 - Math.exp(-dt * 10));
  const wOpen = ward.open && root.classList.contains('nav-on');
  ward.k += ((wOpen ? 1 : 0) - ward.k) * (1 - Math.exp(-dt * (wOpen ? 9 : 22)));
  const c = wardC(), sc = frameS(), R = WARD_R() * (0.35 + 0.65 * ward.k);
  const zr = WARD_R() + 30 * sc;
  Object.assign(wardZone.style, { left: `${c.x - zr}px`, top: `${c.y - zr}px`, width: `${zr * 2}px`, height: `${zr * 2}px`, pointerEvents: ward.open ? 'auto' : 'none' });
  const cu = (2 * curCam.position.z * Math.tan(THREE.MathUtils.degToRad(curCam.fov / 2))) / innerHeight;
  const A0 = Math.PI * 0.75, STEP = (Math.PI * 2) / n;   // bottom-left of the circle: the one you wear
  IDS.forEach((id, i) => {
    const o = ward.objs[id];
    let rel = ((i - ward.pos) % n + n) % n; if (rel > n / 2) rel -= n;
    o.visible = ward.k > 0.02;
    if (!o.visible) return;
    const a = A0 + rel * STEP, x = c.x + Math.cos(a) * R, y = c.y + Math.sin(a) * R;
    const near = Math.max(0, 1 - Math.abs(rel));
    const size = (22 + 12 * near) * sc * ward.k;
    const off = x > innerWidth - size * 0.3 || y < size * 0.3 || x < 0 || y > innerHeight;   // off the screen: faint
    o.userData.op = (o.userData.op ?? 1) + ((off ? 0.25 : 1) - (o.userData.op ?? 1)) * (1 - Math.exp(-dt * 10));
    const op = o.userData.op * Math.min(1, ward.k * 1.5);
    o.traverse((m) => { if (m.material) m.material.opacity = op; });
    o.position.set((x - innerWidth / 2) * cu, -(y - innerHeight / 2) * cu, 0);
    o.scale.setScalar(Math.max(0.0001, (size / 2) * cu));
    o.rotation.set(0.25 + 0.08 * Math.sin(t * 0.7 + i), 0.35 * Math.sin(t * 0.5 + i), 0);
    o.userData.sx = x; o.userData.sy = y; o.userData.sr = size * 0.6;
  });
}
document.querySelectorAll('.nav-menu [data-go], .navbar [data-go]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault(); e.stopPropagation();
  const go = a.dataset.go;
  if (go === 'home') scroll.target = 0;
  if (go === 'works') scroll.target = WORK_AT();
  if (go === 'about') scroll.target = ABOUT_AT();
  if (go === 'gallery' || go === 'contact') a.classList.add('soon');   // not built yet
}));
// scroll progress for the capsule fill: the hero and sticker band are the first half, the projects the second
const work = { i: 0, n: 1 };
addEventListener('message', (e) => { if (e.data?.prct === 'proj') { work.i = e.data.i; work.n = e.data.n; } });
const navProgress = () => {   // hero + stickers, then the projects, then the card
  const y = scroll.y, W0 = WORK_AT();
  if (y < W0 - 2) return 0.4 * y / Math.max(1, W0);
  if (y <= W0 + 2) return 0.4 + 0.4 * (work.n > 1 ? work.i / (work.n - 1) : 1);
  return 0.8 + 0.2 * Math.min(1, (y - W0) / (END() - W0));
};
const bp = new THREE.Vector3();
const clock = document.querySelector('.f3 .num');
function heroStep(t) {
  const d = new Date(), p2 = (n) => String(n).padStart(2, '0');
  clock.textContent = `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} · ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
  const sc = frameS();
  let frameTop = (innerHeight - 832 * sc) / 2;
  // the illustration: as wide as the page inside the margins, starting under the text, hanging below the fold
  const aw = innerWidth - 2 * (MOBILE ? 20 : P.artSide * sc), ah = aw / (art.naturalWidth / art.naturalHeight || 1.44);
  if (MOBILE) {   // phone: headline + illustration as one block, centred on the screen (no empty band above or below)
    const ah0 = aw / (art.naturalWidth / art.naturalHeight || 1.44), block = (230 - 150) * sc + ah0;
    frameTop = Math.max(70, (innerHeight - block) / 2) - 150 * sc;
    root.style.setProperty('--ftop', `${frameTop}px`);
  }
  const top = frameTop + (MOBILE ? 230 : P.artTop) * sc;
  art.style.width = `${aw}px`; art.style.left = `${(innerWidth - aw) / 2}px`; art.style.top = `${top}px`;
  heroExtra = Math.max(0, top + ah + P.artPad * sc - innerHeight);
  // the two stickers either side of the headline, the same height as the company stickers
  if (h1 && scroll.y < STK_AT()) {
    const r = h1.getBoundingClientRect(), hy = r.top + r.height / 2 + scroll.y;   // in hero coordinates
    const sh = (stickers.heightPx || 120) * P.sideScale, gap = P.sideGap * sc;
    const wl = sh * (sideStk.items.find((q) => q.i === 0)?.aspect || 1.6), wr = sh * (sideStk.items.find((q) => q.i === 1)?.aspect || 1.1);
    const cx = innerWidth / 2, half = r.width / 2;
    // scattered, guerrilla: off the line, tilted (fixed random spots, so they do not jump about)
    sideStk.step(t, P, hero.on && hero.k > 0.9, { heightPx: sh, xs: [-(half + gap + wl / 2) + 18 * sc, half + gap + wr / 2 - 26 * sc], ys: [innerHeight / 2 - hy - P.sideDrop * sc, innerHeight / 2 - hy - (P.sideDrop + 30) * sc], rots: [-0.32, 0.24] });
  }
  // the badge: as you scroll off the hero, the chosen pill flies to the top centre and shrinks
  const away = hero.on ? THREE.MathUtils.smoothstep(scroll.y, P.badgeFrom * innerHeight, P.badgeTo * innerHeight) : 0;
  car.away = away;
  root.style.setProperty('--away', away);
  const src = car.items.find((o) => o.userData.id === car.chosen);
  for (const id of IDS) {
    const b = badges[id]; b.visible = !MOBILE && hero.on && hero.k > 0.9 && away > 0.001 && away < 0.985 && id === car.chosen;
    if (!b.visible) continue;
    // where the chosen one sits in the picker right now (on screen, scrolled with the hero)
    bp.copy(src.position).project(camera);
    const fx = (bp.x * 0.5 + 0.5) * innerWidth, fy = (-bp.y * 0.5 + 0.5) * innerHeight - scroll.y;
    const wc = wardC(), tx = wc.x, ty = wc.y;   // scrolling off the hero: the chosen pill flies into the wardrobe
    const k = away * away * (3 - 2 * away);
    const x = fx + (tx - fx) * k, y = fy + (ty - fy) * k;
    const fromSize = P.carSize * sc, size = fromSize + (wc.r * 1.2 - fromSize) * k;
    const cu = (2 * curCam.position.z * Math.tan(THREE.MathUtils.degToRad(curCam.fov / 2))) / innerHeight;
    b.position.set((x - innerWidth / 2) * cu, -(y - innerHeight / 2) * cu, 0);   // on the focus plane, so it lands exactly where aimed
    b.scale.setScalar(Math.max(0.0001, (size / 2) * cu));
    b.rotation.set(0.25 + 0.08 * Math.sin(t * 0.7), 0.35 * Math.sin(t * 0.5), 0);
  }
  const navOn = MOBILE ? hero.on && hero.k > 0.5 : away > 0.9;   // phone: the nav is always there once past the landing
  root.classList.toggle('nav-on', navOn);
  nav.style.top = `${P.badgeY * sc}px`; wardEl.style.top = `${P.badgeY * sc}px`;   // the nav and the wardrobe share one line
  navWaveStep(t);
  const nowT = performance.now(), wdt = Math.min(0.05, (nowT - (ward.tl || nowT)) / 1000); ward.tl = nowT;
  wardStep(t, wdt);
  nav.style.setProperty('--p', navProgress().toFixed(4));
}
let pointer = null;
addEventListener('pointermove', (e) => { pointer = e; });
function fit() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
fit(); addEventListener('resize', fit);
const timer = new THREE.Timer();
renderer.setAnimationLoop((now) => {
  timer.update(now);
  const t = timer.getElapsed();
  const key = [P.lpThick, P.lpDome, P.lpEdge].join();
  if (key !== tabletKey) { tabletKey = key; pill.geometry.dispose(); pill.geometry = tabletGeometry(); film.geometry = pill.geometry; }
  // holographic throb: the rainbow sheen swells and settles
  const throb = 0.5 + 0.5 * Math.sin(t * P.lpThrobSpeed * Math.PI * 2);
  const pulse = 1 - P.lpThrobDepth + P.lpThrobDepth * throb * throb;
  pillMat.iridescence = P.lpHolo * pulse;
  filmU.uAmt.value = P.lpHolo; filmU.uPulse.value = pulse; filmU.uT.value = t;
  pillMat.iridescenceThicknessRange = [220 + 160 * throb, 820 + 260 * throb];   // the colours drift as it pulses
  pillMat.roughness = P.lpRough; pillMat.clearcoat = P.lpShine * 0.35;

  let tx = 0, ty = 0;
  if (pointer) {
    ndc.set(pointer.clientX / innerWidth * 2 - 1, -(pointer.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(pill)[0];
    if (hit) { const l = pill.worldToLocal(hit.point.clone()); ty = l.x * P.lpTilt; tx = -l.y * P.lpTilt; }
  }
  tilt.x += (tx - tilt.x) * 0.07; tilt.y += (ty - tilt.y) * 0.07;
  pillWorld = (P.lpPx / 2) * unitsPerPx();   // diameter in screen pixels
  pill.scale.setScalar(pillWorld);
  const settle = wm.shown ? 0 : 1;   // as the o, the pill stops floating and faces you
  wm.k = (wm.k ?? 1) + (settle - (wm.k ?? 1)) * 0.08;
  pill.position.y = 0;   // his call: the landing sticker stays still (no float)
  // once revealed, the whole _prctam●l is centred: the pill moves so the word's middle is the screen's
  const L = wmL?.offsetWidth || 0, Rw = wmR?.offsetWidth || 0;
  const target = wm.shown && P.wmCentre ? ((L - Rw) / 2) * unitsPerPx() : 0;
  wm.x = (wm.x ?? 0) + (target - (wm.x ?? 0)) * P.wmCentreEase;
  pill.position.x = wm.x;
  // frame 3: the pill eases into the centre tablet; the side ones grow out from behind it
  const goal = hero.on ? 1 : 0;
  const hdt = Math.min(0.1, t - (hero.lt ?? t)); hero.lt = t;
  scrollStep(hdt);
  hero.k += (goal - hero.k) * (1 - Math.exp(-hdt * P.f3Ease * 60));   // time-based: same speed at any frame rate
  const e = hero.k * hero.k * (3 - 2 * hero.k);
  const sc = frameS();
  const RS = P.f3Row;
  const at = (i) => (i === 0 ? [640, P.arcY, P.carSize * 0.8] : [640 + (ROW[i][0] - 640) * RS, ROW[i][1], 0]);   // the pill flies into the carousel's centre
  toWorld(at(0)[0], at(0)[1], hp);
  pill.position.x += (hp.x - pill.position.x) * e;
  pill.position.y += (hp.y - pill.position.y) * e;
  pillWorld *= 1 + ((at(0)[2] * sc) / P.lpPx - 1) * e;
  disc.position.set(pill.position.x, pill.position.y, 0.2); disc.scale.setScalar(pillWorld);
  disc.visible = false;   // the spark sticker (.lp-stk) stands in for the pill (his call, 28 Nov)
  carouselStep(t, hdt, e, sc);
  side.forEach((m) => (m.visible = false));
  if (false) side.forEach((m, i) => {
    const [fx, fy, dia] = at(i + 1), lag = i < 2 ? 0.15 : 0.3;   // the outer pair comes a beat later
    const k = Math.max(0, Math.min(1, (e - lag) / (1 - lag))), kk = k * k * (3 - 2 * k);
    toWorld(fx, fy, hp);
    m.position.x = pill.position.x + (hp.x - pill.position.x) * kk;
    m.position.y = pill.position.y + (hp.y - pill.position.y) * kk;
    m.scale.setScalar(Math.max(0.0001, (dia * sc / 2) * unitsPerPx() * kk));
    m.material.uniforms.uBg.value.copy(root.dataset.theme === 'light' ? BG_LIGHT : BG_DARK);
    m.material.uniforms.uT.value = t + i * 1.7; m.material.uniforms.uPulse.value = discU.uPulse.value;
  });
  root.style.setProperty('--s', sc); 
  root.style.setProperty('--car-reach', `${P.carSpace * 1.62 + P.carSize * 0.21 + 46}px`);   // where the arrows sit
  root.style.setProperty('--arc-y', `${P.arcY + (1 - Math.cos((P.carSpace * 1.62 + P.carSize * 0.21 + 46) / P.arcR)) * P.arcR}px`);
  root.style.setProperty('--f3-dur', `${P.f3Dur}s`); root.style.setProperty('--f3-blur', `${P.f3Blur}px`);
  const breath = 0.5 + 0.5 * Math.sin(t * P.lpThrobSpeed * Math.PI * 2);
  discU.uT.value = t; discU.uPulse.value = (1 - P.lpThrobDepth) + P.lpThrobDepth * breath;
  pill.rotation.set((0.18 * Math.sin(t * P.lpSpin * 1.3) + tilt.x) * wm.k, (0.3 * Math.sin(t * P.lpSpin) + tilt.y) * wm.k, 0.05 * Math.sin(t * 0.37) * wm.k);   // mostly face-on, like the reference

  // the blast
  const age = blast.t < 0 ? -1 : (now - blast.t) / 1000;
  const env = P.exOn && age >= 0 && age < P.exDur ? drawFire(age) : (drawFire(P.exDur + 1), 0);
  rippleU.uAge.value = age; rippleU.uT.value = t;
  rippleU.uRings.value = P.rpRings; rippleU.uSpeed.value = P.rpSpeed * P.exSize * 2; rippleU.uWidth.value = P.rpWidth * P.exSize;
  rippleU.uGap.value = P.rpGap; rippleU.uFlow.value = P.rpFlow; rippleU.uBand.value = P.rpBand / Math.max(0.1, P.exSize); rippleU.uGain.value = P.rpGain;
  rippleU.uCentre.value.set(pill.position.x, pill.position.y);
  // keep the wordmark on the pill: its centre and radius in screen pixels
  screenPos.copy(pill.position).project(camera);
  if (!hero.on) {   // once it is off to the home, the wordmark and sticker just fade where they are (his call: no drift)
    root.style.setProperty('--cx', `${(screenPos.x * 0.5 + 0.5) * innerWidth}px`);
    root.style.setProperty('--cy', `${(-screenPos.y * 0.5 + 0.5) * innerHeight}px`);
  }
  root.style.setProperty('--pr', `${P.lpPx / 2}px`);
  root.style.setProperty('--wm-size', `${P.wmSize}px`); root.style.setProperty('--wm-gap', `${P.wmGap}px`);
  root.style.setProperty('--wm-nudge', `${P.wmNudge}px`); root.style.setProperty('--wm-dur', `${P.wmDur}s`);
  fire.position.y = pill.position.y;
  const shake = env * P.exShake;
  camera.position.x = (Math.random() - 0.5) * shake; camera.position.y = (Math.random() - 0.5) * shake;
  if (scroll.y < STK_AT()) renderer.render(scene, camera);   // the hero is off screen once you are past it
  stickerHost.style.height = `${STK_H()}px`;
  const workIn = scroll.y > WORK_AT() - vh() - 4 && scroll.y < ABOUT_AT() - 4;   // the work frame's top is on screen
  if (workIn !== car.workAwake) { car.workAwake = workIn; workFrame.contentWindow?.postMessage({ prct: 'awake', on: workIn }, '*'); }
  stickers.step(t, P, scroll.y > STK_AT() - vh() && scroll.y < WORK_AT());   // only while the band is on screen
  heroStep(t);
  curRenderer.render(curScene, curCam);
});

// the TUNE panel is gone (his call, 28 Nov): the values in strip/panel.js DEFAULTS are final
initScrollPanel();   // Alt+8: scroll tuning only (his call, 28 Nov)
// the cursor pills: active on the hero (not while scrolled down to the work)
const draw = initDraw({
  layer: document.getElementById('draw'), chosen: () => car.chosen, brush: () => (MOBILE ? 0 : P.brush),
  active: () => hero.on && hero.k > 0.9, scrollY: () => scroll.y,   // every section, not just the home
});
// the work section passes its pointer up: draw there too (its frame sits WORK_AT - scroll below the top)
addEventListener('message', (e) => {
  const d = e.data; if (d?.prct !== 'ptr') return;
  const y = d.y + (WORK_AT() - scroll.y);
  if (d.down) draw.down(d.x, y); else if (d.up) draw.up(); else draw.move(d.x, y);
});
window.__landing = { blast, pill, P, reveal, reset, car, get draw() { return draw; } };
