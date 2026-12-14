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

  async function getKey(key) {
    const res = await call('/get/' + key);
    if (!res.ok) throw new Error('Upstash HTTP ' + res.status);
    const json = await res.json();
    return json ? json.result : null;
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
    // 'local' (yerel dosya var), 'restored' (buluttan yazıldı), 'absent' (bulutta yedek yok).
    // Hata/zaman aşımında REDDEDER: boş veritabanıyla açılıp yedeği ezmek tüm veriyi silerdi.
    async restoreIfMissing() {
      if (fs.existsSync(dbPath)) return 'local';
      const result = await getKey(KEY);
      if (result == null || result === '') return 'absent';
      const tmp = dbPath + '.restore-tmp';
      fs.writeFileSync(tmp, zlib.gunzipSync(Buffer.from(String(result), 'base64')));
      fs.renameSync(tmp, dbPath);
      console.log('☁️ Veritabanı buluttaki yedekten geri yüklendi.');
      return 'restored';
    },
    // SQLite öncesi sürümün Upstash anahtarları (tek seferlik taşıma için). Hatada reddeder.
    async fetchLegacy() {
      const asText = (v) => (v == null || v === '' ? null : (typeof v === 'string' ? v : JSON.stringify(v)));
      const accounts = asText(await getKey('growverse_accounts'));
      const worlds = asText(await getKey('growverse_worlds'));
      return { accounts, worlds };
    }
  };
}

module.exports = { makeBackup };
