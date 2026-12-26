"""Lay a sector out from its chunks: python art/tools/plan.py [2] [3]

Pieces are named with the stage height of their south edge. Writes art/world/sectorN.json, with each chunk's lamps and lively spots as offsets from its centre.
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from functools import partial

import numpy as np
from scipy import ndimage

import sector2
import sector3
import stage
from palette import ART

FAR = 900
MOORED = {"coaster": (28, 116), "barge": (22, 58), "barge_ore": (22, 58), "tug": (18, 34), "workboat": (10, 26), "buoy_red": (10, 10), "buoy_green": (10, 10)}


def two():
    pieces = [("mole_drowned", 100), ("mole_east", 250), ("mole_light", 330, 52), ("terminal", 800), ("terminal_east", 960), ("pier", 1500), ("rail_yard", 1560),
              ("fuel_farm", 1980), ("sub_pens", 2140), ("dry_dock", 2520), ("arsenal", 2960),
              ("basin_west", 3680), ("basin_east", 3680), ("lock", 3496), ("basin_west", 4220), ("basin_east", 4220), ("basin_west", 4760), ("basin_east", 4760)]
    crane = lambda side, y: dict(sprite=f"gantry_{side}", x=62 if side == "east" else 212, y=y, layer="tall", lift=26, run=[18, 52], turn=1 if side == "east" else -1)
    life = [
        dict(sprite="buoy_red", x=196, y=150, layer="sea"), dict(sprite="buoy_green", x=112, y=60, layer="sea"), dict(sprite="buoy_green", x=108, y=720, layer="sea"), dict(sprite="buoy_red", x=210, y=710, layer="sea"),
        dict(sprite="gull", tag="ne", x=60, y=190, vx=34, vy=6, count=4, layer="air"), dict(sprite="gull", tag="se", x=-10, y=650, vx=42, vy=-8, count=6, layer="air"),
        dict(sprite="workboat", x=230, y=650, vy=16, layer="sea"), dict(sprite="tug", x=236, y=795, vy=9, layer="sea"),
        crane("east", 1275), crane("east", 1070), crane("west", 1350), crane("west", 1136),
        dict(sprite="coaster", x=96, y=925, layer="sea"), dict(sprite="coaster", x=214, y=1790, layer="sea"), dict(sprite="workboat", x=218, y=1570, layer="sea"),
        dict(sprite="gull", tag="ne", x=70, y=1450, vx=38, vy=4, count=5, layer="air"),
        dict(sprite="barge", x=104, y=1720, layer="sea"), dict(sprite="barge_ore", x=104, y=1792, layer="sea"), dict(sprite="tug", x=168, y=2070, layer="sea"),
        dict(sprite="barge", x=244, y=2360, layer="sea"), dict(sprite="barge_ore", x=244, y=2428, layer="sea"), dict(sprite="barge", x=208, y=2400, layer="sea"), dict(sprite="workboat", x=186, y=2360, vy=12, layer="sea"),
        dict(sprite="hammerhead", x=178, y=2830, layer="tall", lift=30), dict(sprite="tug", x=222, y=2620, layer="sea"),
        dict(sprite="gull", tag="se", x=30, y=2940, vx=40, vy=-6, count=5, layer="air"), dict(sprite="tug", x=106, y=3100, layer="sea"),
        dict(sprite="workboat", x=214, y=3230, layer="sea"), dict(sprite="buoy_red", x=212, y=3410, layer="sea"), dict(sprite="buoy_green", x=58, y=3410, layer="sea"),
        dict(sprite="tug", x=55, y=3900, layer="sea"), dict(sprite="workboat", x=214, y=4020, layer="sea"),
        dict(sprite="tug", x=56, y=4400, layer="sea"), dict(sprite="workboat", x=218, y=4660, layer="sea"), dict(sprite="workboat", x=219, y=4700, layer="sea"), dict(sprite="barge", x=58, y=5020, layer="sea"),
        dict(sprite="gull", tag="ne", x=40, y=4930, vx=36, vy=4, count=3, layer="air"),
    ]
    return dict(sector=2, width=270, length=4380, loop=[4220, 5300], speed=60, pieces=pieces, life=life), sector2.CHUNKS


def three():
    pieces = [("teeth_west", 90), ("stack_east", 330), ("causeway", 490), ("arch_east", 850, 230), ("needles", 1110), ("shard_a", 1090), ("wreck_reef", 1470), ("wall_west", 1560, 36), ("wall_east", 2060),
              ("boom_chain", 2640), ("bastion_west", 2860, 44), ("colonnade", 2930), ("keep_east", 3400), ("causeway", 3420, 36), ("gate", 3900),
              ("shard_c", 4240), ("shard_b", 4420), ("shard_a", 4640), ("shard_d", 4760), ("shard_c", 5060), ("shard_b", 5180)]
    swarm = lambda x, y, count, drift=5: dict(sprite="jelly", x=x, y=y, vx=drift, vy=3, count=count, layer="swarm")
    birds = lambda tag, x, y, vx, vy, count: dict(sprite="petrel", tag=tag, x=x, y=y, vx=vx, vy=vy, count=count, layer="air")
    eye = lambda x, y, radius, hulls: dict(sprite="wreck_bow", x=x, y=y, radius=radius, hulls=hulls, layer="eye")
    life = [
        swarm(200, 240, 9), birds("ne", 20, 330, 44, 10, 5), eye(178, 730, 46, 0), swarm(60, 960, 7, 4), swarm(60, 1450, 12), birds("nw", 250, 1300, -46, 8, 6),
        swarm(170, 1720, 10, -3), swarm(80, 2330, 11), birds("ne", 60, 2420, 40, 12, 5), swarm(150, 2900, 8), birds("nw", 230, 3220, -42, 6, 4), swarm(140, 3560, 12, -5),
        swarm(150, 4330, 9), birds("ne", 30, 4560, 48, 8, 6), eye(135, 5130, 88, 4), swarm(60, 4900, 8), swarm(214, 5400, 9, -4),
    ]
    return dict(sector=3, width=270, length=4920, loop=[4380, 5460], speed=60, pieces=pieces, life=life), sector3.CHUNKS


PLANS = {2: two, 3: three}


def survey(chunks, name):
    y = chunks()[name]()
    local = lambda x, at: [int(x - y.x0 - y.w // 2), int(at - y.h // 2)]
    dry = ndimage.distance_transform_edt(y.depth >= 250)
    inland = lambda x, at: dry[min(y.h - 1, max(0, int(at))), min(y.w - 1, max(0, int(x - y.x0)))]
    lamps = [[*local(x, at), round(power * (.4 + .6 * min(1, inland(x, at) / 20)), 2)] for x, at, power in y.lamps]
    return name, dict(home=y.home[0], h=y.h, w=y.w, solid=y.depth >= 250, lamps=lamps, marks={k: [local(*p) for p in v] for k, v in y.marks.items()})


def chunks_of(number):
    return PLANS[number]()[1]


def compose(number, pool):
    plan, chunks = PLANS[number]()
    known = dict(pool.map(partial(survey, partial(chunks_of, number)), sorted({p[0] for p in plan["pieces"]})))
    top = max([plan["loop"][1], *(p[1] + known[p[0]]["h"] for p in plan["pieces"])])
    land, pieces = np.zeros((top, plan["width"] + 2 * FAR), bool), []
    for name, south, *at in plan["pieces"]:
        k = known[name]
        x, y = at[0] if at else k["home"], south + k["h"] - k["h"] // 2
        pieces.append({"chunk": name, "x": x, "y": y, **({"lamps": k["lamps"]} if k["lamps"] else {}), **k["marks"]})
        row, col = top - y - k["h"] // 2, FAR + x - k["w"] // 2
        land[row:row + k["h"], col:col + k["w"]] |= k["solid"]
    for e in plan["life"]:
        if e["layer"] == "sea" and "vy" not in e and e["sprite"] in MOORED:
            w, h = MOORED[e["sprite"]]
            land[top - e["y"] - h // 2:top - e["y"] + h // 2, FAR + e["x"] - w // 2:FAR + e["x"] + w // 2] = True
    solid = land[top - plan["loop"][1]:, FAR:-FAR]
    plan = {**plan, "pieces": pieces, "lanes": stage.lanes(solid)}
    stage.save(plan, ART / f"world/sector{number}.json")
    return plan["lanes"]


if __name__ == "__main__":
    with ProcessPoolExecutor(8) as pool:
        for n in [int(a) for a in sys.argv[1:]] or PLANS:
            for lane in compose(n, pool):
                print(n, lane)
