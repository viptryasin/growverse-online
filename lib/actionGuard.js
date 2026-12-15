'use strict';
// Sunucu tarafı eylem denetimi: blok kırma vuruşları ve eylem hızı.

// Vuruşları hesap (uid) başına bir jeton kovasıyla sayar. Kova her minIntervalMs'de bir jeton
// dolar, en fazla `burst` jeton tutar; her vuruş bir jeton harcar. Böylece:
// - Ağ gecikmesi dalgalanıp vuruşlar sunucuya sıkışık gelse de kovadaki birikim bunu karşılar
//   (eskiden ilk vuruş geç gelince sonrakiler reddediliyor, kırılan blok geri geliyordu).
// - Uzun vadede hiçbir hesap normal yumruk hızından hızlı vuramaz; kareler arasında
//   gidip gelmek de hızı artırmaz, çünkü kova hesap başınadır.
// Her karenin hasarı ayrı tutulur ve istemcideki gibi bir süre vurulmazsa silinir.
class HitTracker {
  constructor({ minIntervalMs, burst = 2, forgetMs = 4000, maxTiles = 16 }) {
    this.minIntervalMs = minIntervalMs;
    this.burst = burst;
    this.forgetMs = forgetMs;
    this.maxTiles = maxTiles;
    this.state = new Map(); // uid -> { tokens, at, tiles: Map<key, { dmg, lastAt }> }
  }

  _get(uid, now) {
    let st = this.state.get(uid);
    if (!st) {
      st = { tokens: this.burst, at: now, tiles: new Map() };
      this.state.set(uid, st);
    }
    const elapsed = Math.max(0, now - st.at);
    st.tokens = Math.min(this.burst, st.tokens + elapsed / this.minIntervalMs);
    st.at = Math.max(st.at, now);
    for (const [k, t] of st.tiles) if (now - t.lastAt > this.forgetMs) st.tiles.delete(k);
    return st;
  }

  hit(uid, key, now, dmg) {
    const st = this._get(uid, now);
    let tile = st.tiles.get(key);
    const ok = st.tokens >= 1;
    if (ok) {
      st.tokens -= 1;
      if (!tile) {
        if (st.tiles.size >= this.maxTiles) st.tiles.delete(st.tiles.keys().next().value);
        tile = { dmg: 0, lastAt: now };
        st.tiles.set(key, tile);
      }
      tile.dmg += Math.max(1, dmg | 0);
    }
    if (tile) tile.lastAt = now;
    return { ok, total: tile ? tile.dmg : 0 };
  }

  consume(uid, key, needed) {
    const st = this.state.get(uid);
    const tile = st && st.tiles.get(key);
    if (!tile || tile.dmg < needed) return false;
    st.tiles.delete(key);
    return true;
  }

  forget(uid) {
    this.state.delete(uid);
  }
}

// Hesap başına saniyelik eylem sınırı.
class RateLimiter {
  constructor({ perSec }) {
    this.perSec = perSec;
    this.windows = new Map(); // uid -> { sec, count }
    this.counts = new Map();  // uid -> ihlal sayısı
  }

  allow(uid, now) {
    const sec = Math.floor(now / 1000);
    let w = this.windows.get(uid);
    if (!w || w.sec !== sec) {
      w = { sec, count: 0 };
      this.windows.set(uid, w);
    }
    w.count++;
    if (w.count <= this.perSec) return true;
    this.counts.set(uid, (this.counts.get(uid) || 0) + 1);
    return false;
  }

  // Bağlantı kopunca saniyelik pencere silinir; ihlal sayacı (yönetim paneli için) kalır.
  forget(uid) {
    this.windows.delete(uid);
  }

  violations(uid) {
    return this.counts.get(uid) || 0;
  }
}

module.exports = { HitTracker, RateLimiter };
