// prctamol · every scroll setting in one place, plus a hidden panel to tune them (his ask, 28 Nov).
// Alt+8 opens / hides the panel (from any section; the work frame forwards the key to the page).
// Values are saved in this browser under 'prct.scroll' and shared live with the work frame. They only
// reach other devices once copied into DEFAULTS below: the panel's "copy values" button gives the JSON.

export const SCROLL_DEFAULTS = {   // his tuned values, 28 Nov (from the panel's copy button)
  flickNeed: 340,     // works: how much scroll one flick needs before it moves a project (px)
  gesturePause: 70,  // works: a quiet gap this long (ms) ends a flick; it is not a lock after the glide
  swipeJump: 1.6,    // works: a new swipe is this much stronger than the fading tail
  notchGap: 35,       // works: a mouse-wheel notch arrives at least this long (ms) after the last event
  minStep: 0,         // unused: the glide is the only wait between projects
  glide: 6.5,         // works: how fast the row glides to the next pill (higher = quicker)
  pageSpeed: 1.6,     // page: distance per scroll between sections
  pageEase: 0.12,     // page: how quickly the page catches up (higher = snappier)
  touchSpeed: 2.2,    // phone: drag multiplier
  touchGlide: 0.94,   // phone: momentum after the finger lifts (closer to 1 = longer glide)
  swipeNeed: 40,      // phone: how far a swipe goes before it moves a project (px)
};
const KEY = 'prct.scroll';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const saved = load();
// old saves kept a 190 ms gesture gap and a 4× jump test, which held the next scroll
// until a Mac trackpad's tail finished (~1 s). The glide is the only wait now.
if (saved.__rev !== 'wheel2') {
  saved.gesturePause = SCROLL_DEFAULTS.gesturePause;
  saved.swipeJump = SCROLL_DEFAULTS.swipeJump;
  saved.minStep = 0;
  saved.__rev = 'wheel2';
  try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private window */ }
}
export const S = { ...SCROLL_DEFAULTS, ...saved };
addEventListener('storage', (e) => { if (e.key === KEY) Object.assign(S, SCROLL_DEFAULTS, load()); });   // the other frame changed them

const ROWS = [   // [key, what it feels like, min, max, step, left end, right end]
  ['WORKS: moving between projects'],
  ['flickNeed', 'Flick resistance', 20, 900, 10, 'easier', 'harder'],
  ['swipeJump', 'New swipe vs the tail', 1.2, 2, 0.05, 'eager', 'strict'],
  ['gesturePause', 'Quiet gap that ends a flick', 40, 200, 5, 'short', 'long'],
  ['glide', 'Glide to the next pill', 1, 20, 0.5, 'slow', 'fast'],
  ['PAGE: between sections'],
  ['pageSpeed', 'Scroll distance', 0.3, 4, 0.1, 'short', 'far'],
  ['pageEase', 'Scroll feel', 0.03, 0.5, 0.01, 'floaty', 'snappy'],
  ['PHONE'],
  ['touchSpeed', 'Drag speed', 0.5, 5, 0.1, 'slow', 'fast'],
  ['touchGlide', 'Momentum after lift', 0.8, 0.99, 0.01, 'short', 'long'],
  ['swipeNeed', 'Swipe resistance', 10, 200, 5, 'easier', 'harder'],
  ['FINE TUNE', true],
  ['notchGap', 'Mouse-wheel notch detection', 10, 150, 5, 'eager', 'picky'],
];

