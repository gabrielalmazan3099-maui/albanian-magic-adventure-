#!/usr/bin/env python3
"""Render apple-touch-icon.png from the same shapes as icon.svg.

iOS ignores SVG for the home-screen icon, so the PNG has to exist as a real
file. No image libraries are installed here, so this writes the PNG by hand
(zlib + struct). Run it from the repo root:

    python3 tools/make_icon.py
"""

import struct
import zlib
from pathlib import Path

SIZE = 180
OUT = Path(__file__).resolve().parent.parent / "apple-touch-icon.png"

# Matches the gradient stops in icon.svg.
GRADIENT = [(0.00, (0x87, 0xCE, 0xEB)),
            (0.55, (0xFF, 0x69, 0xB4)),
            (1.00, (0x00, 0xFF, 0x7F))]

STAR_FILL = (0xFF, 0xD7, 0x00)
STAR_EDGE = (0xFF, 0x14, 0x93)

# icon.svg star points, scaled from a 512 viewBox to SIZE.
STAR_512 = [(256, 80), (306, 196), (432, 210), (338, 294), (364, 418),
            (256, 354), (148, 418), (174, 294), (80, 210), (206, 196)]
STAR = [(x * SIZE / 512.0, y * SIZE / 512.0) for x, y in STAR_512]
EDGE_WIDTH = 16 * SIZE / 512.0 / 2.0  # svg stroke straddles the path


def gradient_at(t):
    """Colour at position t (0..1) along the diagonal."""
    t = min(max(t, 0.0), 1.0)
    for (t0, c0), (t1, c1) in zip(GRADIENT, GRADIENT[1:]):
        if t <= t1:
            span = t1 - t0
            k = 0.0 if span == 0 else (t - t0) / span
            return tuple(round(a + (b - a) * k) for a, b in zip(c0, c1))
    return GRADIENT[-1][1]


def point_in_polygon(x, y, poly):
    inside = False
    n = len(poly)
    for i in range(n):
        x0, y0 = poly[i]
        x1, y1 = poly[(i + 1) % n]
        if (y0 > y) != (y1 > y):
            xint = x0 + (y - y0) * (x1 - x0) / (y1 - y0)
            if x < xint:
                inside = not inside
    return inside


def distance_to_edges(x, y, poly):
    """Shortest distance from (x, y) to any polygon edge."""
    best = float("inf")
    n = len(poly)
    for i in range(n):
        x0, y0 = poly[i]
        x1, y1 = poly[(i + 1) % n]
        dx, dy = x1 - x0, y1 - y0
        length_sq = dx * dx + dy * dy
        t = 0.0 if length_sq == 0 else ((x - x0) * dx + (y - y0) * dy) / length_sq
        t = min(max(t, 0.0), 1.0)
        px, py = x0 + t * dx, y0 + t * dy
        best = min(best, ((x - px) ** 2 + (y - py) ** 2) ** 0.5)
    return best


def blend(base, top, alpha):
    return tuple(round(b + (t - b) * alpha) for b, t in zip(base, top))


def coverage(edge_distance, half_width):
    """Crude 1px antialiasing band around a boundary."""
    return min(max((half_width - edge_distance) + 0.5, 0.0), 1.0)


def render():
    rows = []
    for y in range(SIZE):
        row = bytearray()
        for x in range(SIZE):
            cx, cy = x + 0.5, y + 0.5
            colour = gradient_at((cx + cy) / (2.0 * SIZE))

            dist = distance_to_edges(cx, cy, STAR)
            inside = point_in_polygon(cx, cy, STAR)

            # Fill first, then the outline on top of it.
            fill_alpha = min(max((dist if inside else -dist) + 0.5, 0.0), 1.0)
            if fill_alpha > 0:
                colour = blend(colour, STAR_FILL, fill_alpha)

            edge_alpha = coverage(dist, EDGE_WIDTH)
            if edge_alpha > 0:
                colour = blend(colour, STAR_EDGE, edge_alpha)

            row.extend(colour)
        rows.append(bytes(row))

    raw = b"".join(b"\x00" + r for r in rows)  # filter byte 0 per scanline

    def chunk(tag, data):
        return (struct.pack(">I", len(data)) + tag + data
                + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF))

    png = (b"\x89PNG\r\n\x1a\n"
           + chunk(b"IHDR", struct.pack(">IIBBBBB", SIZE, SIZE, 8, 2, 0, 0, 0))
           + chunk(b"IDAT", zlib.compress(raw, 9))
           + chunk(b"IEND", b""))
    OUT.write_bytes(png)
    print("wrote {} ({} bytes)".format(OUT, len(png)))


if __name__ == "__main__":
    render()
