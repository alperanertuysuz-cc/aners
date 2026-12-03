# Topyekûn — Topların Dünya Savaşı

Gerçek dünya haritasında gerçek zamanlı fetih oyunu. Ülkeni seç, askerlerini sürükle, haritayı ele geçir.

- `web/` — oyunun kendisi (saf HTML + Canvas + JS, bağımlılık yok). Vercel bu klasörü yayınlar.
- `web/topyekun.apk` — Android sürümü (çevrimdışı çalışan WebView sarmalayıcı).
- `android/` — APK kaynağı ve `build.sh` (gradle'sız; Android SDK build-tools 34 ile derlenir).
- `build/gen.mjs` — harita verisini (`data.js`) ve bayrak atlasını (`flags.webp`) üretir.
  Kaynaklar: Natural Earth (world-atlas, 1:50m), flag-icons, i18n-iso-countries.
- `test/` — başsız denge simülasyonu (`sim.js`) ve Playwright arayüz testleri.

Yazı tipleri: Paytone One, Nunito (SIL OFL).