export function initScrollPanel() {
  const css = document.createElement('style');
  css.textContent = `
  .scp { position: fixed; z-index: 2147483647; right: 16px; bottom: 16px; width: 300px; max-height: 80vh; overflow: auto; padding: 12px 14px;
    background: #0b0b0ef2; color: #eee; border: 1px solid #ffffff22; border-radius: 12px; font: 12px/1.3 Consolas, monospace; box-shadow: 0 12px 40px #000a; cursor: auto; }
  .scp[hidden] { display: none; }
  .scp h4 { margin: 12px 0 6px; font-size: 11px; letter-spacing: .1em; opacity: .55; cursor: pointer; user-select: none; }
  .scp h4::before { content: '▾ '; } .scp h4.shut::before { content: '▸ '; }
  .scp .r { display: grid; grid-template-columns: 1fr 52px; gap: 2px 8px; margin: 6px 0; }
  .scp .r.shut { display: none; }
  .scp label { grid-column: 1 / -1; font-weight: 700; font-size: 12.5px; }
  .scp .ends { grid-column: 1; display: flex; justify-content: space-between; font-size: 10.5px; opacity: .55; margin-top: -2px; }
  .scp input[type=range] { width: 100%; }
  .scp input[type=number] { width: 52px; background: #1a1a1f; color: #fff; border: 1px solid #ffffff22; border-radius: 4px; font: inherit; padding: 2px; }
  .scp .bar { display: flex; gap: 8px; margin-top: 12px; }
  .scp button { flex: 1; padding: 7px; background: #1f1f26; color: #fff; border: 1px solid #ffffff2a; border-radius: 6px; font: inherit; cursor: pointer; }
  .scp .t { display: flex; justify-content: space-between; font-weight: 700; } .scp .t span { opacity: .5; font-weight: 400; }`;
  document.head.append(css);
  const el = Object.assign(document.createElement('div'), { className: 'scp', hidden: true });
  el.innerHTML = '<div class="t">SCROLL <span>Alt+8 to hide</span></div>';
  const save = () => localStorage.setItem(KEY, JSON.stringify(S));
  const inputs = {};
  let group = null;
  for (const row of ROWS) {
    if (row.length <= 2) {
      const h = Object.assign(document.createElement('h4'), { textContent: row[0] });
      const g = []; group = g; h.onclick = () => { h.classList.toggle('shut'); g.forEach((r) => r.classList.toggle('shut')); };
      if (row[1]) h.classList.add('shut');   // folded by default
      el.append(h); continue;
    }
    const [k, label, min, max, step, lo, hi] = row;
    const r = Object.assign(document.createElement('div'), { className: 'r' });
    r.innerHTML = `<label>${label}</label><input type="range" min="${min}" max="${max}" step="${step}"><input type="number" min="${min}" max="${max}" step="${step}"><div class="ends"><span>← ${lo}</span><span>${hi} →</span></div>`;
    if (group && el.querySelector('h4:last-of-type')?.classList.contains('shut')) r.classList.add('shut');
    const [range, num] = r.querySelectorAll('input');
    const set = (v) => { S[k] = +v; range.value = v; num.value = v; save(); };
    range.oninput = () => set(range.value); num.onchange = () => set(num.value);
    range.value = num.value = S[k]; inputs[k] = set;
    group?.push(r); el.append(r);
  }
  const bar = Object.assign(document.createElement('div'), { className: 'bar' });
  const copy = Object.assign(document.createElement('button'), { textContent: 'copy values' });
  const reset = Object.assign(document.createElement('button'), { textContent: 'reset' });
  copy.onclick = async () => { const txt = JSON.stringify(S); try { await navigator.clipboard.writeText(txt); copy.textContent = 'copied'; } catch { prompt('copy these', txt); } setTimeout(() => (copy.textContent = 'copy values'), 1200); };
  reset.onclick = () => { for (const k of Object.keys(SCROLL_DEFAULTS)) inputs[k](SCROLL_DEFAULTS[k]); };
  bar.append(copy, reset); el.append(bar);
  // the panel takes the wheel and pointer for itself, so tuning never scrolls the site
  ['wheel', 'pointerdown', 'click'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  document.body.append(el);
  const toggle = () => { el.hidden = !el.hidden; };
  addEventListener('keydown', (e) => { if (e.altKey && (e.key === '8' || e.code === 'Digit8')) { e.preventDefault(); toggle(); } });
  addEventListener('message', (e) => { if (e.data?.prct === 'scrollpanel') toggle(); });
  return el;
}

// in the work frame: Alt+8 is passed up to the page, which owns the panel
export function forwardScrollKey() {
  addEventListener('keydown', (e) => { if (e.altKey && (e.key === '8' || e.code === 'Digit8')) { e.preventDefault(); parent.postMessage({ prct: 'scrollpanel' }, '*'); } });
}
