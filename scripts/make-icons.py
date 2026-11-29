"""Draws the app icon set (concept A, "Year grid": a 5x5 year grid filled up
to today's red dot) in the wallpaper's own colors.

    python scripts/make-icons.py

Writes:
  assets/icon.png                     1024, full bleed (legacy icon, EAS)
  assets/android-icon-foreground.png  1024, transparent, adaptive foreground
  assets/android-icon-monochrome.png  1024, alpha only, themed icon (13+)
  assets/splash-icon.png              1024, transparent, splash image
  store/play-icon-512.png             512, full bleed, Play Store listing

Adaptive icons are a 108-unit canvas; launchers show the middle 72 units and
only a 66-unit circle is safe under every mask. The grid spans 40 units
plus the dots, so its corner dots sit inside that circle.
"""

import math
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SS = 4  # supersampling for smooth edges

BLACK = (0, 0, 0, 255)
PAST = (230, 230, 230, 255)  # #E6E6E6, the wallpaper's past days
TODAY = (255, 77, 66, 255)  # #FF4D42, today
FUTURE = (52, 52, 52, 255)  # a step lighter than the wallpaper's #242424, so it reads at icon size

N = 5  # 5x5 dots
TODAY_INDEX = 12  # the middle dot: the year half done
SPAN = 40.0  # center-to-center span of the grid, in adaptive units
DOT = 0.36  # dot radius as a fraction of the spacing
TODAY_SCALE = 1.15  # today's dot is a little larger, as on the wallpaper


def draw_grid(size, units, palette, background=None):
    """Draws the grid on a `units`-wide canvas rendered at `size` pixels."""
    px = size * SS
    scale = px / units
    im = Image.new("RGBA", (px, px), background or (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    step = SPAN / (N - 1)
    origin = units / 2 - SPAN / 2
    for i in range(N * N):
        cx = (origin + (i % N) * step) * scale
        cy = (origin + (i // N) * step) * scale
        r = step * DOT * scale * (TODAY_SCALE if i == TODAY_INDEX else 1)
        state = "past" if i < TODAY_INDEX else "today" if i == TODAY_INDEX else "future"
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=palette[state])
    return im.resize((size, size), Image.LANCZOS)


def safe_zone_check():
    step = SPAN / (N - 1)
    corner = math.hypot(SPAN / 2, SPAN / 2) + step * DOT * TODAY_SCALE
    assert corner <= 33, f"corner dot reaches {corner:.1f} units, outside the 33-unit safe radius"


def main():
    safe_zone_check()
    color = {"past": PAST, "today": TODAY, "future": FUTURE}
    # Themed icons use only alpha: lit for done days, faint for days to come.
    mono = {"past": (255, 255, 255, 255), "today": (255, 255, 255, 255), "future": (255, 255, 255, 80)}

    assets = ROOT / "assets"
    store = ROOT / "store"
    store.mkdir(exist_ok=True)

    # Adaptive layers: full 108-unit canvas.
    draw_grid(1024, 108, color).save(assets / "android-icon-foreground.png")
    draw_grid(1024, 108, mono).save(assets / "android-icon-monochrome.png")
    # Full-bleed icons show only what a launcher shows: the middle 72 units.
    draw_grid(1024, 72, color, BLACK).convert("RGB").save(assets / "icon.png")
    draw_grid(512, 72, color, BLACK).convert("RGB").save(store / "play-icon-512.png")
    # Splash: the grid on transparent; the plugin scales it to imageWidth.
    draw_grid(1024, 60, color).save(assets / "splash-icon.png")
    print("icons written")


if __name__ == "__main__":
    main()
