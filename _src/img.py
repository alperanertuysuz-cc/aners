"""Screens for the page, from full-size captures of the extension on its test page: python3 img.py <captures> <img folder>"""
import sys
from pathlib import Path
from PIL import Image
S, O = map(Path, sys.argv[1:3])
for a, b, w in [('ozet', 'ozet5', 1920), ('side', 'yan5', 1920)] + [(f'hafta{i}', f'hafta{i+1}', 960) for i in range(4)]:
    im = Image.open(S / (a + '.png')).convert('RGB'); im.resize((w, round(w * im.height / im.width)), Image.LANCZOS).save(O / (b + '.webp'), quality=84, method=6)
