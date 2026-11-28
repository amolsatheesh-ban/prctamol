// prctamol · "worked with": a strip of die-cut stickers between the hero and the work.
// Each sticker is his PNG (stuff/experience) on chrome holographic vinyl: metal + thin-film
// rainbow that moves with the light, clearcoat with scratches, a peeled corner showing the
// white back. Laid out in one line at random angles (guerrilla). Hover: it tilts toward the
// cursor and the corner lifts.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const FILES = ['samuhum.png', 'dexif.png', 'owly.png', 'firstclub.png', 's45.png', 'zepto.png'];
const PEEL_AT = [0, 2, 1, 3, 2, 0];   // which corner peels, per sticker (index into CORNERS): mixed, never all the same

// ---------------------------------------------------------------- shared textures
function scratchMaps() {
  const S = 1024;
  const c = Object.assign(document.createElement('canvas'), { width: S, height: S }), g = c.getContext('2d');
  // roughness: smooth chrome (dark) with scuffed scratches (light)
  g.fillStyle = 'rgb(46,46,46)'; g.fillRect(0, 0, S, S);
  let seed = 11; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 9000; i++) { const v = 40 + R() * 60; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(R() * S, R() * S, 1.5, 1.5); }   // fine grain
  for (let i = 0; i < 70; i++) {   // scratches: thin, mostly in two directions, a few long ones
    const x = R() * S, y = R() * S, a = (R() < 0.6 ? -0.5 : 0.9) + (R() - 0.5) * 0.5, len = 30 + R() * (R() < 0.15 ? 600 : 160);
    g.strokeStyle = `rgba(230,230,230,${0.35 + R() * 0.5})`; g.lineWidth = 0.6 + R() * 1.4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  const rough = new THREE.CanvasTexture(c);
  rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
  // iridescence thickness: soft blobs, so the rainbow is patchy like real holo vinyl
  const d = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), h = d.getContext('2d');
  h.fillStyle = '#808080'; h.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { const x = R() * 256, y = R() * 256, r = 20 + R() * 70, v = Math.floor(R() * 255); const gr = h.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},${v},${v},.7)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); h.fillStyle = gr; h.fillRect(0, 0, 256, 256); }
  const thick = new THREE.CanvasTexture(d); thick.wrapS = thick.wrapT = THREE.MirroredRepeatWrapping;
  // holo foil crinkle (ref: the FEF crest sticker): a fine field of tiny facets. Grey = how bright
  // each facet catches the light; also turned into a normal map so the clearcoat glints on it.
  const F = 512, fc = Object.assign(document.createElement('canvas'), { width: F, height: F }), fg = fc.getContext('2d');
  fg.fillStyle = '#808080'; fg.fillRect(0, 0, F, F);
  for (let i = 0; i < 2600; i++) {
    const x = R() * F, y = R() * F, r = 3 + R() * 9, v = Math.floor(70 + R() * 150);
    fg.fillStyle = `rgba(${v},${v},${v},.55)`; fg.beginPath();
    for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283 + R(); fg.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    fg.fill();
  }
  const crinkle = new THREE.CanvasTexture(fc); crinkle.wrapS = crinkle.wrapT = THREE.RepeatWrapping; crinkle.repeat.set(3, 3);
  const px = fg.getImageData(0, 0, F, F).data, nd = new Uint8Array(F * F * 4);
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    const h = (xx, yy) => px[(((yy + F) % F) * F + ((xx + F) % F)) * 4] / 255;
    let nx = (h(x - 1, y) - h(x + 1, y)) * 2.5, ny = (h(x, y + 1) - h(x, y - 1)) * 2.5, l = Math.hypot(nx, ny, 1);
    nd.set([(nx / l * 0.5 + 0.5) * 255, (ny / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255, 255], (y * F + x) * 4);
  }
  const crinkleN = new THREE.DataTexture(nd, F, F); crinkleN.wrapS = crinkleN.wrapT = THREE.RepeatWrapping; crinkleN.repeat.set(3, 3);
  crinkleN.generateMipmaps = true; crinkleN.minFilter = THREE.LinearMipmapLinearFilter; crinkleN.needsUpdate = true;
  return { rough, thick, crinkle, crinkleN };
}

