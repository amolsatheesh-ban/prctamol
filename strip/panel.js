// TUNE panel (button top right, or press T): live sliders for the strip.
// Values save in this browser; COPY JSON gives the final set to bake in.

export const DEFAULTS = {
  // idle float
  driftY: 0.04, driftX: 0.025, driftSpeed: 0.82, float: 0.012, floatSpeed: 0.2,
  // hover tilt
  tiltLR: 0.07, tiltUD: 0.05, tiltEase: 0.15,
  // holographic foil
  holo: 1, holoIOR: 1.85, holoMin: 130, holoMax: 350, foilRough: 0.29, foilReflect: 0.9, holoShift: 1.6,
  // light
  expDark: 0.74, expLight: 0.82, env: 1.2, envRotX: -0.28, envRotY: 0.55, sweep: 0, glow: 0.34,
  // the pill (work page, left)
  jelly: 0.5, jellyFlow: 0.35, jellyScale: 1, frost: 4, rim: 1, slideSec: 3.2, sideImage: 0.85, milk: 0.3,
  pW: 1.45, pH: 0.9667, pD: 1.6, defocus: 0.45,
  pScale: 1.38, pRound: 0.6, viewYaw: 0.42, viewPitch: 0.3, pLift: 0,
  pFloat: 0.06, pFloatSpeed: 0.8, pSway: 0.05, pSwaySpeed: 0.5, pTiltLR: 0.25, pTiltUD: 0.15, pTiltEase: 0.06,
  springK: 0.12, springDamp: 0.78, enterScale: 0.72, qTurn: 0, qVisible: 3, behindOpacity: 1, scrollNeed: 100, scrollGap: 0.25,
  // the strip's size on the work page
  stripScale: 1.1,
  // landing: the pill
  lpPx: 46, lpThick: 0.32, lpDome: 0.03, lpEdge: 0.12, lpHolo: 0.9, lpThrobSpeed: 0.5, lpThrobDepth: 0.75, lpRough: 0.68, lpShine: 0.6,
  lpFloat: 0.08, lpFloatSpeed: 0.9, lpSpin: 0.25, lpTilt: 0.35,
  // landing: the explosion behind it
  rpRings: 2, rpSpeed: 3.9, rpWidth: 1.6, rpGap: 0.3, rpFlow: 0.4, rpBand: 0.6, rpGain: 1,
  wmSize: 64, wmGap: 4, wmNudge: 0, wmDur: 0.9, wmDelay: 0.12, wmCentre: 1, wmCentreEase: 0.06, exOn: 0, f3Delay: 1.8, f3Dur: 0.9, f3Blur: 24, f3Ease: 0.05, scrollSpeed: 1.6, scrollEase: 0.12, f3Row: 0.62, carSize: 160, carSpace: 150, curSize: 44, stkSize: 150, stkGap: 70, stkAngle: 1, stkH: 0.28, stkFoil: 1, stkInk: 0.55, arcY: 160, arcR: 560, artTop: 440, artSide: 220, artPad: 20, sideGap: 40, sideScale: 1.35, sideDrop: 70, badgeFrom: 0.05, badgeTo: 0.55, badgeY: 47, badgeSize: 34, brush: 5,
  exSize: 0.5, exDur: 1, exFps: 12, exSpikes: 16, exLen: 2.6, exWidth: 0.2, exJag: 0.7, exShards: 12, exShardSpeed: 3.2,
  exGlow: 3.2, exHue: 8, exShake: 0.06,
  // layout
  margin: 100,
  posX: 0, posY: 60, stackScale: 0.8, stackAngle: 12, rowSpacing: 3.9, rowBack: 0,
};

