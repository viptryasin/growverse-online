'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { openStore } = require('../lib/store');
const { startServer, connect, sleep } = require('./helpers/harness');

function editDb(dataDir, fn) {
  const st = openStore(path.join(dataDir, 'growverse.db'));
  const out = fn(st.loadAccounts(), st.loadWorlds(), st) || {};
  st.saveSnapshot({ accounts: out.accounts || [], worlds: out.worlds || [] });
  st.close();
}

test('sıfırlama bir kez çalışır, dünyaları ve yerleşik kilitleri korur', async () => {
  let s = await startServer();
  const dataDir = s.dataDir;
  try {
    const c = await connect(s.port);
    const reg = await c.register('zengin1');
    const welcome = await c.join('RESETW');
    c.close();
    await sleep(1200);
    await s.kill();

    editDb(dataDir, (accounts, worlds, st) => {
      const acc = accounts.zengin1;
      acc.profile.gems = 50000;
      acc.profile.inventory.world_lock = 5;
      acc.profile.inventory.wm_sakura = 2;
      acc.profile.inventory.dirt = 10;
      acc.profile.ownedClothes = ['davinci_wings'];
      acc.profile.equipped.back = 'davinci_wings';
      const w = worlds.RESETW || welcome.world;
      w.lockOwnerId = reg.uid;
      w.lockOwner = 'zengin1';
      w.lockType = 'world_lock';
      w.chests = { '1,1': [{ id: 'world_lock', count: 3 }, { id: 'dirt', count: 4 }] };
      w.drops = [{ kind: 'item', itemId: 'diamond_lock', amount: 1, x: 10, y: 10, createdAt: Date.now() }];
      st.setMeta('economy_version', '0');
      return { accounts: [acc], worlds: [['RESETW', w]] };
    });

    s = await startServer({ env: { DATA_DIR: dataDir } });
    const c2 = await connect(s.port);
    const ok = await c2.login('zengin1');
    assert.equal(ok.profile.gems, 2000);
    assert.equal(ok.profile.inventory.world_lock, undefined);
    assert.equal(ok.profile.inventory.wm_sakura, undefined);
    assert.equal(ok.profile.inventory.dirt, 10);
    assert.deepEqual(ok.profile.ownedClothes, []);
    assert.equal(ok.profile.equipped.back, null);
    const w2 = await c2.join('RESETW');
    assert.equal(w2.world.lockOwnerId, reg.uid);
    assert.deepEqual(w2.world.chests['1,1'], [{ id: 'dirt', count: 4 }]);
    assert.equal(w2.drops.some((d) => d.itemId === 'diamond_lock'), false);
    c2.close();
    await sleep(1200);
    await s.kill();

    editDb(dataDir, (accounts) => {
      const acc = accounts.zengin1;
      acc.profile.gems = 3000;
      return { accounts: [acc] };
    });
    s = await startServer({ env: { DATA_DIR: dataDir } });
    const c3 = await connect(s.port);
    const again = await c3.login('zengin1');
    assert.equal(again.profile.gems, 3000);
    c3.close();
  } finally {
    await s.stop();
  }
});
