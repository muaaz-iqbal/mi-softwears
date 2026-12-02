#!/usr/bin/env python3
"""
Generates high-DPI NexusRescue application icons:
- build/icon.png (512x512 RGBA)
- build/icon.ico (Multi-resolution 16, 32, 48, 64, 128, 256px Windows 10/11 ICO)
- public/logo.svg (Vector brand emblem)
Pure Python stdlib (struct + zlib + math) — zero external dependencies.
"""
import math
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUILD_DIR = os.path.join(ROOT, "build")
PUBLIC_DIR = os.path.join(ROOT, "public")


def encode_png(width: int, height: int, rgba_bytes: bytes) -> bytes:
    def chunk(tag: bytes, data: bytes) -> bytes:
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    raw_rows = bytearray()
    stride = width * 4
    for y in range(height):
        raw_rows.append(0)  # Filter type 0 (None)
        raw_rows.extend(rgba_bytes[y * stride : (y + 1) * stride])

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    compressed = zlib.compress(bytes(raw_rows), level=9)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", compressed)
        + chunk(b"IEND", b"")
    )


def clamp(v: float, lo: float = 0.0, hi: float = 255.0) -> int:
    return int(max(lo, min(hi, round(v))))


def render_icon(size: int) -> bytes:
    buf = bytearray(size * size * 4)
    half = (size - 1) / 2.0
    scale = size / 512.0

    for y in range(size):
        ny = (y - half) / half  # -1..1
        for x in range(size):
            nx = (x - half) / half  # -1..1
            idx = (y * size + x) * 4

            # Rounded squircle mask
            ax, ay = abs(nx), abs(ny)
            corner_r = 0.44
            dx = max(ax - (0.94 - corner_r), 0.0)
            dy = max(ay - (0.94 - corner_r), 0.0)
            dist_sq = math.hypot(dx, dy) - corner_r

            if dist_sq > 0.015:
                continue  # Transparent outside

            alpha = 255.0
            if dist_sq > -0.015:
                alpha = 255.0 * (0.015 - dist_sq) / 0.030

            # Deep obsidian-slate gradient background with cyan-emerald radial glow
            r_dist = math.hypot(nx, ny)
            bg_r = 8.0 + 10.0 * (1.0 - ny * 0.5)
            bg_g = 14.0 + 24.0 * max(0.0, 1.0 - r_dist * 0.9)
            bg_b = 28.0 + 42.0 * max(0.0, 1.0 - r_dist * 0.85)

            # Subtle border rim on squircle
            if -0.045 < dist_sq <= 0.0:
                rim = 1.0 - abs(dist_sq + 0.022) / 0.025
                rim = max(0.0, rim)
                bg_r += 18.0 * rim
                bg_g += 195.0 * rim
                bg_b += 235.0 * rim

            # Outer cyber platter ring
            ring1 = abs(r_dist - 0.63)
            ring_thick = max(0.028, 1.5 / size)
            if ring1 < ring_thick:
                t = 1.0 - ring1 / ring_thick
                angle = math.atan2(ny, nx)
                # Sweeping radar / sector arc accent
                sweep = 0.55 + 0.45 * math.sin(angle * 2.0 + 0.8)
                bg_r = bg_r * (1 - t) + (16 + 20 * sweep) * t
                bg_g = bg_g * (1 - t) + (185 + 65 * sweep) * t
                bg_b = bg_b * (1 - t) + (235 + 20 * sweep) * t

            # Secondary magnetic sector dashed ring
            ring2 = abs(r_dist - 0.46)
            angle = math.atan2(ny, nx)
            sector_dash = math.cos(angle * 12.0) > -0.15
            if ring2 < max(0.018, 1.2 / size) and sector_dash:
                t = 1.0 - ring2 / max(0.018, 1.2 / size)
                bg_r = bg_r * (1 - t * 0.85) + 16 * t * 0.85
                bg_g = bg_g * (1 - t * 0.85) + 235 * t * 0.85
                bg_b = bg_b * (1 - t * 0.85) + 165 * t * 0.85

            # Central rescue shield / upward recovery arrow + core spindle
            # Upward chevron / recovery arrow inside platter
            in_stem = abs(nx) < 0.075 and (-0.12 <= ny <= 0.28)
            chevron_y = -0.24 + abs(nx) * 0.95
            in_head = abs(nx) < 0.24 and (chevron_y <= ny <= chevron_y + 0.135)

            if in_stem or in_head:
                grad = max(0.0, min(1.0, (0.30 - ny) / 0.58))
                ar = 20.0 * (1 - grad) + 56.0 * grad
                ag = 215.0 * (1 - grad) + 250.0 * grad
                ab = 165.0 * (1 - grad) + 255.0 * grad
                bg_r, bg_g, bg_b = ar, ag, ab

            # Glowing core pulse dot at bottom of arrow
            dot_d = math.hypot(nx, ny - 0.34)
            if dot_d < 0.065:
                t = 1.0 - dot_d / 0.065
                bg_r = bg_r * (1 - t) + 52 * t
                bg_g = bg_g * (1 - t) + 245 * t
                bg_b = bg_b * (1 - t) + 190 * t

            buf[idx] = clamp(bg_r)
            buf[idx + 1] = clamp(bg_g)
            buf[idx + 2] = clamp(bg_b)
            buf[idx + 3] = clamp(alpha)

    return encode_png(size, size, bytes(buf))


