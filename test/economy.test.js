'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeChangeGems, isLedgerItem } = require('../lib/economy');

const mkAcc = (gems = 0) => ({ uid: 'u1', profile: { gems } });

test('changeGems bakiyeyi değiştirir ve ledger satırı üretir', () => {
  const rows = [];
  const changeGems = makeChangeGems({ onLedger: (r) => rows.push(r) });
  const acc = mkAcc(100);
  assert.equal(changeGems(acc, 50, 'break', 'W1'), 150);
  assert.equal(acc.profile.gems, 150);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].uid, 'u1');
  assert.equal(rows[0].delta, 50);
  assert.equal(rows[0].source, 'break');
  assert.equal(rows[0].ref, 'W1');
  assert.equal(typeof rows[0].ts, 'number');
});

test('yetersiz bakiyede throw eder, bakiye değişmez', () => {
  const rows = [];
  const changeGems = makeChangeGems({ onLedger: (r) => rows.push(r) });
  const acc = mkAcc(10);
  assert.throws(() => changeGems(acc, -11, 'shop'), /INSUFFICIENT_GEMS/);
  assert.equal(acc.profile.gems, 10);
  assert.equal(rows.length, 0);
  assert.throws(() => changeGems(acc, 1.5, 'shop'));
});

test('ledger toplamı = bakiye (başlangıç + işlemler)', () => {
  const rows = [];
  const changeGems = makeChangeGems({ onLedger: (r) => rows.push(r) });
  const acc = mkAcc(0);
  changeGems(acc, 2000, 'start_bonus');
  changeGems(acc, 37, 'pickup');
  changeGems(acc, -2000, 'shop');
  changeGems(acc, 5, 'pickup');
  assert.equal(rows.reduce((t, r) => t + r.delta, 0), acc.profile.gems);
});

test('isLedgerItem kilitleri ve mağaza eşyalarını tanır, sıradan blokları tanımaz', () => {
  assert.equal(isLedgerItem('world_lock'), true);
  assert.equal(isLedgerItem('small_lock'), true);
  assert.equal(isLedgerItem('wm_sakura'), true);
  assert.equal(isLedgerItem('dirt'), false);
});

test('server.js içinde changeGems dışında gem ataması yok', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const hits = src.split('\n').filter((l) => /\.gems\s*[-+]?=(?!=)/.test(l) && !l.includes('Number.isFinite'));
  assert.deepEqual(hits, []);
});

const { applyDailyCap, dayKey } = require('../lib/economy');

// Dilim sınırları ham (eşik öncesi) gem cinsindendir: günde ham 5.000 gem = 2.000 + 750 ödenen.
test('applyDailyCap dilimlere göre öder', () => {
  assert.deepEqual(applyDailyCap(0, 100), { paid: 100, earnedAfter: 100 });
  assert.deepEqual(applyDailyCap(1950, 100), { paid: 62, earnedAfter: 2050 }); // 50 + 50*0.25 = 62.5 → 62
  assert.deepEqual(applyDailyCap(6000, 100), { paid: 5, earnedAfter: 6100 });
  assert.deepEqual(applyDailyCap(4990, 100), { paid: 7, earnedAfter: 5090 }); // 10*0.25 + 90*0.05 = 7
  assert.deepEqual(applyDailyCap(0, 0), { paid: 0, earnedAfter: 0 });
  assert.equal(applyDailyCap(0, 5000).paid, 2750);
});

test('küçük gem düşüşleri yuvarlamada kaybolmaz (kümülatif ödeme)', () => {
  // 2–5'lik düşüşlerle ham 10.000 gem: tam değer 2.000 + 750 + 250 = 3.000.
  let earned = 0; let total = 0; let i = 0;
  while (earned < 10000) {
    const raw = Math.min(2 + (i++ % 4), 10000 - earned);
    const r = applyDailyCap(earned, raw);
    total += r.paid; earned = r.earnedAfter;
  }
  assert.equal(total, 3000);
});

test('dayKey Türkiye saatiyle gece yarısında değişir', () => {
  assert.equal(dayKey(Date.parse('2026-12-14T20:59:59Z')), dayKey(Date.parse('2026-12-14T00:00:00Z'))); // TR 23:59:59
  assert.notEqual(dayKey(Date.parse('2026-12-14T21:00:00Z')), dayKey(Date.parse('2026-12-14T20:59:59Z'))); // TR 00:00
});
