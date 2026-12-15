'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const CATALOG = require('../catalog.js');
const { openStore } = require('../lib/store');
const { startServer, connect, sleep, punchAndBreak } = require('./helpers/harness');

const WM = CATALOG.ITEMS_META.wm_fireflies; // tile 58, hp 5
const DAY = 86400000;

function findAirNearSpawn(world) {
  for (let dx = 1; dx <= 3; dx++) {
    for (const sgn of [1, -1]) {
      const tx = world.spawnX + sgn * dx;
      const ty = world.spawnY;
      if (world.fg[ty][tx] === 0) return { tx, ty };
    }
  }
  throw new Error('Doğma noktası yanında boş kare yok');
}

function editDb(dataDir, fn) {
  const st = openStore(path.join(dataDir, 'growverse.db'));
  const accounts = st.loadAccounts();
  const worlds = st.loadWorlds();
  const out = fn(accounts, worlds) || {};
  st.saveSnapshot({ accounts: out.accounts || [], worlds: out.worlds || [] });
  st.close();
}

test('yeni hesap eşya atamaz', async () => {
  const s = await startServer();
  try {
    const c = await connect(s.port);
    await c.register('yeni1');
    await c.join('TL1');
    c.send({ type: 'drop_spawn', itemId: 'dirt', amount: 1 });
    const err = await c.waitFor('shop_error');
    assert.match(err.message, /Ticaret hakkın/);
    await sleep(200);
    assert.equal(c.inbox.some((m) => m.type === 'drop_spawned'), false);
  } finally { await s.stop(); }
});

test('yeni hesap sandığa koyamaz', async () => {
  const s = await startServer();
  try {
    const c = await connect(s.port);
    await c.register('yeni2');
    const w = await c.join('TL2');
    c.send({ type: 'chest_deposit', tx: w.world.spawnX + 1, ty: w.world.spawnY, itemId: 'dirt', amount: 1 });
    const err = await c.waitFor('shop_error');
    assert.match(err.message, /Ticaret hakkın/);
  } finally { await s.stop(); }
});

test('kilitli hesabın koyduğu mağaza eşyası, başkası kırınca sahibine döner', async () => {
  const GATE = CATALOG.ITEMS_META.wood_gate; // mağazadan alınan blok (400 gem)
  const s = await startServer();
  try {
    const a = await connect(s.port);
    await a.register('yerlestiren');
    const wa = await a.join('TL3');
    a.send({ type: 'shop_buy', offerId: 'wood_gate_shop' });
    await a.waitFor('shop_buy_ok');
    const spot = findAirNearSpawn(wa.world);
    a.send({ type: 'tile_update', layer: 'fg', tx: spot.tx, ty: spot.ty, tileId: GATE.tile });

    const b = await connect(s.port);
    const bOk = await b.register('kirici2');
    assert.equal(bOk.profile.inventory.wood_gate || 0, 0);
    const wb = await b.join('TL3');
    assert.equal(wb.world.fg[spot.ty][spot.tx], GATE.tile);
    await punchAndBreak(b, spot.tx, spot.ty, GATE.hp);
    const sync = await a.waitFor('profile_sync', (m) => (m.profile.inventory.wood_gate || 0) === 1);
    assert.equal(sync.profile.inventory.wood_gate, 1);
    await sleep(300);
    const drops = b.inbox.filter((m) => m.type === 'drop_spawned' && m.drop.itemId === 'wood_gate');
    assert.equal(drops.length, 0, 'kırana drop düşmemeli');
    const bSyncs = b.inbox.filter((m) => m.profile && m.profile.inventory);
    assert.equal(bSyncs.some((m) => (m.profile.inventory.wood_gate || 0) > 0), false);
  } finally { await s.stop(); }
});

test('sahibin yığını doluysa kırma reddedilir', async () => {
  let s = await startServer();
  const dataDir = s.dataDir;
  try {
    const a = await connect(s.port);
    const aOk = await a.register('dolu1');
    const wa = await a.join('TL4');
    const b = await connect(s.port);
    await b.register('kirici3');
    a.close(); b.close();
    await sleep(1200);
    await s.kill();

    const spot = findAirNearSpawn(wa.world);
    editDb(dataDir, (accounts, worlds) => {
      const acc = accounts.dolu1;
      acc.profile.inventory.wm_fireflies = 300;
      const w = worlds.TL4 || wa.world;
      w.fg[spot.ty][spot.tx] = WM.tile;
      w.placedBy = { [`${spot.tx},${spot.ty}`]: aOk.uid };
      return { accounts: [acc], worlds: [['TL4', w]] };
    });

    s = await startServer({ env: { DATA_DIR: dataDir } });
    const b2 = await connect(s.port);
    await b2.login('kirici3');
    await b2.join('TL4');
    await punchAndBreak(b2, spot.tx, spot.ty, WM.hp);
    const rb = await b2.waitFor('tile_updated', (m) => m.tx === spot.tx && m.ty === spot.ty);
    assert.equal(rb.tileId, WM.tile);
  } finally { await s.stop(); }
});