def build_ico(png_map: dict[int, bytes]) -> bytes:
    sizes = sorted(png_map.keys())
    header = struct.pack("<HHH", 0, 1, len(sizes))
    entries = bytearray()
    payload = bytearray()
    offset = 6 + 16 * len(sizes)

    for s in sizes:
        data = png_map[s]
        dim_byte = 0 if s >= 256 else s
        entries.extend(
            struct.pack(
                "<BBBBHHII",
                dim_byte,  # width (0 means 256)
                dim_byte,  # height (0 means 256)
                0,         # palette colors
                0,         # reserved
                1,         # color planes
                32,        # bits per pixel
                len(data), # image byte size
                offset,    # byte offset in ICO
            )
        )
        payload.extend(data)
        offset += len(data)

    return header + bytes(entries) + bytes(payload)


SVG_LOGO = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <defs>
    <linearGradient id="bg" x1="40" y1="24" x2="472" y2="488" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0B1628"/>
      <stop offset="100%" stop-color="#050913"/>
    </linearGradient>
    <linearGradient id="cyber" x1="96" y1="96" x2="416" y2="416" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#22D3EE"/>
      <stop offset="55%" stop-color="#10B981"/>
      <stop offset="100%" stop-color="#3B82F6"/>
    </linearGradient>
  </defs>
  <rect x="16" y="16" width="480" height="480" rx="112" fill="url(#bg)" stroke="url(#cyber)" stroke-width="10"/>
  <circle cx="256" cy="256" r="164" stroke="url(#cyber)" stroke-width="14" stroke-opacity="0.9"/>
  <circle cx="256" cy="256" r="118" stroke="#10B981" stroke-width="8" stroke-dasharray="24 16" stroke-opacity="0.75"/>
  <path d="M256 142L184 214H230V316H282V214H328L256 142Z" fill="url(#cyber)"/>
  <circle cx="256" cy="354" r="18" fill="#34D399"/>
</svg>
"""


def main() -> None:
    os.makedirs(BUILD_DIR, exist_ok=True)
    os.makedirs(PUBLIC_DIR, exist_ok=True)

    ico_sizes = [16, 32, 48, 64, 128, 256]
    png_frames = {s: render_icon(s) for s in ico_sizes}
    png_512 = render_icon(512)

    with open(os.path.join(BUILD_DIR, "icon.png"), "wb") as f:
        f.write(png_512)

    with open(os.path.join(BUILD_DIR, "icon.ico"), "wb") as f:
        f.write(build_ico(png_frames))

    with open(os.path.join(PUBLIC_DIR, "logo.svg"), "w", encoding="utf-8") as f:
        f.write(SVG_LOGO)

    with open(os.path.join(PUBLIC_DIR, "favicon.png"), "wb") as f:
        f.write(png_frames[64])

    print("Generated build/icon.ico, build/icon.png, public/logo.svg, public/favicon.png")


if __name__ == "__main__":
    main()
