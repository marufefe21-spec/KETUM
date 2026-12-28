# KETUM

Taksim ve Esenyurt'ta geçen, tarayıcıda oynanan pixel art hayatta kalma oyunu. Tek kişi ya da linkle girilen odada en fazla 4 kişi.

- **Oyna:** WASD, ok tuşları ya da dokunup sürükle. Saldırılar otomatik. Kartları 1-2-3 ile de seçebilirsin.
- **Birleşme:** İki silah da seviye 3 olunca açılır. İkisi sende olabilir ya da yan yana duran iki oyuncuda.
- **Haritalar:** Oyna'ya basınca seçilir. Esenyurt, Taksim'i bitirince açılır. Haritalar `js/sim.js` içindeki `MAPS` ile `js/render.js` içindeki `SCENE`.
- **Düşman kitabı:** Menüdeki Düşmanlar düğmesi. Bir düşman ekranında görününce sayfası açılır.
- **Tur:** 15 dakika. Taksim'de 5 boss (final Hortlak Tramvay), Esenyurt'ta 3 boss (final Tekel Basan).
- **Silah yuvası:** Tur 3 yuvayla başlar, dükkândan 6'ya çıkar.
- **Tempo:** Dakika başında 20 saniyelik baskın, sonra sakin ara. Boss dakikasında baskın olmaz. Vuruş ve can eğrisi `js/sim.js` başında.
- **Denge ölçümü:** `BALANCE=simitci:normal:3:2:0.35 npm test` botu 6 tur oynatır (karakter, zorluk, güç, ek yuva, ustalık).
- **Açılma ve dükkân:** Koşullar ve fiyatlar `js/meta.js` içinde. Kayıt tarayıcıda durur.

## Çalıştırma

Derleme yok. `npm start` ile aç, `npm test` ile oyun kurallarını sına.

| Dosya | İş |
| --- | --- |
| `js/sim.js` | Oyun kuralları ve bütün denge sayıları |
| `js/sprites.js` | Kodla çizilen pixel art |
| `js/render.js` | Harita, vuruş animasyonları, menü sahnesi |
| `js/meta.js` | Altın, kalıcı güçler, açılan karakter ve zorluklar |
| `js/sound.js` | Tarayıcıda üretilen ses ve müzik |
| `js/net.js` | Oda ve eşitleme (PeerJS, odayı kuranın cihazı sunucu) |
| `js/main.js` | Menü, kontroller, ekran bilgisi |

Online tanıştırma için PeerJS'in herkese açık sunucusu kullanılır. Oyun verisi oyuncular arasında doğrudan akar; bu yüzden oyuncular birbirinin IP adresini görebilir.
