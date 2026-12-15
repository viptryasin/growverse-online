'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { levelFor, addXp, XP_DAILY_CAP } = require('../lib/xp');

test('seviye eşikleri', () => {
  assert.equal(levelFor(0), 1);
  assert.equal(levelFor(99), 1);
  assert.equal(levelFor(100), 2);
  assert.equal(levelFor(300), 3);
});

test('addXp seviye atlatır ve günlük sınırı uygular', () => {
  const p = {};
  const t = Date.UTC(2026, 0, 10, 12);
  const r = addXp(p, 100, t);
  assert.equal(r.gained, 100);
  assert.equal(r.leveledUp, true);
  assert.equal(r.level, 2);
  const r2 = addXp(p, XP_DAILY_CAP * 2, t);
  assert.equal(p.xpToday, XP_DAILY_CAP);
  assert.equal(r2.gained, XP_DAILY_CAP - 100);
  assert.equal(addXp(p, 5, t).gained, 0);
  assert.equal(addXp(p, 5, t + 86400000).gained, 5);
});

const CATALOG = require('../catalog.js');
const { startServer, connect, findBreakableNearSpawn, punchAndBreak } = require('./helpers/harness');

test('blok kırınca XP mesajı gelir', async () => {
  const s = await startServer();
  try {
    const a = await connect(s.port);
    await a.register('xpkirici' + Math.floor(Math.random() * 1e6));
    const welcome = await a.join('XPTEST');
    const t = findBreakableNearSpawn(welcome.world, CATALOG);
    await punchAndBreak(a, t.tx, t.ty, t.meta.hp);
    const m = await a.waitFor('xp');
    assert.equal(m.gained, require('../lib/xp').xpMultiplier(Date.now()));
    assert.equal(m.level, 1);
    a.close();
  } finally { await s.stop(); }
});

test('hafta sonu 2 kat XP çarpanı', () => {
  const { xpMultiplier } = require('../lib/xp');
  assert.equal(xpMultiplier(Date.UTC(2026, 0, 10, 12)), 2); // Cumartesi
  assert.equal(xpMultiplier(Date.UTC(2026, 0, 11, 12)), 2); // Pazar
  assert.equal(xpMultiplier(Date.UTC(2026, 0, 12, 12)), 1); // Pazartesi
  const p = {};
  assert.equal(addXp(p, 10, Date.UTC(2026, 0, 10, 12), 2).gained, 20);
});

test('kırma istatistiği /stats ve /top break ile görünür', async () => {
  const s = await startServer();
  try {
    const a = await connect(s.port);
    const name = 'istat' + Math.floor(Math.random() * 1e6);
    await a.register(name);
    const welcome = await a.join('ISTAT1');
    const t = findBreakableNearSpawn(welcome.world, CATALOG);
    await punchAndBreak(a, t.tx, t.ty, t.meta.hp);
    await a.waitFor('xp');
    a.send({ type: 'stats' });
    const st = await a.waitFor('stats');
    assert.equal(st.stats.break, 1);
    a.send({ type: 'top', category: 'break' });
    const top = await a.waitFor('top');
    assert.equal(top.category, 'break');
    assert.equal(top.rows[0].name, name);
    assert.equal(top.rows[0].value, 1);
    a.close();
  } finally { await s.stop(); }
});

test('unvanlar seviyeye göre', () => {
  const { titleFor } = require('../lib/xp');
  assert.equal(titleFor(1), 'Acemi');
  assert.equal(titleFor(5), 'Çırak');
  assert.equal(titleFor(10), 'Usta');
  assert.equal(titleFor(24), 'Uzman');
  assert.equal(titleFor(25), 'Efsane');
});
