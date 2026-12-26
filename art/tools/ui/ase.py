"""Aseprite files with rectangle, nine-patch and pivot slices, and a reader that returns layers, tags and slices."""
import json
import struct
import subprocess
import tempfile
import zlib
from pathlib import Path

import numpy as np
from PIL import Image

from aseio import _bounds, _chunk, _string


def write(path, size, layers, durations, tags=(), slices=(), palette=(), hidden=()):
    """layers: [(name, [frame images])] bottom first. tags: [(name, first, last)].
    slices: [(name, [(frame, x, y, w, h)], centre or None, pivot or None)]."""
    width, height = size
    frames = []
    for index, duration in enumerate(durations):
        chunks = []
        if index == 0:
            if palette:
                body = struct.pack("<III8x", len(palette), 0, len(palette) - 1)
                for name, colour in palette:
                    body += struct.pack("<H4B", 1, *colour[:3], 255) + _string(name)
                chunks.append(_chunk(0x2019, body))
            for name, _ in layers:
                visible = not (name.startswith("_") or name in hidden)
                chunks.append(_chunk(0x2004, struct.pack("<HHHHHHB3x", 2 | visible, 0, 0, 0, 0, 0, 255) + _string(name)))
            if tags:
                body = struct.pack("<H8x", len(tags))
                for name, first, last in tags:
                    body += struct.pack("<HHBH6x3Bx", first, last, 0, 0, 240, 170, 60) + _string(name)
                chunks.append(_chunk(0x2018, body))
            for name, keys, centre, pivot in slices:
                flags = (1 if centre else 0) | (2 if pivot else 0)
                body = struct.pack("<III", len(keys), flags, 0) + _string(name)
                for frame, x, y, w, h in keys:
                    body += struct.pack("<IiiII", frame, x, y, w, h)
                    if centre:
                        body += struct.pack("<iiII", *centre)
                    if pivot:
                        body += struct.pack("<ii", *pivot)
                chunks.append(_chunk(0x2022, body))
        for number, (_, images) in enumerate(layers):
            image = images[index] if index < len(images) else None
            box = _bounds(image) if image is not None else None
            if box is None:
                continue
            x0, y0, x1, y1 = box
            pixels = zlib.compress(np.ascontiguousarray(image[y0:y1, x0:x1]).tobytes(), 9)
            chunks.append(_chunk(0x2005, struct.pack("<HhhBHh5x", number, x0, y0, 255, 2, 0)
                                 + struct.pack("<HH", x1 - x0, y1 - y0) + pixels))
        body = b"".join(chunks)
        frames.append(struct.pack("<IHHH2xI", len(body) + 16, 0xF1FA, min(len(chunks), 0xFFFF), duration, len(chunks)) + body)
    data = b"".join(frames)
    header = struct.pack("<IHHHHHIHIIB3xHBBhhHH84x", len(data) + 128, 0xA5E0, len(durations), width, height, 32, 1,
                         100, 0, 0, 0, len(palette), 1, 1, 0, 0, 16, 16)
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(header + data)


class Source:
    """One .aseprite read back through the Aseprite CLI."""

    def __init__(self, path, frames=None):
        path = Path(path)
        assert path.exists(), path
        with tempfile.TemporaryDirectory() as tmp:
            sheet, data = Path(tmp) / "s.png", Path(tmp) / "s.json"
            pick = ["--frame-range", f"{frames[0]},{frames[1]}"] if frames else []
            subprocess.run(["aseprite", "--batch", *pick, "--split-layers", "--list-tags", "--list-slices", "--list-layers", str(path),
                            "--sheet-type", "packed", "--format", "json-array", "--sheet", str(sheet), "--data", str(data)],
                           check=True, stdout=subprocess.DEVNULL)
            image = np.array(Image.open(sheet).convert("RGBA"))
            meta = json.loads(data.read_text())
        self.layers = [l["name"] for l in meta["meta"]["layers"]]
        self.size = (meta["frames"][0]["sourceSize"]["w"], meta["frames"][0]["sourceSize"]["h"])
        count = len(meta["frames"]) // max(1, len(self.layers))
        self.durations = [f["duration"] for f in meta["frames"][:count]]
        self.cels = {}
        for f in meta["frames"]:
            name = f["filename"]
            layer = name[name.index("(") + 1:name.rindex(")")]
            number = int(name[name.rindex(")") + 1:name.rindex(".")].strip() or 0) + (frames[0] if frames and frames[0] == frames[1] else 0)
            r = f["frame"]
            self.cels[layer, number] = image[r["y"]:r["y"] + r["h"], r["x"]:r["x"] + r["w"]]
        self.tags = {t["name"]: (t["from"], t["to"]) for t in meta["meta"].get("frameTags", [])}
        self.slices = {s["name"]: s for s in meta["meta"].get("slices", [])}

    def frame(self, number=0, layers=None):
        """Visible layers flattened, or the named ones."""
        w, h = self.size
        out = np.zeros((h, w, 4), np.uint8)
        for layer in layers or [l for l in self.layers if not l.startswith("_")]:
            cel = self.cels.get((layer, number))
            if cel is not None:
                on = cel[..., 3] > 0
                out[on] = cel[on]
        return out

    def tagged(self, tag, offset=0, layers=None):
        return self.frame(self.tags[tag][0] + offset, layers)

    def key(self, name, frame=0):
        keys = self.slices[name]["keys"]
        best = [k for k in keys if k["frame"] <= frame][-1]
        return best

    def box(self, name, frame=0):
        b = self.key(name, frame)["bounds"]
        return b["x"], b["y"], b["w"], b["h"]

    def centre(self, name):
        b = self.key(name)["center"]
        return b["x"], b["y"], b["w"], b["h"]
