'use strict';
// Kazanılan ticaret hakkı: yeni hesaplar belli bir yaş ve aktif oyun süresine ulaşana kadar değer aktaramaz.
const CATALOG = require('../catalog.js');
const { dayKey } = require('./economy');

const E = CATALOG.ECONOMY;

// Oyuncu bir eylem yaptığında çağrılır. Son eylemden bu yana geçen süre pencere içindeyse aktif sayılır.
function recordActivity(acc, now) {
  const a = acc.activity || { lastAt: 0, activeSec: 0 };
  if (a.lastAt && now > a.lastAt && now - a.lastAt <= E.ACTIVE_WINDOW_MS) {
    a.activeSec += (now - a.lastAt) / 1000;
  }
  a.lastAt = now;
  acc.activity = a;
}

function tradeLockStatus(acc, now) {
  if (acc.tradeUnlockedAt) return { unlocked: true, ageLeftMs: 0, activeLeftSec: 0 };
  const age = now - (Number(acc.createdAt) || now);
  const active = (acc.activity && acc.activity.activeSec) || 0;
  const ageLeftMs = Math.max(0, E.TRADE_MIN_AGE_MS - age);
  const activeLeftSec = Math.max(0, Math.ceil(E.TRADE_MIN_ACTIVE_SEC - active));
  return { unlocked: ageLeftMs === 0 && activeLeftSec === 0, ageLeftMs, activeLeftSec };
}

function isTradeUnlocked(acc, now, isAdmin) {
  if (isAdmin) return true;
  if (acc.tradeUnlockedAt) return true;
  if (tradeLockStatus(acc, now).unlocked) {
    acc.tradeUnlockedAt = now;
    return true;
  }
  return false;
}

// "2 gün ve 5 saat aktif oyun" gibi kullanıcıya gösterilecek kalan şart.
function describeRemaining(st) {
  const parts = [];
  if (st.ageLeftMs > 0) {
    const days = Math.ceil(st.ageLeftMs / 86400000);
    parts.push(`${days} gün daha beklemen`);
  }
  if (st.activeLeftSec > 0) {
    const hours = Math.ceil(st.activeLeftSec / 3600);
    parts.push(`${hours} saat daha aktif oynaman`);
  }
  return parts.join(' ve ') + ' gerekiyor';
}

// IP başına günlük hesap açma sınırı. storage verilirse sayaç kalıcıdır ve yeniden başlatmada sıfırlanmaz.
// storage: { get(ip) -> { day, count } | null, set(ip, entry) }
class IpRegLimiter {
  constructor({ perDay, storage = null }) {
    this.perDay = perDay;
    this.storage = storage;
    this.map = new Map(); // ip -> { day, count }
  }

  _entry(ip) {
    let e = this.map.get(ip);
    if (!e && this.storage) {
      const saved = this.storage.get(ip);
      if (saved && Number.isFinite(saved.day)) e = { day: saved.day, count: saved.count | 0 };
      if (e) this.map.set(ip, e);
    }
    return e;
  }

  _save(ip, e) {
    if (this.storage) this.storage.set(ip, e);
  }

  allow(ip, now) {
    const day = dayKey(now);
    let e = this._entry(ip);
    if (!e || e.day !== day) {
      e = { day, count: 0 };
      this.map.set(ip, e);
    }
    if (e.count >= this.perDay) return false;
    e.count++;
    this._save(ip, e);
    return true;
  }

  // Ayrılan hak kayıt tamamlanmadan düşerse geri verilir.
  refund(ip, now) {
    const e = this._entry(ip);
    if (e && e.day === dayKey(now) && e.count > 0) {
      e.count--;
      this._save(ip, e);
    }
  }
}

module.exports = { recordActivity, isTradeUnlocked, tradeLockStatus, describeRemaining, IpRegLimiter };
