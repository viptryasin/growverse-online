'use strict';
// Ekonomi yardımcıları: gem değişimleri tek kapıdan geçer ve her değişim ledger'a yazılır.
const CATALOG = require('../catalog.js');

const LOCK_ITEM_IDS = new Set(['small_lock', 'big_lock', 'huge_lock', 'world_lock', 'diamond_lock', 'emerald_lock', 'gem_lock']);
const SHOP_ITEM_IDS = new Set();
for (const offer of Object.values(CATALOG.SHOP_OFFERS || {})) {
  for (const [id] of (offer.items || [])) SHOP_ITEM_IDS.add(id);
}

function isLedgerItem(itemId) {
  return LOCK_ITEM_IDS.has(itemId) || SHOP_ITEM_IDS.has(itemId);
}

function makeChangeGems({ onLedger, now = Date.now }) {
  return function changeGems(acc, delta, source, ref = null) {
    if (!Number.isInteger(delta)) throw new Error('changeGems: delta tam sayı olmalı');
    const prof = acc.profile;
    const cur = Number.isFinite(prof.gems) ? prof.gems : 0;
    const next = cur + delta;
    if (next < 0) throw new Error('INSUFFICIENT_GEMS');
    prof.gems = next;
    if (delta !== 0) onLedger({ uid: acc.uid, delta, source: String(source), ref: ref == null ? null : String(ref), ts: now() });
    return next;
  };
}

module.exports = { makeChangeGems, isLedgerItem, LOCK_ITEM_IDS };

// Türkiye saatiyle (UTC+3, yaz saati yok) gün numarası.
function dayKey(now) {
  return Math.floor((now + 3 * 3600 * 1000) / 86400000);
}

// Kırma/hasat gem'ine günlük azalan getiri uygular. earnedToday ve raw ham (eşik öncesi) gem'dir.
function applyDailyCap(earnedToday, raw, tiers = CATALOG.ECONOMY.GEM_CAP_TIERS) {
  let pos = Math.max(0, earnedToday);
  let left = Math.max(0, raw | 0);
  let paid = 0;
  for (const [upTo, rate] of tiers) {
    if (left <= 0) break;
    if (pos >= upTo) continue;
    const take = Math.min(left, upTo - pos);
    paid += take * rate;
    pos += take;
    left -= take;
  }
  return { paid: Math.floor(paid + 1e-9), earnedAfter: earnedToday + (raw | 0) };
}

module.exports.dayKey = dayKey;
module.exports.applyDailyCap = applyDailyCap;
