"""Sector 5's cloud placed by hand, seen from above and from the south: a deck with rifts in it down to the sea, banks
standing on it and great masses heaped up out of it, and under the rifts a far sheet of banks. Light comes low from the
upper left. Every heap is drawn once with its own light, half-tone and shadow; a mass is one great heap with smaller
ones at its foot. The sheet is 7,680 rows long and is laid out stretch by stretch, the far heaps first."""
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy import ndimage

sys.path.append(str(Path(__file__).resolve().parent / "ui"))
from stroke import Tones  # noqa: E402

WIDE, TALL, FOOT, EDGE = 304, 7680, 32, 64
SHELF, WALL, FOLD = 16, 8, -1
EVENING = dict(shelf=3, s=((2, 4, 6), 86), u=((2, 3, 5), 70), m=((1, 3, 4), 56), f=((1, 2, 3), 48), b=((2, 3, 4), 38), e=((1, 2, 3), 30))
NIGHT = dict(shelf=2, s=((1, 4, 5), 86), u=((1, 3, 4), 70), m=((1, 2, 3), 56), f=((0, 1, 2), 48), b=((1, 2, 3), 38), e=((0, 1, 2), 30))
HOURS, LATE, LAG, LOOP = (1150, 2550), (4175, 5200), (0, 120, 260, 260), 2160
FORGES = [(40, 4640, 120), (232, 4900, 120), (222, 4400, 46), (246, 4690, 46), (24, 5060, 46), (135, 5240, 70)]