// [key, label, min, max, step]
const GROUPS = [
  ['LANDING · PILL', [
    ['lpPx', 'size (px across; the o of 64 px text ≈ 46)', 16, 400, 1], ['lpThick', 'thickness', 0.1, 0.8, 0.01], ['lpDome', 'dome of the faces', 0, 0.4, 0.01], ['lpEdge', 'edge roundness', 0.02, 0.4, 0.01],
    ['lpHolo', 'holographic amount', 0, 1, 0.01], ['lpThrobSpeed', 'holo throb speed (per s)', 0, 3, 0.01], ['lpThrobDepth', 'holo throb depth', 0, 1, 0.01],
    ['lpRough', 'chalkiness (roughness)', 0.1, 1, 0.01], ['lpShine', 'shine', 0, 2.5, 0.05],
    ['lpFloat', 'float height', 0, 0.4, 0.005], ['lpFloatSpeed', 'float speed', 0, 2.5, 0.01], ['lpSpin', 'idle turn', 0, 1, 0.01], ['lpTilt', 'hover tilt', 0, 1, 0.01],
  ]],
  ['LANDING · RIPPLE (click anywhere · R resets)', [
    ['rpRings', 'rings', 1, 8, 1], ['rpSpeed', 'ring speed', 0.5, 10, 0.1], ['rpWidth', 'ring width / blur', 0.2, 5, 0.05], ['rpGap', 'time between rings (s)', 0, 0.8, 0.01],
    ['rpFlow', 'holo flow speed', 0, 2, 0.01], ['rpBand', 'holo band size', 0.2, 4, 0.05], ['rpGain', 'brightness', 0.1, 2.5, 0.05],
  ]],
  ['LANDING · WORDMARK _prctamol', [
    ['wmSize', 'text size (px)', 16, 200, 1], ['wmGap', 'gap around the pill (px)', -20, 40, 1], ['wmNudge', 'text up / down (px)', -30, 30, 1],
    ['wmDur', 'slide-out time (s)', 0.2, 3, 0.05], ['wmDelay', 'starts after click (s)', 0, 2, 0.05],
    ['wmCentre', 'centre the word after (0 / 1)', 0, 1, 1], ['wmCentreEase', 'centring speed', 0.01, 0.3, 0.005],
  ]],
  ['LANDING · HERO (frame 3 · scroll goes to work)', [
    ['f3Delay', 'hero comes after the word (s)', 0.3, 6, 0.05], ['f3Dur', 'blur swap time (s)', 0.2, 3, 0.05], ['f3Blur', 'blur amount (px)', 0, 80, 1],
    ['f3Ease', 'pill grows into the row: speed', 0.01, 0.3, 0.005], ['f3Row', 'pill row size', 0.3, 1.2, 0.01],
    ['scrollSpeed', 'scroll speed', 0.2, 3, 0.05], ['scrollEase', 'scroll smoothing (lower = smoother)', 0.02, 0.5, 0.005],
  ]],
  ['LANDING · CURSOR OBJECTS (click or ← → to choose · drag to draw · Esc wipes)', [
    ['carSize', 'centre object size (px)', 40, 300, 1], ['carSpace', 'spacing (px)', 60, 400, 1],
    ['curSize', 'cursor size (px)', 16, 120, 1], ['brush', 'line thickness (px)', 2, 60, 1],
  ]],
  ['LANDING · STICKERS (worked with)', [
    ['stkSize', 'sticker height (px)', 60, 400, 1], ['stkGap', 'space between (px)', 0, 300, 1], ['stkH', 'section height (screens)', 0.2, 1, 0.01], ['stkFoil', 'holo foil brightness (whites)', 0, 2, 0.05], ['stkInk', 'colour brightness', 0, 1.5, 0.05], ['stkAngle', 'messiness (angle)', 0, 2, 0.01],
  ]],
  ['LANDING · HOME LAYOUT', [
    ['arcY', 'picker arc: height (frame px)', 60, 500, 1], ['arcR', 'picker arc: curve (bigger = flatter)', 200, 2000, 10],
    ['artTop', 'illustration: top (frame px)', 300, 700, 1], ['artSide', 'illustration: side margin (frame px)', 0, 300, 1], ['artPad', 'illustration: space below', 0, 200, 1],
    ['sideGap', 'side stickers: gap to the text', 0, 200, 1], ['sideScale', 'side stickers: size (x company stickers)', 0.6, 2.5, 0.01], ['sideDrop', 'side stickers: down toward the art', -100, 300, 1],
    ['badgeFrom', 'pill to the top: starts (screens scrolled)', 0, 1, 0.01], ['badgeTo', 'pill to the top: ends', 0.05, 1.5, 0.01],
    ['badgeY', 'top pill: height (frame px)', 10, 120, 1], ['badgeSize', 'top pill: size (px)', 16, 120, 1],
  ]],
  ['LANDING · EXPLOSION', [
    ['exOn', 'flame burst on click (0 off / 1 on)', 0, 1, 1],
    ['exSize', 'explosion size', 0.1, 3, 0.01], ['exDur', 'how long (s)', 0.3, 3, 0.05], ['exFps', 'stop-motion frames per second (60 = smooth)', 4, 60, 1],
    ['exSpikes', 'flame spikes', 4, 30, 1], ['exLen', 'spike length', 0.5, 5, 0.05], ['exWidth', 'spike width', 0.05, 0.6, 0.01], ['exJag', 'jaggedness', 0, 1, 0.01],
    ['exShards', 'flying shards', 0, 40, 1], ['exShardSpeed', 'shard speed', 0.5, 8, 0.1],
    ['exGlow', 'glow size', 0, 8, 0.1], ['exHue', 'flame colour (hue °)', 0, 360, 1], ['exShake', 'screen shake', 0, 0.3, 0.005],
  ]],
  ['POSITION & ANGLE', [
    ['posX', 'x position from centre (px)', -800, 800, 2], ['posY', 'y position from centre (px, + is down)', -500, 500, 2],
    ['stackAngle', 'row angle on screen (°)', -180, 180, 1],
    ['viewYaw', 'pill angle · turn sideways', -1.4, 1.4, 0.01], ['viewPitch', 'pill angle · look from above', -0.2, 1.2, 0.01],
    ['stackScale', 'row size', 0.3, 1.8, 0.01],
  ]],
  ['ROW', [
    ['rowSpacing', 'spacing between pills (overlaps below ~2.9)', 0.3, 5, 0.01], ['rowBack', 'extra depth between pills', 0, 3, 0.01],
    ['enterScale', 'size of the other pills', 0.4, 1.2, 0.01],
  ]],
  ['STRIP · IDLE FLOAT', [
    ['driftY', 'sway left/right', 0, 0.3, 0.005], ['driftX', 'sway up/down', 0, 0.2, 0.005],
    ['driftSpeed', 'sway speed', 0, 1.5, 0.01], ['float', 'float height', 0, 0.12, 0.002], ['floatSpeed', 'float speed', 0, 2, 0.01],
  ]],
  ['STRIP · HOVER TILT', [
    ['tiltLR', 'tilt left/right', 0, 0.8, 0.01], ['tiltUD', 'tilt up/down', 0, 0.6, 0.01], ['tiltEase', 'tilt smoothness', 0.01, 0.3, 0.005],
  ]],
  ['STRIP · HOLOGRAPHIC', [
    ['holo', 'rainbow amount', 0, 1, 0.01], ['holoIOR', 'rainbow strength', 1, 2.333, 0.01],
    ['holoMin', 'colour range low', 0, 1000, 10], ['holoMax', 'colour range high', 200, 2500, 10],
    ['holoShift', 'rainbow movement', 0, 5, 0.05], ['foilRough', 'foil roughness', 0, 0.8, 0.01], ['foilReflect', 'foil reflection', 0, 2.5, 0.05],
  ]],
  ['LIGHT', [
    ['expDark', 'brightness · dark', 0.2, 1.6, 0.01], ['expLight', 'brightness · light', 0.2, 1.6, 0.01],
    ['env', 'studio light', 0, 3, 0.05], ['envRotX', 'light angle up/down', -1.6, 1.6, 0.01], ['envRotY', 'light angle side', -3.14, 3.14, 0.01],
    ['sweep', 'glare dots', 0, 6, 0.1], ['glow', 'glow behind', 0, 1, 0.01],
  ]],
  ['PILL LOOK', [
    ['jelly', 'holo bands', 0, 1, 0.01], ['jellyFlow', 'flow speed front→back', 0, 1.5, 0.01], ['jellyScale', 'band size', 0.3, 3, 0.05],
    ['sideImage', 'image on the sides', 0, 1, 0.01], ['milk', 'milky toward the back', 0, 1, 0.01], ['frost', 'blur toward the back', 0, 8, 0.1], ['rim', 'green rim glow', 0, 2, 0.05], ['slideSec', 'seconds per slide', 1, 10, 0.1],
  ]],
  ['PILL SHAPE & VIEW', [
    ['pScale', 'size', 0.4, 1.6, 0.01], ['pW', 'width', 0.6, 2.4, 0.01], ['pH', 'height', 0.35, 1.4, 0.01], ['pD', 'depth', 0.3, 1.6, 0.01], ['pRound', 'roundness', 0.05, 0.6, 0.01],
    ['pLift', 'height on page', -1, 3, 0.02],
  ]],
  ['PILL FLOAT & HOVER', [
    ['pFloat', 'float height', 0, 0.3, 0.005], ['pFloatSpeed', 'float speed', 0, 2.5, 0.01],
    ['pSway', 'sway', 0, 0.3, 0.005], ['pSwaySpeed', 'sway speed', 0, 2, 0.01],
    ['pTiltLR', 'hover tilt left/right', 0, 0.8, 0.01], ['pTiltUD', 'hover tilt up/down', 0, 0.6, 0.01], ['pTiltEase', 'hover smoothness', 0.01, 0.3, 0.005],
  ]],
  ['PILL SCROLL', [
    ['springK', 'bounce stiffness', 0.01, 0.3, 0.005], ['springDamp', 'bounce damping', 0.5, 0.97, 0.005], 
    ['scrollNeed', 'scroll needed (less sensitive →)', 20, 600, 5], ['scrollGap', 'pause between pills (s)', 0.1, 1.5, 0.05],
    ['__graph'],
  ]],
  ['STRIP · SIZE (WORK PAGE)', [
    ['stripScale', 'size', 0.4, 1.3, 0.01],
  ]],
  ['LAYOUT', [
    ['margin', 'side margin (px)', 0, 300, 2],
  ]],
];

