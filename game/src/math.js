// Shared number helpers for Lantern Delta Rally. No rendering, no DOM.

export function clamp(value, lo, hi) {
  if (value < lo) return lo;
  if (value > hi) return hi;
  return value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function wrapAngle(angle) {
  const turned = (angle + Math.PI) % (Math.PI * 2);
  return (turned < 0 ? turned + Math.PI * 2 : turned) - Math.PI;
}

export function mulberry32(seed) {
  let state = seed >>> 0;
  return function rand() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function formatRaceTime(seconds) {
  if (!Number.isFinite(seconds)) return '--:--.--';
  const abs = Math.abs(seconds);
  const minutes = Math.floor(abs / 60);
  const rem = abs - minutes * 60;
  const whole = Math.floor(rem);
  const frac = Math.floor((rem - whole) * 100);
  return `${minutes}:${String(whole).padStart(2, '0')}.${String(frac).padStart(2, '0')}`;
}

export function placeWord(index) {
  return ['1ST', '2ND', '3RD', '4TH'][index] || `${index + 1}TH`;
}