// downscale a big PNG, and for each corner find how far in along its diagonal the sticker starts
const CORNERS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];   // top-right, top-left, bottom-left, bottom-right (x, y up)
function prepare(img) {
  // crop to the artwork itself (the exports carry empty transparent margins), so "same height" means the same visible height
  const scan = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }).getContext('2d', { willReadFrequently: true });
  scan.drawImage(img, 0, 0);
  const sa = scan.getImageData(0, 0, img.width, img.height).data;
  let x0 = img.width, y0 = img.height, x1 = 0, y1 = 0;
  for (let y = 0; y < img.height; y += 2) for (let x = 0; x < img.width; x += 2) if (sa[(y * img.width + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const cw = Math.max(1, x1 - x0 + 2), ch = Math.max(1, y1 - y0 + 2);
  const M = 1024, k = Math.min(1, M / Math.max(cw, ch));
  const w = Math.round(cw * k), h = Math.round(ch * k);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, x0, y0, cw, ch, 0, 0, w, h);
  const a = g.getImageData(0, 0, w, h).data;
  const starts = CORNERS.map(([sx, sy]) => {
    for (let s = 0; s < 0.5; s += 0.005) {
      const x = Math.round(sx > 0 ? (1 - s) * (w - 1) : s * (w - 1)), y = Math.round(sy > 0 ? s * (h - 1) : (1 - s) * (h - 1));
      if (a[(y * w + x) * 4 + 3] > 128) return s;
    }
    return 0.5;
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { tex: t, aspect: w / h, starts };
}

// a plane (2 high, 2 x aspect wide) whose chosen corner curls back along a 45-degree fold
function peelGeometry(aspect) {
  const W = 2 * aspect, H = 2;
  const g = new THREE.PlaneGeometry(W, H, 64, 32);
  g.userData = { W, H, base: g.attributes.position.array.slice() };
  return g;
}
function peel(g, depth, lift, sx, sy) {   // depth: how far the fold reaches in, as a fraction of the diagonal
  const { W, H, base } = g.userData, p = g.attributes.position.array;
  const n = new THREE.Vector2(sx * W, sy * H).normalize();   // toward the corner along the diagonal
  const corner = (sx * W / 2) * n.x + (sy * H / 2) * n.y;
  const fold = corner - depth * Math.hypot(W, H);
  const R = 0.07 + 0.05 * lift, ang = Math.PI * (0.8 + 0.12 * lift);
  for (let i = 0; i < p.length; i += 3) {
    const x = base[i], y = base[i + 1], d = x * n.x + y * n.y - fold;
    if (d <= 0) { p[i] = x; p[i + 1] = y; p[i + 2] = 0; continue; }
    const arc = R * ang, s2 = Math.min(d, arc), th = s2 / R;
    let along = R * Math.sin(th), up = R * (1 - Math.cos(th));
    if (d > arc) { const rest = d - arc; along += Math.cos(ang) * rest; up += Math.sin(ang) * rest; }
    p[i] = x - d * n.x + along * n.x; p[i + 1] = y - d * n.y + along * n.y; p[i + 2] = up;
  }
  g.attributes.position.needsUpdate = true; g.computeVertexNormals();
}

export function initStickers({ host, base = '../experience-stickers/', files = FILES, peelAt = PEEL_AT, tilt = 1 }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;   // keeps the artwork's colours saturated (ACES washed them out) renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.append(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  cam.position.set(0, 0, 14);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 2); scene.add(key);
  const maps = scratchMaps();
  const items = [];
  const rnd = (() => { let a = 7; return () => ((a = (a * 16807) % 2147483647) / 2147483647); })();
  // the underside of the peel is bare chrome, not white paper
  const backMat = new THREE.MeshPhysicalMaterial({ emissive: 0xc8ccd2, emissiveIntensity: 0.55, color: 0xd9dee5, metalness: 1, roughness: 0.16, envMapIntensity: 1.5, iridescence: 1, iridescenceIOR: 2.3, iridescenceThicknessRange: [280, 760], iridescenceThicknessMap: maps.thick, side: THREE.BackSide });   // the strip foil

  files.forEach((f, i) => {
    const img = new Image();
    img.onload = () => {
      const { tex, aspect, starts } = prepare(img);
      const geo = peelGeometry(aspect);
      // Vinyl holo sticker (ref: FEF crest). The printed colours stay deep and saturated (lit from
      // within, so a dark room cannot grey them out); the white parts become holographic foil:
      // bright near-white with a rainbow that shifts across tiny crinkle facets and with the view.
      // Everything carries the crinkle texture and the scratches under a glossy clearcoat. No glow, no halo.
      // the sticker exactly as in his file: unlit, no tone mapping, no effects (his call)
      const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.FrontSide, toneMapped: false });
      const back = backMat.clone(); back.map = tex; back.alphaTest = 0.5; back.transparent = true;   // same die-cut, white back
      back.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n  diffuseColor.a *= texture2D( map, vMapUv ).a;\n#endif'); };
      const front = new THREE.Mesh(geo, mat), rear = new THREE.Mesh(geo, back);
      const grp = new THREE.Group(); grp.add(rear, front); scene.add(grp);
      const corner = peelAt[i % peelAt.length], [sx, sy] = CORNERS[corner];   // each sticker peels from its own corner
      const it = { grp, geo, start: starts[corner], sx, sy, aspect, i, rot: (rnd() - 0.5) * 0.62, dy: (rnd() - 0.5) * 0.3, lift: 0, liftT: 0 };
      // no peel (his call): the sticker lies flat
      items.push(it);
    };
    img.src = base + f;
  });

  const ptr = { x: -9999, y: -9999 }, ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; });
  function fit() { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  fit(); addEventListener('resize', fit);

  let compiled = false;
  function step(t, P, visible, layout) {
    if (items.length === files.length && !layout) {   // keep heightPx current even off screen, so other groups can match it
      const sumA0 = items.reduce((q, it) => q + it.aspect, 0);
      api.heightPx = Math.min(P.stkSize, (host.clientWidth - 2 * (P.margin ?? 100) - P.stkGap * (items.length - 1)) / sumA0);
    }
    if (!visible || items.length < files.length) return;
    if (host.clientHeight !== renderer.domElement.clientHeight || host.clientWidth !== renderer.domElement.clientWidth) fit();
    if (!compiled) { renderer.compile(scene, cam); compiled = true; }
    const u = (2 * cam.position.z * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) / host.clientHeight;
    const gap = P.stkGap * u, sorted = [...items].sort((a, b) => a.i - b.i);
    // all the same height, laid out by their own widths with even gaps; never wider than the screen (minus the margins)
    const sumA = sorted.reduce((s, it) => s + it.aspect, 0), room = (host.clientWidth - 2 * (P.margin ?? 100)) * u - gap * (sorted.length - 1);
    const hgt = layout?.heightPx ? layout.heightPx * u : Math.min(P.stkSize * u, room / sumA);
    api.heightPx = hgt / u;   // so other sticker groups can match this size
    const total = sumA * hgt + gap * (sorted.length - 1);
    let x = -total / 2;
    key.position.set(Math.sin(t * 0.4) * 6, 4 + Math.cos(t * 0.3) * 2, 6);   // the light drifts: the holo sheen moves, the stickers do not
    const b = renderer.domElement.getBoundingClientRect();
    ndc.set((ptr.x - b.left) / b.width * 2 - 1, -((ptr.y - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const hit = ray.intersectObjects(items.map((q) => q.grp), true)[0];
    // phone: one row of six is far too small, so they sit in a 2-column grid, each as big as its cell allows
    const grid = !layout && host.clientWidth < 760, cols = 2, rows = Math.ceil(sorted.length / cols);
    const cellW = (host.clientWidth - 32 - P.stkGap * 0.4 * (cols - 1)) / cols, cellH = (host.clientHeight * 0.86) / rows;
    for (const it of sorted) {
      if (grid) {
        const k = sorted.indexOf(it), c = k % cols, r = Math.floor(k / cols);
        const h = Math.min(cellH * 0.78, (cellW * 0.86) / it.aspect) * u;
        const cx = (16 + cellW * (c + 0.5) + P.stkGap * 0.4 * c - host.clientWidth / 2) * u, cy = (host.clientHeight * 0.43 - cellH * (r + 0.5)) * u;
        it.grp.position.set(cx, cy, it.i * 0.02); it.grp.scale.setScalar(h / 2);
        it.grp.rotation.set(0, 0, it.rot * P.stkAngle * tilt);
        continue;
      }
      const w = it.aspect * hgt;
      if (layout?.xs) it.grp.position.set(layout.xs[it.i] * u, (layout.ys?.[it.i] ?? 0) * u, it.i * 0.02);   // placed by the caller (px from the centre)
      else { it.grp.position.set(x + w / 2, it.dy * hgt, it.i * 0.02); x += w + gap; }
      it.grp.scale.setScalar(hgt / 2);
      it.grp.rotation.set(0, 0, it.rot * P.stkAngle * tilt);   // static: only the peel moves
      const sh = it.grp.children[1].material.userData.sh;
      if (sh) { sh.uniforms.stkTime.value = t; sh.uniforms.stkFoil.value = P.stkFoil; sh.uniforms.stkInk.value = P.stkInk; }
      const over = hit && it.grp.children.includes(hit.object);
      it.liftT = over ? 1 : 0; it.lift += (it.liftT - it.lift) * 0.14;

    }
    renderer.render(scene, cam);
  }
  const api = { step, heightPx: 150, items };
  return api;
}
