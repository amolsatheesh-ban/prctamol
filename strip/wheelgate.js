// One gesture moves one project, on a trackpad or a mouse, on Mac or Windows.
// The row ignores the wheel while a pill is still gliding in. Once it has arrived,
// the fading tail of that same gesture is ignored, and the next real push counts
// on the event that starts it — nothing waits out the rest of the tail.

export function createWheelGate(S) {
  let acc = 0;
  let lastWheel = -1e9;
  let lastAbs = 0;
  let lastStep = -1e9;
  let phase = 'idle'; // idle | glide | tail
  let held = null;    // a small isolated blip, in case a trackpad stream follows it

  const px = (e) => e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1);
  // Chrome on a Mac: a trackpad reports wheelDeltaY = -3 × deltaY. A mouse does not.
  // Everything else is told apart by timing — a trackpad streams a frame at a time,
  // a mouse notch arrives on its own. No branch changes how long the row stays locked.
  const isMacPad = (e) => {
    const wd = e.wheelDeltaY, dy = e.deltaY;
    return wd != null && wd !== 0 && dy != null && Math.abs(Math.abs(wd) - Math.abs(dy) * 3) < 0.51;
  };

  function arrive(remain, now) {
    if (phase === 'glide' && remain < 0.06 && now - lastStep > 32) {
      phase = 'tail';
      acc = 0;
    }
  }

  function glide(dir, now) {
    if (!dir) return 0;
    acc = 0;
    held = null;
    phase = 'glide';
    lastStep = now;
    return dir > 0 ? 1 : -1;
  }

  function push(e, now, remain) {
    arrive(remain, now);
    const d = px(e), ad = Math.abs(d);
    const quiet = now - lastWheel;

    // still sliding into the pill: this gesture already counted, and so does its tail
    if (phase === 'glide') {
      lastWheel = now;
      lastAbs = ad;
      held = null;
      return 0;
    }

    if (held && now - held.at < 48) { acc += held.d; held = null; }

    const gap = S.notchGap || 35;
    const pad = isMacPad(e) || (quiet >= 0 && quiet < gap);
    const notch = !pad && quiet > gap && ad >= 50;
    const maybeMouse = !pad && quiet > gap && ad > 0 && ad < 50;

    if (phase === 'tail') {
      // cap the saved "overshoot" factor: a 4× jump was the old lock, and a fading
      // tail never doubles, so 2× is already a new finger
      const rise = Math.min(S.swipeJump || 1.6, 2);
      const growing = ad > lastAbs * rise + 8;
      const lifted = quiet > (S.gesturePause || 70) && ad >= 24;
      if (!growing && !lifted && !notch && !maybeMouse) {
        lastWheel = now;
        lastAbs = ad;
        return 0;
      }
      phase = 'idle';
      acc = 0;
    }

    lastWheel = now;
    lastAbs = ad;

    if (maybeMouse) { held = { d, at: now }; return 0; }
    if (notch) return glide(Math.sign(d), now);

    acc += d;
    if (Math.abs(acc) < (S.flickNeed || 400)) return 0;
    return glide(Math.sign(acc), now);
  }

  function flush(now, remain) {
    arrive(remain, now);
    if (!held || now - held.at < 48 || phase === 'glide') return 0;
    const d = held.d;
    held = null;
    return glide(Math.sign(d), now);
  }

  return { push, flush };
}
