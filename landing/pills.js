// prctamol · drawing with the chosen cursor object. Each object has its own line: cherry =
// jelly strawberry, skull = chalky white, coin = gold pixels, button = red stitches... A stroke
// stays for 10 s after you finish it, then fades out (his call: the one place lines fade).
// Esc wipes everything at once.

const PALETTE = ['#7cf03a', '#c9f24a', '#f3f25a', '#ffc23d', '#ff9a3c'];
const PATHED = { smiley: 1, cat: 1, cherry: 1, eight: 1, googly: 1, button: 1 };   // drawn as one smooth path
const STAY = 10000, FADE = 900;

function rng(seed) { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function path(g, id, pts, w, light) {
  if (pts.length < 2) return;
  const line = (col, width, dx = 0, dy = 0, dash) => {
    g.save(); g.strokeStyle = col; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
    if (dash) g.setLineDash(dash);
    g.beginPath(); g.moveTo(pts[0].x + dx, pts[0].y + dy);
    for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i].x + dx, pts[i].y + dy, (pts[i].x + pts[i + 1].x) / 2 + dx, (pts[i].y + pts[i + 1].y) / 2 + dy);
    const e = pts[pts.length - 1]; g.lineTo(e.x + dx, e.y + dy); g.stroke(); g.restore();
  };
  switch (id) {
    case 'smiley': line('#b98200', w * 1.15); line('#ffd21a', w); line('rgba(255,250,200,.7)', w * 0.22, -w * 0.18, -w * 0.18); break;
    case 'cat': line('#e0709a', w * 1.2); line('#ffa8c8', w); line('#ffe0ec', w * 0.25); break;
    case 'cherry': line('rgba(150,0,25,.95)', w * 1.25); line('rgba(220,20,50,.95)', w); line('rgba(255,150,165,.8)', w * 0.26, -w * 0.18, -w * 0.18); break;
    case 'eight': line(light ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.28)', w * 1.3); line('#050505', w * 1.1); line('rgba(255,255,255,.6)', w * 0.18, -w * 0.2, -w * 0.2); break;
    case 'googly': line('#f4f4f4', w * 0.95); line('#0b0b0b', w * 0.55); break;
    case 'button': line('#2a6bff', w * 0.5, 0, 0, [w * 1.1, w * 0.9]); break;
  }
}

// stamped styles: worked out once as the line grows, replayed every frame
function stamp(s, a, b, w, light) {
  const ops = s.ops, R = s.rand, len = Math.hypot(b.x - a.x, b.y - a.y);
  s.dist += len;
  if (s.id === 'prct') ops.push(['seg', a, b, w, PALETTE[Math.floor(s.dist / 40) % PALETTE.length]]);
  if (s.id === 'skull') {
    const n = Math.max(1, Math.round(len / 1.5));
    for (let i = 0; i < n; i++) {
      const k = i / n, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k;
      for (let j = 0; j < 6; j++) {
        const ox = (R() - 0.5) * w, oy = (R() - 0.5) * w;
        ops.push(['rect', x + ox, y + oy, 1.6, light ? `rgba(150,140,120,${0.25 + R() * 0.3})` : `rgba(245,240,226,${0.35 + R() * 0.5})`]);
        if (light && j < 3) ops.push(['rect', x + ox * 0.7, y + oy * 0.7, 1.4, 'rgba(255,255,255,.9)']);
      }
    }
  }
  if (s.id === 'coin') {
    const P = Math.max(4, Math.round(w * 0.6)), n = Math.max(1, Math.round(len / P));
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = Math.round((a.x + (b.x - a.x) * k) / P) * P, y = Math.round((a.y + (b.y - a.y) * k) / P) * P;
      ops.push(['rect', x - P / 2 + 2, y - P / 2 + 2, P, '#9a5200'], ['rect', x - P / 2, y - P / 2, P, '#ffcc1a'], ['rect', x - P / 2, y - P / 2, P / 2, '#ffe98a']);
    }
  }
}

// Points are kept in page coordinates (screen y + how far the page is scrolled), so a drawing stays
// where it was drawn when the page moves. The work section (in its frame) feeds its pointer in via down/move/up.
export function initDraw({ layer, active, chosen, brush, scrollY = () => 0 }) {
  const g = layer.getContext('2d');
  const strokes = [];
  let cur = null;
  const light = () => document.documentElement.dataset.theme === 'light';
  const skip = (e) => e.target.closest?.('.tune, .tune-btn, a, button, .nav-menu');
  function down(x, y) {
    const p = { x, y: y + scrollY() };
    cur = { id: chosen(), pts: [p], ops: [], dist: 0, w: brush(), rand: rng(strokes.length * 977 + 13), end: 0, light: light() };
    strokes.push(cur);
    stamp(cur, p, { x: p.x + 0.01, y: p.y + 0.01 }, cur.w, cur.light);
  }
  function move(x, y) {
    if (!cur) return;
    const p = { x, y: y + scrollY() }, last = cur.pts[cur.pts.length - 1];
    if (Math.hypot(p.x - last.x, p.y - last.y) < 1) return;
    cur.pts.push(p); stamp(cur, last, p, cur.w, cur.light);
  }
  function up() { if (cur) cur.end = performance.now(); cur = null; }
  addEventListener('pointerdown', (e) => { if (active() && e.button === 0 && !skip(e) && !e.__onObject) down(e.clientX, e.clientY); });
  addEventListener('pointermove', (e) => move(e.clientX, e.clientY));
  addEventListener('pointerup', up);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') strokes.length = 0; });
  const fit = () => { const k = devicePixelRatio; layer.width = innerWidth * k; layer.height = innerHeight * k; };
  fit(); addEventListener('resize', fit);

  function frame(now) {
    const k = devicePixelRatio;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, layer.width, layer.height); g.setTransform(k, 0, 0, k, 0, -k * scrollY());
    for (let i = strokes.length - 1; i >= 0; i--) {
      const s = strokes[i];
      const age = s.end ? now - s.end : 0, alpha = age < STAY ? 1 : 1 - (age - STAY) / FADE;
      if (alpha <= 0) { strokes.splice(i, 1); continue; }
      g.globalAlpha = alpha;
      if (PATHED[s.id]) { path(g, s.id, s.pts, s.w, s.light); continue; }
      for (const op of s.ops) {
        if (op[0] === 'rect') { g.fillStyle = op[4]; g.fillRect(op[1], op[2], op[3], op[3]); }
        else { g.strokeStyle = op[4]; g.lineWidth = op[3]; g.lineCap = 'round'; g.beginPath(); g.moveTo(op[1].x, op[1].y); g.lineTo(op[2].x, op[2].y); g.stroke(); }
      }
    }
    g.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { down, move, up, get drawing() { return !!cur; } };
}
