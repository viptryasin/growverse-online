# 🌍 GrowVerse Online (Node.js + WebSocket)

Harici paket (`npm install`) gerektirmeyen, yerleşik Node.js `http` ve `crypto` modülleriyle çalışan **gerçek zamanlı çok oyunculu** 2D sandbox sunucusu ve çift modlu istemcisi.

## 🚀 Bilgisayarda Çalıştırma

1. Node.js 18+ kurulu olduğundan emin ol (`node -v`).
2. Klasörde terminali aç ve çalıştır:
   ```bash
   node server.js
   ```
3. Tarayıcıdan aç: `http://localhost:3000`
4. Aynı ağdaki telefonundan girmek için bilgisayarının yerel IP'sini aç: `http://192.168.x.x:3000`

## ☁️ İnternete Yayınlama (Railway / Render / Fly.io)

- Bu klasörü GitHub'a yükle veya doğrudan **Railway / Render** üzerinde "Node.js Web Service" olarak bağla.
- **Start Command:** `node server.js`
- **Port:** Sunucu otomatik olarak `process.env.PORT || 3000` portunu dinler.
- **Dünya Kayıtları:** Dünyalar `data/worlds.json` dosyasına otomatik kaydedilir (kalıcı disk / volume bağlayarak sunucu yeniden başlasa bile dünyaları koruyabilirsin).
