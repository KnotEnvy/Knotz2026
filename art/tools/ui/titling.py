"""Atlas Titling: capitals 26 high cut from the letters of the mark. Stems are heavy on the left and thin on the
right, strokes that fall to the right are heavy and those that rise are thin, bars are thin and end in a short drop."""
import numpy as np

CAP, CELL, K, N, M = 26, 31, 8, 3, 5


class Glyph:
    def __init__(self, w):
        self.m = np.zeros((CELL, w), bool)
        self.y, self.x = np.mgrid[0:CELL, 0:w] + .5

    def box(self, x0, y0, x1, y1, on=True):
        self.m[(self.x > x0) & (self.x < x1) & (self.y > y0) & (self.y < y1)] = on
        return self

    def oval(self, cx, cy, rx, ry):
        return ((self.x - cx) / rx) ** 2 + ((self.y - cy) / ry) ** 2 <= 1

    def area(self, x0, y0, x1, y1):
        return (self.x > x0) & (self.x < x1) & (self.y > y0) & (self.y < y1)

    def add(self, mask):
        self.m |= mask
        return self

    def cut(self, mask):
        self.m &= ~mask
        return self

    def slant(self, xa, xb, width, y0=0, y1=CAP):
        """A stroke whose left edge runs from xa at y0 to xb at y1, cut level at both ends."""
        left = xa + (xb - xa) * (self.y - y0) / (y1 - y0)
        self.m |= (self.x > left) & (self.x < left + width) & (self.y > y0) & (self.y < y1)
        return self

    def ring(self, cx, cy, rx, ry, left=K, right=N, top=N, bottom=N):
        """An oval stroke with its own weight on each side."""
        inner = self.oval(cx + (left - right) / 2, cy + (top - bottom) / 2, rx - (left + right) / 2, ry - (top + bottom) / 2)
        return self.oval(cx, cy, rx, ry) & ~inner


def bowl(g, x0, y0, x1, y1, flat):
    """A thin bowl closing a stem: straight for `flat`, then round; open on the left where the stem stands."""
    ry = (y1 - y0) / 2
    cy = y0 + ry
    outer = g.area(x0, y0, flat, y1) | g.oval(flat, cy, x1 - flat, ry)
    inner = g.area(x0, y0 + N, flat, y1 - N) | g.oval(flat, cy, x1 - flat - N - .5, ry - N)
    return outer & ~inner


