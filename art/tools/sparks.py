"""What a shot throws off the metal it meets, placed straight on the pixel grid: thin skin, ship plate, armour that turns the shot, a core laid open."""
import numpy as np

from palette import rgb

FIRE = [("fire", 6), ("fire", 5), ("fire", 4), ("fire", 3), ("fire", 2)]
COLD = [("ivory", 5), ("steel", 5), ("steel", 4), ("steel", 3)]
SKIM = [("azure", 4), ("azure", 3), ("azure", 2), ("azure", 1)]


def burst(size, frames, cores, dashes, inks, fall=0.0, puff=None):
    """cores: per frame, discs (x, y, radius, ink) laid in order. dashes: (angle, speed, length, born, life), angle clockwise from north.

    A dash leaves fast and slows; its head is one step hotter than its tail. puff = (first frame, x, y): a knot of smoke left behind.
    """
    out, c = [], size // 2
    yy, xx = np.mgrid[0:size, 0:size] - c
    for f in range(frames):
        image = np.zeros((size, size, 4), np.uint8)

        def put(x, y, ink):
            x, y = int(round(c + x)), int(round(c + y))
            if 0 <= x < size and 0 <= y < size:
                image[y, x] = (*rgb(*ink), 255)

        if puff and 0 <= f - puff[0] < 4:
            age = f - puff[0]
            away = np.hypot(xx - puff[1] - .5 - age // 2, yy - puff[2] + .5 + age)
            for r, ink in (((1.7, ("smoke", 1)), (.8, ("smoke", 2))), ((1.7, ("smoke", 2)), (.8, ("smoke", 3))), ((1.7, ("smoke", 3)),), ((.8, ("smoke", 3)),))[age]:
                image[away < r] = (*rgb(*ink), 255)
        for angle, speed, length, born, life in dashes:
            u = f - born
            if not 0 <= u < life:
                continue
            a = np.radians(angle)
            far = speed * (1 - .72 ** (u + 1)) / .28
            step = int(u / life * len(inks))
            for k in reversed(range(length - (u == life - 1))):
                put(np.sin(a) * (far - k), -np.cos(a) * (far - k) + fall * u * u, inks[min(len(inks) - 1, step + (k > 0))])
        for x, y, r, ink in cores[f] if f < len(cores) else ():
            image[np.hypot(xx - x, yy - y) < r] = (*rgb(*ink), 255)
        out.append(image)
    return out


def steel(turn=0):
    """Thin skin: a white nick and a quick fan of filings back the way the shot came."""
    cores = [[(-.5, -.5, 2.0, FIRE[1]), (1, 1, 1.3, FIRE[1]), (-.5, -.5, 1.2, FIRE[0])], [(-.5, -.5, 1.2, FIRE[2]), (-.5, -.5, .8, FIRE[1])], [(0, 0, .8, FIRE[3])]]
    fan = [(132, 2.2, 3, 0, 4), (184, 2.6, 3, 0, 4), (232, 2.1, 3, 0, 3), (88, 1.8, 2, 1, 3)]
    return burst(13, 4, cores, [(turn + a if not turn else 360 - a, *rest) for a, *rest in fan], FIRE)


def hull(turn=0):
    """Ship plate: an orange gouge, heavy sparks that drop, and a knot of smoke where the paint burns."""
    cores = [[(-.5, -.5, 2.6, FIRE[3]), (1.5, 1.5, 1.8, FIRE[3]), (-.5, -.5, 1.8, FIRE[1]), (-.5, -.5, .8, FIRE[0])],
             [(-.5, -.5, 2.6, FIRE[4]), (1.5, 1.5, 1.8, FIRE[4]), (-.5, -.5, 1.8, FIRE[3]), (-.5, -.5, .8, FIRE[2])],
             [(-.5, -.5, 1.8, FIRE[4]), (-.5, -.5, .8, FIRE[3])], [(-.5, -.5, .8, FIRE[4])]]
    fan = [(150, 2.6, 3, 0, 6), (205, 2.9, 3, 0, 6), (255, 2.2, 2, 1, 5), (105, 2.3, 2, 1, 5)]
    return burst(17, 6, cores, [(a if not turn else 360 - a, *rest) for a, *rest in fan], FIRE[1:], fall=.14, puff=(2, 0, -1))


def armour(turn=0):
    """Armour that shrugs it off: no fire at all, a flat cold glint and two filings skipping away along the plate."""
    lens = lambda half, ink: [(x * .9, 0, .8, ink) for x in range(-half, half + 1)]
    cores = [lens(2, COLD[1]) + lens(1, COLD[0]), lens(4, COLD[2]) + lens(2, COLD[0]), lens(3, COLD[3]) + [(0, 0, .8, COLD[1])]]
    skip = [(78, 3.0, 3, 0, 4), (286, 2.6, 3, 0, 4), (112, 2.0, 2, 1, 3)]
    return burst(19, 4, cores, [(a if not turn else 360 - a, *rest) for a, *rest in skip], COLD)


def core(turn=0):
    """A core laid open: the blast's own white lobes in small, and long sparks thrown wide."""
    lobes = [(0, 0, 3.0), (-2.4, -1.4, 1.9), (2.0, -2.2, 1.7), (2.2, 2.0, 1.9)]
    if turn:
        lobes = [(-y, x, r) for x, y, r in lobes]
    cores = [[(x, y, r + .9, FIRE[2]) for x, y, r in lobes] + [(x, y, r + .2, FIRE[1]) for x, y, r in lobes] + [(x, y, r - .7, FIRE[0]) for x, y, r in lobes],
             [(x * 1.2, y * 1.2, r + .3, FIRE[3]) for x, y, r in lobes] + [(x * 1.2, y * 1.2, r - .5, FIRE[2]) for x, y, r in lobes] + [(0, 0, 1.7, FIRE[0])],
             [(x * 1.5, y * 1.5, r * .6, FIRE[4]) for x, y, r in lobes[1:]] + [(0, 0, 2.0, FIRE[3]), (0, 0, 1.1, FIRE[2])],
             [(0, 0, 1.3, FIRE[4]), (0, 0, .7, FIRE[3])]]
    wide = [(20, 3.0, 3, 0, 5), (64, 2.4, 2, 1, 4), (118, 3.2, 3, 0, 5), (171, 2.6, 3, 1, 4), (226, 3.1, 3, 0, 5), (262, 2.2, 2, 1, 4), (318, 2.8, 3, 0, 5)]
    return burst(23, 5, cores, [(a + turn * 26, *rest) for a, *rest in wide], FIRE)


def graze(quarter=0):
    """A bullet skimmed: a white scratch and filings off the player's own paint, all one way."""
    turn = quarter * 90
    return burst(11, 3, [[(0, 0, 1.3, SKIM[1]), (0, 0, .8, SKIM[0])], [(0, 0, .8, SKIM[2])]],
                 [(turn + 20, 2.0, 3, 0, 3), (turn + 52, 1.6, 2, 0, 3), (turn - 8, 1.5, 2, 1, 2)], SKIM)
