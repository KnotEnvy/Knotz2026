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
  swoop: flown(118, -40, DOWN, 300, leg(1.05), leg(1.43, -2.2), leg(0.35), leg(1.2, -2.6), leg(0.9), leg(0.8, 2)),
  stoop: flown(-30, 70, 0.05, 300, leg(0.5), leg(0.84, 2.9), leg(0.1), leg(0.76, -3.3), leg(0.4), leg(1.1, -1.5)),
  launch: flown(147, 228, DOWN, 300, leg(0.12), leg(0.4, 2.2), leg(0.05), leg(0.62, -4), leg(0.45), leg(1.1, -1.7)),
  gyreDown: flown(478, -40, DOWN, 330, leg(1), leg(1.25, 1.5), leg(0.5), leg(1, 0.9)),
  gyreOver: flown(-40, 110, -0.05, 330, leg(0.7), leg(1.35, 1.6), leg(0.1), leg(0.8, 2)),
  gyreUp: flown(62, 940, -DOWN, 330, leg(2.25), leg(1.35, 2.2), leg(0.35), leg(0.95, 2.1)),
  unspool: flown(150, 0, 0, 291, leg(0.75), leg(0.9, 1.3)),
  round: { ...flown(48, -30, DOWN, 350, leg(2.55), leg(0.68, -4.62), leg(0.75), leg(1.1, 1.35)), back: [200, 3.25] },
  fold: flown(36, 940, -DOWN, 310, leg(1.95), leg(0.86, 3.65), leg(0.35), leg(0.7, 2.3)),
  low: flown(-30, 600, -0.22, 300, leg(1), leg(1.15, -0.95)),
  split: flown(250, -30, DOWN, 290, leg(0.3), leg(0.55, 2.2), leg(0.3), leg(0.98, -2.2), leg(0.72), leg(1.25, -1.35)),
  limp: flown(-30, 180, 0.5, 170, leg(0.8), leg(0.8, -1), leg(0.8, 1.1), leg(0.8, -1.2), leg(0.9, 1)),
  surf: flown(140, 0, 0.55, 230, leg(0.95), leg(0.95, -2.5), leg(0.45), leg(1.1, 2.1)),
  plume: flown(-30, 500, -0.2, 262, leg(1.15), leg(3.05, -1.82), leg(0.35), leg(1.5, 0.75), leg(0.8, -0.9)),
  ribbon: flown(556, 50, 2.75, 262, leg(1.7), leg(1.2, -2.6), leg(0.75), leg(1.15, 2.6), leg(1), leg(1.2, 0.5)),
  skein: flown(104, 905, -DOWN, 270, leg(1.9), leg(1.2, 2.3), leg(0.5), leg(1.12, -2.6), leg(1.5), leg(1.2, -0.7)),
};
export const FAN = 7;
for (let k = 0; k < FAN; k++) COURSES['fan' + k] = flown(270, -30, DOWN, 310, leg(0.55), leg((2 * Math.PI + (k / (FAN - 1) - 0.5) * 2) / 3.6, 3.6));

export const fan = k => 'fan' + (k % FAN);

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
