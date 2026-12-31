# AnersM: tanıtım ve indirme sitesi

AnersM, Aners'in YouTube Music için Chrome eklentisidir. Bu dal https://anersm.vercel.app sitesinin yayınlanan halini tutar.

- `index.html`, `site.css`, `site.js`: sayfa. Kaydırdıkça afişler döner; dizgi, renkler ve ses zinciri eklentinin kendi kodudur.
- `img/`: kapaklar ve eklentinin test sayfasından bir ekran görüntüsü. Şarkılar, sözler ve kapaklar uydurma.
- `AnersM-6.0.0.zip`: güncel kurulum paketi. `AnersM-3.8.0.zip`: önceki yayın.

AnersM bağımsız bir projedir; Google ya da YouTube ile bağlantısı yoktur.

## Kaynak

`_src/` yayına dahil değildir. Yukarıdaki dosyaları üretmek için: `node _src/build.mjs <eklenti klasörü>`
(eklenti klasöründe `npm install` ve `node build.mjs --zip` yapılmış olmalı; kapaklar için Python'da Pillow ve cairosvg gerekir).
3.8 sitesinin kaynağı `_src/v3.8/` içindedir.
5.0 sitesinin ilk hali: `44b1e38` commit'i.
