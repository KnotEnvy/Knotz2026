"""Tone shapes placed by hand. An outline is a list of anchors (x, y, swell): the edge leaving each anchor swells
that many pixels to its left as it travels, so a clockwise outline swells outward. Nothing here places a shape by rule."""
import numpy as np

from draw import inside


def edge(anchors, closed=False):
    points = []
    count = len(anchors)
    for k in range(count if closed else count - 1):
        x0, y0, swell = anchors[k][:3]
        x1, y1 = anchors[(k + 1) % count][:2]
        dx, dy = x1 - x0, y1 - y0
        length = max(np.hypot(dx, dy), 1e-6)
        for s in range(max(2, int(length * 1.5))):
            t = s / max(2, int(length * 1.5))
            out = swell * np.sin(np.pi * t) ** .65
            points.append((x0 + dx * t + dy / length * out, y0 + dy * t - dx / length * out))
    if not closed:
        points.append(tuple(anchors[-1][:2]))
    return points


class Tones:
    """A canvas of palette steps, -1 where nothing is painted. Coordinates are the painting's; `left` is added on."""

    def __init__(self, w, h, left=0):
        self.step = np.full((h, w), -1)
        self.left = left

    def where(self, on):
        if on is None:
            return np.ones(self.step.shape, bool)
        if isinstance(on, np.ndarray):
            return on
        return np.isin(self.step, on)

    def fill(self, tone, points, on=None):
        hit = inside([(x + self.left, y) for x, y in points], self.step.shape[1], self.step.shape[0]) & self.where(on)
        self.step[hit] = tone
        return hit

    def mass(self, tone, anchors, on=None):
        """A closed outline filled with one tone."""
        return self.fill(tone, edge(anchors, True), on)

    def cap(self, tone, anchors, toward=(.85, .5), on=None, depths=None):
        """A crest and the tone that falls away from it: anchors are (x, y, swell, depth), and the tone reaches
        `depth` pixels from each anchor in the direction `toward`, so it thins to nothing wherever depth is 0."""
        depths = depths or [a[3] for a in anchors]
        far = [(a[0] + toward[0] * depth, a[1] + toward[1] * depth) for a, depth in zip(anchors, depths)]
        return self.fill(tone, edge(anchors) + far[::-1], on)

    def heads(self, tone, anchors, toward=(.85, .5), on=None):
        """Light on the heads of a crest. Anchors are (x, y, swell, reach) and sit in the creases between heads; each
        head whose reach is not 0 takes the tone as a sliver `reach` pixels thick on the side away from `toward`."""
        for (x0, y0, swell, reach), nearer in zip(anchors, anchors[1:]):
            if reach:
                rim = edge([(x0, y0, swell), nearer[:2]])
                self.fill(tone, rim + [(x + toward[0] * reach, y + toward[1] * reach) for x, y in rim[::-1]], on)

    def runs(self, tone, rows, on=None):
        """Single rows of pixels: (x, y, length)."""
        ok = self.where(on)
        for x, y, length in rows:
            span = slice(x + self.left, x + self.left + length)
            self.step[y, span][ok[y, span]] = tone