const KEY = 'prct.tune';
export const P = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };   // his tuned values (saved in the browser) still apply
// one-time resets when the defaults for a feature are redesigned (otherwise old saved values hide them)
const MIGRATIONS = {
  contrast1: ['artTop', 'stripScale', 'pScale'],
  home3b: ['stkH'],
  home3: ['arcY', 'artTop', 'artSide', 'artPad', 'badgeY', 'badgeSize', 'stkH'],
  hero2: ['carSize'],
  brush2: ['brush'],
  scroll2: ['scrollGap', 'scrollNeed', 'springK'],
  pill2: ['pScale'],
  scroll3: ['scrollSpeed'],   // page scroll 1.6x (his: choppy / slow)
  ratio32: ['pH', 'rowSpacing', 'pRound'],   // his call: face 3 wide : 2 tall
  ratio213: ['pH', 'rowSpacing'],   // his call: face 2 : 1.3
  ratio21: ['pH', 'pRound', 'rowSpacing'],   // his call: face exactly 2:1 (width:height)
  fat4: ['pH', 'pRound', 'rowSpacing'],   // his call: even taller
  fat3: ['pH', 'pD', 'pRound', 'rowSpacing'],   // his call: very fat pills
  fat2: ['rowSpacing', 'pD', 'pH'],   // his call: more space, deeper, less tall
  small1: ['enterScale'],   // his call: pills not in front are smaller
  fat1: ['pH', 'pD', 'rowSpacing', 'pRound'],   // his call: fatter pills (taller, deeper), more space between them   // his call: project pills 20% bigger
  tune1: ["driftY", "driftX", "driftSpeed", "float", "floatSpeed", "tiltLR", "tiltUD", "tiltEase", "holo", "holoIOR", "holoMin", "holoMax", "foilRough", "foilReflect", "expDark", "expLight", "env", "envRotX", "envRotY", "sweep", "glow", "rpSpeed"],   // his saved TUNE values (from his Chrome, 28 Nov) are now the defaults; ripple 1.5x faster   // his call (28 Nov): shorter pause between projects, quicker glide
  stickers2: ['stkSize', 'stkGap'],
  closer: ['carSpace', 'curSize'],
  objects3d: ['carSize', 'carSpace', 'curSize'],
  naumann: ['rpRings', 'rpSpeed', 'rpWidth', 'rpGap', 'rpBand', 'wmDelay'],
  realpill: ['lpThick', 'lpDome', 'lpEdge', 'lpHolo', 'lpShine', 'lpSpin'],
  overlap: ['rowSpacing', 'rowBack'],
  endless2: ['posX', 'posY', 'stackScale', 'stackAngle', 'stackGap', 'rowBack', 'enterScale'],
  centre: ['posX', 'posY'],
  stack: ['posX', 'posY', 'qVisible', 'qTurn', 'enterScale', 'behindOpacity', 'defocus', 'viewYaw', 'viewPitch', 'pLift'],
  row: ['enterScale', 'qAngle', 'qDepth', 'qSpacing', 'qTurn', 'qVisible', 'behindOpacity', 'viewYaw', 'viewPitch', 'pLift', 'posX', 'posY', 'qGrow'] };
