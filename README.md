# Runia0 Oyunlar

Tek uygulamada **17 mini oyun**. Saf HTML, CSS ve JavaScript ile yazıldı, hiçbir kütüphane kullanmıyor. **İnternetsiz** çalışıyor ve **iPhone 4S (iOS 9)** gibi eski cihazlarda da açılıyor.

## Oyunlar

| | Oyun | Açıklama |
|---|---|---|
| 🔢 | **2048** | Sayıları kaydır, aynılarını birleştir |
| 🐍 | **Yılan** | Ye, büyü, duvara çarpma |
| 🧱 | **Bloklar** | Düşen blokları yerleştir, satırları tamamla |
| 💣 | **Mayın Tarlası** | 3 zorluk, basılı tutarak bayrak koy |
| 🔟 | **Sudoku** | Tek çözümlü bulmaca üretici, not modu |
| 🔤 | **Kelime** | 6 denemede 5 harfli Türkçe kelimeyi bul |
| 🐤 | **Kanat** | Dokun, kanat çırp, borulara çarpma |
| 🧨 | **Tuğla Kır** | Raketle topu sektir, tuğlaları kır |
| 🃏 | **Hafıza** | Eşleşen kartları bul |
| ❌ | **XOX** | Bilgisayara ya da arkadaşına karşı |
| 🔴 | **Dörtlü** | 4 taşı yan yana diz, 3 zorlukta yapay zekâ |
| 🧩 | **Kaydırmaca** | 3×3, 4×4, 5×5 sayı bulmacası |
| 🐹 | **Köstebek** | 30 saniyede en çok köstebeği vur |
| 🟢 | **Renk Sırası** | Yanan renklerin sırasını hatırla |
| 💡 | **Işıklar** | Tüm ışıkları söndür, seviye seviye zorlaşır |
| 🏓 | **Pong** | Bilgisayara karşı, 7 sayı alan kazanır |
| 🌀 | **Ters Labirent** | Topu değil labirenti döndür. 7 dünyada 200 bölüm, dikenler ve yıldızlar |

Rekorlar ve kaldığın yer cihazda saklanıyor. Ses sağ üstteki 🔊 düğmesiyle açılıp kapanıyor.

## iPhone'a uygulama gibi kurma (internetsiz)

1. Safari'de **runia0.github.io/oyunlar** adresini internet varken aç.
2. Paylaş düğmesine dokun ve **Ana Ekrana Ekle**'yi seç.
3. **Ana ekrandaki simgeyi internet varken bir kez aç**, 10–15 saniye bekle. Dosyalar bu sırada kaydediliyor.
4. Bundan sonra internetsiz oynayabilirsin.

## Bilgisayarda çalıştırma

Depoyu indir ve `index.html`'i tarayıcıda aç.

## Yeni oyun ekleme

1. `games/` klasörüne yeni bir dosya ekle ve oyunu `R.register({ id, name, icon, color, desc, start: function (stage) { ... } })` ile kaydet.
2. `index.html`'e `<script src="games/yeni.js"></script>` satırını ekle.
3. Dosyayı `offline.appcache` ve `sw.js` içindeki listelere de ekle. Ardından `offline.appcache`'teki sürüm numarasını ve `sw.js`'teki `CACHE` adını değiştir, yoksa telefonlar güncellemeyi almaz.

Eski cihaz desteği için kodu **ES5** ile yaz: `let/const`, ok fonksiyonları ve şablon dizeleri kullanma.

## Dosya yapısı

```
├── index.html            # Menü ve oyun ekranı
├── style.css             # Tüm stiller
├── core.js               # Ortak altyapı: menü, kontroller, ses, kayıt
├── games/*.js            # Her oyun ayrı dosyada
├── offline.appcache      # iOS 9 çevrimdışı önbellek
├── sw.js                 # Yeni tarayıcılar için çevrimdışı önbellek
├── manifest.webmanifest  # Uygulama bilgileri
└── icon-*.png            # Ana ekran simgeleri
```

## Lisans

[MIT](LICENSE) © Runia0
