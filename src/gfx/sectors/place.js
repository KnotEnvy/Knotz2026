export function* placed(pieces, length, scroll, reach = 200) {
  const first = Math.floor((scroll - 450 - reach) / length), last = Math.floor((scroll + 450 + reach) / length);
  for (let lap = first; lap <= last; lap++)
    for (const piece of pieces) {
      const y = scroll - lap * length - piece.y + 300;
      if (y > -reach && y < 450 + reach) yield { piece, y, lap };
    }
}

export function lamps(view, piece, y, points, tint, radius = 58, power = 0.5) {
  for (const [dx, dy] of points) view.light.add(piece.x + dx, y + dy, radius, tint, power);
}

export function surge(view, sprite, x, y, rate) {
  const { fx, dt, sector } = view, side = Math.round((sector.sea.wind + Math.PI) / (Math.PI / 4)) % 8,
    edge = sprite.shoreline?.[side];
  if (!edge?.length || fx.random() > dt * rate) return;
  const [dx, dy] = edge[Math.floor(fx.random(edge.length))];
  if (x + dx > 0 && x + dx < 270 && y + dy > -10 && y + dy < 450) fx.breaker(x + dx, y + dy);
}