KIT = {
    "massif": dict(
        o=[(10, 140, 3), (4, 122, 4), (8, 104, -1), (12, 98, 5), (16, 76, 5), (26, 60, -1), (30, 54, 5), (40, 34, 6), (58, 20, -1), (62, 14, 5), (80, 6, 6), (100, 10, -1), (104, 14, 4), (118, 22, -1),
           (122, 26, 5), (140, 22, 5), (158, 30, -1), (162, 36, 5), (176, 52, 4), (184, 72, -1), (186, 78, 4), (190, 98, 4), (186, 118, -1), (184, 124, 4), (176, 144, 3), (160, 156, -1), (154, 160, 3),
           (130, 166, 2), (104, 162, -1), (98, 166, 2), (70, 168, 2), (44, 162, -1), (38, 160, 2), (20, 152, 1)],
        lights=[(0, 12, [(96, 24, 3), (88, 40, -2), (80, 44, 5), (66, 62, -2), (60, 60, 4), (48, 80, -2), (44, 78, 4), (34, 98, -2), (30, 96, 3), (22, 116, -1), (18, 114, 3), (12, 134, 0)]),
                (13, 16, [(144, 30, 2), (138, 40, -1), (132, 40, 3), (124, 36, 0)])],
        half=(16, [(146, 36, 3), (138, 54, -2), (130, 58, 5), (116, 80, -2), (108, 78, 4), (92, 102, -2), (86, 100, 4), (70, 124, -2), (64, 122, 3), (48, 144, -1), (42, 142, 2), (26, 152, 0)]),
        folds=[[(116, 24, 0), (122, 32, 1), (120, 48, 2), (112, 66, 1), (104, 84, 0), (100, 80, -1), (108, 62, -1), (112, 44, -1), (112, 30, 0)],
               [(184, 74, 0), (170, 80, 1), (152, 92, 2), (136, 110, 0), (134, 104, -1), (150, 86, -1), (168, 74, 0)]],
        top=(6, 11, [(84, 16, 2), (72, 24, -1), (66, 22, 3), (54, 38, -1), (50, 36, 2), (40, 54, 1), (34, 62, 0)]), foot=150),
    "tower": dict(
        o=[(14, 160, 3), (6, 142, 4), (10, 124, -1), (12, 118, 5), (10, 96, 4), (18, 80, -1), (22, 74, 5), (24, 52, 5), (36, 36, -1), (40, 30, 6), (56, 12, 6), (78, 8, -1), (82, 12, 5), (100, 18, 5),
           (112, 34, -1), (114, 40, 4), (122, 58, 4), (118, 74, -1), (122, 80, 5), (138, 92, 4), (146, 112, 4), (142, 130, -1), (140, 136, 4), (136, 156, 3), (122, 170, -1), (116, 174, 3), (92, 182, 2),
           (70, 178, -1), (64, 182, 2), (40, 180, 2), (24, 172, 1)],
        lights=[(0, 12, [(76, 22, 3), (70, 38, -2), (62, 42, 5), (52, 62, -2), (46, 60, 4), (40, 82, -2), (34, 80, 4), (30, 104, -2), (26, 102, 3), (24, 126, -1), (20, 124, 3), (16, 150, 0)]),
                (17, 20, [(134, 102, 2), (126, 100, -1), (120, 92, 0)])],
        half=(14, [(104, 32, 3), (100, 50, -2), (92, 54, 5), (84, 78, -2), (76, 76, 4), (70, 102, -2), (62, 100, 4), (56, 128, -2), (50, 126, 3), (42, 152, -1), (36, 150, 2), (26, 168, 0)]),
        folds=[[(116, 72, 0), (120, 84, 1), (116, 104, 2), (108, 122, 0), (104, 118, -1), (110, 100, -1), (112, 84, 0)],
               [(12, 122, 0), (26, 126, 1), (40, 136, 2), (50, 150, 0), (44, 150, -1), (34, 140, -1), (22, 130, 0)]],
        top=(8, 12, [(76, 18, 2), (66, 26, -1), (60, 24, 3), (50, 40, -1), (46, 38, 2), (40, 48, 0)]), foot=164),
    "wall": dict(
        o=[(8, 104, 3), (4, 86, 4), (10, 70, -1), (14, 64, 5), (22, 44, 5), (36, 30, -1), (40, 24, 5), (58, 12, 5), (76, 18, -1), (80, 24, 4), (94, 30, -1), (98, 24, 5), (116, 14, 5), (136, 20, -1),
           (140, 26, 4), (156, 34, -1), (160, 32, 4), (178, 34, 4), (194, 46, -1), (198, 52, 4), (210, 70, 3), (208, 90, -1), (204, 96, 3), (190, 112, 3), (168, 120, -1), (160, 124, 2), (132, 130, 2),
           (108, 124, -1), (100, 128, 2), (70, 130, 2), (46, 122, -1), (40, 124, 2), (20, 116, 1)],
        lights=[(0, 9, [(74, 32, 3), (64, 46, -2), (58, 46, 4), (44, 64, -2), (38, 62, 4), (28, 82, -1), (24, 80, 3), (14, 98, 0)]),
                (10, 14, [(132, 32, 3), (122, 44, -2), (116, 42, 4), (104, 56, -1), (98, 50, 2), (94, 40, 0)]),
                (15, 18, [(176, 42, 2), (166, 48, -1), (160, 44, 2), (156, 40, 0)])],
        half=(20, [(196, 64, 3), (184, 76, -2), (176, 74, 4), (160, 90, -2), (152, 86, 4), (134, 102, -2), (126, 98, 4), (106, 112, -2), (98, 108, 3), (76, 120, -1), (68, 116, 3), (46, 120, 1),
                   (24, 114, 0)]),
        folds=[[(92, 32, 0), (98, 44, 1), (94, 62, 2), (84, 80, 0), (80, 76, -1), (88, 58, -1), (88, 42, 0)], [(154, 36, 0), (160, 48, 1), (156, 64, 2), (146, 78, 0), (142, 74, -1), (150, 60, -1), (150, 46, 0)]],
        top=(4, 8, [(62, 22, 2), (52, 30, -1), (46, 30, 2), (36, 44, 1), (28, 52, 0)]), foot=112),
    "crag": dict(
        o=[(10, 136, 3), (4, 118, 4), (8, 100, -1), (10, 94, 5), (12, 76, 4), (24, 62, -1), (28, 58, 5), (46, 50, 4), (60, 52, -1), (62, 46, 5), (68, 26, 5), (84, 12, -1), (88, 8, 5), (108, 4, 5),
           (128, 12, -1), (132, 18, 5), (148, 32, 4), (158, 52, -1), (160, 58, 4), (170, 78, 4), (168, 100, -1), (166, 106, 4), (160, 128, 3), (144, 142, -1), (138, 146, 3), (112, 154, 2), (88, 150, -1),
           (82, 154, 2), (54, 156, 2), (34, 150, -1), (28, 148, 2)],
        lights=[(0, 8, [(52, 60, 2), (48, 74, -2), (42, 76, 4), (34, 94, -2), (28, 92, 3), (22, 112, -1), (18, 110, 3), (12, 128, 0)]),
                (8, 14, [(110, 16, 3), (102, 30, -2), (96, 32, 4), (86, 50, -2), (80, 48, 3), (72, 62, -1), (66, 60, 0)])],
        half=(17, [(150, 46, 3), (142, 64, -2), (134, 66, 5), (120, 88, -2), (112, 86, 4), (96, 110, -2), (90, 108, 4), (72, 130, -2), (66, 128, 3), (48, 146, -1), (42, 144, 2), (26, 146, 0)]),
        folds=[[(58, 54, 0), (66, 64, 1), (64, 82, 2), (54, 100, 0), (50, 96, -1), (58, 80, -1), (58, 66, 0)], [(158, 54, 0), (146, 62, 1), (130, 76, 2), (118, 94, 0), (116, 88, -1), (128, 72, -1), (144, 58, 0)]],
        top=(10, 14, [(106, 12, 2), (96, 20, -1), (90, 18, 2), (80, 30, 1), (72, 34, 0)]), foot=140),
    "dome": dict(
        o=[(6, 70, 3), (2, 56, 4), (5, 42, -1), (8, 36, 4), (14, 22, 5), (26, 12, -1), (30, 9, 4), (44, 3, 5), (60, 5, -1), (64, 7, 4), (78, 14, 4), (88, 24, -1), (90, 28, 4),
           (95, 44, 3), (92, 58, -1), (90, 62, 3), (80, 76, 2), (62, 81, -1), (58, 83, 2), (34, 84, 2), (18, 78, 1)],
        lights=[(0, 10, [(72, 16, 3), (66, 30, -2), (60, 34, 5), (46, 50, -2), (40, 50, 4), (26, 64, -2), (20, 62, 3), (10, 74, 0)])],
        half=(11, [(84, 28, 3), (80, 44, -2), (74, 48, 4), (62, 62, -2), (56, 62, 3), (40, 74, 2), (24, 80, 0)]), folds=[],
        top=(3, 9, [(56, 14, 2), (46, 13, -1), (40, 20, 3), (30, 24, -1), (26, 22, 2), (18, 34, 2), (14, 42, 0)]), foot=70),
    "head": dict(
        o=[(5, 48, 2), (2, 36, 4), (6, 24, -1), (9, 19, 4), (18, 8, 4), (30, 3, -1), (34, 3, 4), (48, 6, 4), (58, 14, -1), (60, 18, 3), (64, 32, 3), (60, 44, -1), (58, 48, 2), (46, 56, 1), (28, 57, 1), (14, 54, 2)],
        lights=[(0, 7, [(44, 10, 3), (40, 22, -2), (34, 24, 4), (22, 38, -2), (18, 36, 3), (8, 48, 0)])],
        half=(8, [(56, 20, 3), (52, 32, -2), (46, 34, 4), (32, 48, 2), (16, 54, 0)]), folds=[],
        top=(3, 7, [(30, 10, 2), (22, 14, -1), (18, 13, 2), (13, 24, 0)]), foot=48),
    "knob": dict(
        o=[(4, 30, 2), (2, 20, 3), (6, 10, 3), (14, 3, -1), (17, 3, 3), (28, 4, 3), (37, 12, 2), (40, 24, 2), (34, 34, 1), (18, 37, 1), (8, 35, 1)],
        lights=[(0, 5, [(26, 8, 2), (22, 18, -1), (18, 18, 3), (8, 30, 0)])], half=(6, [(34, 14, 2), (30, 24, 3), (18, 34, 1), (8, 35, 0)]), folds=[], top=None, foot=31),
    "shoulder": dict(
        o=[(4, 44, 2), (2, 32, 3), (8, 22, -1), (12, 16, 4), (24, 6, 4), (38, 5, -1), (42, 8, 3), (52, 12, -1), (56, 9, 4), (70, 4, 4), (84, 8, -1), (88, 11, 3), (100, 18, -1),
           (102, 22, 3), (108, 36, 2), (104, 46, -1), (100, 49, 2), (80, 55, -1), (74, 54, 2), (46, 57, -1), (40, 54, 2), (16, 52, 1)],
        lights=[(0, 10, [(80, 12, 3), (74, 24, -2), (66, 24, 4), (52, 36, -2), (46, 30, 4), (30, 40, -2), (24, 38, 3), (10, 46, 0)])],
        half=(12, [(98, 24, 3), (92, 36, -2), (84, 38, 4), (66, 48, -1), (58, 46, 3), (40, 52, 2), (18, 52, 0)]), folds=[], top=None, foot=46),
    "billow": dict(
        o=[(4, 36, 2), (2, 26, 3), (10, 16, -1), (14, 12, 4), (30, 5, 3), (46, 6, -1), (50, 4, 4), (68, 3, 3), (82, 8, -1), (86, 6, 3), (100, 10, 3), (110, 18, -1), (112, 22, 3),
           (116, 34, 2), (108, 43, -1), (102, 44, 2), (76, 47, -1), (70, 44, 2), (40, 46, -1), (34, 43, 2), (12, 43, 1)],
        lights=[(0, 9, [(78, 14, 3), (70, 22, -2), (62, 20, 4), (46, 30, -2), (38, 26, 4), (22, 36, -1), (16, 34, 2), (8, 40, 0)])],
        half=(11, [(106, 22, 3), (98, 32, -2), (88, 32, 4), (70, 40, -1), (60, 38, 3), (40, 44, 1), (14, 43, 0)]), folds=[], top=None, foot=38),
    "twin": dict(
        o=[(5, 50, 2), (2, 38, 3), (7, 28, -1), (10, 22, 4), (20, 12, 4), (32, 10, -1), (36, 6, 4), (50, 3, 4), (64, 8, 3), (74, 16, -1), (76, 20, 3), (81, 34, 3), (78, 48, -1),
           (76, 52, 2), (62, 60, 1), (40, 61, 1), (16, 58, 2)],
        lights=[(0, 8, [(60, 12, 3), (54, 24, -2), (48, 26, 4), (36, 38, -2), (30, 34, 4), (18, 46, -1), (14, 44, 2), (8, 52, 0)])],
        half=(9, [(72, 22, 3), (68, 36, -2), (60, 38, 4), (46, 52, 2), (22, 58, 0)]), folds=[],
        top=(5, 8, [(48, 9, 1), (42, 16, -1), (38, 14, 2), (34, 16, 0)]), foot=52),
    "swell": dict(
        o=[(4, 28, 2), (2, 20, 3), (12, 10, -1), (16, 8, 3), (36, 3, 3), (58, 4, -1), (62, 3, 3), (84, 5, 3), (104, 10, 2), (120, 17, 2), (125, 25, 1), (112, 30, -1), (108, 31, 2), (84, 33, -1),
           (78, 31, 2), (50, 34, -1), (44, 31, 2), (20, 31, 1)],
        lights=[(0, 9, [(96, 14, 2), (82, 12, -1), (70, 16, 3), (54, 12, -1), (42, 18, 3), (26, 14, -1), (18, 22, 2), (8, 28, 0)])],
        half=(10, [(116, 24, 1), (96, 22, -1), (84, 26, 2), (60, 22, -1), (44, 28, 2), (22, 30, 0)]), folds=[], top=None, foot=29),
    "bud": dict(
        o=[(3, 18, 2), (2, 10, 3), (8, 3, 3), (18, 3, 2), (25, 10, 2), (24, 19, 1), (13, 23, 1)],
        lights=[(0, 3, [(14, 6, 2), (12, 12, -1), (7, 17, 0)])], half=(4, [(21, 10, 2), (16, 18, 1), (8, 21, 0)]), folds=[], top=None, foot=19),
}
SIDES = ("north", "east", "south", "west")
SHAPES = {
    "pool": dict(north=[(10, 16, 0), (26, 6, -3), (48, 10, 2), (62, 0, -3), (82, 6, -2), (96, 18, 0)], east=[(102, 34, -3), (96, 52, 2), (104, 70, -4), (94, 88, -2), (86, 104, 0), (90, 116, -2)],
                 south=[(76, 128, -3), (56, 134, 2), (38, 126, -2)], west=[(22, 118, -3), (12, 100, 2), (4, 82, -4), (10, 62, -3), (0, 44, 2), (4, 28, -2)]),
    "gulf": dict(north=[(18, 14, 0), (36, 4, -3), (60, 10, 2), (80, 0, -4), (106, 6, -2), (122, 18, 0)],
                 east=[(132, 36, -4), (138, 58, 2), (128, 76, -4), (134, 98, -3), (122, 116, 2), (112, 132, -3), (98, 146, 0)],
                 south=[(82, 156, -3), (60, 160, 2), (40, 152, -2)], west=[(26, 140, -3), (30, 122, 2), (12, 110, -4), (4, 88, -3), (10, 68, 2), (0, 50, -4), (6, 30, -2)]),
    "well": dict(north=[(14, 14, 0), (32, 4, -3), (56, 10, 2), (74, 0, -3), (96, 8, 0)], east=[(110, 22, -4), (116, 44, 2), (106, 62, -4), (114, 82, -3), (102, 102, 2), (92, 118, -2)],
                 south=[(76, 128, -3), (56, 134, 2), (38, 128, -2)], west=[(24, 116, -3), (28, 98, 2), (10, 86, -4), (2, 66, -3), (8, 46, 2), (0, 30, -2)]),
    "slot": dict(north=[(20, 12, 0), (34, 2, -3), (52, 8, 0)], east=[(60, 26, -3), (54, 48, 2), (64, 70, -4), (58, 96, -3), (68, 120, 2), (60, 146, -4), (52, 170, -3), (58, 192, 2), (48, 212, -2)],
                 south=[(36, 224, -3), (22, 220, -2)], west=[(12, 204, -3), (18, 182, 2), (8, 160, -4), (14, 136, -3), (4, 112, 2), (10, 88, -4), (2, 64, -3), (10, 42, 2), (8, 24, -2)]),
    "lake": dict(north=[(16, 26, 0), (34, 12, -3), (58, 16, 2), (80, 4, -4), (108, 10, -3), (132, 2, 2), (152, 14, 0)], east=[(164, 30, -3), (168, 52, 2), (156, 72, -3)],
                 south=[(138, 86, -3), (112, 94, 2), (88, 88, -4), (60, 96, -3), (36, 88, -2)], west=[(18, 76, -3), (6, 56, 2), (4, 40, -2)]),
    "bay": dict(north=[(24, 16, 0), (44, 4, -3), (68, 10, 2), (90, 2, -3), (112, 12, 0)],
                east=[(124, 28, -4), (132, 52, 2), (120, 70, -3), (96, 78, 3), (84, 92, -2), (98, 106, -3), (124, 112, 2), (134, 134, -4), (126, 158, -3), (110, 174, 0)],
                south=[(92, 184, -3), (68, 188, 2), (46, 180, -2)], west=[(30, 166, -3), (34, 144, 2), (14, 130, -4), (4, 106, -3), (12, 84, 2), (2, 62, -4), (8, 40, -2)]),
    "raft": dict(north=[(12, 22, 3), (34, 10, 4), (60, 14, -2), (72, 6, 4), (100, 4, 3), (124, 12, 3)], east=[(140, 24, 3), (146, 44, 2), (136, 60, -1)],
                 south=[(124, 68, 3), (100, 78, 2), (76, 72, -2), (60, 80, 3), (34, 76, 2)], west=[(16, 66, 3), (4, 48, 3), (6, 32, 2)]),
    "scrap": dict(north=[(8, 16, 2), (24, 6, 3), (46, 8, -1), (56, 4, 3), (74, 10, 2)], east=[(84, 20, 2), (82, 34, 2)], south=[(70, 42, 2), (48, 46, -1), (40, 42, 2), (20, 44, 2)],
                  west=[(8, 36, 2), (3, 26, 2)]),
    "field": dict(north=[(14, 34, 3), (36, 18, 4), (64, 22, -2), (78, 10, 4), (108, 6, 3), (134, 12, -2), (148, 6, 4), (180, 10, 3), (204, 22, 3)],
                  east=[(220, 38, 3), (226, 62, 3), (214, 84, -2), (218, 100, 2)],
                  south=[(202, 114, 3), (172, 124, 2), (144, 116, -2), (128, 126, 3), (96, 122, 2), (70, 114, -2), (54, 122, 3), (30, 116, 2)], west=[(12, 102, 3), (2, 80, 3), (8, 58, -2), (4, 48, 2)]),
    "tatter": dict(north=[(6, 70, 2), (22, 56, 3), (44, 52, -2), (58, 40, 3), (84, 34, 3), (100, 22, -2), (118, 20, 3), (146, 8, 3), (170, 6, 2)], east=[(186, 14, 2), (180, 28, -2), (166, 34, 2)],
                   south=[(150, 40, 3), (134, 54, -2), (140, 66, 2), (126, 78, 2), (104, 76, -2), (92, 84, 3), (64, 96, 2), (40, 92, -2), (28, 100, 2)], west=[(10, 98, 2), (2, 84, 2)]),
    "hook": dict(north=[(20, 30, 3), (40, 12, 3), (70, 6, -2), (86, 10, 3), (112, 8, 3), (136, 18, 2)],
                 east=[(146, 32, 2), (134, 46, -2), (112, 44, 2), (90, 50, -3), (76, 66, 2), (72, 86, -3), (84, 104, 2), (106, 110, -2), (124, 108, 3), (142, 118, 2), (140, 134, 2)],
                 south=[(124, 146, 3), (98, 150, -2), (80, 144, 3), (52, 140, 3), (30, 126, 2)], west=[(14, 108, 3), (4, 84, -2), (8, 66, 3), (6, 46, 2)]),
    "strip": dict(north=[(10, 22, 2), (30, 12, 3), (56, 16, -2), (70, 8, 3), (100, 10, 3), (128, 6, -2), (140, 10, 3), (164, 16, 2)], east=[(174, 26, 2), (172, 40, 2)],
                  south=[(158, 48, 2), (130, 54, -2), (118, 48, 3), (90, 54, 2), (62, 50, -2), (48, 54, 2), (24, 50, 2)], west=[(10, 42, 2), (4, 32, 2)]),
}
COASTS = {
    "a": [(-64, 0, 0), (-30, -6, -3), (0, 2, -3), (36, -4, 2), (70, 4, -3), (104, -2, -3), (140, 5, 2), (176, 0, -3), (212, 5, -3), (246, -2, 2), (282, 4, -3), (320, -4, -3), (368, 2, 0)],
    "b": [(-64, 2, -3), (-24, 6, 2), (8, -4, -4), (48, 4, -3), (84, -6, -3), (118, 2, 2), (150, -4, -4), (190, 6, -3), (224, -2, 2), (258, 6, -3), (296, -4, -4), (334, 4, 0), (368, 0, 0)],
}
TEMPLATES = {
    "massif": [("massif", 0, 0, "s", ""), ("twin", -30, 96, "u", "f"), ("shoulder", 16, 124, "m", ""), ("head", 96, 134, "f", ""), ("knob", 150, 116, "f", ""), ("knob", -6, 150, "m", ""), ("bud", 78, 172, "b", "")],
    "tower": [("tower", 0, 0, "s", ""), ("head", -24, 128, "u", "f"), ("shoulder", 30, 150, "m", ""), ("twin", 96, 108, "f", "f"), ("knob", 112, 150, "f", ""), ("bud", 8, 178, "b", "")],
    "wall": [("wall", 0, 0, "s", ""), ("knob", -8, 88, "u", ""), ("billow", 30, 96, "m", ""), ("head", 150, 92, "f", ""), ("knob", 100, 118, "f", ""), ("bud", 130, 132, "b", "")],
    "crag": [("crag", 0, 0, "s", ""), ("dome", -66, 60, "u", "f"), ("shoulder", -10, 120, "m", ""), ("head", 84, 128, "f", ""), ("knob", 140, 110, "f", ""), ("bud", 60, 160, "b", "")],
    "pile": [("twin", 20, 0, "u", ""), ("head", -10, 22, "m", "f"), ("knob", 60, 36, "f", ""), ("bud", 36, 62, "b", "")],
    "clump": [("dome", 0, 0, "u", ""), ("head", -30, 40, "m", "f"), ("knob", 70, 46, "f", ""), ("bud", 30, 80, "b", "")],
    "ridge": [("shoulder", 0, 0, "m", ""), ("head", 84, 6, "f", ""), ("knob", 44, 34, "b", "")],
    "bank": [("swell", 0, 0, "b", ""), ("billow", 40, 14, "b", ""), ("bud", 20, 44, "e", "")],
    "low": [("swell", 0, 0, "e", ""), ("knob", 100, 4, "e", "")],
}
STRETCHES = [
    dict(top=600, tall=632, era=EVENING, base="sea",
         cut=[("floe", "tatter", 96, 516, (.8, .8)), ("floe", "scrap", 214, 560, (.6, .7)), ("floe", "scrap", 20, 470, (.8, .8)), ("floe", "tatter", -70, 330), ("floe", "scrap", 130, 318, (.5, .6)),
              ("floe", "hook", 150, 150, (.8, .8)), ("floe", "scrap", 250, 120, (.6, .6)), ("floe", "tatter", -30, 40, (1.1, 1)), ("floe", "scrap", 180, 20, (.7, .7))],
         put=[("low", 124, 536), ("billow", 150, 512, "b"), ("bank", -40, 360), ("swell", 40, 344, "e"), ("ridge", 160, 150), ("swell", 150, 222, "e"), ("bud", 40, 470, "b"), ("pile", 0, 60), ("bank", 60, 46),
              ("knob", 190, 22, "e")]),
    dict(top=1150, tall=550, era=EVENING, base="sea",
         cut=[("floe", "hook", -40, 400, "m", (1.2, 1)), ("floe", "tatter", 120, 430, (1, 1.1)), ("floe", "field", 40, 180, (1, 1.2)), ("floe", "scrap", 250, 330, (.7, .7)),
              ("floe", "tatter", -90, 60, (1.2, 1.1)), ("floe", "raft", 190, 40), ("floe", "scrap", 120, 10, (.6, .6)), ("rift", "pool", 180, 226, (.5, .5))],
         put=[("clump", 200, 56), ("bank", -30, 420), ("ridge", 150, 440), ("billow", 200, 484, "e"), ("pile", -30, 90), ("bank", 30, 96), ("low", 200, 330), ("ridge", 40, 176), ("bank", 20, 270),
              ("swell", 150, 300, "e"), ("billow", -20, 480, "e")]),
    dict(top=1700, tall=550, era=NIGHT, base="sea", lean=-.2,
         cut=[("floe", "field", -60, 420, (1.3, 1.2)), ("floe", "hook", 140, 330, (1.1, 1)), ("floe", "field", -80, 200), ("floe", "field", 100, 90, (1.3, 1.3)),
              ("floe", "field", -70, 36, "m", (1.2, 1)), ("floe", "raft", 170, 30), ("rift", "pool", 40, 440, (.5, .5)), ("rift", "pool", 150, 130, (.5, .6))],
         put=[("tower", 150, 60, "g"), ("bank", -30, 430), ("ridge", 30, 474), ("pile", 0, 214), ("ridge", -20, 70), ("bank", 60, 330), ("low", 180, 440), ("bank", 40, 124), ("swell", -10, 300, "e"),
              ("billow", 150, 388, "e"), ("pile", 196, -34)]),
    dict(top=2150, tall=450, era=NIGHT,
         cut=[("south", "b", 424, .04), ("rift", "gulf", 116, 10, (1.2, 1.2)), ("rift", "bay", 136, 236, (1.2, 1))],
         put=[("crag", -34, 170, "g"), ("ridge", 196, 196), ("low", -20, 60), ("bank", 10, 110), ("low", 60, 396), ("pile", 250, 30)]),
    dict(top=2550, tall=400, era=NIGHT, lean=.3,
         cut=[("north", "a", 26, .04), ("rift", "well", 10, 110), ("rift", "slot", 62, 190)],
         put=[("massif", 126, 120, "g"), ("bank", -40, 204), ("pile", -20, 300), ("low", 150, 36), ("bud", 30, 34, "b")]),
    dict(top=3100, tall=550, era=NIGHT,
         cut=[("south", "b", 526, -.04), ("rift", "gulf", 150, 40), ("rift", "well", 130, 340, "m")],
         put=[("wall", -50, 200, "g"), ("clump", 214, 226), ("bank", -20, 84), ("low", 30, 30), ("ridge", -30, 404), ("pile", -6, 500)]),
    dict(top=3650, tall=550, era=NIGHT,
         cut=[("rift", "pool", 90, 20), ("rift", "bay", 10, 200), ("rift", "lake", 40, 450)],
         put=[("tower", 150, 250, "g"), ("low", 190, 150), ("pile", -10, 60), ("bank", -50, 400), ("ridge", 220, 474), ("low", 200, 10)]),
    dict(top=4175, tall=525, era=NIGHT, lean=-.3,
         cut=[("north", "b", 26, -.04), ("rift", "slot", 96, 190), ("rift", "pool", 190, 400, "m")],
         put=[("massif", 128, 36, "g"), ("low", -10, 60), ("bank", -30, 220), ("low", 180, 264), ("ridge", 0, 440), ("pile", 40, 474)]),
    dict(top=4700, tall=525, era=NIGHT,
         cut=[("south", "a", 500, .04), ("rift", "well", 130, 120), ("rift", "pool", 150, 370)],
         put=[("crag", -30, 230, "g"), ("low", 150, 30), ("low", 20, 100), ("pile", 232, 468), ("bank", -30, 404), ("swell", 180, 300, "e")]),
    dict(top=5200, tall=500, era=NIGHT, lean=.25,
         cut=[("north", "a", 24, .04), ("rift", "gulf", 20, 250), ("rift", "well", 120, 390, (.8, .8))],
         put=[("massif", 126, 76, "g"), ("bank", -30, 120), ("low", 170, 290), ("pile", -20, 404), ("ridge", 220, 440)]),
    dict(top=5460, tall=260, era=NIGHT,
         cut=[("south", "b", 236, -.04), ("rift", "pool", 20, 96, (.9, .8))],
         put=[("wall", 104, 30, "g"), ("pile", -24, 20), ("low", 150, 180)]),
    dict(top=6000, tall=540, era=NIGHT,
         cut=[("rift", "pool", 108, 18), ("rift", "gulf", 92, 186), ("rift", "well", 116, 350)],
         put=[("bank", 80, -26), ("low", -10, 20), ("low", 190, 6), ("knob", 266, 96, "b"), ("swell", 204, 150, "e"),
              ("crag", -34, 60, "g"), ("billow", 106, 150, "b"), ("ridge", -10, 262), ("clump", -4, 390)],
         seam=dict(cut=[("rift", "lake", 100, 494, (.8, 1))], put=[("bank", -40, 506), ("knob", 250, 520, "b")])),
    dict(top=6540, tall=540, era=NIGHT,
         cut=[("rift", "pool", 96, 14), ("rift", "well", 6, 210), ("rift", "lake", 60, 410)],
         put=[("massif", 128, 180, "g"), ("low", 190, 60), ("bank", 200, 110), ("pile", -30, 20), ("ridge", -30, 370), ("bank", 220, 440), ("low", -10, 480)]),
    dict(top=7080, tall=540, era=NIGHT,
         cut=[("rift", "bay", 128, 30), ("rift", "well", 150, 330)],
         put=[("tower", -24, 150, "g"), ("clump", 224, 226), ("low", 20, 40), ("bank", -30, 90), ("ridge", 180, 490), ("pile", 10, 430), ("low", 240, 10)]),
    dict(top=7620, tall=540, era=NIGHT,
         cut=[("rift", "slot", 118, 66), ("rift", "lake", 84, 446)],
         put=[("wall", 92, 290, "g"), ("clump", -20, 110), ("low", 200, 70), ("bank", 190, 120), ("low", -10, 300), ("pile", -30, 340), ("ridge", 200, 470)]),
]
HEARTS = [(234, 2335, 56), (98, 2805, 30), (234, 5029, 44), (228, 1530, 30), (89, 1905, 44), (245, 3302, 44), (236, 4044, 44), (93, 4395, 44), (237, 5340, 40),
          (89, 5865, 44), (236, 6265, 44), (71, 6832, 44), (225, 7240, 40)]
