export function surge(view, sprite, x, y, rate) {
  const { fx, dt, sector } = view, side = Math.round((sector.sea.wind + Math.PI) / (Math.PI / 4)) % 8,
    edge = sprite.shoreline?.[side];
  if (!edge?.length || fx.random() > dt * rate) return;
  const [dx, dy] = edge[Math.floor(fx.random(edge.length))];
  if (x + dx > 0 && x + dx < 270 && y + dy > -10 && y + dy < 450) fx.breaker(x + dx, y + dy);
}
