// prctamol · the cursor objects as real 3D models (refs/cursor-pills). Each factory returns a
// group fitted to a unit sphere, facing +z. userData: pupils (googly), eyes (cat, for blinking),
// mats (every material with its base colour, so the carousel can dim the ones set back).
import * as THREE from 'three';

const phys = (o) => new THREE.MeshPhysicalMaterial(o);
const canvasTex = (w, h, draw) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

// a round tablet: domed faces, rounded edge; planar UVs through the face so prints sit right
function tablet({ thick = 0.36, edge = 0.14, dome = 0.07 } = {}) {
  const R = 1, H = thick / 2, rc = Math.min(edge, H * 0.98), flat = R - rc, pts = [];
  for (let i = 0; i <= 20; i++) { const q = i / 20; pts.push(new THREE.Vector2(q * flat, H + dome * (1 - q * q))); }
  for (let i = 1; i <= 14; i++) { const th = Math.PI / 2 - (i / 14) * Math.PI / 2; pts.push(new THREE.Vector2(flat + Math.cos(th) * rc, H - rc + Math.sin(th) * rc)); }
  for (let i = 1; i <= 14; i++) { const th = -(i / 14) * Math.PI / 2; pts.push(new THREE.Vector2(flat + Math.cos(th) * rc, -H + rc + Math.sin(th) * rc)); }
  for (let i = 1; i <= 20; i++) { const q = 1 - i / 20; pts.push(new THREE.Vector2(q * flat, -H - dome * (1 - q * q))); }
  const g = new THREE.LatheGeometry(pts.reverse(), 96);
  g.rotateX(Math.PI / 2);
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / 2 + 0.5; uv[i * 2 + 1] = p.getY(i) / 2 + 0.5; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
}

// Guerrilla look (his: "too 3D and plain"): flat 3-step comic shading, a thick black ink outline
// (inverted hull), and a halftone dot pattern in the shadows, like a screen-printed sticker / his ink drawing.
const TOON = (() => { const t = new THREE.DataTexture(new Uint8Array([165, 165, 165, 255, 215, 215, 215, 255, 255, 255, 255, 255]), 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const INK = new THREE.MeshBasicMaterial({ color: 0x0a0a0a, side: THREE.BackSide, toneMapped: false });
INK.visible = false;   // no outline round the objects (his call, 28 Nov); the hull stays built so it can come back
INK.onBeforeCompile = (sh) => {   // push the hull out along the normals: a constant-width ink line
  sh.uniforms.inkW = { value: 0.07 }; INK.userData.sh = sh;
  sh.vertexShader = 'uniform float inkW;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * inkW;');
};
function toonify(m) {
  const o = m.material;
  if (!o || o.transparent || o.transmission) return;   // glass (the googly domes) stays glass
  const t = new THREE.MeshToonMaterial({ color: o.color, map: o.map || null, gradientMap: TOON, emissive: o.emissive || 0x000000, emissiveMap: o.emissiveMap || null, emissiveIntensity: o.emissiveIntensity ?? 1, alphaTest: o.alphaTest || 0, toneMapped: false });
  t.userData = { ...o.userData };
  t.onBeforeCompile = (sh) => {   // halftone dots where it falls into shadow
    sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', [
      '#include <dithering_fragment>',
      '  float lum = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));',
      '  vec2 hp = gl_FragCoord.xy / 4.0; vec2 hc = fract(hp) - 0.5;',
      '  float dotR = clamp(0.55 - lum, 0.0, 0.5);',
      '  gl_FragColor.rgb *= 1.0 - 0.25 * step(length(hc), dotR * 0.8);',
    ].join('\n'));
  };
  m.material = t;
}
function guerrilla(group, radius) {
  const add = [];
  group.traverse((c) => {
    if (!c.isMesh) return;
    toonify(c);
    if (c.isInstancedMesh || c.material.transparent) return;
    const hull = new THREE.Mesh(c.geometry, INK); hull.renderOrder = -1;
    add.push([c, hull]);
  });
  // the ink width is set in this object's own units, so every object gets the same line once normalised
  for (const [c, hull] of add) { c.add(hull); }
  INK.userData.radius = radius;
}

function fit(group) {   // centre it and scale it into a unit sphere
  group.updateMatrixWorld(true);
  const box = new THREE.Box3();
  group.traverse((c) => {   // instanced meshes (the voxel coin) are measured by their instances, not one cell
    if (c.isInstancedMesh) { c.computeBoundingBox(); box.union(c.boundingBox.clone().applyMatrix4(c.matrixWorld)); }
    else if (c.isMesh) box.expandByObject(c);
  });
  const s = new THREE.Sphere();
  box.getBoundingSphere(s);
  const wrap = new THREE.Group();
  // normalise inside: the outer group's scale belongs to whoever places it (the carousel, the cursor)
  group.scale.setScalar(1 / s.radius); group.position.copy(s.center).multiplyScalar(-1 / s.radius); wrap.add(group);
  guerrilla(group, s.radius);
  const mats = [];
  wrap.traverse((o) => { if (o.material && !mats.some((m) => m.mat === o.material)) mats.push({ mat: o.material, base: o.material.color.clone() }); });
  wrap.userData = { ...group.userData, mats };
  return wrap;
}

