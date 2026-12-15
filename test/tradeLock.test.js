'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { recordActivity, isTradeUnlocked, tradeLockStatus, IpRegLimiter } = require('../lib/tradeLock');

const DAY = 86400000;
const T0 = Date.parse('2026-12-01T10:00:00Z');
const mk = () => ({ uid: 'u1', createdAt: T0 });

test('aktivite: 60 sn içindeki aralıklar sayılır, uzun boşluklar sayılmaz', () => {
  const acc = mk();
  recordActivity(acc, T0);
  recordActivity(acc, T0 + 30000);
  recordActivity(acc, T0 + 60000);
  assert.equal(acc.activity.activeSec, 60);
  recordActivity(acc, T0 + 60000 + 5 * 60000); // 5 dk AFK
  assert.equal(acc.activity.activeSec, 60);
});

test('3 gün ve 10 saat aktiflik şartı', () => {
  const acc = mk();
  acc.activity = { lastAt: T0, activeSec: 36000 };
  assert.equal(isTradeUnlocked(acc, T0 + 2 * DAY, false), false);
  const acc2 = mk();
  acc2.activity = { lastAt: T0, activeSec: 35999 };
  assert.equal(isTradeUnlocked(acc2, T0 + 4 * DAY, false), false);
  assert.equal(isTradeUnlocked(acc, T0 + 3 * DAY, false), true);
  assert.equal(acc.tradeUnlockedAt, T0 + 3 * DAY);
});

test('açıldıktan sonra kalıcıdır, admin her zaman muaftır', () => {
  const acc = mk();
  acc.tradeUnlockedAt = T0;
  assert.equal(isTradeUnlocked(acc, T0 + 1, false), true);
  assert.equal(isTradeUnlocked(mk(), T0, true), true);
});

test('tradeLockStatus kalan süreyi verir', () => {
  const acc = mk();
  acc.activity = { lastAt: T0, activeSec: 3600 };
  const st = tradeLockStatus(acc, T0 + DAY);
  assert.equal(st.unlocked, false);
  assert.equal(st.ageLeftMs, 2 * DAY);
  assert.equal(st.activeLeftSec, 32400);
});

test('IP kayıt sınırı: günde 3, ertesi gün yeniden açılır', () => {
  const lim = new IpRegLimiter({ perDay: 3 });
  for (let i = 0; i < 3; i++) assert.equal(lim.allow('1.1.1.1', T0), true);
  assert.equal(lim.allow('1.1.1.1', T0), false);
  assert.equal(lim.allow('2.2.2.2', T0), true);
  assert.equal(lim.allow('1.1.1.1', T0 + DAY), true);
});

test('IP kayıt sınırı: geri verilen hak yeniden kullanılabilir', () => {
  const lim = new IpRegLimiter({ perDay: 1 });
  const t = Date.parse('2026-12-14T10:00:00Z');
  assert.equal(lim.allow('1.1.1.1', t), true);
  assert.equal(lim.allow('1.1.1.1', t), false);
  lim.refund('1.1.1.1', t);
  assert.equal(lim.allow('1.1.1.1', t), true);
});

test('IP kayıt sınırı: kalıcı depolama yeniden başlatmada sayacı korur', () => {
  const disk = new Map();
  const storage = { get: ip => disk.get(ip) || null, set: (ip, e) => disk.set(ip, { ...e }) };
  const a = new IpRegLimiter({ perDay: 2, storage });
  assert.equal(a.allow('1.1.1.1', T0), true);
  assert.equal(a.allow('1.1.1.1', T0), true);
  const b = new IpRegLimiter({ perDay: 2, storage }); // yeniden başlatma: bellek boş, depo dolu
  assert.equal(b.allow('1.1.1.1', T0), false);
  b.refund('1.1.1.1', T0);
  const c = new IpRegLimiter({ perDay: 2, storage });
  assert.equal(c.allow('1.1.1.1', T0), true);
});
