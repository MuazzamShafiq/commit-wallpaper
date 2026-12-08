#!/usr/bin/env python3
"""Builds the Play Store screenshots and feature graphic from real renders and app screenshots.

Inputs (store/source/):
  - wallpaper renders pulled from a debug build (Settings > Dev tools > 2026 renders every day;
    these are day 128, Friday 8 May):
      year-black-red.png, months-midnight-grain-gold.png, year-paper-teal.png,
      months-graphite-carbon-violet.png
  - screenshots of the release build on the S20 FE (1080x2400): editor.png, dialog.png,
    midnight.png (the intro's "It updates itself at midnight" card)

Outputs: store/screenshots/01-...png (1080x1920 each) and store/feature-graphic.png (1024x500).
Play rejects screenshots whose long side is more than twice the short side, so the 1080x2400
captures go into a phone frame on a 9:16 canvas, with a caption.

Run: python scripts/make-store-assets.py   (needs Pillow and node_modules for the Inter font)
"""

from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'store' / 'source'
OUT = ROOT / 'store'
# Inter (SIL Open Font License), shipped with expo-dev-menu.
FONT_DIR = ROOT / 'node_modules' / 'expo-dev-menu' / 'android' / 'src' / 'debug' / 'res' / 'font'

W, H = 1080, 1920
MARGIN_TOP = 120
MARGIN_BOTTOM = 90
# Screen height of a single phone. Taller than the space left under the caption, so the phone runs
# off the bottom edge: a bigger, more legible screen (only the navigation bar gets cut).
PHONE_SCREEN_HEIGHT = 1600

ACCENTS = {
    'red': (255, 77, 66),
    'gold': (255, 196, 61),
    'teal': (47, 212, 196),
    'sky': (77, 184, 255),
    'violet': (164, 133, 255),
}

# The day the renders show: 2026, day 128.
LOCK_TIME = '8:00'
LOCK_DATE = 'Friday, 8 May'


def font(weight: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONT_DIR / f'inter_{weight}.ttf'), size)


def wrap(draw: ImageDraw.ImageDraw, text: str, typeface, width: int) -> list[str]:
    lines, line = [], ''
    for word in text.split():
        candidate = f'{line} {word}'.strip()
        if draw.textlength(candidate, font=typeface) <= width or not line:
            line = candidate
        else:
            lines.append(line)
            line = word
    return lines + [line]


def canvas(accent: tuple[int, int, int], glow_y: int) -> Image.Image:
    """Black, with a soft glow of the shot's accent behind the phone."""
    image = Image.new('RGB', (W, H), (0, 0, 0))
    glow = Image.new('RGB', (W, H), (0, 0, 0))
    ImageDraw.Draw(glow).ellipse((W * 0.12, glow_y - 420, W * 0.88, glow_y + 420), fill=accent)
    glow = glow.filter(ImageFilter.GaussianBlur(220))
    return Image.blend(image, glow, 0.28)


def caption(image: Image.Image, title: str, subtitle: str) -> int:
    """Draws the headline and subline; returns the y where they end."""
    draw = ImageDraw.Draw(image)
    y = MARGIN_TOP
    title_font = font('bold', 70)
    for line in wrap(draw, title, title_font, W - 140):
        draw.text((W / 2, y), line, font=title_font, fill=(255, 255, 255), anchor='ma')
        y += 84
    y += 18
    sub_font = font('regular', 36)
    for line in wrap(draw, subtitle, sub_font, W - 180):
        draw.text((W / 2, y), line, font=sub_font, fill=(160, 160, 160), anchor='ma')
        y += 50
    return y


def rounded_mask(size: tuple[int, int], radius: int) -> Image.Image:
    mask = Image.new('L', size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), radius, fill=255)
    return mask


