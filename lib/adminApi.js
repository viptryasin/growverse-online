'use strict';
// Yönetim paneli için salt-okunur sorgular. Ayar değiştirmez.
const { dayKey } = require('./economy');

const DAY = 86400000;
const TR_OFFSET = 3 * 3600 * 1000;

// Kilitlerin World Lock cinsinden değeri.
const WL_VALUE = { world_lock: 1, diamond_lock: 100, gem_lock: 10000, emerald_lock: 5 };

// Son 'days' günün kaynağa göre gem girişi ve çıkışı.
function flows(store, days, nowMs) {
  const since = (dayKey(nowMs) - days + 1) * DAY - TR_OFFSET;
  return store.query(
    `SELECT (ts + ${TR_OFFSET}) / ${DAY} AS day, source,
            SUM(CASE WHEN delta > 0 THEN delta ELSE 0 END) AS sumIn,
            SUM(CASE WHEN delta < 0 THEN -delta ELSE 0 END) AS sumOut
       FROM gem_ledger WHERE ts >= ? GROUP BY day, source ORDER BY day, source`,
    since
  ).map((r) => ({ day: Number(r.day), source: r.source, sumIn: Number(r.sumIn), sumOut: Number(r.sumOut) }));
}

// Ürün bazında mağaza satışları.
function shop(store, days, nowMs) {
  const since = (dayKey(nowMs) - days + 1) * DAY - TR_OFFSET;
  return store.query(
    `SELECT ref, COUNT(*) AS count, -SUM(delta) AS gems
       FROM gem_ledger WHERE source = 'shop' AND ts >= ? GROUP BY ref ORDER BY gems DESC`,
    since
  ).map((r) => ({ ref: r.ref, count: Number(r.count), gems: Number(r.gems) }));
}

function lockValue(items) {
  let v = 0;
  for (const [id, n] of items) v += (WL_VALUE[id] || 0) * (n || 0);
  return v;
}

// Dolaşımdaki gem ve WL eşdeğeri kilit (envanter + sandık + yerdeki drop + yerleşik dünya kilidi).
function supply(accounts, worlds, worldDrops) {
  let gems = 0;
  let wl = 0;
  for (const acc of Object.values(accounts)) {
    const p = acc && acc.profile;
    if (!p) continue;
    gems += Number.isFinite(p.gems) ? p.gems : 0;
    wl += lockValue(Object.entries(p.inventory || {}));
  }
  for (const [name, w] of Object.entries(worlds)) {
    if (!w) continue;
    for (const list of Object.values(w.chests || {})) {
      if (Array.isArray(list)) wl += lockValue(list.map((e) => [e.id, e.count]));
    }
    if (w.lockType && (w.lockOwnerId || w.lockOwner)) wl += WL_VALUE[w.lockType] || 0;
    const map = worldDrops.get(name);
    if (map) wl += lockValue(Array.from(map.values()).filter((d) => d.kind === 'item').map((d) => [d.itemId, d.amount]));
  }
  return { gems, wlEquivalent: wl };
}

// Şüpheli hesaplar.
// farm_cap: son 3 günün her birinde kırma/hasattan ≥ 2.750 gem ödenmiş (ham 5.000 gem = günlük eşiğin sonu).
function suspects(store, accounts, { rateViolations, moveViolations }, nowMs) {
  const out = [];
  const byUid = new Map();
  for (const acc of Object.values(accounts)) if (acc && acc.uid) byUid.set(acc.uid, acc);
  const name = (uid) => (byUid.get(uid) ? byUid.get(uid).username : uid);

  const today = dayKey(nowMs);
  const since = (today - 2) * DAY - TR_OFFSET;
  const rows = store.query(
    `SELECT uid, (ts + ${TR_OFFSET}) / ${DAY} AS day, SUM(delta) AS paid
       FROM gem_ledger WHERE source IN ('break', 'harvest', 'pickup') AND delta > 0 AND ts >= ?
       GROUP BY uid, day`,
    since
  );
  const heavyDays = new Map();
  for (const r of rows) if (Number(r.paid) >= 2750) heavyDays.set(r.uid, (heavyDays.get(r.uid) || 0) + 1);
  for (const [uid, n] of heavyDays) if (n >= 3) out.push({ username: name(uid), reason: 'farm_cap', value: n });

  for (const [uid, n] of rateViolations) if (n >= 50) out.push({ username: name(uid), reason: 'rate_limit', value: n });
  for (const [uid, n] of moveViolations) if (n >= 20) out.push({ username: name(uid), reason: 'movement', value: n });

  const byIp = new Map();
  for (const acc of byUid.values()) {
    if (!acc.regIp) continue;
    if (!byIp.has(acc.regIp)) byIp.set(acc.regIp, []);
    byIp.get(acc.regIp).push(acc);
  }
  for (const list of byIp.values()) {
    if (list.length >= 3) for (const acc of list) out.push({ username: acc.username, reason: 'same_ip', value: list.length });
  }
  return out;
}

function trade(accounts, isUnlocked) {
  let locked = 0;
  let unlocked = 0;
  for (const acc of Object.values(accounts)) {
    if (!acc || !acc.uid) continue;
    if (isUnlocked(acc)) unlocked++;
    else locked++;
  }
  return { locked, unlocked };
}

module.exports = { flows, shop, supply, suspects, trade, WL_VALUE };
