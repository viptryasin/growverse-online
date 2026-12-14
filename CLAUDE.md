# GrowVerse Online

Growtopia/Pixel Worlds tarzı, telefon ve tarayıcıda oynanan çevrimiçi 2D sandbox oyunu.
Kullanıcıyla Türkçe konuş. Asıl hedef: botlara ve farm hesaplarına dayanıklı, sağlıklı bir ekonomi.

## Dosyalar
- `server.js`: tek sunucu (HTTP + WebSocket). Tüm oyun mantığı burada, sunucu otoriterdir.
- `public/index.html`: yalnızca HTML iskeleti. Stil `public/css/style.css`. Kökteki `index.html` kullanılmıyor, dokunma.
- `public/js/*.js`: istemci kodu, sırayla yüklenen düz betikler (modül değil; üst düzey adlar ortak). Sıra `index.html`'deki `<script>` sırasıdır; yüklenirken çalışan kod yalnızca önceki dosyalardaki adları kullanabilir.
  - `data.js` büyük veri tabloları (`window.__TG_DATA`; okuma, tek satırları çok uzun) · `public/assets/` resim ve fontlar (ad = içerik özeti)
  - `constants.js` kare kimlikleri (`T`) · `items.js` eşyalar, hp, splice tarifleri · `clothing-shop.js` kıyafetler, mağaza
  - `audio.js` ses · `sprites.js` blok çizimleri · `state.js` durum, kayıt · `ui.js` envanter ve HUD
  - `interaction.js` yumruk, yerleştirme, ekim · `physics.js` hareket, güncelleme
  - `weather.js` hava ve gökyüzü · `character.js` karakter ve kıyafet çizimi · `net.js` WebSocket (`NET`)
  - `render.js` kare çizimi · `modals-chat.js` pencereler, sohbet komutları · `main.js` döngü, başlatma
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
