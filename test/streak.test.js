'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { claimDaily, rewardFor } = require('../lib/streak');
const { startServer, connect } = require('./helpers/harness');

const T0 = Date.UTC(2026, 0, 10, 12);
const DAY = 86400000;

test('günlük ödül günde bir kez, seri art arda günlerde artar', () => {
  const p = {};
  const a = claimDaily(p, T0);
  assert.equal(a.ok, true); assert.equal(a.streak, 1); assert.equal(a.xp, rewardFor(1));
  assert.equal(claimDaily(p, T0 + 1000).ok, false);
  assert.equal(claimDaily(p, T0 + DAY).streak, 2);
  assert.equal(claimDaily(p, T0 + 3 * DAY).streak, 1); // seri koptu
  assert.equal(p.bestStreak, 2);
});

test('ödül 7. günden sonra artmaz', () => {
  assert.equal(rewardFor(7), rewardFor(20));
});

test('sunucu /daily yanıtı döner', async () => {
  const s = await startServer();
  try {
    const a = await connect(s.port);
    await a.register('seri' + Math.floor(Math.random() * 1e6));
    a.send({ type: 'daily' });
    const m = await a.waitFor('daily');
    assert.equal(m.ok, true);
    a.send({ type: 'daily' });
    assert.equal((await a.waitFor('daily')).ok, false);
    a.close();
  } finally { await s.stop(); }
});
