'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const CATALOG = require('../catalog.js');
const { startServer, connect, sleep, findBreakableNearSpawn, punchAndBreak } = require('./helpers/harness');

async function setup(s, world) {
  const a = await connect(s.port);
  await a.register('kirici' + Math.floor(Math.random() * 1e6));
  const welcome = await a.join(world);
  const obs = await connect(s.port);
  await obs.register('izleyici' + Math.floor(Math.random() * 1e6));
  await obs.join(world);
  const target = findBreakableNearSpawn(welcome.world, CATALOG);
  return { a, obs, target };
}

const isTile = (t, id) => (m) => m.tx === t.tx && m.ty === t.ty && m.tileId === id;

test('vuruş olmadan gelen kırma reddedilir', async () => {
  const s = await startServer();
  try {
    const { a, target } = await setup(s, 'KIR1');
    a.send({ type: 'tile_update', layer: 'fg', tx: target.tx, ty: target.ty, tileId: 0 });
    const rb = await a.waitFor('tile_updated', (m) => m.tx === target.tx && m.ty === target.ty);
    assert.equal(rb.tileId, target.tileId);
  } finally { await s.stop(); }
});

test('yeterli vuruştan sonra kırma kabul edilir', async () => {
  const s = await startServer();
  try {
    const { a, obs, target } = await setup(s, 'KIR2');
    assert.ok(Number.isInteger(target.meta.hp) && target.meta.hp > 0, 'katalogda hp yok');
    await punchAndBreak(a, target.tx, target.ty, target.meta.hp);
    await obs.waitFor('tile_updated', isTile(target, 0));
  } finally { await s.stop(); }
});

test('aynı hesap iki bağlantıdan vuruşları toplayamaz', async () => {
  const s = await startServer();
  try {
    const a = await connect(s.port);
    await a.register('ikiz1');
    const welcome = await a.join('KIR3');
    const target = findBreakableNearSpawn(welcome.world, CATALOG);
    const b = await connect(s.port);
    // Sunucu aynı anda ikinci oturuma zaten izin vermeyebilir; izin verirse de vuruşlar uid başına sayılmalı.
    b.send({ type: 'login', username: 'ikiz1', password: 'test1234' });
    const res = await b.waitFor(['auth_ok', 'auth_error']);
    if (res.type === 'auth_ok') {
      b.send({ type: 'join_world', worldName: 'KIR3' });
      await b.waitFor(['welcome', 'session_kicked']);
    }
    // Her bağlantı kendi başına 200 ms arayla vuruyor, ama birlikte 100 ms'de bir vuruş geliyor.
    const hp = target.meta.hp;
    for (let i = 0; i < hp; i++) {
      (i % 2 === 0 ? a : b).send({ type: 'tile_hit', layer: 'fg', tx: target.tx, ty: target.ty });
      await sleep(100);
    }
    a.send({ type: 'tile_update', layer: 'fg', tx: target.tx, ty: target.ty, tileId: 0 });
    const rb = await a.waitFor('tile_updated', (m) => m.tx === target.tx && m.ty === target.ty);
    assert.equal(rb.tileId, target.tileId);
  } finally { await s.stop(); }
});

test('vuruşsuz ağaç kırma reddedilince ağaç istemciye geri gönderilir', async () => {
  const s = await startServer();
  try {
    const { a, target } = await setup(s, 'KIR4');
    a.send({ type: 'tree_update', action: 'break', tx: target.tx, ty: target.ty });
    const m = await a.waitFor('tree_updated', (x) => x.tx === target.tx && x.ty === target.ty);
    assert.equal(m.tree, null);
  } finally { await s.stop(); }
});
