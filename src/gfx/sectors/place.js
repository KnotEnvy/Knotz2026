export function* placed(pieces, length, scroll, reach = 200) {
  const first = Math.floor((scroll - 450 - reach) / length), last = Math.floor((scroll + 450 + reach) / length);
  for (let lap = first; lap <= last; lap++) for (const piece of pieces) {
    const y = scroll - lap * length - piece.y + 300;
    if (y > -reach && y < 450 + reach) yield { piece, y, lap };
  }
}