COLLAR = [("knob", -2, -30, "f"), ("head", -38, -26, "m"), ("bud", 10, 6, "m")]
WISPS = [
    ([(4, 22, 0, 0), (10, 14, 3, 3), (22, 9, 4, 4), (36, 10, -1, 3), (40, 7, 4, 4), (56, 6, 3, 4), (68, 11, -1, 3), (72, 10, 3, 3), (86, 12, 2, 3), (96, 17, -1, 2), (100, 16, 2, 2), (112, 18, 1, 2),
      (121, 22, 0, 0)],
     [(108, 24, 0), (98, 25, -1), (90, 23, 0), (78, 26, 0), (66, 25, -2), (58, 27, 0), (44, 26, 0), (36, 29, 1), (22, 27, 0), (12, 26, 1)]),
    ([(6, 20, 0, 0), (14, 13, 3, 3), (28, 10, 3, 4), (40, 12, -1, 3), (44, 9, 3, 4), (58, 8, 3, 4), (72, 12, -2, 2), (80, 14, 2, 2), (94, 12, 3, 3), (106, 15, 2, 2), (118, 20, 0, 0)],
     [(110, 23, 0), (98, 22, -1), (86, 24, 0), (76, 22, -1), (64, 25, 0), (50, 24, -1), (40, 27, 0), (26, 25, -1), (14, 24, 0)]),
]