for (const [name, keys] of Object.entries(MIGRATIONS)) {
  if (localStorage.getItem(KEY + '.m.' + name)) continue;
  keys.forEach((k) => (P[k] = DEFAULTS[k]));
  localStorage.setItem(KEY + '.m.' + name, '1');
  localStorage.setItem(KEY, JSON.stringify(P));
}

export function initPanel(onChange, { only } = {}) {
  // the landing page shows its LANDING groups; every other page shows the rest
  const groups = GROUPS.filter(([g]) => (only ? only(g) : !g.startsWith('LANDING')));
  const css = document.createElement('style');
  css.textContent = `
    .tune-btn { position: fixed; top: 18px; right: 168px; z-index: 3; padding: 9px 14px; border-radius: 999px; cursor: pointer; font: 12px/1 Consolas, monospace; letter-spacing: .12em;
      border: 1px solid #ffffff30; background: #ffffff10; color: #ddd; }
    html[data-theme="light"] .tune-btn { border-color: #00000025; background: #0000000a; color: #222; }
    .tune { position: fixed; top: 64px; right: 18px; bottom: 18px; z-index: 3; width: 290px; overflow-y: auto; padding: 14px 16px 18px;
      border-radius: 16px; background: #0d0d10e6; border: 1px solid #ffffff1c; backdrop-filter: blur(14px); color: #ddd;
      font: 12px/1.2 Consolas, monospace; box-shadow: 0 20px 60px #0008; }
    .tune[hidden] { display: none; }
    .tune h5 { margin: 16px 0 8px; font-size: 11px; letter-spacing: .18em; color: #9ad8ff; }
    .tune h5:first-child { margin-top: 2px; }
    .tune label { display: grid; grid-template-columns: 1fr 52px; gap: 2px 8px; align-items: center; margin-bottom: 9px; color: #bbb; }
    .tune input { grid-column: 1 / -1; width: 100%; accent-color: #9ad8ff; margin: 0; }
    .tune b { font-weight: normal; text-align: right; color: #fff; }
    .tune .graph { position: relative; margin: 2px 0 10px; border-radius: 10px; background: #ffffff08; border: 1px solid #ffffff14; }
    .tune .graph canvas { display: block; width: 100%; height: auto; }
    .tune .graph span { position: absolute; left: 8px; top: 6px; font-size: 10px; letter-spacing: .14em; color: #777; }
    .tune .row { display: flex; gap: 8px; margin-top: 14px; }
    .tune .row button { flex: 1; padding: 9px 0; border-radius: 10px; border: 1px solid #ffffff2a; background: #ffffff12; color: #eee; cursor: pointer; font: inherit; letter-spacing: .1em; }
    .tune .row button:hover { background: #9ad8ff; color: #000; }
  `;
  document.head.append(css);
  const btn = Object.assign(document.createElement('button'), { className: 'tune-btn', textContent: 'TUNE (T)' });
  const panel = Object.assign(document.createElement('div'), { className: 'tune' });
  panel.hidden = localStorage.getItem(KEY + '.open') !== '1';
  const fmt = (v) => (Math.abs(v) >= 100 ? Math.round(v) : (+v).toFixed(3).replace(/0+$/, '').replace(/\.$/, ''));
  panel.innerHTML = groups.map(([g, items]) => `<h5>■ ${g}</h5>` + items.map(([k, label, min, max, step]) => k === '__graph'
    ? '<div class="graph"><canvas width="516" height="190"></canvas><span>scroll motion · 2 s</span></div>' :
    `<label>${label}<b data-v="${k}">${fmt(P[k])}</b><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${P[k]}"></label>`).join('')).join('')
    + '<div class="row"><button data-act="copy">COPY JSON</button><button data-act="reset">RESET</button></div>';
  document.body.append(btn, panel);

  const save = () => localStorage.setItem(KEY, JSON.stringify(P));
  panel.addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    P[k] = parseFloat(e.target.value);
    panel.querySelector(`[data-v="${k}"]`).textContent = fmt(P[k]);
    save(); onChange(); drawGraph(panel);
  });
  panel.addEventListener('click', (e) => {
    const act = e.target.dataset.act;
    if (act === 'copy') { navigator.clipboard.writeText(JSON.stringify(P, null, 2)); e.target.textContent = 'COPIED'; setTimeout(() => (e.target.textContent = 'COPY JSON'), 1200); }
    if (act === 'reset') {
      Object.assign(P, DEFAULTS); save(); onChange(); drawGraph(panel);
      panel.querySelectorAll('[data-k]').forEach((el) => { el.value = P[el.dataset.k]; panel.querySelector(`[data-v="${el.dataset.k}"]`).textContent = fmt(P[el.dataset.k]); });
    }
  });
  const toggle = () => { panel.hidden = !panel.hidden; localStorage.setItem(KEY + '.open', panel.hidden ? '0' : '1'); };
  btn.onclick = toggle;
  addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 't' && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) toggle(); });
  onChange(); drawGraph(panel);
}

