"""Lay a sector out from its chunks: python art/tools/plan.py [2] [3]

Pieces are named with the stage height of their south edge. Writes art/world/sectorN.json, with each chunk's lamps and lively spots as offsets from its centre.
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from functools import partial

import numpy as np

import sector2
import stage
from palette import ART

FAR = 900
MOORED = {"coaster": (28, 116), "barge": (22, 58), "barge_ore": (22, 58), "tug": (18, 34), "workboat": (10, 26), "buoy_red": (10, 10), "buoy_green": (10, 10)}


def two():
    pieces = [("mole_drowned", 120), ("mole_east", 290), ("mole_light", 380), ("terminal", 880), ("terminal_east", 1060), ("pier", 1630), ("rail_yard", 1700),
              ("fuel_farm", 2130), ("sub_pens", 2380), ("dry_dock", 2800), ("arsenal", 3290), ("lock", 3850),
              ("basin_west", 4080), ("basin_east", 4080), ("basin_west", 4620), ("basin_east", 4620), ("basin_west", 5160), ("basin_east", 5160)]
    crane = lambda side, y: dict(sprite=f"gantry_{side}", x=62 if side == "east" else 212, y=y, layer="tall", lift=26, run=[18, 52], turn=1 if side == "east" else -1)
    life = [
        dict(sprite="buoy_red", x=196, y=150, layer="sea"), dict(sprite="buoy_green", x=112, y=60, layer="sea"), dict(sprite="buoy_green", x=136, y=640, layer="sea"), dict(sprite="buoy_red", x=210, y=760, layer="sea"),
        dict(sprite="gull", tag="ne", x=60, y=210, vx=34, vy=6, count=4, layer="air"), dict(sprite="gull", tag="se", x=-10, y=700, vx=42, vy=-8, count=6, layer="air"),
        dict(sprite="workboat", x=230, y=700, vy=16, layer="sea"), dict(sprite="tug", x=236, y=880, vy=9, layer="sea"),
        crane("east", 1370), crane("east", 1150), crane("west", 1450), crane("west", 1236),
        dict(sprite="coaster", x=98, y=1010, layer="sea"), dict(sprite="coaster", x=214, y=1920, layer="sea"), dict(sprite="workboat", x=218, y=1700, layer="sea"),
        dict(sprite="gull", tag="ne", x=70, y=1560, vx=38, vy=4, count=5, layer="air"),
        dict(sprite="barge", x=104, y=1850, layer="sea"), dict(sprite="barge_ore", x=104, y=1922, layer="sea"), dict(sprite="tug", x=168, y=2210, layer="sea"),
        dict(sprite="barge", x=244, y=2560, layer="sea"), dict(sprite="barge_ore", x=244, y=2628, layer="sea"), dict(sprite="barge", x=208, y=2600, layer="sea"), dict(sprite="workboat", x=186, y=2560, vy=12, layer="sea"),
        dict(sprite="hammerhead", x=178, y=3110, layer="tall", lift=30), dict(sprite="tug", x=222, y=2900, layer="sea"),
        dict(sprite="gull", tag="se", x=30, y=3240, vx=40, vy=-6, count=5, layer="air"), dict(sprite="tug", x=112, y=3420, layer="sea"),
        dict(sprite="workboat", x=214, y=3560, layer="sea"), dict(sprite="buoy_red", x=212, y=3800, layer="sea"), dict(sprite="buoy_green", x=58, y=3800, layer="sea"),
        dict(sprite="tug", x=44, y=4300, layer="sea"), dict(sprite="workboat", x=228, y=4420, layer="sea"),
        dict(sprite="tug", x=43, y=4800, layer="sea"), dict(sprite="workboat", x=230, y=5060, layer="sea"), dict(sprite="workboat", x=231, y=5100, layer="sea"), dict(sprite="barge", x=48, y=5420, layer="sea"),
        dict(sprite="gull", tag="ne", x=40, y=5330, vx=36, vy=4, count=3, layer="air"),
    ]
    return dict(sector=2, width=270, length=5000, loop=[4620, 5700], speed=68.5, pieces=pieces, life=life), sector2.CHUNKS


PLANS = {2: two}


def survey(chunks, name):
    y = chunks()[name]()
    local = lambda x, at: [int(x - y.x0 - y.w // 2), int(at - y.h // 2)]
    lamps = [[*local(x, at), power] for x, at, power in y.lamps]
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