def phone(screen: Image.Image, screen_height: int) -> Image.Image:
    """The screen in a thin dark phone frame with a punch-hole camera, on a transparent layer."""
    w = round(screen.width * screen_height / screen.height)
    h = screen_height
    screen = screen.convert('RGB').resize((w, h), Image.LANCZOS)
    bezel = max(10, round(w * 0.024))
    radius = round(w * 0.085)
    frame = Image.new('RGBA', (w + 2 * bezel, h + 2 * bezel), (0, 0, 0, 0))
    draw = ImageDraw.Draw(frame)
    draw.rounded_rectangle(
        (0, 0, frame.width - 1, frame.height - 1),
        radius + bezel,
        fill=(22, 22, 22, 255),
        outline=(64, 64, 64, 255),
        width=3,
    )
    frame.paste(screen, (bezel, bezel), rounded_mask((w, h), radius))
    camera = round(w * 0.032)
    cx, cy = frame.width / 2, bezel + h * 0.017
    draw.ellipse((cx - camera / 2, cy - camera / 2, cx + camera / 2, cy + camera / 2), fill=(8, 8, 8, 255))
    return frame


def lock_screen(render: Image.Image, light: bool) -> Image.Image:
    """A render with a lock-screen clock and date drawn on top, like the intro's pictures."""
    image = render.convert('RGB').copy()
    draw = ImageDraw.Draw(image)
    ink = (30, 30, 30) if light else (255, 255, 255)
    soft = (80, 80, 80) if light else (200, 200, 200)
    draw.text((image.width / 2, image.height * 0.085), LOCK_TIME, font=font('medium', 210), fill=ink, anchor='ma')
    draw.text((image.width / 2, image.height * 0.085 + 250), LOCK_DATE, font=font('medium', 46), fill=soft, anchor='ma')
    return image


def clean_app_screenshot(path: Path) -> Image.Image:
    """Replaces the real status bar (time, notifications, battery) with a clean one and hides
    Samsung's edge-panel handle. The app's background behind both is black."""
    image = Image.open(path).convert('RGB')
    draw = ImageDraw.Draw(image)
    draw.rectangle((0, 0, image.width, 125), fill=(0, 0, 0))
    draw.rectangle((0, 320, 16, 680), fill=(0, 0, 0))
    draw.text((58, 62), LOCK_TIME, font=font('semibold', 40), fill=(255, 255, 255), anchor='lm')
    # Signal bars and a full battery on the right.
    x = 905
    for i in range(4):
        bar = 10 + i * 7
        draw.rounded_rectangle((x + i * 12, 76 - bar, x + i * 12 + 7, 76), 2, fill=(255, 255, 255))
    draw.rounded_rectangle((970, 48, 1018, 76), 6, outline=(255, 255, 255), width=3)
    draw.rounded_rectangle((975, 53, 1013, 71), 3, fill=(255, 255, 255))
    draw.rounded_rectangle((1020, 57, 1025, 67), 2, fill=(255, 255, 255))
    return image


