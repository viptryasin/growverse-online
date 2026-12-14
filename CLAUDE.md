# GrowVerse Online

Growtopia/Pixel Worlds tarzı, telefon ve tarayıcıda oynanan çevrimiçi 2D sandbox oyunu.
Kullanıcıyla Türkçe konuş. Asıl hedef: botlara ve farm hesaplarına dayanıklı, sağlıklı bir ekonomi.

## Dosyalar
- `server.js`: tek sunucu (HTTP + WebSocket). Tüm oyun mantığı burada, sunucu otoriterdir.
- `public/index.html`: oyuncuya sunulan istemci (çok büyük; `grep` ile hedefli oku). Kökteki `index.html` kullanılmıyor, dokunma.
- `public/admin.html`: salt-okunur yönetim paneli (`/admin`, API: `/admin/api/*`).
- `catalog.js`: eşyalar, fiyatlar, `ECONOMY` sabitleri. Elle değil `scripts/catalog-io.js` ile yazılır (`Infinity` korunur).
- `lib/store.js`: SQLite (`node:sqlite`), 1 sn'lik tek işlemli anlık kayıt. `lib/economy.js`: gem değişimi ve günlük sınır.
- `lib/tradeLock.js`: kazanılan ticaret hakkı, IP kayıt sınırı. `lib/actionGuard.js`: vuruş sayımı, hız sınırı.
- `lib/backup.js`: veritabanının Upstash yedeği. `lib/adminApi.js`: panel sorguları.
- Tasarım: `docs/superpowers/specs/2026-12-14-ekonomi-design.md`.

## Kurallar
- Dış npm paketi yok (Node >= 22.13 yerleşikleri yeter).
- Her gem değişimi `changeGems` üzerinden geçer; doğrudan `profile.gems =` yazma (test bunu yakalar).
- Ekonomi kararları: WL = 2.000 gem; tüm eşyalar takas edilebilir; otomat kesintisi yok; petler yalnızca görsel; dünya genişletme yok.
- Render `main` dalını otomatik yayınlar: işi dalda yap, `main`'e birleştirmeden önce kullanıcıya sor.
- `data/` ve `accounts.json` oyuncu bilgisi içerir; asla commit'leme.

## Test
`npm test` (yaklaşık 10 sn). Uçtan uca testler `test/helpers/harness.js` ile sunucuyu alt süreç olarak başlatır.

## Ortam değişkenleri
`PORT`, `DATA_DIR`, `ADMIN_USERNAMES` (varsayılan `viptryasin`), `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.
Ücretsiz Render planında disk kalıcı değil: Upstash ayarlı değilse her yeniden başlatmada veri sıfırlanır.