RIDGE = [(14, 105, 0), (11, 97, 2), (20, 91, 3), (30, 90, -1), (32, 88, 2), (38, 80, 4), (50, 72, -1), (54, 66, 4), (64, 52, 5), (78, 40, -1), (82, 36, 4), (96, 26, 5), (114, 28, 3),
         (124, 38, -1), (128, 42, 3), (140, 46, 3), (148, 58, -1), (154, 60, 3), (166, 54, 4), (182, 52, 3), (192, 60, -1), (198, 64, 2), (212, 66, 3), (226, 72, 2), (236, 82, -1),
         (244, 84, 2), (256, 86, -1), (262, 90, 1), (278, 87, 0), (266, 96, -1), (250, 100, 0), (232, 102, 0), (214, 106, 1), (196, 103, 0), (150, 105, 0), (120, 104, 0), (96, 108, 1),
         (70, 105, 0), (40, 107, 0), (22, 107, 0)]
RIDGE_LIGHT = [RIDGE[1:13] + [(120, 40, 2), (112, 50, -1), (108, 48, 3), (100, 62, -1), (94, 60, 3), (84, 74, -1), (78, 72, 2), (68, 84, -1), (62, 82, 2), (52, 94, 0), (36, 99, 0), (18, 102, 0)],
               RIDGE[16:20] + [(188, 66, 2), (178, 70, -1), (172, 68, 2), (162, 78, -1), (154, 76, 2), (146, 70, 0)], RIDGE[21:25] + [(230, 84, 1), (218, 82, -1), (210, 84, 1), (200, 76, 0)]]