test('3 gün ve yeterli aktiflikten sonra eşya atmak serbest', async () => {
  let s = await startServer();
  const dataDir = s.dataDir;
  try {
    const c = await connect(s.port);
    await c.register('eskikisi');
    c.close();
    await sleep(1200);
    await s.kill();
    editDb(dataDir, (accounts) => {
      const acc = accounts.eskikisi;
      acc.activity = { lastAt: 0, activeSec: 36000 };
      return { accounts: [acc] };
    });
    s = await startServer({ env: { DATA_DIR: dataDir, GROWVERSE_TEST_CLOCK_OFFSET_MS: String(4 * DAY) } });
    const c2 = await connect(s.port);
    const ok = await c2.login('eskikisi');
    assert.equal(ok.profile.trade.unlocked, true);
    await c2.join('TL5');
    c2.send({ type: 'drop_spawn', itemId: 'dirt', amount: 1 });
    await c2.waitFor('drop_spawned');
  } finally { await s.stop(); }
});

test('aynı IP 4. kayıtta reddedilir', async () => {
  const s = await startServer();
  try {
    for (let i = 0; i < 3; i++) {
      const c = await connect(s.port, { ip: '9.9.9.9' });
      await c.register('ipkisi' + i);
      c.close();
    }
    const c4 = await connect(s.port, { ip: '9.9.9.9' });
    await assert.rejects(c4.register('ipkisi3'), /çok fazla hesap/);
  } finally { await s.stop(); }
});

test('başarısız kayıt denemeleri IP hakkını tüketmez', async () => {
  const s = await startServer();
  try {
    const a = await connect(s.port, { ip: '8.8.8.1' });
    await a.register('alinmisad');
    a.close();
    const c = await connect(s.port, { ip: '8.8.8.8' });
    for (let i = 0; i < 3; i++) await assert.rejects(c.register('alinmisad'), /alınmış/);
    await assert.rejects(c.register('x'), /3-16/);
    const ok = await c.register('yenikisi');
    assert.equal(ok.type, 'auth_ok');
    c.close();
  } finally { await s.stop(); }
});

test('hareket aktif oyun süresi olarak sayılır', async () => {
  const s = await startServer();
  try {
    const c = await connect(s.port);
    await c.register('hareketli');
    const w = await c.join('TL6');
    const x0 = w.world.spawnX * 32;
    const y0 = w.world.spawnY * 32;
    for (let i = 1; i <= 6; i++) {
      c.send({ type: 'move', x: x0 + i * 60, y: y0 });
      await sleep(400);
    }
    c.send({ type: 'drop_spawn', itemId: 'dirt', amount: 1 });
    const err = await c.waitFor('shop_error');
    assert.match(err.message, /Ticaret hakkın/);
    const sync = await c.waitFor('profile_sync');
    assert.ok(sync.profile.trade.activeLeftSec <= 36000 - 1, 'aktif süre artmadı');
  } finally { await s.stop(); }
});

test('1 piksellik titreme aktif oyun süresi sayılmaz', async () => {
  const s = await startServer();
  try {
    const c = await connect(s.port);
    await c.register('titrek');
    const w = await c.join('TL7');
    const x0 = w.world.spawnX * 32;
    const y0 = w.world.spawnY * 32;
    for (let i = 1; i <= 6; i++) {
      c.send({ type: 'move', x: x0 + (i % 2), y: y0 });
      await sleep(400);
    }
    c.send({ type: 'drop_spawn', itemId: 'dirt', amount: 1 });
    await c.waitFor('shop_error');
    const sync = await c.waitFor('profile_sync');
    assert.ok(sync.profile.trade.activeLeftSec >= 36000, 'titreme aktif süre kazandırmamalı');
  } finally { await s.stop(); }
});
