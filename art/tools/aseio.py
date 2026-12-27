"""Write layered .aseprite files, and read any .aseprite back through the Aseprite CLI."""
import json
import struct
import subprocess
import tempfile
import zlib
from pathlib import Path

import numpy as np
from PIL import Image


def _string(text):
    raw = text.encode()
    return struct.pack("<H", len(raw)) + raw


def _chunk(kind, body):
    return struct.pack("<IH", len(body) + 6, kind) + body


def _bounds(image):
    ys, xs = np.nonzero(image[..., 3])
    return (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1) if len(xs) else None


def _drawn(raw):
    """Everything in a file but its swatches: canvas, times, layers, cels, tags and slices."""
    out, at = [raw[6:12]], 128
    while at < len(raw):
        size, _, old, duration, count = struct.unpack_from("<IHHH2xI", raw, at)
        out.append(duration)
        chunk = at + 16
        for _ in range(count or old):
            length, kind = struct.unpack_from("<IH", raw, chunk)
            if kind != 0x2019:
                out.append(raw[chunk:chunk + length])
            chunk += length
        at += size
    return out


def save(path, raw):
    """A file is only written when something in it is drawn differently, so a rebuild touches nothing it did not change."""
    path = Path(path)
    if path.exists() and _drawn(path.read_bytes()) == _drawn(raw):
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(raw)


def write(path, size, layers, durations, tags=(), slices=(), palette=(), hidden=()):
    """layers: [(name, [HxWx4 uint8 per frame])] bottom first. tags: [(name, first, last)].
    slices: [(name, [(from frame, x, y)])] one-pixel pivots. palette: [(name, rgb)]."""
    width, height = size
    frames = []
    for index, duration in enumerate(durations):
        chunks = []
        if index == 0:
            if palette:
                body = struct.pack("<III8x", len(palette), 0, len(palette) - 1)
                for name, colour in palette:
                    body += struct.pack("<H4B", 1, *colour, 255) + _string(name)
                chunks.append(_chunk(0x2019, body))
            for name, _ in layers:
                visible = not (name.startswith("_") or name in hidden)
                chunks.append(_chunk(0x2004, struct.pack("<HHHHHHB3x", 2 | visible, 0, 0, 0, 0, 0, 255) + _string(name)))
            if tags:
                body = struct.pack("<H8x", len(tags))
                for name, first, last in tags:
                    body += struct.pack("<HHBH6x3Bx", first, last, 0, 0, 240, 170, 60) + _string(name)
                chunks.append(_chunk(0x2018, body))
            for name, keys in slices:
                body = struct.pack("<III", len(keys), 0, 0) + _string(name)
                body += b"".join(struct.pack("<IiiII", frame, x, y, 1, 1) for frame, x, y in keys)
                chunks.append(_chunk(0x2022, body))
        for number, (_, images) in enumerate(layers):
            image = images[index]
            box = _bounds(image)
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
    save(path, header + data)


def read(path, layer=None):
    """Frames of a .aseprite as HxWx4 arrays: everything visible except the masks, or one named layer."""
    with tempfile.TemporaryDirectory() as tmp:
        sheet, data = Path(tmp) / "s.png", Path(tmp) / "s.json"
        pick = ["--layer", layer] if layer else sum((["--ignore-layer", n] for n in ("waterline", "depth")), [])
        subprocess.run(["aseprite", "--batch", *pick, str(path), "--sheet-type", "horizontal", "--format", "json-array",
                        "--sheet", str(sheet), "--data", str(data)], check=True, stdout=subprocess.DEVNULL)
        image = np.array(Image.open(sheet).convert("RGBA"))
        rects = [f["frame"] for f in json.loads(data.read_text())["frames"]]
    return [image[r["y"]:r["y"] + r["h"], r["x"]:r["x"] + r["w"]] for r in rects]
