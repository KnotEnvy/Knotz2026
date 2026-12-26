const PACE = 60, VIEW = 450, TOP = 40, CRY = 190;
export const FLOCKS = {
  1: {
    loop: [4140, 6060],
    at: [[92, 300], [176, 1580], [92, 1960], [186, 3960]],
  },
  2: {
    loop: [4220, 5300],
    at: [[60, 190], [-10, 650], [70, 1450], [30, 2940], [40, 4930]],
  },
};
export function criesAt(stage, scroll) {
  const sector = FLOCKS[stage];
  if (!sector) return [];
  const travelled = (scroll * PACE) / (112 + stage * 25), span = sector.loop[1] - sector.loop[0];
  return sector.at.flatMap(([x, at], i) => {
    const passed = VIEW + travelled - at, lap = at >= sector.loop[0] ? Math.max(0, Math.floor(passed / span)) : 0,
      y = passed - lap * span;
    return y > TOP && y < VIEW - TOP ? [{ id: [stage, i, lap, Math.floor((y - TOP) / CRY)].join(), x: x * 2 }] : [];
  });
}
