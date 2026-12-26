export function orbit({ ramp, shade }) {
  const CHROME = ramp('#0a0e1c', '#1c2740', '#3c4d6c', '#74889f', '#b4c4cf', '#f2faff');
  function flagship() {
    const w = 200, h = 84, cx = 99.5;
    const plane = (x, y) => {
      const d = Math.abs(x - cx), wing = 14 + d * .22, back = 66 - d * .28 + (d > 60 ? (d - 60) * .5 : 0);
      if (d < 16 && y > 4 && y < 80 - d * .5) return 16 - d * .55 + (y < 24 ? (y - 24) * .3 : 0);
      if (d < 97 && y > wing && y < back) return 7 - Math.abs(y - (wing + back) / 2) * .16 + (Math.floor(d / 17) % 2 ? 1.6 : 0);
      return 0;
    };
    return ['mirror_flagship', w, h, [{ color: shade(plane, () => CHROME, w, h) }]];
  }

  return [flagship()];
}
