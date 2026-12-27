# AnersM: tanıtım ve indirme sitesi

AnersM, Aners'in YouTube Music için Chrome eklentisidir. Bu dal https://anersm.vercel.app sitesinin yayınlanan halini tutar.

- `index.html`, `site.css`, `site.js`: sayfa ve canlı afiş (sayfa düzeni, dizgi, renkler ve çubuk eklentinin kendi kodudur)
- `ses.js`: ses demosu (eklentinin kendi ses zinciri)
- `img/`: ekran görüntüleri, eklentinin test sayfasından. Şarkılar, sözler ve kapaklar uydurma.
- `AnersM-5.0.0.zip`: güncel kurulum paketi. `AnersM-3.8.0.zip`: önceki yayın.

AnersM bağımsız bir projedir; Google ya da YouTube ile bağlantısı yoktur.

## Kaynak

`_src/` yayına dahil değildir. Yukarıdaki dosyaları üretmek için: `node _src/build.mjs <eklenti klasörü>`
(eklenti klasöründe `npm install` ve `node build.mjs --zip` yapılmış olmalı; kapaklar için Python'da Pillow ve cairosvg gerekir).
3.8 sitesinin kaynağı `_src/v3.8/` içindedir.
