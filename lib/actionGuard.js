'use strict';
// Sunucu tarafı eylem denetimi: blok kırma vuruşları ve eylem hızı.

// Vuruşları hesap (uid) başına sayar. Bir kareye verilen hasar, ilk vuruştan bu yana geçen
// süreye göre izin verilen vuruş sayısıyla sınırlanır: ağ gecikmesiyle sıkışan vuruşlar
// kaybolmaz, ama hiçbir oyuncu normal yumruk hızından daha hızlı kıramaz.
class HitTracker {
  constructor({ minIntervalMs }) {
    this.minIntervalMs = minIntervalMs;
    this.state = new Map(); // uid -> { key, count, firstAt, lastAt, dmg }
  }

  _total(st) {
    const allowed = Math.floor((st.lastAt - st.firstAt) / this.minIntervalMs) + 1;
    return Math.min(st.count, allowed) * st.dmg;
  }

  hit(uid, key, now, dmg) {
    let st = this.state.get(uid);
    if (!st || st.key !== key) {
      st = { key, count: 0, firstAt: now, lastAt: now, dmg: 1 };
      this.state.set(uid, st);
    }
    st.count++;
    st.lastAt = now;
    st.dmg = Math.max(1, dmg | 0);
    const allowed = Math.floor((st.lastAt - st.firstAt) / this.minIntervalMs) + 1;
    return { ok: st.count <= allowed, total: this._total(st) };
  }

  consume(uid, key, needed) {
    const st = this.state.get(uid);
    if (!st || st.key !== key) return false;
    if (this._total(st) < needed) return false;
    this.state.delete(uid);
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

  violations(uid) {
    return this.counts.get(uid) || 0;
  }
}

module.exports = { HitTracker, RateLimiter };
