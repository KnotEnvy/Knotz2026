import numpy as np

TINY = {
    'A': '010101111101101', 'B': '110101110101110', 'C': '011100100100011', 'D': '110101101101110',
    'E': '111100110100111', 'F': '111100110100100', 'G': '011100101101011', 'H': '101101111101101',
    'I': '111010010010111', 'J': '001001001101010', 'K': '101101110101101', 'L': '100100100100111',
    'M': '101111111101101', 'N': '110101101101101', 'O': '010101101101010', 'P': '110101110100100',
    'Q': '010101101110011', 'R': '110101110101101', 'S': '011100010001110', 'T': '111010010010010',
    'U': '101101101101111', 'V': '101101101101010', 'W': '101101111111101', 'X': '101101010101101',
    'Y': '101101010010010', 'Z': '111001010100111',
    '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110',
    '4': '101101111001001', '5': '111100110001110', '6': '011100111101111', '7': '111001010010010',
    '8': '111101111101111', '9': '111101111001110',
    ' ': '000000000000000', '-': '000000111000000', '.': '000000000000010', '/': '001001010100100',
    ':': '000010000010000', '_': '000000000000111', 'x': '000101010101000',
}


def text_width(s):
    return len(s) * 4 - 1


def draw_text(img, s, x, y, rgb):
    for ch in s:
        bits = TINY.get(ch, TINY[' '])
        for i, b in enumerate(bits):
            if b == '1':
                px, py = x + i % 3, y + i // 3
                if 0 <= px < img.shape[1] and 0 <= py < img.shape[0]:
                    img[py, px, :3] = rgb
                    if img.shape[2] == 4:
                        img[py, px, 3] = 255
        x += 4
    return x


def stamp(rows, legend, pal):
    """Hand-placed pixels: rows of characters, each mapped by legend to 'ramp+step' names such as 'fire4'."""
    rows = [r for r in rows.strip('\n').split('\n')] if isinstance(rows, str) else rows
    w = max(len(r) for r in rows)
    out = np.zeros((len(rows), w, 4), np.uint8)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            name = legend.get(ch)
            if name:
                out[y, x] = (*pal[name], 255)
    return out


def blank(w, h):
    return np.zeros((h, w, 4), np.uint8)


def put(dst, src, x, y):
    h, w = src.shape[:2]
    H, W = dst.shape[:2]
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H)
    if x0 >= x1 or y0 >= y1:
        return dst
    s = src[y0 - y:y1 - y, x0 - x:x1 - x]
    on = s[..., 3] > 0
    dst[y0:y1, x0:x1][on] = s[on]
    return dst


def mirror(img):
    return img[:, ::-1].copy()
