# KETUM

Taksim'de geçen, tarayıcıda oynanan pixel art hayatta kalma oyunu. Tek kişi ya da linkle girilen odada en fazla 4 kişi.

- **Oyna:** WASD, ok tuşları ya da dokunup sürükle. Saldırılar otomatik. Kartları 1-2-3 ile de seçebilirsin.
- **Birleşme:** İki silah da seviye 3 olunca açılır. İkisi sende olabilir ya da yan yana duran iki oyuncuda.
- **Boss:** Dev Martı 5. dakikada gelir, onu yenen kazanır.

## Çalıştırma

Derleme yok. `npm start` ile aç, `npm test` ile oyun kurallarını sına.

| Dosya | İş |
| --- | --- |
| `js/sim.js` | Oyun kuralları ve bütün denge sayıları |
| `js/sprites.js` | Kodla çizilen pixel art |
| `js/render.js` | Harita, vuruş animasyonları, menü sahnesi |
| `js/net.js` | Oda ve eşitleme (PeerJS, odayı kuranın cihazı sunucu) |
| `js/main.js` | Menü, kontroller, ekran bilgisi |

Online tanıştırma için PeerJS'in herkese açık sunucusu kullanılır. Oyun verisi oyuncular arasında doğrudan akar; bu yüzden oyuncular birbirinin IP adresini görebilir.