// The pill's scroll motion, simulated exactly as pill.js runs it (one step per 60 fps frame):
// the line is where the incoming pill sits from bottom (0) to its resting place (1).
function drawGraph(panel) {
  const c = panel.querySelector('.graph canvas');
  if (!c) return;
  const g = c.getContext('2d'), W = c.width, H = c.height, pad = 22, steps = 120;
  let x = 0, v = 0; const pts = [];
  for (let i = 0; i <= steps; i++) { pts.push(x); v = (v + (1 - x) * P.springK) * P.springDamp; x += v; }
  const lo = Math.min(0, ...pts), hi = Math.max(1.05, ...pts);
  const X = (i) => pad + (i / steps) * (W - pad * 2), Y = (y) => H - pad - ((y - lo) / (hi - lo)) * (H - pad * 2);
  g.clearRect(0, 0, W, H);
  g.strokeStyle = '#ffffff22'; g.lineWidth = 1; g.setLineDash([4, 6]);
  for (const y of [0, 1]) { g.beginPath(); g.moveTo(pad, Y(y)); g.lineTo(W - pad, Y(y)); g.stroke(); }
  g.setLineDash([]);
  g.strokeStyle = '#9ad8ff'; g.lineWidth = 3; g.beginPath();
  pts.forEach((y, i) => (i ? g.lineTo(X(i), Y(y)) : g.moveTo(X(i), Y(y)))); g.stroke();
  const peak = Math.max(...pts), settle = pts.findIndex((y, i) => pts.slice(i).every((z) => Math.abs(z - 1) < 0.01));
  g.fillStyle = '#bbb'; g.font = '18px Consolas, monospace';
  g.fillText(`overshoot ${Math.max(0, (peak - 1) * 100).toFixed(0)}%   settles ${settle < 0 ? '>2' : (settle / 60).toFixed(2)} s`, pad, H - 4);
}
