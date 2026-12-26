"""Build the identity and interface art: python art/tools/ui/make.py [fonts|logo|kit|charts|hud|title|ending|interlude|places|manual|arms|portholes ...]"""
import importlib
import sys
from pathlib import Path

sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path(__file__).resolve().parents[1])]

JOBS = {"fonts": "faces", **{name: name for name in ("logo", "kit", "charts", "hud", "title", "ending", "interlude", "places", "manual", "arms", "portholes")}}

if __name__ == "__main__":
    for job in sys.argv[1:] or JOBS:
        importlib.import_module(JOBS[job]).build()
        print("built", job)
