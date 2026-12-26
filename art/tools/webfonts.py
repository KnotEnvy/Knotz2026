"""Turn art/ui/font_*.aseprite into web fonts and layout metrics: python art/tools/webfonts.py

One font pixel is 64 units and an em is 16 pixels, so font-size: 16px sets a face at its drawn size."""
import json
import subprocess
import tempfile
from pathlib import Path

import numpy as np
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
UI, OUT, METRICS = ROOT / "art/ui", ROOT / "assets/fonts", ROOT / "src/gfx/core/faces.js"
PX, EM = 64, 1024
KEYS = range(0xE021, 0xE07F)


def frames(name):
    """{character: boolean image} from the tagged frames of one source."""
    with tempfile.TemporaryDirectory() as folder:
        sheet, data = Path(folder) / "s.png", Path(folder) / "s.json"
        subprocess.run(["aseprite", "--batch", "--list-tags", str(UI / f"font_{name}.aseprite"), "--sheet-type", "horizontal", "--format", "json-array",
                        "--sheet", str(sheet), "--data", str(data)], check=True, stdout=subprocess.DEVNULL)
        image, meta = np.array(Image.open(sheet).convert("RGBA"))[..., 3] > 0, json.loads(data.read_text())
    cells = [f["frame"] for f in meta["frames"]]
    return {chr(int(t["name"][1:], 16)): image[:, cells[t["from"]]["x"]:cells[t["from"]]["x"] + cells[t["from"]]["w"]] for t in meta["meta"]["frameTags"]}


def outline(image, baseline):
    """Rectangles, one per run, joined downwards while the run repeats."""
    pen, open_runs = TTGlyphPen(None), {}

    def close(run, top, bottom):
        x0, x1, y0, y1 = run[0] * PX, run[1] * PX, (baseline - top) * PX, (baseline - bottom) * PX
        pen.moveTo((x0, y1))
        for point in ((x0, y0), (x1, y0), (x1, y1)):
            pen.lineTo(point)
        pen.closePath()

    for y, row in enumerate(np.vstack([image, np.zeros((1, image.shape[1]), bool)])):
        edges = np.flatnonzero(np.diff(np.concatenate([[0], row.astype(np.int8), [0]])))
        runs = {(int(a), int(b)) for a, b in zip(edges[::2], edges[1::2])}
        for run in [r for r in open_runs if r not in runs]:
            close(run, open_runs.pop(run), y)
        for run in runs:
            open_runs.setdefault(run, y)
    return pen.glyph()


def build(file, family, glyphs, info, advance):
    names = {ch: f"u{ord(ch):04X}" for ch in glyphs}
    order = [".notdef", "space", *names.values()]
    drawn = {".notdef": TTGlyphPen(None).glyph(), "space": TTGlyphPen(None).glyph()}
    widths = {".notdef": info["space"] * PX, "space": info["space"] * PX}
    for ch, image in glyphs.items():
        drawn[names[ch]], widths[names[ch]] = outline(image, info["baseline"]), advance[ch] * PX
    font = FontBuilder(EM, isTTF=True)
    font.setupGlyphOrder(order)
    font.setupCharacterMap({0x20: "space", 0xA0: "space", **{ord(ch): n for ch, n in names.items()}})
    font.setupGlyf(drawn)
    font.setupHorizontalMetrics({n: (widths[n], drawn[n].xMin if drawn[n].numberOfContours else 0) for n in order})
    up, down = info["cap_height"] * PX, (PX if family in ("Atlas Text", "Atlas Keys") else 0)
    font.setupHorizontalHeader(ascent=up, descent=-down)
    font.setupNameTable({"familyName": family, "styleName": "Regular"})
    font.setupOS2(version=4, sTypoAscender=up, sTypoDescender=-down, sTypoLineGap=0, usWinAscent=up, usWinDescent=down, fsSelection=0xC0,
                  sxHeight=info["x_height"] * PX, sCapHeight=info["cap_height"] * PX)
    font.setupPost()
    pairs = [(names[a], names[b], v * PX) for (a, b), v in ((k, v) for k, v in info["kerning"].items()) if v and a in names and b in names]
    if pairs:
        addOpenTypeFeaturesFromString(font.font, "feature kern {\n" + "\n".join(f"  pos {a} {b} {v};" for a, b, v in pairs) + "\n} kern;")
    font.font.flavor = "woff2"
    font.font["head"].created = font.font["head"].modified = 3849984000
    font.font.recalcTimestamp = False
    font.save(OUT / file)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    faces, metrics = json.loads((UI / "fonts.json").read_text()), {}
    for name, info in faces.items():
        glyphs = frames(name)
        advance = {ch: info["advance"][f"u{ord(ch):04x}"] for ch in glyphs}
        build(f"{name}.woff2", f"Atlas {name.title()}", glyphs, info, advance)
        if name == "text":
            keys = {chr(ord(ch) - 0xE000): im for ch, im in glyphs.items() if ord(ch) in KEYS}
            caps = {ch: im for ch, im in glyphs.items() if ch in "\ue000\ue001"}
            build("keys.woff2", "Atlas Keys", {**keys, **caps}, {**info, "kerning": {}}, {**{ch: advance[chr(ord(ch) + 0xE000)] for ch in keys}, **{ch: advance[ch] for ch in caps}})
        metrics[name] = dict(top=info["cap_top"], cap=info["cap_height"], line=info["line_height"], space=info["space"],
                             kern={k: v for k, v in info["kerning"].items() if v}, advance={ch: advance[ch] for ch in sorted(advance)})
    body = ",\n".join(f"  {json.dumps(k)}: {json.dumps(v, separators=(',', ':'))}" for k, v in metrics.items())
    METRICS.write_text("export const FACES = {\n" + body + "\n};\n")
    print("built", ", ".join(sorted(p.name for p in OUT.iterdir())))


if __name__ == "__main__":
    main()
