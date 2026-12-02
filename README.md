# AnersM — tanıtım ve indirme sitesi

AnersM, Aners'in YouTube Music için Chrome eklentisidir. Bu dal yalnızca sitenin yayınlanan halini tutar:

- `index.html` — tek sayfa (canlı söz sahnesi, eklentinin kendi ses zinciriyle çalışan ses demosu, kurulum)
- `img/` — ekran görüntüleri (eklentinin test sayfasından; şarkılar ve kapaklar uydurma)
- `AnersM-3.8.0.zip` — eklentinin kurulum paketi
- `vercel.json` — zip için indirme başlıkları

AnersM bağımsız bir projedir; Google ya da YouTube ile bağlantısı yoktur.

## Kaynak

`_src/src.html` sayfanın kaynağı, `_src/build_site.py` onu eklentinin kendi ses ve ton koduyla birleştirip `index.html`'i üretir
(eklenti klasörünü argüman olarak alır). `_src` ve bu dosya yayına dahil değildir (`.vercelignore`).
