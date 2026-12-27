export const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
export const TAU = Math.PI * 2;
export const ease = k => k * k * (3 - 2 * k);
export const octant = (dx, dy) => (Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)) + 8) % 8;
export const settle = k => 1 - (1 - clamp(k)) ** 3;
export const wrap = (v, n) => ((v % n) + n) % n;

export function noise(n, m) {
  const v = Math.sin(n * 127.1 + m * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

export function between(steps, at) {
  const next = steps.findIndex(step => step.at > at), b = steps[next < 0 ? steps.length - 1 : next],
    a = next > 0 ? steps[next - 1] : b;
  return { a, b, k: b === a ? 0 : (at - a.at) / (b.at - a.at) };
}
