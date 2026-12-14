'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { HitTracker, RateLimiter } = require('../lib/actionGuard');

test('180 ms arayla 4 vuruş 4 hasarlık bloğu kırar', () => {
  const h = new HitTracker({ minIntervalMs: 180 });
  for (let i = 0; i < 4; i++) assert.equal(h.hit('u1', 'W|fg|1,1', 1000 + i * 180, 1).ok, true);
  assert.equal(h.consume('u1', 'W|fg|1,1', 4), true);
  assert.equal(h.consume('u1', 'W|fg|1,1', 4), false); // consume sıfırlar
});

test('çok hızlı vuruşlar sayılmaz', () => {
  const h = new HitTracker({ minIntervalMs: 180 });
  let last;
  for (let i = 0; i < 4; i++) last = h.hit('u1', 'k', 1000 + i * 100, 1);
  assert.equal(last.ok, false);
  assert.equal(h.consume('u1', 'k', 4), false);
});

test('ağ gecikmesiyle sıkışan tek vuruş kırmayı bozmaz', () => {
  const h = new HitTracker({ minIntervalMs: 180 });
  // 0, 200, 330 (sıkıştı), 600 → toplam süre 600 ms, 4 vuruşa izin verir
  for (const t of [0, 200, 330, 600]) h.hit('u1', 'k', 1000 + t, 1);
  assert.equal(h.consume('u1', 'k', 4), true);
});

test('başka kareye vurunca sayaç sıfırlanır', () => {
  const h = new HitTracker({ minIntervalMs: 180 });
  h.hit('u1', 'a', 1000, 1); h.hit('u1', 'a', 1200, 1);
  h.hit('u1', 'b', 1400, 1);
  assert.equal(h.consume('u1', 'a', 2), false);
  assert.equal(h.consume('u1', 'b', 1), true);
});

test('güçlü el eşyası (5 hasar) tek vuruşta 5 hasar verir', () => {
  const h = new HitTracker({ minIntervalMs: 180 });
  assert.equal(h.hit('u1', 'k', 1000, 5).total, 5);
  assert.equal(h.consume('u1', 'k', 5), true);
});

test('RateLimiter saniyede 12 eylemden sonrasını reddeder ve sayar', () => {
  const r = new RateLimiter({ perSec: 12 });
  for (let i = 0; i < 12; i++) assert.equal(r.allow('u1', 5000 + i), true);
  assert.equal(r.allow('u1', 5020), false);
  assert.equal(r.violations('u1'), 1);
  assert.equal(r.allow('u1', 6100), true); // yeni saniye
});
