"""Covers for the page: 900 px and 104 px webp; prints the 72 px pixels the inks are read from."""
import sys, json, io
from pathlib import Path
from PIL import Image
out = Path(sys.argv[1]); here = Path(__file__).parent / 'kapak'; res = {}
for name in sys.argv[2:]:
    svg = here / (name + '.svg')
    if svg.exists():
        import cairosvg
        im = Image.open(io.BytesIO(cairosvg.svg2png(url=str(svg), output_width=1200))).convert('RGB')
    else: im = Image.open(here / (name + '.jpg')).convert('RGB')
    im.resize((900, 900), Image.LANCZOS).save(out / (name + '.webp'), quality=84, method=6)
    im.resize((104, 104), Image.LANCZOS).save(out / (name + '-s.webp'), quality=86, method=6)
    res[name] = [v for y in range(72) for x in range(72) for v in (*_px[x, y], 255)] if (_px := im.resize((72, 72), Image.LANCZOS).load()) else None
print(json.dumps(res))
