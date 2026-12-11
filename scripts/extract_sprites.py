"""
Extract transparent pixel-art sprites for Pang and her black cat familiar
from the approved canonical artwork without removing interior skin/bow/collar colors.

Usage:
    python3 scripts/extract_sprites.py
"""

from collections import deque
from pathlib import Path
from PIL import Image, ImageDraw

SOURCE_IMAGE = Path(
    "/Users/pangkanlayanee/.gemini/antigravity/brain/ddacb39f-b44c-4caa-894e-38fec635ba35/.user_uploaded/media_1796843632773_5d89b8ba.jpg"
)
OUTPUT_DIR = Path(__file__).resolve().parent.parent / "src" / "assets" / "sprites"


def is_bg_color(rgb: tuple[int, int, int], bg: tuple[int, int, int], tolerance: int = 45) -> bool:
    return (
        abs(rgb[0] - bg[0]) + abs(rgb[1] - bg[1]) + abs(rgb[2] - bg[2])
    ) <= tolerance


def remove_exterior_background(im: Image.Image) -> tuple[Image.Image, list[list[bool]]]:
    rgb_im = im.convert("RGB")
    w, h = rgb_im.size
    px = rgb_im.load()
    bg = px[10, 10]

    # Flood-fill strictly from image borders so interior cream/skin/bows stay intact.
    exterior = [[False] * w for _ in range(h)]
    q: deque[tuple[int, int]] = deque()
    for sx, sy in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        if is_bg_color(px[sx, sy], bg):
            exterior[sy][sx] = True
            q.append((sx, sy))

    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < h and not exterior[ny][nx]:
                if is_bg_color(px[nx, ny], bg):
                    exterior[ny][nx] = True
                    q.append((nx, ny))

    # 1-pixel fringe cleanup ONLY on pixels directly touching exterior_bg
    # that are warm cream anti-aliasing halos.
    fringe = [[False] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            if exterior[y][x]:
                continue
            r, g, b = px[x, y]
            if r > 180 and g > 155 and b > 135:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and exterior[ny][nx]:
                        fringe[y][x] = True
                        break

    rgba = rgb_im.convert("RGBA")
    out_px = rgba.load()
    fg_mask = [[False] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            if exterior[y][x] or fringe[y][x]:
                r, g, b, _ = out_px[x, y]
                out_px[x, y] = (r, g, b, 0)
            else:
                fg_mask[y][x] = True
    return rgba, fg_mask


def find_components(fg_mask: list[list[bool]]) -> list[tuple[int, tuple[int, int, int, int], list[tuple[int, int]]]]:
    h = len(fg_mask)
    w = len(fg_mask[0])
    visited = [[False] * w for _ in range(h)]
    components = []

    for y in range(h):
        for x in range(w):
            if fg_mask[y][x] and not visited[y][x]:
                q = deque([(x, y)])
                visited[y][x] = True
                pixels = []
                minx = maxx = x
                miny = maxy = y
                while q:
                    cx, cy = q.popleft()
                    pixels.append((cx, cy))
                    if cx < minx:
                        minx = cx
                    if cx > maxx:
                        maxx = cx
                    if cy < miny:
                        miny = cy
                    if cy > maxy:
                        maxy = cy
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < w and 0 <= ny < h and fg_mask[ny][nx] and not visited[ny][nx]:
                            visited[ny][nx] = True
                            q.append((nx, ny))
                if len(pixels) > 500:
                    components.append((len(pixels), (minx, miny, maxx + 1, maxy + 1), pixels))

    components.sort(key=lambda item: item[0], reverse=True)
    return components


def extract_component_image(
    rgba: Image.Image,
    bbox: tuple[int, int, int, int],
    pixels: list[tuple[int, int]],
    target_height: int,
    pad: int = 4,
) -> Image.Image:
    minx, miny, maxx, maxy = bbox
    cw = maxx - minx + pad * 2
    ch = maxy - miny + pad * 2
    comp_im = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    src_px = rgba.load()
    dst_px = comp_im.load()
    for x, y in pixels:
        dst_px[x - minx + pad, y - miny + pad] = src_px[x, y]

    scale = target_height / ch
    target_width = max(1, round(cw * scale))
    return comp_im.resize((target_width, target_height), Image.Resampling.NEAREST)


def make_pang_blink(pang_idle: Image.Image) -> Image.Image:
    """Create a gentle closed-eye blink frame preserving Pang's face and proportions."""
    blink = pang_idle.copy()
    w, h = blink.size
    px = blink.load()

    skin_rgb = (252, 231, 211, 255)
    # Symmetric eye boxes calibrated to pang_idle (164x240):
    # Left eye: x 34%..45.5%, Right eye: x 55%..66.5%, y: 31%..40.2%
    ey0 = int(h * 0.285)
    ey1 = int(h * 0.402)
    lid_y = int(h * 0.365)
    lid_thick = max(2, h // 80)

    for (fx0, fx1) in ((0.33, 0.46), (0.54, 0.67)):
        ex0 = int(w * fx0)
        ex1 = int(w * fx1)
        for y in range(ey0, ey1 + 1):
            for x in range(ex0, ex1 + 1):
                px[x, y] = skin_rgb
        for y in range(lid_y, min(ey1, lid_y + lid_thick)):
            for x in range(ex0 + 2, ex1 - 1):
                px[x, y] = (46, 26, 22, 255)
    return blink


def make_cat_blink(cat_idle: Image.Image) -> Image.Image:
    """Create a gentle closed-eye blink frame for the black cat familiar."""
    blink = cat_idle.copy()
    w, h = blink.size
    px = blink.load()
    fur_rgb = (33, 28, 32, 255)

    # Golden/amber eyes sit around y: 34%..53%, x: 18%..70%
    y_start = int(h * 0.34)
    y_end = int(h * 0.53)
    for x_band in ((int(w * 0.17), int(w * 0.42)), (int(w * 0.46), int(w * 0.71))):
        eye_xs = []
        eye_ys = []
        for y in range(y_start, y_end):
            for x in range(x_band[0], x_band[1]):
                r, g, b, a = px[x, y]
                if a > 200 and ((r > 160 and g > 100 and b < 95) or (r > 220 and g > 200 and b > 170)):
                    eye_xs.append(x)
                    eye_ys.append(y)
        if eye_xs and eye_ys:
            ex0, ex1 = min(eye_xs), max(eye_xs)
            ey0, ey1 = min(eye_ys), max(eye_ys)
            for y in range(ey0, ey1 + 1):
                for x in range(ex0, ex1 + 1):
                    px[x, y] = fur_rgb
            lid_y = ey0 + int((ey1 - ey0) * 0.6)
            lid_thick = max(2, h // 56)
            for y in range(lid_y, min(y_end, lid_y + lid_thick)):
                for x in range(ex0 + 1, ex1):
                    px[x, y] = (178, 128, 62, 255)
    return blink


def make_cat_sleep(cat_idle: Image.Image) -> Image.Image:
    """Create a cozy curled sleeping cat sprite preserving black fur, burgundy collar, and golden bell."""
    w, h = cat_idle.size
    grid = 32
    sleep = Image.new("RGBA", (grid, grid), (0, 0, 0, 0))
    px = sleep.load()

    outline = (16, 13, 18, 255)
    fur = (32, 28, 34, 255)
    fur_hi = (48, 43, 52, 255)
    ear_inner = (182, 124, 122, 255)
    collar = (142, 42, 54, 255)
    bell = (234, 184, 72, 255)
    lid = (178, 130, 64, 255)

    draw = ImageDraw.Draw(sleep)
    # Curled body on right
    draw.ellipse([6, 15, 29, 28], fill=fur, outline=outline)
    draw.ellipse([12, 17, 25, 23], fill=fur_hi)
    # Head on left
    draw.ellipse([3, 11, 17, 24], fill=fur, outline=outline)
    # Ears
    draw.polygon([(4, 13), (5, 7), (9, 11)], fill=fur, outline=outline)
    px[6, 10] = ear_inner
    px[6, 11] = ear_inner
    draw.polygon([(11, 11), (14, 7), (16, 13)], fill=fur, outline=outline)
    px[13, 10] = ear_inner
    px[13, 11] = ear_inner
    # Symmetrical closed eyes
    for x in (6, 7, 8, 11, 12, 13):
        px[x, 17] = lid
    # Burgundy collar & golden bell
    for x in (8, 9, 10, 11, 12):
        px[x, 22] = collar
    px[10, 23] = bell
    px[10, 24] = bell
    px[11, 23] = bell
    px[11, 24] = bell
    # Curled tail
    for x, y in [(27, 26), (28, 25), (29, 23), (29, 21), (28, 20)]:
        px[x, y] = outline
        px[x - 1, y] = fur

    return sleep.resize((w, h), Image.Resampling.NEAREST)


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    source = Image.open(SOURCE_IMAGE)
    rgba, fg_mask = remove_exterior_background(source)
    components = find_components(fg_mask)
    if len(components) < 2:
        raise RuntimeError(f"Expected at least 2 sprite components, found {len(components)}")

    # Largest component is Pang; second largest is her black cat familiar
    _, pang_bbox, pang_pixels = components[0]
    _, cat_bbox, cat_pixels = components[1]

    pang_idle = extract_component_image(rgba, pang_bbox, pang_pixels, target_height=240)
    cat_idle = extract_component_image(rgba, cat_bbox, cat_pixels, target_height=112)

    pang_blink = make_pang_blink(pang_idle)
    cat_blink = make_cat_blink(cat_idle)
    cat_sleep = make_cat_sleep(cat_idle)

    pang_idle.save(OUTPUT_DIR / "pang_idle.png")
    pang_blink.save(OUTPUT_DIR / "pang_blink.png")
    cat_idle.save(OUTPUT_DIR / "cat_idle.png")
    cat_blink.save(OUTPUT_DIR / "cat_blink.png")
    cat_sleep.save(OUTPUT_DIR / "cat_sleep.png")
    print(f"Saved 5 sprites to {OUTPUT_DIR}")


if __name__ == "__main__":
    main()