def letters():
    out = {}

    def new(ch, w):
        out[ch] = Glyph(w)
        return out[ch]

    g = new("A", 27); g.slant(10, 0, N + 1).slant(10, 19, K).box(4, 16, 22, 19)
    g = new("B", 23); g.box(0, 0, K, CAP).add(bowl(g, 0, 0, 21, 14, 13)).add(bowl(g, 0, 11, 23, CAP, 14))
    g = new("C", 24); g.add(g.ring(13, 13, 13, 13)).cut(g.area(17, 8.5, 30, 17.5)).box(21, 5, 24, 9)
    g = new("D", 25); g.box(0, 0, K, CAP).add(bowl(g, 0, 0, 25, CAP, 12))
    g = new("E", 20); g.box(0, 0, K, CAP).box(0, 0, 20, N).box(17, 0, 20, 7).box(K, 11, 15, 14).box(0, 23, 20, CAP).box(17, 18, 20, CAP)
    g = new("F", 19); g.box(0, 0, K, CAP).box(0, 0, 19, N).box(16, 0, 19, 7).box(K, 11, 14, 14)
    g = new("G", 25); g.add(g.ring(13, 13, 13, 13)).cut(g.area(17, 8.5, 30, 14)).box(21, 5, 24, 9).box(15, 13, 25, 16).box(22, 13, 25, 21)
    g = new("H", 24); g.box(0, 0, K, CAP).box(K, 11, 21, 14).box(21, 0, 24, CAP)
    g = new("I", 8); g.box(0, 0, K, CAP)
    g = new("J", 18); g.box(10, 0, 18, 18).add(g.ring(9, 17, 9, 9, N, K, N, N) & (g.y > 17)).box(0, 14, 3, 18)
    g = new("K", 25); g.box(0, 0, K, CAP).slant(21, 7, N + 1, 0, 16).slant(10, 17, K, 10, CAP)
    g = new("L", 19); g.box(0, 0, K, CAP).box(0, 23, 19, CAP).box(16, 18, 19, CAP)
    g = new("M", 32); g.box(0, 0, K, CAP).slant(8, 16.5, M, 0, 20).slant(25.5, 18.5, N, 0, 20).box(29, 0, 32, CAP)
    g = new("N", 25); g.box(0, 0, N, CAP).slant(1, 14, K).box(22, 0, 25, CAP)
    g = new("O", 26); g.add(g.ring(13, 13, 13, 13))
    g = new("P", 23); g.box(0, 0, K, CAP).add(bowl(g, 0, 0, 23, 15, 14))
    g = new("Q", 26); g.add(g.ring(13, 13, 13, 13)).slant(13, 21, M, 19, CELL - 1)
    g = new("R", 25); g.box(0, 0, K, CAP).add(bowl(g, 0, 0, 24, 15, 16)).slant(10, 17, K, 14, CAP)
    g = new("S", 22)
    g.add(g.oval(11, 7.3, 11, 7.3) & ~g.oval(12.6, 6.2, 6.3, 3.5) & ~g.area(13, 8.6, 30, 30))
    g.add(g.oval(11, 18.7, 11, 7.3) & ~g.oval(9.4, 19.8, 6.3, 3.5) & ~g.area(-9, 0, 9, 17.4))
    g.box(19, 6, 22, 9.5).box(0, 16.5, 3, 20)
    g = new("T", 22); g.box(0, 0, 22, N).box(0, 0, 3, 7).box(19, 0, 22, 7).box(7, 0, 15, CAP)
    g = new("U", 24)
    g.add((g.area(0, 0, 24, 13) | g.oval(12, 13, 12, 13)) & ~(g.area(K, -1, 21, 13) | g.oval(14.5, 13, 6.5, 10)))
    g = new("V", 26); g.slant(0, 9, K).slant(23, 14, N)
    g = new("W", 37); g.slant(0, 6, K).slant(15.5, 11, N).slant(15, 21, K).slant(34, 26, N)
    g = new("X", 25); g.slant(0, 17, K).slant(22, 0, N)
    g = new("Y", 25); g.slant(0, 8, K, 0, 14).slant(22, 13, N, 0, 14).box(8, 13, 16, CAP)
    g = new("Z", 22); g.box(0, 0, 22, N).box(0, 0, 3, 7).slant(14, 0, K, N, 23).box(0, 23, 22, CAP).box(19, 18, 22, CAP)

    g = new("0", 21); g.add(g.ring(10.5, 13, 10.5, 13, 7, N))
    g = new("1", 15); g.box(4, 0, 12, CAP).slant(4, 0, 4, 0, 6).box(0, 23, 15, CAP)
    g = new("2", 20)
    g.add(g.ring(10, 8, 10, 8, N, 7) & ~g.area(-9, 8, 11, 30)).box(0, 5, 3, 9).slant(13, 0, 7, 10, 23).cut(g.area(-9, 0, 30, 0)).box(0, 23, 20, CAP).box(17, 18, 20, CAP)
    g = new("3", 20)
    g.add(g.ring(10, 7, 9, 7, N, 6) & ~g.area(-9, 3.5, 9, 30)).add(g.ring(10, 18.5, 10, 7.5, N, 7) & ~g.area(-9, 0, 8, 22)).box(6, 11, 12, 14).box(0, 3, 3, 7).box(0, 19, 3, 23)
    g = new("4", 22); g.box(12, 0, 20, CAP).slant(12, 0, N + 1, 0, 17).box(0, 16, 22, 19)
    g = new("5", 20)
    g.box(3, 0, 19, N).box(16, 0, 19, 6).box(3, 0, 6, 12).add(g.ring(9.5, 17.5, 10.5, 8.5, N, 7) & ~g.area(-9, 0, 6, 21)).box(0, 19, 3, 23).box(3, 9, 9, 12)
    g = new("6", 21)
    g.add(g.ring(10.5, 17.5, 10.5, 8.5, 7, N)).add(g.ring(13, 13, 13, 13, 7, N) & g.area(0, 0, 13, 17) & ~g.area(11, 4, 30, 30)).box(13, 0, 18, N).box(15, 0, 18, 6)
    g = new("7", 20); g.box(0, 0, 20, N).box(0, 0, 3, 7).slant(12.5, 4, K, N, CAP)
    g = new("8", 21); g.add(g.ring(10.5, 6.8, 8.5, 6.8, 6, N)).add(g.ring(10.5, 18.6, 10.5, 7.4, 7, N))
    g = new("9", 21)
    g.add(g.ring(10.5, 8.5, 10.5, 8.5, N, 7)).add(g.ring(8, 13, 13, 13, N, 7) & g.area(8, 9, 30, CAP) & ~g.area(0, 0, 10, 22)).box(3, 23, 8, CAP).box(3, 20, 6, CAP)

    g = new(".", 7); g.box(0, 19, 7, CAP)
    g = new(",", 7); g.box(0, 19, 7, CAP).slant(4, 0, 3, CAP, CELL)
    g = new(":", 7); g.box(0, 7, 7, 14).box(0, 19, 7, CAP)
    g = new(";", 7); g.box(0, 7, 7, 14).box(0, 19, 7, CAP).slant(4, 0, 3, CAP, CELL)
    g = new("!", 8); g.box(0, 0, 8, 10).slant(0, 2.5, 8, 10, 17).cut(g.area(-9, 10, 30, 17) & (g.x > 8 - (g.y - 10) * .36)).box(0, 19, 8, CAP)
    g = new("?", 19)
    g.add(g.ring(9.5, 7.5, 9.5, 7.5, N, 7) & ~g.area(-9, 7.5, 11, 30)).box(0, 4, 3, 8).box(7, 12, 13, 17).box(7, 19, 14, CAP)
    g = new("-", 13); g.box(0, 11, 13, 15)
    g = new("+", 15); g.box(0, 11, 15, 15).box(5.5, 5, 9.5, 21)
    g = new("/", 16); g.slant(13, 0, N)
    g = new("'", 6); g.box(0, 0, 6, 5).slant(3, 1, 3, 5, 9)
    g = new('"', 14); g.box(0, 0, 6, 5).slant(3, 1, 3, 5, 9).box(8, 0, 14, 5).slant(11, 9, 3, 5, 9)
    g = new("(", 10); g.add(g.ring(13, 13, 13, 15.5, 6, N, 2, 2) & g.area(0, -2, 10, CELL))
    g = new(")", 10); g.add(g.ring(-3, 13, 13, 15.5, N, 6, 2, 2) & g.area(0, -2, 10, CELL))
    g = new("&", 27)
    g.add(g.ring(11, 6.5, 7.5, 6.5, M, N)).add(g.ring(10.5, 18.5, 10.5, 7.5, K, N)).slant(13, 22, M, 10, CAP).box(19, 13, 27, 16).cut(g.area(17, 16, 30, 19.5) & ~g.area(0, 0, 21, 30))
    return {ch: g.m for ch, g in out.items()}


KERN = {"AT": -5, "TA": -5, "AV": -6, "VA": -6, "AW": -4, "WA": -4, "AY": -6, "YA": -6, "LT": -5, "LV": -5, "LY": -5, "LW": -3, "TO": -2, "OT": -2, "PA": -4,
        "FA": -4, "RT": -2, "RV": -2, "RY": -2, "TR": -1, "KO": -2, "XO": -1, "OX": -1, "OV": -2, "VO": -2, "OY": -2, "YO": -3, "OA": -2, "AO": -2, "AC": -2,
        "AG": -2, "DA": -2, "T.": -5, "T,": -5, "V.": -6, "V,": -6, "Y.": -6, "Y,": -6, "P.": -5, "F.": -5, "TW": 0, "ST": -1, "TS": -1, "EV": -1, "LO": -1}


def titling_face():
    glyphs = {ch: (m, m.shape[1] + 3) for ch, m in letters().items()}
    return dict(name="titling", cell=CELL, cap_top=0, cap=CAP, x_height=CAP, baseline=CAP, line=34, space=10, glyphs=glyphs, kern=KERN)