def single(name: str, screen: Image.Image, accent: str, title: str, subtitle: str) -> None:
    image = canvas(ACCENTS[accent], glow_y=900)
    top = caption(image, title, subtitle) + 56
    framed = phone(screen, PHONE_SCREEN_HEIGHT)
    image.paste(framed, ((W - framed.width) // 2, top), framed)
    save(image, name)


def save(image: Image.Image, name: str) -> None:
    (OUT / 'screenshots').mkdir(parents=True, exist_ok=True)
    image.save(OUT / 'screenshots' / f'{name}.png', optimize=True)
    print('wrote', f'store/screenshots/{name}.png', image.size)


def themes_collage() -> None:
    image = canvas(ACCENTS['teal'], glow_y=900)
    top = caption(image, 'Light or dark, your look', '10 backgrounds, 5 textures and 8 colors, all checked for contrast.') + 56
    side_height = 1300
    center_height = PHONE_SCREEN_HEIGHT - 60
    sides = [
        (Image.open(SRC / 'months-graphite-carbon-violet.png'), -1),
        (Image.open(SRC / 'months-midnight-grain-gold.png'), 1),
    ]
    for screen, side in sides:
        framed = phone(screen, side_height)
        dim = Image.new('RGBA', framed.size, (0, 0, 0, 90))
        framed = Image.alpha_composite(framed, Image.composite(dim, Image.new('RGBA', framed.size), framed.split()[3]))
        x = W // 2 + side * 290 - framed.width // 2
        image.paste(framed, (x, top + 150), framed)
    center = phone(lock_screen(Image.open(SRC / 'year-paper-teal.png'), light=True), center_height)
    image.paste(center, ((W - center.width) // 2, top), center)
    save(image, '04-themes')


def midnight() -> None:
    image = canvas(ACCENTS['gold'], glow_y=1000)
    top = caption(image, 'Updates itself at midnight', 'Set it once. It runs on your phone, even when the app is closed.') + 40
    card = clean_app_screenshot(SRC / 'midnight.png').crop((0, 240, 1080, 1245))
    scale = 1.0
    card = card.resize((round(card.width * scale), round(card.height * scale)), Image.LANCZOS)
    image.paste(card, ((W - card.width) // 2, top + (H - top - MARGIN_BOTTOM - card.height) // 2))
    save(image, '05-midnight')


def feature_graphic() -> None:
    fw, fh = 1024, 500
    image = Image.new('RGB', (fw, fh), (0, 0, 0))
    glow = Image.new('RGB', (fw, fh), (0, 0, 0))
    ImageDraw.Draw(glow).ellipse((560, -40, 1120, 540), fill=ACCENTS['red'])
    image = Image.blend(image, glow.filter(ImageFilter.GaussianBlur(160)), 0.30)
    draw = ImageDraw.Draw(image)

    # The wordmark: a 4x4 dot grid filled to "today", then the name.
    dot, gap, x0, y0 = 16, 10, 72, 150
    for i in range(16):
        col, row = i % 4, i // 4
        color = (230, 230, 230) if i < 10 else ACCENTS['red'] if i == 10 else (46, 46, 46)
        x, y = x0 + col * (dot + gap), y0 + row * (dot + gap)
        draw.ellipse((x, y, x + dot, y + dot), fill=color)
    draw.text((x0 + 4 * (dot + gap) + 22, y0 + 2 * dot + 1.5 * gap), 'Commit', font=font('bold', 92), fill=(255, 255, 255), anchor='lm')
    draw.text((x0, 300), 'Your year, one dot a day.', font=font('semibold', 38), fill=(255, 255, 255))
    draw.text((x0, 350), 'A wallpaper that updates every midnight.', font=font('regular', 28), fill=(160, 160, 160))

    # The year grid from a real render on the right, fading in from the left.
    render = Image.open(SRC / 'year-black-red.png').convert('RGB')
    grid = render.crop((90, 640, 990, 1880))
    grid = grid.resize((round(grid.width * 440 / grid.height), 440), Image.LANCZOS)
    # Left to right: transparent to opaque over the first 45% of the grid.
    ramp = Image.linear_gradient('L').rotate(90, expand=True)
    fade = Image.eval(ramp.resize(grid.size), lambda v: min(255, int(v * 2.2)))
    box = (fw - grid.width - 70, (fh - grid.height) // 2)
    region = image.crop((*box, box[0] + grid.width, box[1] + grid.height))
    # Lighten keeps the glow where the render is black, so there's no box around the dots.
    image.paste(Image.composite(ImageChops.lighter(region, grid), region, fade), box)
    image.save(OUT / 'feature-graphic.png', optimize=True)
    print('wrote store/feature-graphic.png', image.size)


def main() -> None:
    single(
        '01-year',
        lock_screen(Image.open(SRC / 'year-black-red.png'), light=False),
        'red',
        'Your year, one dot a day',
        'The days behind you fill in. Today is highlighted. The rest are still ahead.',
    )
    single(
        '02-months',
        lock_screen(Image.open(SRC / 'months-midnight-grain-gold.png'), light=False),
        'gold',
        'Or twelve little months',
        'Two designs: one year grid, or a calendar for every month.',
    )
    single(
        '03-editor',
        clean_app_screenshot(SRC / 'editor.png'),
        'sky',
        'Make it yours',
        'Pick a background, texture and color. The preview is exactly what you get.',
    )
    themes_collage()
    midnight()
    single(
        '06-set',
        clean_app_screenshot(SRC / 'dialog.png'),
        'gold',
        'Lock screen, home screen or both',
        'No account, no ads, no data collected. Everything stays on your phone.',
    )
    feature_graphic()


if __name__ == '__main__':
    main()
