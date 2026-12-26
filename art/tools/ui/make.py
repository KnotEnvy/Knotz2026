"""Build the identity and interface art: python art/tools/ui/make.py [fonts|logo|kit|charts|hud|title|ending|interlude|stills ...] [--out folder]"""
import sys
from pathlib import Path

sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path(__file__).resolve().parents[1])]

import importlib

from PIL import Image

OUT = Path("/home/knotz2/.local/share/storm-atlas-studio/captures/identity")


def save(art, name, scales=(1, 3)):
    image = art.a if hasattr(art, "a") else art
    OUT.mkdir(parents=True, exist_ok=True)
    for k in scales:
        picture = Image.fromarray(image)
        picture = picture.resize((picture.width * k, picture.height * k), Image.NEAREST) if k > 1 else picture
        picture.save(OUT / (f"{name}.png" if k == 1 else f"{name}@{k}x.png"))


def fonts():
    import faces
    faces.build()
    import sheets_ui
    save(sheets_ui.specimen(), "type-specimen", (1, 3))


JOBS = dict(fonts=fonts)
for _name in ("logo", "kit", "charts", "hud", "title", "ending", "interlude", "stills"):
    def _job(name=_name):
        importlib.import_module(name).build(save)
    JOBS[_name] = _job

if __name__ == "__main__":
    args = sys.argv[1:]
    if "--out" in args:
        OUT = Path(args[args.index("--out") + 1])
        args = args[:args.index("--out")]
    for job in args or JOBS:
        JOBS[job]()
        print("built", job)