const BUILD = {
  prct() {
    const tex = canvasTex(256, 256, (g, w) => {
      const gr = g.createRadialGradient(w * 0.46, w * 0.4, 0, w / 2, w / 2, w / 2);
      gr.addColorStop(0, '#7cf03a'); gr.addColorStop(0.45, '#f3f25a'); gr.addColorStop(0.8, '#ffc23d'); gr.addColorStop(1, '#ff9a3c');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
    });
    const mat = phys({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.45, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2 });
    mat.userData.glow = 0.45;   // keeps the gradient vivid under the studio light
    const m = new THREE.Mesh(tablet(), mat);
    return fit(new THREE.Group().add(m));
  },
  smiley() {
    const tex = canvasTex(256, 256, (g, w) => {
      g.fillStyle = '#ffd21a'; g.fillRect(0, 0, w, w);
      g.fillStyle = '#2a1a00';
      g.beginPath(); g.ellipse(w * 0.36, w * 0.4, w * 0.045, w * 0.085, 0, 0, 7); g.ellipse(w * 0.64, w * 0.4, w * 0.045, w * 0.085, 0, 0, 7); g.fill();
      g.lineWidth = w * 0.05; g.lineCap = 'round'; g.strokeStyle = '#2a1a00';
      g.beginPath(); g.arc(w / 2, w * 0.5, w * 0.24, 0.45, Math.PI - 0.45); g.stroke();
    });
    const m = new THREE.Mesh(tablet({ dome: 0.1 }), phys({ map: tex, roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.1 }));
    return fit(new THREE.Group().add(m));
  },
  skull() {
    const bone = phys({ color: 0xd9ccaf, roughness: 0.82, sheen: 0.4, sheenColor: 0xffffff });   // chalky, like the 3D-printed one
    const dark = phys({ color: 0x1a120a, roughness: 1 });
    const g = new THREE.Group();
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), bone); cranium.scale.set(0.95, 0.88, 1); g.add(cranium);
    const face = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), bone); face.scale.set(0.66, 0.5, 0.62); face.position.set(0, -0.55, 0.32); g.add(face);
    for (const s of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), bone); cheek.position.set(s * 0.5, -0.38, 0.58); g.add(cheek);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.27, 24, 16), dark); eye.scale.set(1, 1.05, 0.6); eye.position.set(s * 0.36, -0.14, 0.82); g.add(eye);
    }
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 3), dark); nose.rotation.set(0.25, 0, Math.PI); nose.position.set(0, -0.44, 0.9); g.add(nose);
    for (let i = -2; i <= 2; i++) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.17, 0.08), bone); t.position.set(i * 0.12, -0.8, 0.82 - Math.abs(i) * 0.05); t.rotation.y = i * 0.18; g.add(t);
      const gap = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.17, 0.09), dark); gap.position.set(i * 0.12 + 0.06, -0.8, 0.82 - Math.abs(i) * 0.05); gap.rotation.y = i * 0.18; g.add(gap);
    }
    return fit(g);
  },
  cat() {
    const white = phys({ color: 0xffa8c8, roughness: 0.45, clearcoat: 0.3 }), black = phys({ color: 0x0b0b0b, roughness: 0.4 });   // pink (his call)
    const g = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), white); head.scale.set(1.18, 0.95, 0.85); g.add(head);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.7, 32), white); ear.position.set(s * 0.66, 0.78, 0); ear.rotation.z = -s * 0.42; g.add(ear);
    }
    const eyes = [-1, 1].map((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), black); e.scale.z = 0.45; e.position.set(s * 0.45, 0.02, 0.8); g.add(e); return e; });
    const mouth = new THREE.CatmullRomCurve3([[-0.3, -0.18], [-0.22, -0.31], [-0.1, -0.31], [0, -0.21], [0.1, -0.31], [0.22, -0.31], [0.3, -0.18]].map(([x, y]) => new THREE.Vector3(x, y, 0.81 - x * x * 0.4)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(mouth, 48, 0.035, 8, false), black));
    g.userData.eyes = eyes;
    return fit(g);
  },
  coin() {   // the pixel coin, built from voxels
    const art = [];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d < 7.6) art.push([x, y, d > 6.6 ? 0 : d > 5.6 ? 1 : (x + y) % 5 === 0 ? 3 : 2, 0]);
    }
    const S = ['..xx..', '.xxxx.', 'x.xx..', '.xxx..', '..xxx.', '..xx.x', 'xxxxx.', '..xx..'];
    S.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'x') { const a = art.find((p) => p[0] === 5 + i && p[1] === 4 + j); if (a) { a[2] = 4; a[3] = 1; } } }));
    const cols = [0x7a4300, 0xffb000, 0xffcc1a, 0xffe46b, 0xc86a00];
    const g = new THREE.Group();
    cols.forEach((c, ci) => {
      const cells = art.filter((p) => p[2] === ci); if (!cells.length) return;
      const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), phys({ color: c, metalness: 0.55, roughness: 0.35, clearcoat: 0.4 }), cells.length);
      const m = new THREE.Matrix4();
      cells.forEach(([x, y, , raised], k) => { const d = ci === 0 ? 2.2 : 2 + raised * 0.7; m.makeScale(1, 1, d); m.setPosition(x - 7.5, 7.5 - y, raised * 0.35); mesh.setMatrixAt(k, m); });
      g.add(mesh);
    });
    // the voxels are laid out round the origin already: 16 x 16 cells, so its sphere is ~11.3 cells
    return fit(g);
  },
  googly() {   // just the two googly eyes
    const g = new THREE.Group(), pupils = [];
    const base = phys({ color: 0xfbfbfb, roughness: 0.35 }), pupil = phys({ color: 0x080808, roughness: 0.3 });
    const dome = phys({ color: 0xffffff, transmission: 1, roughness: 0.04, thickness: 0.2, ior: 1.4, clearcoat: 1, transparent: true, opacity: 0.35 });
    for (const s of [-1, 1]) {
      const eye = new THREE.Group(); eye.position.x = s * 1.1;
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.22, 48), base); disc.rotation.x = Math.PI / 2; eye.add(disc);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 40), pupil); p.rotation.x = Math.PI / 2; p.position.z = 0.17; eye.add(p); pupils.push(p);
      const d = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), dome); d.rotation.x = Math.PI / 2; d.scale.set(1, 0.42, 1); d.position.z = 0.11; eye.add(d);
      g.add(eye);
    }
    g.userData.pupils = pupils;
    return fit(g);
  },
  button() {
    const shape = new THREE.Shape().absarc(0, 0, 1, 0, Math.PI * 2);
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) shape.holes.push(new THREE.Path().absarc(x * 0.27, y * 0.27, 0.12, 0, Math.PI * 2, true));
    const red = phys({ color: 0x1f5fe0, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });   // blue (his call)
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 8, curveSegments: 64 }), red);
    body.position.z = -0.09;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.12, 20, 96), red); rim.position.z = 0.22;
    return fit(new THREE.Group().add(body, rim));
  },
  cherry() {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const q = i / 40, a = q * Math.PI;
      let x = Math.sin(a) * (1 + 0.06 * Math.sin(a * 2)), y = -Math.cos(a) * 0.92;
      y -= 0.32 * THREE.MathUtils.smoothstep(q, 0.78, 1);   // the dimple where the stem goes in
      pts.push(new THREE.Vector2(Math.max(0.0001, x), y));
    }
    const red = phys({ color: 0xa8001a, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.5, sheenColor: 0xff4060 });
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), red);
    const stem = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.55, 0), new THREE.Vector3(0.06, 1.05, 0.02), new THREE.Vector3(0.25, 1.55, 0), new THREE.Vector3(0.6, 1.85, -0.05)]);
    const s = new THREE.Mesh(new THREE.TubeGeometry(stem, 40, 0.045, 10, false), phys({ color: 0x6b4a1e, roughness: 0.7 }));
    return fit(new THREE.Group().add(body, s));
  },
  eight() {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), phys({ color: 0x0a0a0a, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }));
    const tex = canvasTex(256, 256, (g, w) => {
      g.clearRect(0, 0, w, w); g.fillStyle = '#f7f7f2'; g.beginPath(); g.arc(w / 2, w / 2, w * 0.47, 0, 7); g.fill();
      g.fillStyle = '#111'; g.font = `700 ${w * 0.56}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('8', w / 2, w * 0.53);
    });
    const A = 0.5;   // the white circle: a cap of the sphere facing +z
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.004, 48, 24, Math.PI / 2 - A, A * 2, Math.PI / 2 - A, A * 2),
      phys({ map: tex, transparent: true, alphaTest: 0.5, roughness: 0.2, clearcoat: 1 }));
    const g = new THREE.Group().add(ball, cap);
    g.rotation.set(-0.25, 0.3, 0);   // the 8 sits up and to the right, like the reference
    return fit(new THREE.Group().add(g));
  },
};

// the outline follows the theme: a white die-cut sticker border on dark, black ink on light
export function setInk(theme) { INK.color.set(theme === 'light' ? 0x0a0a0a : 0xf3f0e8); }
export const IDS = ['prct', 'smiley', 'skull', 'cat', 'coin', 'googly', 'button', 'cherry', 'eight'];
export const makeObject = (id) => BUILD[id]();
