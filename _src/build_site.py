"""Build the AnersM site page: src.html + the extension's own sound chain → index.html (and a local preview)."""
from pathlib import Path
import hashlib, json, re, shutil, sys, zipfile
HERE = Path(__file__).resolve().parent
EXT = Path(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/anersm-v3.8')
snd = (EXT / 'content/09t-sound.js').read_text(encoding='utf-8')
a = snd.index('const EQ_FREQS'); b = snd.index('/* ---------- sound a song keeps for itself')
chain = snd[a:b].rstrip()
src = (HERE / 'src.html').read_text(encoding='utf-8')
tint = (EXT / 'content/09r-tint.js').read_text(encoding='utf-8')
vis = (EXT / 'content/03-visual.js').read_text(encoding='utf-8')
fn = lambda text, name: re.search(r'^function ' + name + r'\(.*?^\}', text, re.S | re.M).group(0)
tone = '\n'.join([fn(vis, 'hsl2rgb'), fn(tint, 'rgb2hsl'), re.search(r'^const NAVY = .*$', tint, re.M).group(0), fn(tint, 'toneShades')])
assert '/*__TONE__*/' in src
src = src.replace('/*__TONE__*/', tone)
assert '/*__CHAIN__*/' in src
# the extension's own files, published beside the page as what they are (popup.html as .txt: it is a source file here, not a page)
dist = sorted((EXT / 'dist').glob('AnersM-*.zip'))[-1]
ext = HERE / 'ext'
shutil.rmtree(ext, ignore_errors=True)
pkg = []
with zipfile.ZipFile(dist) as z:
    for name in z.namelist():
        if name.endswith('/'):
            continue
        data = z.read(name)
        pub = 'ext/' + name + ('.txt' if name.endswith('.html') else '')
        (HERE / pub).parent.mkdir(parents=True, exist_ok=True)
        (HERE / pub).write_bytes(data)
        pkg.append({'p': name, 'u': pub, 'h': hashlib.sha256(data).hexdigest()})
(HERE / 'files.json').write_text(json.dumps({x['u']: x['u'] for x in pkg}, indent=1), encoding='utf-8')
assert '/*__PKG__*/' in src
page = src.replace('/*__CHAIN__*/', chain).replace('/*__PKG__*/', json.dumps(pkg, ensure_ascii=False))
print(len(pkg), 'extension files from', dist.name)
NOTE_A = 'AnersM-3.8.0.zip · sürüm 3.8.0 · 23 dosya. Zip, bu sayfayla birlikte yayımlanan eklenti dosyalarından tarayıcında paketlenir; her dosya paketlenmeden önce sağlama toplamıyla doğrulanır.'
page_all = page
page = page_all.replace('<!--__PACKNOTE__-->', NOTE_A).replace('/*__DIRECT__*/null', 'null')
(HERE / 'index.html').write_text(page, encoding='utf-8')
skeleton = '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light}body{margin:0;font:14px system-ui}img{max-width:100%}[hidden]{display:none!important}</style></head><body>'
(HERE / 'preview.html').write_text(skeleton + page + '</body></html>', encoding='utf-8')
print('index.html', len(page) // 1024, 'KB')

# ---------- the same page as a stand-alone site (a host that can serve the zip itself): vercel/
from PIL import Image
V = HERE / 'vercel'
shutil.rmtree(V, ignore_errors=True)
(V / 'img').mkdir(parents=True)
for f in (HERE / 'img').glob('*.webp'):
    shutil.copy(f, V / 'img' / f.name)
shutil.copy(dist, V / dist.name)
shutil.copy(EXT / 'icons/icon128.png', V / 'icon.png')
og = Image.open(HERE / 'img/sozler.webp').convert('RGB')
og = og.crop((0, 72, 1440, 828)).resize((1200, 630), Image.LANCZOS)
og.save(V / 'img/og.jpg', quality=84)
sha = hashlib.sha256(dist.read_bytes()).hexdigest()
kb = round(dist.stat().st_size / 1024)
NOTE_V = f'{dist.name} · sürüm 3.8.0 · 23 dosya · {kb} KB<br>SHA-256: <code>{sha}</code>'
vp = page_all.replace('<!--__PACKNOTE__-->', NOTE_V).replace('/*__DIRECT__*/null', json.dumps(dist.name)).replace(json.dumps(pkg, ensure_ascii=False), '[]')
vp = vp.replace('<small>zip · 23 dosya</small>', f'<small>zip · {kb} KB</small>').replace('<meta name="claude:viewport-fit-sides" content="cover">\n', '')
cut = vp.index('</style>') + len('</style>')
DESC = "AnersM, YouTube Music'i sözleri şarkıyla akan sinematik bir ekrana çeviren ücretsiz Chrome eklentisi. Ekolayzer, efektler, karaoke ve dinleme özeti; Aners'ten."
head = ('<!doctype html>\n<html lang="tr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
        f'<meta name="description" content="{DESC}">\n<meta name="theme-color" content="#0b1220">\n<meta property="og:type" content="website">\n<meta property="og:title" content="AnersM — Şarkı aynı. Sahne senin.">\n'
        f'<meta property="og:description" content="{DESC}">\n<meta property="og:url" content="https://anersm.vercel.app/">\n<meta property="og:image" content="https://anersm.vercel.app/img/og.jpg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:locale" content="tr_TR">\n<link rel="canonical" href="https://anersm.vercel.app/">\n<meta name="twitter:card" content="summary_large_image">\n<link rel="icon" type="image/png" href="/icon.png">\n')
(V / 'index.html').write_text(head + vp[:cut] + '\n</head>\n<body>\n' + vp[cut:] + '\n</body>\n</html>\n', encoding='utf-8')
(V / 'vercel.json').write_text(json.dumps({'cleanUrls': True, 'headers': [{'source': '/(.*)\\.zip', 'headers': [{'key': 'Content-Disposition', 'value': 'attachment'}, {'key': 'Cache-Control', 'value': 'public, max-age=300'}]}]}, indent=2), encoding='utf-8')
print('vercel/', sorted(x.name for x in V.iterdir()), 'sha256', sha[:16] + '…')
