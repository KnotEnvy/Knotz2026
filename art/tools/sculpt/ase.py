import struct
from pathlib import Path

import numpy as np

import aseio

from .palette import ART


def layer_names(path):
    """Names of the layers in an .aseprite, and which of them hold any cel."""
    raw = Path(path).read_bytes()
    names, used, at = [], set(), 128
    while at + 16 <= len(raw):
        size, magic, old, _, new = struct.unpack_from('<IHHH2xI', raw, at)
        if magic != 0xF1FA:
            break
        chunk = at + 16
        for _ in range(new or old):
            length, kind = struct.unpack_from('<IH', raw, chunk)
            if kind == 0x2004:
                n = struct.unpack_from('<H', raw, chunk + 22)[0]
                names.append(raw[chunk + 24:chunk + 24 + n].decode())
            elif kind == 0x2005:
                used.add(struct.unpack_from('<H', raw, chunk + 6)[0])
            chunk += length
        at += size
    return names, {names[i] for i in used if i < len(names)}


class Sheet:
    """Collects frames, layers, tags and points, then writes one .aseprite. Pixels on a layer named `hand` survive rebuilds."""

    def __init__(self, group, name, w, h, pal):
        self.path = ART / group / f'{name}.aseprite'
        self.name = f'{group}/{name}'
        self.w, self.h, self.pal = w, h, pal
        self.frames = []
        self.order = []
        self.hidden = set()
        self.tags = []
        self.points = {}

    def frame(self, layers, ms=100):
        for name in layers:
            if name not in self.order:
                self.order.append(name)
        self.frames.append((layers, ms))
        return len(self.frames) - 1

    def tag(self, name, start, end):
        self.tags.append((name, start, end))

    def point(self, name, x, y, frame=0):
        self.points.setdefault(name, []).append((frame, int(x), int(y)))

    def flat(self, index, skip=('waterline', 'glow')):
        out = np.zeros((self.h, self.w, 4), np.uint8)
        layers, _ = self.frames[index]
        for name in self.order:
            if name in layers and name not in skip and not name.startswith('_') and name not in self.hidden:
                src = layers[name]
                on = src[..., 3] > 0
                out[on] = src[on]
        return out

    def lit(self, index):
        return self.flat(index, skip=('waterline',))

    def hand(self):
        if not self.path.exists():
            return None
        names, used = layer_names(self.path)
        if 'hand' not in used:
            return None
        kept = aseio.read(self.path, 'hand')
        return kept if len(kept) == len(self.frames) else None

    def save(self):
        empty = np.zeros((self.h, self.w, 4), np.uint8)
        stack = [(name, [layers.get(name, empty) for layers, _ in self.frames]) for name in self.order]
        stack.append(('hand', self.hand() or [empty] * len(self.frames)))
        aseio.write(self.path, (self.w, self.h), stack, [ms for _, ms in self.frames], self.tags,
                    sorted(self.points.items()), self.pal.named(), self.hidden)
        return self.path


def load(path, layer=None):
    return aseio.read(path, layer)
