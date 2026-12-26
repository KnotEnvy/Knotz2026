const DOWN = Math.PI / 2;
const leg = (time, turn = 0) => ({ time, turn });
const flown = (x, y, heading, speed, ...legs) => ({ x, y, heading, speed, legs: [...legs, leg(Infinity)] });

export const COURSES = {
  skim: flown(-30, 120, 0.2, 260, leg(1.45), leg(1.1, 1.2)),
  hook: flown(-30, 350, -0.1, 270, leg(1.2), leg(1.2, -2.6)),
  shoe: flown(66, -30, DOWN, 330, leg(1.1), leg(1.9, -1.65)),
  scissor: flown(-24, -30, 0.95, 300, leg(2.2, -0.25)),
  flush: flown(-30, 0, 0.12, 230, leg(0.9), leg(0.7, -0.9), leg(0.7, 0.9)),
  chase: flown(150, 940, -DOWN, 300, leg(1.5), leg(1.3, 1.1), leg(0.8, 1.1)),
  light: flown(-30, 53, 0, 290, leg(0.62), leg(2.05, -3.065), leg(0.95), leg(0.9, 1.3)),
};

export function courseAt(course, side, age) {
  let { x, y, heading } = course, left = Math.max(0, age);
  const { speed } = course;
  for (const { time, turn } of course.legs) {
    const t = Math.min(left, time), to = heading + turn * t;
    if (turn) {
      const reach = speed / turn;
      x += reach * (Math.sin(to) - Math.sin(heading));
      y += reach * (Math.cos(heading) - Math.cos(to));
    } else {
      x += Math.cos(heading) * speed * t;
      y += Math.sin(heading) * speed * t;
    }
    heading = to;
    left -= t;
    if (left <= 0) break;
  }
  return [side > 0 ? x : 540 - x, y, side * Math.cos(heading) * speed, Math.sin(heading) * speed];
}

export const WHIRL = { reach: 320, pull: 46, speed: 300, holds: 5.2 };
export function whirlAt(from, age) {
  const { reach, pull, speed } = WHIRL, r = reach - pull * age, a = from + (speed / pull) * Math.log(reach / r), c = Math.cos(a), s = Math.sin(a);
  return [270 + r * c, r * s, -pull * c - speed * s, speed * c - pull * s];
}

const EYE = { x: 270, y: 395, rx: 205, ry: 265, turn: 1.45, from: -130, laps: 1.5 };
export function eyeAt(side, age) {
  if (side < 0) return eyeAt(1, age).map((v, i) => (i > 1 ? -v : 2 * (i ? EYE.y : EYE.x) - v));
  const { x, y, rx, ry, turn, from, laps } = EYE, speed = ry * turn, join = (y - from) / speed, last = laps * 2 * Math.PI;
  const a = (Math.max(0, age) - join) * turn;
  if (a < 0) return [x + rx, from + speed * Math.max(0, age), 0, speed];
  if (a > last) return [x - rx, y - speed * ((a - last) / turn), 0, -speed];
  return [x + rx * Math.cos(a), y + ry * Math.sin(a), -rx * turn * Math.sin(a), speed * Math.cos(a)];
}
