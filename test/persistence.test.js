'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { startServer, connect, sleep } = require('./helpers/harness');

test('SIGKILL sonrası yerden alınan eşya ne kaybolur ne çoğalır', async () => {
  let s = await startServer();
  const dataDir = s.dataDir;
  try {
    const a = await connect(s.port);
    await a.register('testadmin');
    a.send({ type: 'admin_giveall' });
    await a.waitFor('convert_ok');
    await a.join('PERSIST');
    const b = await connect(s.port);
    const bOk = await b.register('alici1');
    const startDirt = bOk.profile.inventory.dirt || 0;
    await b.join('PERSIST');

    a.send({ type: 'drop_spawn', itemId: 'dirt', amount: 5 });
    const spawned = await b.waitFor('drop_spawned', (m) => m.drop.itemId === 'dirt');
    b.send({ type: 'drop_pickup', netDropId: spawned.drop.netDropId });
    const grant = await b.waitFor('drop_grant');
    assert.equal(grant.amount, 5);

    await sleep(1200);
    a.close(); b.close();
    await s.kill();

    s = await startServer({ env: { DATA_DIR: dataDir } });
    const b2 = await connect(s.port);
    const again = await b2.login('alici1');
    assert.equal(again.profile.inventory.dirt, startDirt + 5);
    const w = await b2.join('PERSIST');
    assert.equal(w.drops.filter((d) => d.itemId === 'dirt' && d.amount === 5).length, 0);
    const a2 = await connect(s.port);
    const adminAgain = await a2.login('testadmin');
    assert.equal(adminAgain.profile.inventory.dirt, 295);
    a2.close(); b2.close();
  } finally {
    await s.stop();
  }
});

test('accounts.json ve worlds.json varsa ilk açılışta taşınır', async () => {
  const dataDir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'gv-mig-'));
  const salt = 'abcd1234';
  const hash = crypto.scryptSync('eskiparola', salt, 64).toString('hex');
  fs.writeFileSync(path.join(dataDir, 'accounts.json'), JSON.stringify({
    eskioyuncu: {
      username: 'EskiOyuncu', usernameLower: 'eskioyuncu', salt, hashAlgo: 'scrypt', passwordHash: hash,
      uid: 'u_eski', profile: { gems: 777, inventory: { fist: 1, wrench: 1 } }, createdAt: 1
    }
  }));
  const s = await startServer({ env: { DATA_DIR: dataDir } });
  try {
    const c = await connect(s.port);
    const ok = await c.login('EskiOyuncu', 'eskiparola');
    assert.equal(ok.uid, 'u_eski');
    c.close();
    assert.ok(fs.existsSync(path.join(dataDir, 'accounts.json.migrated')));
    assert.ok(!fs.existsSync(path.join(dataDir, 'accounts.json')));
    assert.ok(fs.existsSync(path.join(dataDir, 'growverse.db')));
  } finally {
    await s.stop();
  }
});

test('flush hatası kirli işaretleri korur', async () => {
  let s = await startServer({ env: { GROWVERSE_TEST_FAIL_FLUSH_ONCE: '1' } });
  const dataDir = s.dataDir;
  try {
    const c = await connect(s.port);
    await c.register('flushkisi');
    c.close();
    await sleep(2600);
    assert.match(s.output(), /test: flush hatası/);
    await s.kill();
    s = await startServer({ env: { DATA_DIR: dataDir } });
    const c2 = await connect(s.port);
    const ok = await c2.login('flushkisi');
    assert.equal(ok.type, 'auth_ok');
    c2.close();
  } finally {
    await s.stop();
  }
});

test('el değmemiş dünyada bırakılan eşya kaydedildikten sonra alınırsa yeniden başlatmada çoğalmaz', async () => {
  let s = await startServer();
  const dataDir = s.dataDir;
  try {
    const a = await connect(s.port);
    await a.register('testadmin');
    await a.join('FRESHX');
    a.send({ type: 'drop_spawn', itemId: 'dirt', amount: 5 });
    const sp = await a.waitFor('drop_spawned');
    await sleep(1500); // bırakılan eşyalı dünya kaydedilir
    const b = await connect(s.port);
    await b.register('toplayici');
    await b.join('FRESHX');
    b.send({ type: 'move', x: sp.drop.x - 12, y: sp.drop.y - 16 });
    await sleep(100);
    b.send({ type: 'drop_pickup', netDropId: sp.drop.netDropId });
    const g = await b.waitFor('drop_grant');
    assert.equal(g.amount, 5);
    await sleep(1500);
    a.close(); b.close();
    await s.kill();
    s = await startServer({ env: { DATA_DIR: dataDir } });
    const c = await connect(s.port);
    await c.login('toplayici');
    const w = await c.join('FRESHX');
    assert.equal((w.drops || []).filter((d) => d.itemId === 'dirt').length, 0);
    c.close();
  } finally {
    await s.stop();
  }
});