RIDGE_CREST = [[(64, 52, 5), (78, 40, -1), (82, 36, 4), (96, 26, 5), (112, 28, 0), (106, 36, 2), (96, 36, -1), (90, 44, 2), (80, 48, -1), (74, 56, 1), (68, 60, 0)],
               [(154, 60, 3), (166, 54, 4), (180, 52, 0), (174, 58, 1), (164, 60, -1), (158, 64, 0)]]
RIDGE_DEEP = [[(40, 109, 0), (70, 101, 1), (110, 99, 0), (150, 98, 1), (200, 98, 0), (240, 95, 0), (278, 87, 0), (278, 110, 0)],
              [(128, 44, 0), (138, 48, 0), (146, 58, 0), (144, 68, 0), (134, 74, -1), (128, 62, 0)]]


@lru_cache(None)
def heap(kind):
    """One heap on a canvas of its own: where it is, its light, its half-tone and light together, the lit top of its summit, its deep folds, and how it swells."""
    kit = KIT[kind]
    outline = kit["o"]
    t = Tones(max(x for x, _, _ in outline) + 8, max(y for _, y, _ in outline) + 6)
    body = t.mass(0, outline)
    half = t.mass(1, outline[:kit["half"][0]] + kit["half"][1], body)
    light, fold = np.zeros_like(body), np.zeros_like(body)
    for start, stop, turn in kit["lights"]:
        light |= t.mass(2, outline[start:stop] + turn, body)
    for drawn in kit["folds"]:
        fold |= t.mass(3, drawn, body)
    top = t.mass(4, outline[kit["top"][0]:kit["top"][1]] + kit["top"][2], body) if kit["top"] else np.zeros_like(body)
    return body, light, (half | light) & body, top, fold, np.minimum(1, ndimage.distance_transform_edt(body) / 11)


