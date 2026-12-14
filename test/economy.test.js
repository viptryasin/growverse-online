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
