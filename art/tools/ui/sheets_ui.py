"""Contact sheets for checking the faces and kit by eye."""
import faces
from draw import Art
from faces import keycap, write
from tone import INK, NIGHT, PAPER, RED, c


def specimen():
    a = Art(480, 520, NIGHT)
    a.rect(0, 0, 480, 260, PAPER)
    for half, ink, drop in ((0, INK, None), (260, c("ivory", 5), c("slate", 0))):
        y = half + 6
        write(a, 6, y, "ABCDEFGHIJKLMNOPQR", "titling", ink, drop, depth=2)
        write(a, 6, y + 34, "STUVWXYZ 0123456789", "titling", ink, drop, depth=2)
        write(a, 6, y + 68, "WARNING .,:;!?-+/'()&", "titling", RED if not half else ink, drop, depth=2)
        y += 108
        write(a, 6, y, "STORM ATLAS  THE SHALLOWS", "display", ink if half else RED, drop, depth=2)
        write(a, 6, y + 20, "SECTOR 01 WARNING 2026 VESPER", "display", ink, drop)
        write(a, 6, y + 38, "KQJ XYZ WMB GDFH PU!?-/:'.,0123456789", "display", ink, drop)
        write(a, 6, y + 58, "0123456789 ×3.2 1,482,500 98% +5-/:", "numeral", ink, drop)
        write(a, 6, y + 73, "ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789", "text", ink, drop)
        write(a, 6, y + 84, "abcdefghijklmnopqrstuvwxyz .,:;!?'\"-–—_/\\()[]+=*#%&<>×·…°", "text", ink, drop)
        write(a, 6, y + 95, "Reef lanes at first light. Every storm has a shore.", "text", ink, drop)
        write(a, 6, y + 106, "The quick brown fox jumps over the lazy dog, 42 times; “why?”".replace("“", '"').replace("”", '"'), "text", ink, drop)
        write(a, 250, y + 73, "HULL WAKE CHAIN ×3.2 PWR 12", "label", ink, drop)
        keys = " ".join(keycap(k) for k in ("W", "A", "S", "D", "SPACE", "SHIFT", "C", "X", "ESC", "ENTER", "^", "v", "<", ">"))
        write(a, 6, y + 119, keys, "text", ink, drop)
        pads = " ".join(faces.PAD.values())
        write(a, 6, y + 132, f"←→↑↓ ▶◀ ★ ✓ ✕  {pads} {keycap('LB')} {keycap('RT')}", "text", ink, drop)
    return a
