"""
model.py çıktısını sitenin kullandığı dosyalara çevirir (public/vitrin/latte).

Renk karelerinden yalnız kulp alınıp `taban-<açı>.png` üstüne yapıştırılır.
Kullanım: python tools/latte-render/webp.py <model.py cikti-klasoru>
"""
import os
import sys

from PIL import Image, ImageChops, ImageFilter

SOURCE = sys.argv[1]
TARGET = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'vitrin', 'latte')
COLORS = ['mavi', 'kirmizi', 'turuncu', 'yesil', 'pembe', 'koyuyesil', 'lacivert', 'siyah']
ANGLES = 13
# Gölgenin kare kenarında düz kesilmemesi için saydamlığın söndüğü pay (sol, üst, sağ, alt).
FADE = (20, 30, 46, 56)


def read(name):
    return Image.open(os.path.join(SOURCE, name)).convert('RGBA')


def edge_fade(size):
    """Kenara doğru 0'a inen çarpan; fincanın kendisi bu payların içinde kalır."""
    left, top, right, bottom = FADE
    width, height = size

    def ramp(length, start, end):
        return bytes(round(255 * min(1, i / start, (length - 1 - i) / end)) for i in range(length))

    across = Image.frombytes('L', (width, 1), ramp(width, left, right)).resize(size)
    down = Image.frombytes('L', (1, height), ramp(height, top, bottom)).resize(size)
    return ImageChops.multiply(across, down)


def main():
    os.makedirs(TARGET, exist_ok=True)
    for angle in range(ANGLES):
        base = read(f'taban-{angle}.png')
        # Yalnız kulbun pikselleri renklisinden alınır; gövdede dikdörtgen iz kalmaz.
        handle = read(f'maske-{angle}.png').getchannel('A')
        paste = handle.point(lambda v: 255 if v > 4 else 0).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1))
        fade = edge_fade(base.size)
        for color in COLORS:
            image = Image.composite(read(f'{color}-{angle}.png'), base, paste)
            image.putalpha(ImageChops.multiply(image.getchannel('A'), fade))
            image.save(os.path.join(TARGET, f'{color}-{angle}.webp'), quality=84, method=3)
        # Maske yalnız saydamlık taşır.
        alpha = read(f'maske-{angle}.png').getchannel('A')
        mask = Image.new('RGBA', alpha.size, (0, 0, 0, 0))
        mask.putalpha(alpha)
        mask.resize((alpha.width // 2, alpha.height // 2), Image.LANCZOS).save(
            os.path.join(TARGET, f'maske-{angle}.webp'), lossless=True)
    total = sum(os.path.getsize(os.path.join(TARGET, f)) for f in os.listdir(TARGET))
    print(len(os.listdir(TARGET)), 'dosya,', total // 1024, 'KB')


main()
