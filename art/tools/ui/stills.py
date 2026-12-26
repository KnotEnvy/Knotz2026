"""Composed stills of every screen, put together from the .aseprite sources at desktop and phone sizes."""
from functools import lru_cache

import numpy as np

import ase
from draw import Art, nine
from palette import ART


@lru_cache(None)
def scene(frame=0):
    return ase.Source(ART / "title/scene.aseprite", frames=(frame, frame))


@lru_cache(None)
def craft(name):
    return ase.Source(ART / f"title/{name}.aseprite")


def view_x(w):
    """Left edge of the view in the painting: phones look at the wall of the storm, wide screens take in the dawn too."""
    return round(330 - min(1, max(0, (w - 270) / 530)) * 290)


def flight(w):
    """Pivot of each aircraft: an echelon climbing to the right, spread by the width."""
    return dict(hero_kestrel=(round(.40 * w) + 12, 330), slot_manta=(round(.62 * w) + 16, 262), slot_wraith=(round(.80 * w) + 10, 222))


def backdrop(w, h, strike=False, flame=0):
    a = Art(w, h)
    ox = view_x(w)
    quiet = scene(0)
    for layer in ("sky", "storm", "rain", "fleet", "sea"):
        a.blit(quiet.frame(0, [layer])[:h, ox:ox + w])
    if strike:
        a.blit(scene(5).frame(5, ["glow"])[:h, ox:ox + w])
    else:
        a.blit(quiet.frame(0, ["glow"])[:h, ox:ox + w])
    drift = ox + round((w - 270) / 530 * 24)
    a.blit(quiet.frame(0, ["scud"])[:h, drift:drift + w])
    for name, (x, y) in sorted(flight(w).items(), key=lambda kv: kv[1][1]):
        src = craft(name)
        px, py, _, _ = src.box("pivot")
        for layer in ("trail", "hull"):
            a.blit(src.frame(0, [layer]), x - px, y - py)
        a.blit(src.frame(flame, ["glow"]), x - px, y - py)
    return a
