"""Turns a logo SVG into pixel rects on an N x N grid, merged into horizontal runs.

mode "tint": every covered cell in one colour.  mode "color": each cell takes the logo's own colour,
snapped to at most `k` colours so the pixel art stays flat.
"""
import io
import cairosvg
from PIL import Image


def _load(src, px):
    png = cairosvg.svg2png(url=src, output_width=px, output_height=px)
    im = Image.open(io.BytesIO(png)).convert("RGBA")
    # Fit square: some logos are not square; pad to square, keep aspect.
    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)
    w, h = im.size
    s = max(w, h)
    sq = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    sq.paste(im, ((s - w) // 2, (s - h) // 2))
    return sq


def _hex(rgb):
    return "#%02X%02X%02X" % tuple(int(v) for v in rgb[:3])


def grid(src, n, mode="tint", color="#FFFFFF", k=4, thresh=0.42, drop_white=False):
    im = _load(src, 480).resize((n * 16, n * 16), Image.LANCZOS)
    cells = {}
    for gy in range(n):
        for gx in range(n):
            tot = 0
            acc = [0, 0, 0]
            for y in range(gy * 16, gy * 16 + 16):
                for x in range(gx * 16, gx * 16 + 16):
                    r, g, b, a = im.getpixel((x, y))
                    if drop_white and r > 235 and g > 235 and b > 235:
                        a = 0
                    tot += a
                    if a:
                        acc[0] += r * a; acc[1] += g * a; acc[2] += b * a
            cov = tot / (255 * 256)
            if cov >= thresh:
                cells[(gx, gy)] = tuple(c / tot for c in acc)
    if mode == "tint":
        return {p: color for p in cells}
    # Snap to k colours with a tiny k-means.
    pts = list(cells.values())
    if not pts:
        return {}
    import random
    random.seed(1)
    cents = random.sample(pts, min(k, len(pts)))
    for _ in range(12):
        groups = [[] for _ in cents]
        for p in pts:
            i = min(range(len(cents)), key=lambda j: sum((p[d] - cents[j][d]) ** 2 for d in range(3)))
            groups[i].append(p)
        cents = [tuple(sum(q[d] for q in g) / len(g) for d in range(3)) if g else c for g, c in zip(groups, cents)]
    out = {}
    for pos, p in cells.items():
        i = min(range(len(cents)), key=lambda j: sum((p[d] - cents[j][d]) ** 2 for d in range(3)))
        out[pos] = _hex(cents[i])
    return out


def rects(cells, x0, y0, cell):
    """Merge each row's same-colour cells into one rect: [x, y, w, h, colour]."""
    out = []
    if not cells:
        return out
    n = max(max(x for x, _ in cells), max(y for _, y in cells)) + 1
    for gy in range(n):
        gx = 0
        while gx < n:
            c = cells.get((gx, gy))
            if c is None:
                gx += 1
                continue
            start = gx
            while gx < n and cells.get((gx, gy)) == c:
                gx += 1
            out.append([x0 + start * cell, y0 + gy * cell, (gx - start) * cell + 0.4, cell + 0.4, c])
    return [[round(v, 1) if isinstance(v, float) else v for v in r] for r in out]
