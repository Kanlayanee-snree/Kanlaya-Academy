"""
Prepare 16:9 isometric 3D room scenes for all 6 Alderwood Academy chambers
from the existing handcrafted cutaway illustrations so every room loads
as a dedicated single-chamber 3D view with dark void framing.
"""

from pathlib import Path
from PIL import Image, ImageDraw

IMG_DIR = Path(__file__).resolve().parent.parent / "src" / "assets" / "images"


def frame_cutaway(src_path: Path, crop_box: tuple[float, float, float, float], out_path: Path) -> None:
    im = Image.open(src_path).convert("RGB")
    w, h = im.size
    x0, y0, x1, y1 = crop_box
    cropped = im.crop((int(w * x0), int(h * y0), int(w * x1), int(h * y1)))

    # Fit cleanly onto a 1280x720 dark-void 16:9 canvas with subtle vignette border
    target_w, target_h = 1280, 720
    canvas = Image.new("RGB", (target_w, target_h), (20, 14, 10))
    scale = min((target_w * 0.92) / cropped.width, (target_h * 0.94) / cropped.height)
    nw = max(1, int(cropped.width * scale))
    nh = max(1, int(cropped.height * scale))
    resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)
    ox = (target_w - nw) // 2
    oy = (target_h - nh) // 2
    canvas.paste(resized, (ox, oy))

    # Subtle rounded edge shadow so the room sits like a floating 3D Sims dollhouse
    draw = ImageDraw.Draw(canvas)
    draw.rectangle([ox, oy, ox + nw - 1, oy + nh - 1], outline=(58, 42, 30), width=2)
    canvas.save(out_path)
    print(f"Saved {out_path.name}")


def main() -> None:
    # 01 Tree of Knowledge Courtyard (full central cloister)
    frame_cutaway(
        IMG_DIR / "tree_of_knowledge_courtyard_1796840285031.jpg",
        (0.06, 0.0, 0.94, 1.0),
        IMG_DIR / "room_01_tree.png",
    )
    # 02 Academic & Career Hall (left Gothic hall from room_great_hall_lab)
    frame_cutaway(
        IMG_DIR / "room_great_hall_lab_1796840286812.jpg",
        (0.0, 0.02, 0.54, 0.98),
        IMG_DIR / "room_02_academic_career.png",
    )
    # 03 Magical Invention Lab (right workshop from room_great_hall_lab)
    frame_cutaway(
        IMG_DIR / "room_great_hall_lab_1796840286812.jpg",
        (0.47, 0.02, 1.0, 0.98),
        IMG_DIR / "room_03_invention_lab.png",
    )
    # 04 Memory Library & Activities (left double-height library from room_library_bedroom)
    frame_cutaway(
        IMG_DIR / "room_library_bedroom_1796840288960.jpg",
        (0.0, 0.02, 0.54, 0.98),
        IMG_DIR / "room_04_memory_library.png",
    )
    # 05 Witch Sanctuary (right bedroom from room_library_bedroom)
    frame_cutaway(
        IMG_DIR / "room_library_bedroom_1796840288960.jpg",
        (0.47, 0.02, 1.0, 0.98),
        IMG_DIR / "room_05_witch_sanctuary.png",
    )
    # 06 Observatory of Current Quests (right observatory tower from room_greenhouse_tower)
    frame_cutaway(
        IMG_DIR / "room_greenhouse_tower_1796840290649.jpg",
        (0.47, 0.02, 1.0, 0.98),
        IMG_DIR / "room_06_observatory.png",
    )


if __name__ == "__main__":
    main()