def moved(mask, dx, dy):
    """The mask shifted, nothing coming in at the edges."""
    out = np.zeros_like(mask)
    h, w = mask.shape
    out[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = mask[max(0, -dy):h + min(0, -dy), max(0, -dx):w + min(0, -dx)]
    return out


def lifted(mask, dx, dy):
    """The mask and all of it up to that far toward the light."""
    out = mask.copy()
    for k in range(1, max(dx, dy) + 1):
        out |= moved(mask, -round(k * dx / max(dx, dy)), -round(k * dy / max(dx, dy)))
    return out


def placed(shape, x, y, *how):
    """A drawn outline of four sides set down somewhere: "m" turns it left to right, a pair stretches it."""
    sx, sy = next((v for v in how if isinstance(v, tuple)), (1, 1))
    ring = [(px * sx, py * sy, swell, n) for n, name in enumerate(SIDES) for px, py, swell in shape[name]]
    if "m" in how:
        wide, count = max(p[0] for p in ring), len(ring)
        ring = [(wide - ring[count - 1 - j][0], ring[count - 1 - j][1], ring[(count - 2 - j) % count][2], (4 - ring[count - 1 - j][3]) % 4) for j in range(count)]
    return {name: [(x + px, y + py, swell) for px, py, swell, n in ring if n == k] for k, name in enumerate(SIDES)}


def frilled(side, size=12):
    """An edge that faces the light, each of its swells broken into heads of uneven size."""
    out = []
    for (x0, y0, swell), (x1, y1, _) in zip(side, side[1:]):
        dx, dy = x1 - x0, y1 - y0
        length = max(np.hypot(dx, dy), 1e-6)
        count = max(1, round(length / size)) if swell > 0 else 1
        cuts = [0] + [(k + .3 * np.sin(x0 * 1.7 + y0 * .9 + k * 2.3)) / count for k in range(1, count)]
        for k, t in enumerate(cuts):
            bow = swell * np.sin(np.pi * t) ** .65
            out.append((x0 + dx * t + dy / length * bow, y0 + dy * t - dx / length * bow, swell if count == 1 else (2, 3, 2, 4, 3)[(k + int(x0)) % 5]))
    return out + [side[-1]]


def shoreline(coast, y, lean, *how):
    """A coast from west to east at that row, leaning that many rows down for each column to the east: "m" turns it left to right, "n" makes it a north coast, its lobes standing up into the sea;
    a fraction leans it further."""
    line = COASTS[coast]
    if "m" in how:
        count = len(line)
        line = [(WIDE - line[count - 1 - j][0], line[count - 1 - j][1], line[count - 2 - j][2] if j < count - 1 else 0) for j in range(count)]
    turn = -1 if "n" in how else 1
    slope = lean + next((v for v in how if isinstance(v, float)), 0)
    return [(px, y + py * turn + slope * (px - WIDE / 2), swell * turn) for px, py, swell in line]


class Deck:
    """The sheet as it grows: tone, height, the level each form stands at, the row it belongs to, and which of its planes each cell is."""

    def __init__(self, wide=WIDE, tall=TALL):
        shape = (tall, wide + 2 * EDGE)
        self.tone, self.plane = np.full(shape, -1), np.zeros(shape, int)
        self.high, self.flat, self.home = np.zeros(shape), np.zeros(shape), np.zeros(shape)
        self.kiln = np.zeros(shape, bool)

    def window(self, mask, x, row):
        rows, cols = slice(max(0, row), min(self.tone.shape[0], row + mask.shape[0])), slice(max(0, x + EDGE), min(self.tone.shape[1], x + EDGE + mask.shape[1]))
        return (rows, cols), (slice(rows.start - row, rows.stop - row), slice(cols.start - x - EDGE, cols.stop - x - EDGE))

    def patch(self, points, pad=12):
        """A canvas over the part of the sheet these points span, where it lies, and the points moved onto it."""
        xs, ys = [p[0] for p in points], [p[1] for p in points]
        x0, x1 = max(-EDGE, int(min(xs)) - pad), min(self.tone.shape[1] - EDGE, int(max(xs)) + pad)
        y0, y1 = max(0, int(min(ys)) - pad), min(self.tone.shape[0], int(max(ys)) + pad)
        return Tones(x1 - x0, y1 - y0, -x0), (slice(y0, y1), slice(x0 + EDGE, x1 + EDGE)), lambda some: [(p[0], p[1] - y0, *p[2:]) for p in some]

    def shelf(self, top, bottom, era, home):
        """The level sheet between two leaning lines, each a row at the middle of the sheet and its lean."""
        row, across = np.arange(self.tone.shape[0])[:, None], np.arange(self.tone.shape[1])[None, :] - EDGE - WIDE / 2
        on = (row >= top[0] + top[1] * across) & (row < bottom[0] + bottom[1] * across)
        self.tone[on], self.high[on], self.flat[on], self.home[on], self.plane[on] = era["shelf"], SHELF, SHELF, home, 0

    def edges(self, there, era, home, sea=None, lit=None, dim=None, wall=None):
        """Sea opened, the rims that face the light, the rims that face away, and the wall of the sheet seen under a far rim."""
        tone, high, flat, plane = self.tone[there], self.high[there], self.flat[there], self.plane[there]
        if sea is not None:
            tone[sea], high[sea], flat[sea] = -1, 0, 0
        level = (tone >= 0) & (flat == SHELF)
        if lit is not None:
            tone[lit & level], plane[lit & level] = era["shelf"] + 1, 2
        if dim is not None:
            tone[dim & level & (plane == 0)] = era["shelf"] - 1
        if wall is not None:
            under = wall & (tone < 0)
            tone[under], high[under], flat[under], plane[under] = max(0, era["shelf"] - 2), WALL, WALL, 0
            self.home[there][under] = home

    def rift(self, sides, era, home):
        """A hole down to the sea."""
        north, east, south, west = (sides[name] for name in SIDES)
        t, there, on = self.patch(north + east + south + west)
        hole = t.mass(0, on(north + east + south + west))
        lit = t.cap(1, on(south + west[:1]), (0, 1), ~hole, [3] * (len(south) + 1)) | t.cap(1, on(east), (1, .2), ~hole, [0] + [3] * (len(east) - 2) + [0])
        dim = t.cap(2, on(west), (-1, -.2), ~hole, [0] + [2] * (len(west) - 2) + [0])
        self.edges(there, era, home, hole, lit, dim, t.cap(3, on(west[-1:] + north + east[:1]), (0, 1), hole, [0] + [WALL] * len(north) + [0]))

    def floe(self, sides, era, home):
        """A piece of the sheet lying alone on the sea."""
        north, east, south, west = frilled(sides["north"]), sides["east"], sides["south"], frilled(sides["west"])
        t, there, on = self.patch(north + east + south + west)
        body = t.mass(0, on(north + east + south + west))
        new = body & (self.tone[there] < 0)
        for values, value in ((self.tone, era["shelf"]), (self.high, SHELF), (self.flat, SHELF), (self.home, home), (self.plane, 0)):
            values[there][new] = value
        lit = t.cap(1, on(north), (0, 1), body, [0] + [3] * (len(north) - 2) + [0]) | t.cap(1, on(west), (1, .2), body, [0] + [3] * (len(west) - 2) + [0])
        dim = t.cap(2, on(east), (-1, -.2), body, [0] + [2] * (len(east) - 2) + [0])
        self.edges(there, era, home, None, lit, dim, t.cap(3, on(south), (0, 1), ~body, [0] + [WALL] * (len(south) - 2) + [0]))

    def shore(self, line, until, south, era, home):
        """The sheet ends along a coast and the sea lies open as far as the leaning line `until`: under a south coast its wall, along a north coast its lit rim."""
        reach = WIDE / 2 + EDGE
        ends = [(WIDE + EDGE, until[0] + until[1] * reach, 0), (-EDGE, until[0] - until[1] * reach, 0)]
        t, there, on = self.patch(line + ends, 0)
        sea = t.mass(0, on(line + ends))
        if south:
            self.edges(there, era, home, sea, wall=t.cap(3, on(line), (0, 1), sea, [WALL] * len(line)))
        else:
            self.edges(there, era, home, sea, lit=t.cap(1, on(line), (0, 1), ~sea, [3] * len(line)))

    def put(self, kind, x, row, role, marks="", era=NIGHT):
        """Stand a heap on what is there. The heap behind keeps a seam along it, and a deep fold where asked ("f"); "l" stands it on a level foot;
        the lit top of a summit is a step lighter, and with "g" it takes the last light."""
        body, light, half, top, fold, swell = heap(kind)
        (dark, mid, lit), tall = era[role]
        foot = KIT[kind]["foot"]
        if "l" in marks:
            body = body & (np.arange(body.shape[0])[:, None] < foot)
        there, part = self.window(body, x, row)
        on, behind = body[part], self.flat[there] > SHELF
        seam = lifted(body, 2, 2)[part] & ~on & behind & ~self.kiln[there]
        self.tone[there][seam] = np.minimum(self.tone[there][seam], dark)
        if "f" in marks:
            deep = lifted(body, 5, 6)[part] & ~on & behind
            self.tone[there][deep], self.high[there][deep], self.plane[there][deep], self.kiln[there][deep] = 0, FOLD, 0, False
        self.tone[there][on] = np.where(light[part], lit, np.where(half[part], mid, dark))[on]
        self.plane[there][on] = np.where(light[part], 2, np.where(half[part], 1, 0))[on]
        self.high[there][on], self.flat[there][on], self.kiln[there][on] = (tall * (.6 + .4 * swell[part]))[on], tall, False
        self.home[there][on] = self.tone.shape[0] - FOOT - row - foot
        crest = on & top[part] & light[part]
        if role == "s" or "g" in marks:
            self.tone[there][crest] = lit + 1
        if "g" in marks:
            self.plane[there][crest] = 3
        inside = on & fold[part]
        self.tone[there][inside], self.high[there][inside], self.plane[there][inside] = 0, FOLD, 0
        if "l" in marks:
            level = np.zeros_like(body)
            level[foot - 2:] = body[foot - 2:]
            self.tone[there][level[part]] = max(0, dark - 1)
        if self.tone.shape[0] == TALL and tall > 40:
            self.glow(body, part, there, x + body.shape[1] / 2 - 17, TALL - FOOT - row - body.shape[0] / 2)

    def glow(self, body, part, there, x, y):
        """Forge light on the side of a heap that faces a forge near it."""
        for fx, fy, reach in FORGES:
            far = np.hypot(fx - x, fy - y)
            near = 1 - far / (reach + 40)
            if near < .25 or far < 12:
                continue
            ux, uy = (fx - x) / far, -(fy - y) / far
            for depth, tone in ((12, int(np.clip(near * 4 - 1, 0, 2))), (6, int(np.clip(near * 4, 1, 3)))):
                face = (body & ~moved(body, -round(ux * depth), -round(uy * depth)))[part]
                self.tone[there][face], self.kiln[there][face] = tone, True

    def finish(self):
        """What stands higher throws its shadow down and to the right on what stands lower; then every cell takes the ramp of its hour.
        The evening moves up the sheet form by form, lit planes keep their colour longest, and the last light on a summit is rose."""
        shade = np.zeros(self.tone.shape, bool)
        for k in range(1, 46):
            shade |= moved(self.flat, k, round(k * .8)) - self.flat > 1.6 * k + 4
        self.tone[shade & (self.tone > 0) & ~self.kiln] -= 1
        late = self.home + np.modf(np.sin(self.home * 12.9898) * 4375.85)[0] * 60 - np.array(LAG)[self.plane]
        ramp = np.digitize(late, HOURS) + np.digitize(self.home, LATE)
        return np.where(self.kiln, 5, np.where(self.plane == 3, np.minimum(ramp, 1), ramp))


@lru_cache(None)
def whole(span=None):
    """The sheet, or only the stretches near a span of stage rows: tone, ramp (0 gilt, 1 rose, 2 plum, 3 soot, 4 high evening, 5 forge light),
    height, and the tones of the great masses alone. What lies across the seam of the loop is drawn at both its ends."""
    deck = Deck()
    live = [s for s in STRETCHES if span is None or (s["top"] - s["tall"] < span[1] + 200 and s["top"] > span[0] - 200)]
    row = lambda s, y: TALL - FOOT - s["top"] + y
    leans = {s["top"]: s.get("lean", 0) for s in STRETCHES}
    over, under = lambda s: (row(s, 0), leans[s["top"]]), lambda s: (row(s, s["tall"]), leans.get(s["top"] - s["tall"], 0))
    for s in live:
        if s.get("base", "deck") == "deck":
            deck.shelf(over(s), under(s), s["era"], s["top"] - s["tall"] / 2)
    for s in live:
        for what, name, y, *how in (cut for cut in s["cut"] if cut[0] in ("north", "south")):
            until = under(s) if what == "south" else over(s)
            deck.shore(shoreline(name, row(s, y), until[1], *how, *("n" if what == "north" else "")), until, what == "south", s["era"], s["top"] - s["tall"] / 2)
    standing = []
    for s in live:
        for cuts, puts, up in ((s["cut"], s["put"], 0), *((s["seam"]["cut"], s["seam"]["put"], k) for k in (0, LOOP) if "seam" in s)):
            for what, name, x, y, *how in (cut for cut in cuts if cut[0] in ("rift", "floe")):
                getattr(deck, what)(placed(SHAPES[name], x, row(s, y) - up, *how), s["era"], s["top"] + up - (s["tall"] / 2 if what == "rift" else y))
            for name, x, y, *rest in puts:
                for kind, dx, dy, role, marks in TEMPLATES.get(name) or [(name, 0, 0, rest[0], "".join(rest[1:]))]:
                    extra = "".join(rest) if name in TEMPLATES and (dx, dy) == (0, 0) else ""
                    standing.append((row(s, y + dy) - up + KIT[kind]["foot"], kind, x + dx, row(s, y + dy) - up, role, marks + extra, s["era"]))
    for _, kind, x, at, role, marks, era in sorted(standing, key=lambda one: one[0]):
        deck.put(kind, x, at, role, marks, era)
    ramp = deck.finish()
    keep = slice(EDGE, EDGE + WIDE)
    return deck.tone[:, keep], ramp[:, keep], deck.high[:, keep], np.where(deck.flat > 60, deck.tone, -1)[:, keep]


def collar(size, foot):
    """Cloud heaped round the foot of something that stands in the deck, seen in front of it."""
    deck = Deck(*size)
    for kind, x, y, role in COLLAR:
        deck.put(kind, foot[0] + x, foot[1] + y, role)
    return deck.tone[:, EDGE:EDGE + size[0]]


def wisp(kind, frame, frames=6, size=(125, 39)):
    """Cloud torn off and carried: a lobed head thinning into two tails down wind, which rise and fall. A lit back and an under side, no more."""
    back, under = WISPS[kind]
    turn = 2 * np.pi * frame / frames
    blown = lambda points: [(x, y + 1.6 * (x / size[0]) ** 2 * np.sin(turn + y * .3), swell) for x, y, swell, *_ in points]
    t = Tones(*size)
    body = t.mass(3, blown(back) + blown(under))
    t.cap(4, blown(back), (.2, 1), body, [depth for *_, depth in back])
    return t.step


def bank():
    """A bank of the far sheet: a ridge of heads on one level foot. Tones 0 to 3."""
    t = Tones(280, 112)
    body = t.mass(1, RIDGE)
    for deep in RIDGE_DEEP:
        t.mass(0, deep, body)
    for light in RIDGE_LIGHT:
        t.mass(2, light, body)
    for crest in RIDGE_CREST:
        t.mass(3, crest, body)
    return t.step


def middle():
    """The far sheet, 320 by 960, seen through the rifts: tones, and where there is cloud."""
    ridge = bank()
    out = np.full((960, 320), -1)
    for left, top in ((20, 60), (190, 300), (90, 540), (240, 780)):
        rows, cols = np.ix_((np.arange(ridge.shape[0]) + top) % 960, (np.arange(ridge.shape[1]) + left) % 320)
        out[rows, cols] = np.where(ridge >= 0, ridge, out[rows, cols])
    return out, out >= 0
