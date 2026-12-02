#!/usr/bin/env python3
"""
Processes the 3D NexusRescue master artwork into:
- build/icon.png (512x512 transparent squircle RGBA)
- build/icon.ico (Multi-DPI 16, 32, 48, 64, 128, 256px Windows 10/11 .ICO)
- build/installerSidebar.bmp (164x314 24-bit BMP for NSIS Setup Wizard)
- build/installerHeader.bmp (150x57 24-bit BMP for NSIS Setup Header)
- public/app-icon.png & public/favicon.png & docs/assets/app-icon.png
"""
import io
import os
import struct
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO_ROOT = os.path.dirname(ROOT)
BUILD_DIR = os.path.join(ROOT, "build")
PUBLIC_DIR = os.path.join(ROOT, "public")
DOCS_ASSETS = os.path.join(REPO_ROOT, "docs", "assets")


def build_ico_from_pil(img_rgba: Image.Image, sizes: list[int]) -> bytes:
    frames: dict[int, bytes] = {}
    for s in sizes:
        resized = img_rgba.resize((s, s), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        resized.save(buf, format="PNG", optimize=True)
        frames[s] = buf.getvalue()

    header = struct.pack("<HHH", 0, 1, len(sizes))
    entries = bytearray()
    payload = bytearray()
    offset = 6 + 16 * len(sizes)

    for s in sorted(sizes):
        data = frames[s]
        dim = 0 if s >= 256 else s
        entries.extend(
            struct.pack("<BBBBHHII", dim, dim, 0, 0, 1, 32, len(data), offset)
        )
        payload.extend(data)
        offset += len(data)

    return header + bytes(entries) + bytes(payload)


def create_squircle_icon(master_path: str) -> Image.Image:
    src = Image.open(master_path).convert("RGBA")
    # Find bounding box of non-black titanium squircle
    gray = src.convert("L")
    mask_bbox = gray.point(lambda p: 255 if p > 18 else 0).getbbox()
    if mask_bbox:
        # Slight padding inward by 2px so edge is 100% crisp titanium rim
        x0, y0, x1, y1 = mask_bbox
        side = max(x1 - x0, y1 - y0)
        cx = (x0 + x1) // 2
        cy = (y0 + y1) // 2
        half = side // 2
        src = src.crop((max(0, cx - half), max(0, cy - half), min(src.width, cx + half), min(src.height, cy + half)))

    icon_512 = src.resize((512, 512), Image.Resampling.LANCZOS)

    # Anti-aliased 4x supersampled rounded squircle alpha mask (radius ~22.5%)
    ss = 2048
    alpha = Image.new("L", (ss, ss), 0)
    draw = ImageDraw.Draw(alpha)
    pad = 20
    radius = int(ss * 0.225)
    draw.rounded_rectangle((pad, pad, ss - pad, ss - pad), radius=radius, fill=255)
    alpha_512 = alpha.resize((512, 512), Image.Resampling.LANCZOS)

    icon_512.putalpha(alpha_512)
    return icon_512


def create_nsis_bmps(icon_512: Image.Image) -> None:
    # 1. NSIS Welcome/Finish Sidebar: 164 x 314 24-bit RGB BMP
    sidebar = Image.new("RGB", (164, 314), (6, 11, 24))
    sdraw = ImageDraw.Draw(sidebar)
    for y in range(314):
        t = y / 313.0
        r = int(5 + 8 * (1 - t))
        g = int(10 + 28 * (1 - abs(t - 0.38)))
        b = int(22 + 46 * (1 - abs(t - 0.38)))
        sdraw.line([(0, y), (164, y)], fill=(r, g, b))

    # Subtle glowing cyber rings
    sdraw.ellipse((12, 62, 152, 202), outline=(20, 140, 175), width=1)
    sdraw.ellipse((24, 74, 140, 190), outline=(16, 185, 129), width=1)

    badge = icon_512.resize((112, 112), Image.Resampling.LANCZOS)
    sidebar.paste(badge, (26, 76), badge)

    # Accent bar at bottom
    sdraw.rectangle((26, 224, 138, 226), fill=(34, 211, 238))
    sidebar.save(os.path.join(BUILD_DIR, "installerSidebar.bmp"), format="BMP")

    # 2. NSIS Header Banner: 150 x 57 24-bit RGB BMP
    header = Image.new("RGB", (150, 57), (7, 13, 27))
    hdraw = ImageDraw.Draw(header)
    for x in range(150):
        t = x / 149.0
        hdraw.line([(x, 0), (x, 57)], fill=(int(6 + 8 * t), int(12 + 22 * t), int(24 + 34 * t)))
    hdraw.line([(0, 55), (150, 55)], fill=(16, 185, 129))
    mini = icon_512.resize((42, 42), Image.Resampling.LANCZOS)
    header.paste(mini, (98, 7), mini)
    header.save(os.path.join(BUILD_DIR, "installerHeader.bmp"), format="BMP")


def main() -> None:
    os.makedirs(BUILD_DIR, exist_ok=True)
    os.makedirs(PUBLIC_DIR, exist_ok=True)
    os.makedirs(DOCS_ASSETS, exist_ok=True)

    master = os.path.join(BUILD_DIR, "raw_icon_master.png")
    icon_512 = create_squircle_icon(master)

    icon_512.save(os.path.join(BUILD_DIR, "icon.png"), format="PNG", optimize=True)

    icon_256 = icon_512.resize((256, 256), Image.Resampling.LANCZOS)
    icon_256.save(os.path.join(PUBLIC_DIR, "app-icon.png"), format="PNG", optimize=True)
    icon_256.save(os.path.join(DOCS_ASSETS, "app-icon.png"), format="PNG", optimize=True)

    icon_64 = icon_512.resize((64, 64), Image.Resampling.LANCZOS)
    icon_64.save(os.path.join(PUBLIC_DIR, "favicon.png"), format="PNG", optimize=True)

    ico_bytes = build_ico_from_pil(icon_512, [16, 24, 32, 48, 64, 128, 256])
    with open(os.path.join(BUILD_DIR, "icon.ico"), "wb") as f:
        f.write(ico_bytes)

    create_nsis_bmps(icon_512)

    if os.path.exists(master):
        os.remove(master)

    print("Successfully built 3D Pro Icon (.ico + .png) & NSIS Installer Wizard BMPs!")


if __name__ == "__main__":
    main()
