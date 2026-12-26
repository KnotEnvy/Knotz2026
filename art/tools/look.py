"""Contact strip for eyeballing sprites: python look.py out.png scale module..."""
import importlib
import sys

from PIL import Image

BACK = (26, 104, 120), (66, 65, 82)


def strip(images, scale, back):
    h = max(i.shape[0] for i in images)
    sheet = Image.new("RGB", (sum(i.shape[1] + 2 for i in images), h + 2), back)
    x = 1
    for i in images:
        im = Image.fromarray(i)
        sheet.paste(im, (x, 1), im)
        x += i.shape[1] + 2
    return sheet.resize((sheet.width * scale, sheet.height * scale), 0)


if __name__ == "__main__":
    out, scale, *names = sys.argv[1:]
    pick = None
    if names[0].isdigit():
        pick, names = int(names[0]), names[1:]
    rows = []
    for name in names:
        images = [r.image() for r in importlib.import_module(f"craft.{name}").frames()]
        images = [images[pick]] if pick is not None else images
        rows += [strip(images[k:k + 8], int(scale), BACK[(k // 8) % 2]) for k in range(0, len(images), 8)]
    sheet = Image.new("RGB", (max(r.width for r in rows), sum(r.height for r in rows)))
    y = 0
    for r in rows:
        sheet.paste(r, (0, y))
        y += r.height
    sheet.save(out)
