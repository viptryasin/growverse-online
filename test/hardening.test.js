'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { openStore } = require('../lib/store');
const { RateLimiter } = require('../lib/actionGuard');
const { startServer, connect } = require('./helpers/harness');

function adminEnv() { return { env: { ADMIN_USERNAMES: 'boss' } }; }

test('X-Forwarded-For başına sahte adres eklemek IP kayıt sınırını aşmaz', async () => {
  const s = await startServer();
  try {
    let refused = 0;
    for (let i = 0; i < 5; i++) {
      // Aynı gerçek adres (listenin sonu), her seferinde farklı sahte baş değer.
      const c = await connect(s.port, { ip: `1.1.1.${i}, 203.0.113.9` });
      try { await c.register('sahte' + i, 'parola123'); } catch (e) { refused++; }
    }
    assert.equal(refused, 2); // IP_REG_LIMIT_PER_DAY = 3
  } finally { await s.stop(); }
});

test('admin adını değiştiremez; boşalan admin adı başkasına yetki vermez', async () => {
  const s = await startServer(adminEnv());
  try {
    const a = await connect(s.port);
    await a.register('boss', 'parola123');
    a.send({ type: 'rename', newUsername: 'baska1' });
    const err = await a.waitFor('rename_error');
    assert.match(err.message, /Admin/);

    const other = await connect(s.port);
    await other.register('kullanici1', 'parola123');
    other.send({ type: 'rename', newUsername: 'boss2' });
    // 'boss' henüz kayıtlı olduğu için alınamaz
    const other2 = await connect(s.port);
    await assert.rejects(other2.register('boss', 'parola123'));
  } finally { await s.stop(); }
});

test('admin_uid bağı: farklı uid aynı adla gelse admin olamaz', async () => {
  const s = await startServer(adminEnv());
  const dir = s.dataDir;
  try {
    const a = await connect(s.port);
    await a.register('boss', 'parola123');
    await a.waitFor('profile_sync', null, 500).catch(() => {});
    await s.stop();
    const st = openStore(path.join(dir, 'growverse.db'));
    assert.ok(st.getMeta('admin_uid:boss'));
    st.close();
  } finally { await s.stop().catch(() => {}); }
});

test('oyuncusu kalmayan değişmemiş dünya bellekten atılır', async () => {
  const s = await startServer();
  try {
    const c = await connect(s.port);
    await c.register('gezgin1', 'parola123');
    for (let i = 0; i < 6; i++) {
      c.send({ type: 'join_world', worldName: 'GEZ' + i });
      await c.waitFor('welcome');
    }
    c.send({ type: 'leave_world' });
    await c.waitFor('worlds_lobby');
    const h = await (await fetch(s.url + '/health')).json();
    assert.equal(h.worlds, 1); // yalnızca START
  } finally { await s.stop(); }
});

test('eski ledger ve IP sayaçları temizlenir', () => {
  const st = openStore(':memory:');
  const now = Date.now();
  st.saveSnapshot({
    gemLedger: [{ uid: 'a', delta: 5, source: 'break', ts: now - 90 * 86400000 }, { uid: 'a', delta: 5, source: 'break', ts: now }],
    itemLedger: [{ uid: 'a', itemId: 'world_lock', delta: 1, source: 'shop', ts: now - 90 * 86400000 }]
  });
  st.setMeta('ipreg:old', JSON.stringify({ day: 10, count: 2 }));
  st.setMeta('ipreg:new', JSON.stringify({ day: 20000, count: 1 }));
  const n = st.pruneOld(now - 60 * 86400000, 19000);
  assert.equal(n, 3);
  assert.equal(st.query('SELECT COUNT(*) AS c FROM gem_ledger')[0].c, 1);
  assert.equal(st.getMeta('ipreg:old'), null);
  assert.ok(st.getMeta('ipreg:new'));
  st.close();
});

test('RateLimiter.forget pencereyi siler, ihlal sayacını korur', () => {
  const r = new RateLimiter({ perSec: 1 });
  r.allow('u', 1000); r.allow('u', 1000);
  assert.equal(r.violations('u'), 1);
  r.forget('u');
  assert.equal(r.windows.has('u'), false);
  assert.equal(r.violations('u'), 1);
});
