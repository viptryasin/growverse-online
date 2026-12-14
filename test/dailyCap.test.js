'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { openStore } = require('../lib/store');
const { applyDailyCap, dayKey } = require('../lib/economy');
const { startServer, connect, sleep } = require('./helpers/harness');

// Hesabın günlük sayacını ve dünyaya bir gem drop'unu doğrudan veritabanına yazar.
function seed(dataDir, username, earned, worldName, worldData, gemAmount) {
  const st = openStore(path.join(dataDir, 'growverse.db'));
  const acc = st.loadAccounts()[username];
  acc.profile.dailyGems = { day: dayKey(Date.now()), earned };
  const w = st.loadWorlds()[worldName] || worldData;
  w.drops = [{ kind: 'gem', itemId: null, amount: gemAmount, x: w.spawnX * 32 + 12, y: w.spawnY * 32 + 16, createdAt: Date.now(), src: 'break' }];
  w.trees = w.trees || {};
  st.saveSnapshot({ accounts: [acc], worlds: [[worldName, w]] });
  st.close();
}

test('günlük eşik yerden gem alırken uygulanır ve yeniden başlatmada korunur', async () => {
  let s = await startServer();
  const dataDir = s.dataDir;
  try {
    const c = await connect(s.port);
    const reg = await c.register('capkisi');
    const startGems = reg.profile.gems;
    const first = await c.join('CAPW');
    c.close();
    await sleep(1200);
    await s.kill();

    seed(dataDir, 'capkisi', 4990, 'CAPW', first.world, 100);
    s = await startServer({ env: { DATA_DIR: dataDir } });
    const c2 = await connect(s.port);
    await c2.login('capkisi');
    const welcome = await c2.join('CAPW');
    const gemDrop = welcome.drops.find((d) => d.kind === 'gem' && d.amount === 100);
    assert.ok(gemDrop, 'gem drop yüklenmedi');
    c2.send({ type: 'drop_pickup', netDropId: gemDrop.netDropId });
    const grant = await c2.waitFor('drop_grant');
    const expected = applyDailyCap(4990, 100).paid;
    assert.equal(grant.amount, expected);
    assert.equal(grant.capped, true);
    assert.equal(grant.profile.gems, startGems + expected);
    c2.close();
    await sleep(1200);
    await s.kill();

    s = await startServer({ env: { DATA_DIR: dataDir } });
    const c3 = await connect(s.port);
    const again = await c3.login('capkisi');
    assert.equal(again.profile.dailyGems.earned, 5090);
    c3.close();
  } finally {
    await s.stop();
  }
});
