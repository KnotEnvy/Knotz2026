import re

import numpy as np

import palette as shared

ART = shared.ART


class Palette:
    """The shared .gpl ramps, addressed as ('ivory', 3) or by the short name 'ivory3'."""

    def __init__(self, *names):
        self.ramps = {}
        for name in names:
            self.ramps.update(shared.load(name))
        self._arrays = {}

    def __getitem__(self, name):
        ramp, step = re.fullmatch(r'(.*?)(\d+)', name).groups()
        return self.ramps[ramp][int(step)]

    def ramp(self, name):
        if name not in self._arrays:
            self._arrays[name] = np.array(self.ramps[name], np.uint8)
        return self._arrays[name]

    def rgb(self, ramp, step):
        r = self.ramps[ramp]
        return r[max(0, min(len(r) - 1, step))]

    def named(self):
        return [(f'{ramp} {i}', c) for ramp, cols in self.ramps.items() for i, c in enumerate(cols)]

    def all(self):
        return [c for _, c in self.named()]


FLEET = ('fleet',)
SECTOR1 = ('fleet', 'sector1')
