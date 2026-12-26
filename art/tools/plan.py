"""Lay a sector out from its chunks: python art/tools/plan.py [2] [4] [5] [6]

Pieces are named with the stage height of their south edge. Writes art/world/sectorN.json, with each chunk's lamps and lively spots as offsets from its centre.
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from functools import partial

import numpy as np
from scipy import ndimage

import aseio
import weather
import sea
import sector2
import stage
from palette import ART

FAR = 900
MOORED = {"coaster": (28, 116), "liner": (34, 198), "barge": (22, 58), "barge_ore": (22, 58), "tug": (18, 34), "workboat": (10, 26), "buoy_red": (10, 10), "log_raft": (30, 88), "net_boom": (92, 12), "buoy_green": (10, 10),
          "tanker": (54, 240), "freighter": (42, 190), "dock": (64, 152), "barque": (28, 170), "tanker_bow": (60, 130), "tanker_stern": (60, 120), "lightship": (24, 86)}


def two():
    pieces = [("mole_drowned", 100), ("mole_east", 250), ("mole_light", 330, 52), ("terminal", 800), ("terminal_east", 960), ("pier", 1500), ("rail_yard", 1560),
              ("fuel_farm", 1980), ("sub_pens", 2140), ("dry_dock", 2520), ("arsenal", 2960),
              ("basin_west", 3680), ("basin_east", 3680), ("lock", 3496), ("basin_slip", 4220), ("basin_liner", 4220), ("basin_west", 4760), ("basin_east", 4760)]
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
        dict(sprite="hammerhead", x=178, y=2830, layer="tall", lift=30), dict(sprite="tug", x=222, y=2620, layer="sea"), dict(sprite="log_raft", x=17, y=2580, layer="sea"), dict(sprite="coaster", x=18, y=2705, layer="sea"), dict(sprite="log_raft", x=20, y=2836, layer="sea"),
        dict(sprite="gull", tag="se", x=30, y=2940, vx=40, vy=-6, count=5, layer="air"), dict(sprite="tug", x=106, y=3100, layer="sea"),
        dict(sprite="workboat", x=214, y=3230, layer="sea"), dict(sprite="buoy_red", x=202, y=3408, layer="sea"), dict(sprite="buoy_green", x=68, y=3408, layer="sea"), dict(sprite="net_boom", x=26, y=3422, layer="sea"), dict(sprite="net_boom", x=246, y=3422, layer="sea"),
        dict(sprite="tug", x=55, y=3900, layer="sea"), dict(sprite="workboat", x=214, y=4020, layer="sea"),
        dict(sprite="coaster", x=25, y=4578, layer="sea"), dict(sprite="liner", x=238, y=4514, layer="sea"), dict(sprite="tug", x=55, y=4374, layer="sea"), dict(sprite="workboat", x=218, y=4722, layer="sea"), dict(sprite="workboat", x=219, y=4758, layer="sea"), dict(sprite="barge", x=58, y=5020, layer="sea"),
        dict(sprite="gull", tag="ne", x=40, y=4930, vx=36, vy=4, count=3, layer="air"),
    ]
    return dict(sector=2, width=270, length=4380, loop=[4220, 5300], speed=60, pieces=pieces, life=life, sea=sea.harbour((4220, 5300))), sector2.CHUNKS


def four():
    """Open sea. Chapters: the lightship, the supply line, the big seas, the battle, the drowned rig, a break in the cloud over a liner going down, the black water where LEVIATHAN waits."""
    ship = lambda name, x, y, vy, **more: dict(sprite=name, x=x, y=y, vy=vy, layer="convoy", **more)
    adrift = lambda x, y, *names: [dict(sprite=f"crate_{n}", x=x + (k * 23) % 47 - 14, y=y + k * 21, layer="adrift") for k, n in enumerate(names)]
    lost = lambda name, x, y: dict(sprite=name, x=x, y=y, layer="adrift")
    burning = lambda x, y, reach, count: dict(sprite="sea_fire", x=x, y=y, reach=reach, count=count, layer="fire")
    spout = lambda x, y, vx=0: dict(sprite="waterspout", x=x, y=y, vx=vx, layer="spout")
    birds = lambda tag, x, y, vx, vy, count: dict(sprite="petrel", tag=tag, x=x, y=y, vx=vx, vy=vy, count=count, layer="air")
    boats = lambda *spots: [dict(sprite="skiff", x=x, y=y, layer="adrift") for x, y in spots]
    whales = lambda *spots: [dict(sprite="whale", x=x, y=y, vx=2, vy=9, layer="whale") for x, y in spots]
    pieces = [("rig", 3760, 206), ("liner_lost", 4310, 21)]
    life = [
        dict(sprite="buoy_red", x=62, y=70, layer="sea"), dict(sprite="lightship", x=206, y=360, layer="lightship"), dict(sprite="buoy_red", x=78, y=590, layer="sea"), birds("ne", 20, 300, 44, 8, 5),
        ship("tanker", 22, 860, 13), ship("freighter", 236, 1060, 11), ship("barge", 236, 1330, 13, tow=1), ship("tug", 236, 1385, 13), ship("dock", 23, 1430, 9), ship("tug", 25, 1542, 9, tow=1), ship("barge_ore", 52, 1700, 14, tow=1), ship("barge", 52, 1778, 14, tow=1), ship("tug", 52, 1834, 14),
        ship("barque", 228, 1740, 12), ship("tanker", 266, 2060, 12), birds("nw", 240, 1500, -40, 8, 4),
        spout(232, 2400, 3), birds("ne", -10, 2520, 52, 10, 6), spout(34, 2900, -2),
        *adrift(80, 2960, "red", "tin"), *adrift(196, 3080, "teal", "red", "tin"), burning(214, 3130, 30, 3), ship("tanker_stern", 226, 3230, 0, ablaze=[[-10, -30], [12, -14], [-22, -8]]), burning(170, 3300, 34, 4),
        ship("tanker_bow", 52, 3420, 0, ablaze=[[-4, 24], [-20, 12]]), burning(66, 3330, 30, 4), *adrift(120, 3400, "tin", "teal", "red"), burning(24, 3540, 22, 2), dict(sprite="workboat", x=138, y=3560, layer="sea"),
        *adrift(70, 3900, "red", "teal"), birds("nw", 250, 4120, -44, 6, 5), dict(sprite="buoy_green", x=66, y=4280, layer="sea"), *boats((92, 4352), (118, 4400), (150, 4378)), *[dict(sprite="skiff_moored", x=x, y=y, layer="adrift") for x, y in ((96, 4440), (112, 4506))], *whales((176, 4760), (212, 4700), (222, 4830)), spout(250, 4960, -3), lost("timber_a", 58, 4890), lost("capsized", 88, 5085), lost("life_raft", 134, 5050), lost("life_raft", 146, 5082),
        birds("ne", 10, 5150, 46, 10, 5),
        lost("timber_b", 66, 5320), lost("life_raft", 108, 5352), spout(226, 5480), burning(330, 5650, 30, 4), *adrift(300, 5700, "tin", "red"), spout(460, 5760), lost("timber_a", 176, 5905), burning(90, 6010, 26, 3), *whales((60, 6060), (96, 6130)), ship("tanker_stern", 410, 5470, 0, ablaze=[[-10, -30], [12, -14]]), lost("capsized", 414, 6070), lost("life_raft", 372, 6040),
    ]
    return dict(sector=4, width=270, length=5700, loop=[5160, 6240], speed=60, pieces=pieces, life=life), {"rig": None, "liner_lost": None}


def five():
    """Above the storm. Chapters: cranes over the open sky, the town that never landed, the balloon line, the great cloud, the well, the works, the furnaces, the last of the light where HALCYON waits."""
    stand = lambda name, x, y, **more: dict(sprite=name, x=x, y=y, layer="stand", **more)
    hang = lambda name, x, y, **more: dict(sprite=name, x=x, y=y, layer="hang", **more)
    gap = lambda x, y, rx, ry, power=1, soft=.5: dict(x=x, y=y, rx=rx, ry=ry, power=power, soft=soft)
    canyon = lambda wide, *points: [gap(x0 + (x1 - x0) * k / 5, y0 + (y1 - y0) * k / 5, wide, wide * 1.1, .9, .7) for (x0, y0), (x1, y1) in zip(points, points[1:]) for k in range(6)]
    fall = lambda x, y, power=.9: [gap(x + 18 * k, y - 42 * k, 40 + 9 * k, 52, power - .15 * k, .9) for k in range(5)]
    flock = lambda x, y, count, vx=0, vy=0: dict(sprite="crane", x=x, y=y, vx=vx, vy=vy, count=count, layer="flock")
    openings = [
        gap(90, 120, 170, 150), gap(180, 330, 150, 130), gap(40, 560, 90, 110, .9), gap(140, 900, 150, 280, 1, .42),
        *canyon(44, (150, 1160), (150, 1260), (96, 1460), (140, 1680), (120, 1840)), gap(230, 1330, 60, 50, .8),
        gap(250, 2290, 70, 80, .8), gap(20, 2460, 70, 90, .8), gap(140, 2930, 172, 300, 1, .34),
        *canyon(34, (150, 3400), (196, 3560), (150, 3760), (90, 3930), (130, 4120), (190, 4300)), gap(30, 3560, 50, 80, .7),
        gap(210, 4560, 80, 90, .9), gap(60, 4830, 90, 80, .9), gap(220, 5070, 70, 110, .9), gap(90, 5290, 80, 70, .8),
        *canyon(50, (135, 5490), (120, 5760), (150, 6000), (128, 6240), (135, 6510), (178, 6700)), gap(140, 6930, 128, 190, 1, .4), *canyon(46, (100, 7120), (150, 7330), (135, 7570)), gap(20, 7360, 60, 80, .8), gap(250, 7190, 50, 60, .7), gap(250, 5860, 60, 60, .7), gap(20, 6130, 60, 70, .7),
    ]
    soot = [*fall(120, 3940, .6), *fall(190, 4470), *fall(20, 4720), *fall(210, 4960), *fall(140, 5262), *fall(30, 5150, .8), *fall(236, 5290, .7), *fall(210, 5930, .5), *fall(30, 7230, .5)]
    life = [
        flock(150, 330, 15, vx=5, vy=20), stand("tower_c", 244, 520), stand("tower_a", 4, 690),
        hang("sky_town", 140, 930, lift=70, vy=12, lamps=[[4, -96, 60, .5], [-4, -42, 34, .4], [-30, 26, 40, .3], [36, 22, 40, .3]]), flock(60, 1010, 7, vx=9, vy=30),
        stand("tower_e", 6, 1250), stand("tower_c", 250, 1290), stand("tower_d", 262, 1470),
        *[hang("sky_balloon", x, y, lift=26) for x, y in ((228, 1580), (188, 1640), (60, 1700), (18, 1750))], hang("airship", 214, 1810, vy=9, lift=40), stand("tower_b", 6, 1900),
        hang("thunderhead", 186, 2300, lift=24, storm=[[-40, -90], [10, -60], [-46, -4], [20, 20]]), flock(40, 2400, 9, vx=12, vy=26), stand("tower_d", 20, 2590), stand("tower_c", 240, 2570), stand("tower_a", 262, 3260), stand("tower_b", 4, 3330),
        hang("sky_balloon", 60, 3470, lift=26), stand("mooring_mast", 232, 3540, tall=1), hang("airship", 238, 3765, vy=5, lift=40), hang("sky_pipeline", 135, 3850, lift=34), stand("mooring_mast", 34, 4020, tall=1), hang("airship", 52, 4215, vy=4, lift=40), stand("tower_c", 244, 4120), hang("sky_balloon", 214, 4260, lift=26),
        stand("flare_stack", 222, 4400, burn=1), hang("sky_works", 40, 4640, lift=44, pour=1), stand("flare_stack", 246, 4690, burn=1), hang("sky_works", 232, 4900, lift=44, pour=1), hang("sky_balloon", 92, 4960, lift=26), stand("flare_stack", 24, 5060, burn=1), hang("pipeline_severed", 135, 5240, lift=34, torn=[[-20, -6], [24, -22], [35, -13]]), stand("mooring_mast", 238, 5400, tall=1), stand("tower_a", 16, 5420),
        hang("sky_liner", 186, 5700, lift=60, vy=5, lamps=[[0, -84, 46, .4], [-16, 0, 60, .4], [16, 30, 60, .4], [0, 78, 40, .4]]), stand("tower_e", 262, 5530), flock(120, 5760, 15, vx=4, vy=24), flock(170, 7000, 9, vx=-5, vy=22), stand("tower_b", 6, 5700), hang("airship", 34, 5930, vy=3, lift=40), stand("flare_stack", 226, 5850, burn=1), stand("tower_d", 262, 6060), stand("tower_c", 26, 6170), stand("tower_a", 238, 6310), stand("mooring_mast", 20, 6400, tall=1), stand("tower_e", 262, 6480),
        stand("tower_b", 250, 6660), stand("tower_a", 2, 6690), hang("sky_balloon", 34, 6850, lift=26), hang("airship", 244, 6960, vy=4, lift=40), stand("tower_d", 6, 7090), stand("flare_stack", 32, 7190, burn=1), stand("tower_c", 254, 7130), hang("sky_balloon", 246, 7300, lift=26), stand("tower_e", 12, 7370), stand("mooring_mast", 236, 7430, tall=1), stand("tower_a", 268, 7540), stand("tower_c", 0, 7560),
    ]
    return dict(sector=5, width=270, length=6000, loop=[5460, 7620], speed=60, openings=openings, soot=soot, pieces=[], life=life), {}


def six():
    """The night side. Chapters: open ocean, the capitals, the great wheel, thunder from above, ice under the aurora and the line of dead satellites, the station's ribs, the Atlas, the black where THE SOVEREIGN waits. Heights are where a thing passes mid screen."""
    dead = lambda name, x, y, pace=1, **more: dict(sprite=name, x=x, y=y, pace=pace, layer="dead", **more)
    life = [
        dead("dead_satellite", 214, 2150, .7), *[dead("dead_satellite", 34 + 34 * k, 2720 + 108 * k, .8, roll=k) for k in range(7)],
        dead("station_hub", 200, 3900, .85), dead("station_gate", 136, 4330, .95), dead("dead_quay", 219, 4760, .9), dead("dead_ferry", 107, 4742, .9), dead("dead_hull", 66, 5150, .85), dead("atlas", 148, 5760, .42),
        dead("dead_satellite", 40, 6560, .7), dead("station_hub", 254, 7350, .6), dead("dead_satellite", 226, 7900, .8, roll=5), dead("station_gate", -34, 8500, .7),
    ]
    storms = [list(s) for s in weather.STORMS]
    return dict(sector=6, width=270, length=6300, loop=[5900, 8900], speed=60, storms=storms, pieces=[], life=sorted(life, key=lambda e: e["pace"])), {}


