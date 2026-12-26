import { blank, dot } from './images.mjs';

const MARK = 0x749cacff, SEA = 0xc6dedaff, RULE = 0xa2c4caff, RED = 0xd85440ff, PAPER = 0xeee2c4ff;
const TICK = [[4, 6], [5, 7], [6, 6], [7, 5], [8, 4], [4, 7], [5, 8], [6, 7], [7, 6], [8, 5]];
const FOCUS = [
  '.........|.........', '.........|.........', '...................', '........ooo........', '-.|....o...o....|.-', '.-.|..o..+..o..|.-.',
  '..-.|.o.+++.o.|.-..', '.-.|..o..+..o..|.-.', '-.|....o...o....|.-', '........ooo........', '...................', '.........|.........',
  '.........|.........', '...................',
];
const FOCUS_INKS = { '|': 0xfffae6ff, '-': 0x749cacff, o: 0xbeeee0ff, '+': 0xf59668ff };

export function focusMark() {
  const image = blank(FOCUS[0].length, FOCUS.length);
  FOCUS.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (FOCUS_INKS[ch]) dot(image, x, y, FOCUS_INKS[ch]);
    }),
  );
  return image;
}

function round(size, paint) {
  const image = blank(size, size), r = size / 2;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const colour = paint(Math.hypot(x + 0.5 - r, y + 0.5 - r), x, y);
      if (colour) dot(image, x, y, colour);
    }
  return image;
}

function roundel(radius) {
  const arm = radius - 5;
  return round(radius * 2 + 1, (d, x, y) => {
    if (d > radius + 0.3) return 0;
    if (d > radius - 0.8) return MARK;
    const cross = (x === radius && Math.abs(y - radius) < arm) || (y === radius && Math.abs(x - radius) < arm);
    return cross ? RULE : SEA;
  });
}

function done() {
  const image = round(13, d => (d < 6.2 ? RED : 0));
  for (const [x, y] of TICK) dot(image, x, y, PAPER);
  return image;
}

export const MARKS = {
  roundel: () => roundel(72),
  'roundel-small': () => roundel(50),
  'stop-done': done,
  'stop-here': () => round(13, d => (d < 1.8 || (d < 6.6 && d > 4.4) ? RED : 0)),
  'stop-ahead': () => round(13, d => (d < 6 && d > 4.8 ? MARK : 0)),
};
