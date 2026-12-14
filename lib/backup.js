'use strict';
// SQLite dosyasının Upstash Redis'e yedeği. Hata durumunda oyun durmaz, sadece log düşülür.
const fs = require('node:fs');
const zlib = require('node:zlib');

const KEY = 'growverse_db';
const MAX_BYTES = 5 * 1024 * 1024;

function makeBackup({ url, token, dbPath, fetchImpl = fetch, timeoutMs = 8000 }) {
  const base = String(url || '').replace(/\/$/, '');
  const headers = { Authorization: `Bearer ${token}` };

  async function call(path, opts = {}) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      return await fetchImpl(base + path, Object.assign({ headers, signal: ctrl.signal }, opts));
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    async push() {
      try {
        if (!fs.existsSync(dbPath)) return false;
        const body = zlib.gzipSync(fs.readFileSync(dbPath)).toString('base64');
        if (body.length > MAX_BYTES) {
          console.error('Yedek çok büyük (' + Math.round(body.length / 1024) + ' KB), gönderilmedi. Kalıcı diske geçin.');
          return false;
        }
        const res = await call('/set/' + KEY, { method: 'POST', body });
        if (!res.ok) { console.error('Yedek gönderilemedi: HTTP', res.status); return false; }
        return true;
      } catch (err) {
        console.error('Yedek gönderilemedi:', err.message);
        return false;
      }
    },
    async restoreIfMissing() {
      if (fs.existsSync(dbPath)) return false;
      try {
        const res = await call('/get/' + KEY);
        if (!res.ok) return false;
        const json = await res.json();
        if (!json || typeof json.result !== 'string' || !json.result) return false;
        fs.writeFileSync(dbPath, zlib.gunzipSync(Buffer.from(json.result, 'base64')));
        console.log('☁️ Veritabanı buluttaki yedekten geri yüklendi.');
        return true;
      } catch (err) {
        console.error('Yedekten geri yükleme başarısız:', err.message);
        return false;
      }
    }
  };
}

module.exports = { makeBackup };
