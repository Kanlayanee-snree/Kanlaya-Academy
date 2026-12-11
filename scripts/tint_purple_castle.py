"""
Shift the castle stone walls, slate roofs, towers, and night sky of
`academy_world_map_1796840292989.jpg` into an enchanting twilight purple /
amethyst fantasy palette while preserving the warm golden Tree of Knowledge,
amber candlelit room interiors, and green woodland grounds.
"""

from pathlib import Path
from PIL import Image
import colorsys

SRC = Path(__file__).resolve().parent.parent / "src" / "assets" / "images" / "academy_world_map_1796840292989.jpg"
OUT = Path(__file__).resolve().parent.parent / "src" / "assets" / "images" / "academy_world_map_purple.png"


def main() -> None:
    im = Image.open(SRC).convert("RGB")
    w, h = im.size
    px = im.load()

    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            rf, gf, bf = r / 255.0, g / 255.0, b / 255.0
            hue, sat, val = colorsys.rgb_to_hsv(rf, gf, bf)
            hue_deg = hue * 360.0

            # Keep warm golden/amber/orange/red candlelight & Tree of Knowledge intact
            is_warm_gold = (hue_deg <= 58 or hue_deg >= 325) and sat > 0.28 and val > 0.25
            # Keep lush forest green grass & pine trees intact
            is_forest_green = (72 <= hue_deg <= 165) and sat > 0.22

            if is_warm_gold or is_forest_green:
                continue

            # Shift cool blue-grey stone, slate roofs, and night sky toward twilight amethyst/violet
            if (175 <= hue_deg <= 265) or (sat <= 0.26 and val > 0.08):
                target_hue = 272.0 / 360.0  # Rich royal amethyst
                new_sat = min(0.62, max(0.24, sat * 1.45 + 0.16))
                # Slightly deepen very bright grey stone so purple tone reads clearly
                new_val = val * 0.94 if val > 0.45 else min(1.0, val * 1.05)
                nr, ng, nb = colorsys.hsv_to_rgb(target_hue, new_sat, new_val)
                px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255))

    im.save(OUT)
    print(f"Saved purple castle map to {OUT}")


if __name__ == "__main__":
    main()