PLANS = {2: two, 4: four, 5: five, 6: six}
AIRBORNE = (5, 6)


def drawn(name):
    """A piece built from a model instead of a yard: only its picture is known."""
    depth = aseio.read(ART / f"world/{name}.aseprite", "depth")[0]
    h, w = depth.shape[:2]
    return name, dict(home=0, h=h, w=w, solid=depth[..., 3] > 0, lamps=[], marks={})


def survey(chunks, name):
    if not chunks()[name]:
        return drawn(name)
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
        if e["layer"] != "air" and (e["layer"] != "sea" or "vy" not in e) and e["sprite"] in MOORED:
            w, h = MOORED[e["sprite"]]
            land[top - e["y"] - h // 2:top - e["y"] + h // 2, FAR + e["x"] - w // 2:FAR + e["x"] + w // 2] = True
    if number in AIRBORNE:
        stage.save({**plan, "life": sorted(plan["life"], key=lambda e: -e["y"]) if number == 5 else plan["life"]}, ART / f"world/sector{number}.json")
        return []
    solid = land[top - plan["loop"][1]:, FAR:-FAR]
    plan = {**plan, "pieces": pieces, "lanes": stage.agreed(solid, ART / f"world/sector{number}.json")}
    stage.save(plan, ART / f"world/sector{number}.json")
    return plan["lanes"]


if __name__ == "__main__":
    with ProcessPoolExecutor(8) as pool:
        for n in [int(a) for a in sys.argv[1:]] or PLANS:
            for lane in compose(n, pool):
                print(n, lane)
