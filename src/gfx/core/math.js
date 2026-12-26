export const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
export const wrap = (v, n) => ((v % n) + n) % n;

export function between(steps, at) {
  const next = steps.findIndex(step => step.at > at), b = steps[next < 0 ? steps.length - 1 : next],
    a = next > 0 ? steps[next - 1] : b;
  return { a, b, k: b === a ? 0 : (at - a.at) / (b.at - a.at) };
}
