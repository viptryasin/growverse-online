'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openStore } = require('../lib/store');

function tmpDb() {
  return path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gv-store-')), 'test.db');
}
const acc = (uid, name, gems = 10) => ({ uid, username: name, usernameLower: name.toLowerCase(), createdAt: 1, profile: { gems } });

test('saveSnapshot sonrası load aynı veriyi döner', () => {
  const dbPath = tmpDb();
  const s = openStore(dbPath);
  const world = { name: 'ABC', fg: [[1, 2]], drops: [{ kind: 'gem', amount: 5, x: 1, y: 2 }] };
  s.saveSnapshot({ accounts: [acc('u1', 'Ali', 42)], worlds: [['ABC', world]], gemLedger: [], itemLedger: [] });
  s.close();
  const s2 = openStore(dbPath);
  assert.deepEqual(s2.loadAccounts(), { ali: acc('u1', 'Ali', 42) });
  assert.deepEqual(s2.loadWorlds(), { ABC: world });
  s2.close();
});

test('saveSnapshot içinde hata olursa hiçbir satır yazılmaz', () => {
  const s = openStore(tmpDb());
  s.saveSnapshot({ accounts: [acc('u1', 'Ali', 1)], worlds: [], gemLedger: [], itemLedger: [] });
  assert.throws(() => s.saveSnapshot({
    accounts: [acc('u1', 'Ali', 999), acc('u2', 'ali')], // u2 aynı username_lower → UNIQUE hatası
    worlds: [['W', { a: 1 }]],
    gemLedger: [{ uid: 'u1', delta: 5, source: 'break', ref: null, ts: 1 }],
    itemLedger: []
  }));
  assert.equal(s.loadAccounts().ali.profile.gems, 1);
  assert.deepEqual(s.loadWorlds(), {});
  assert.equal(s.query('SELECT COUNT(*) AS n FROM gem_ledger')[0].n, 0);
  s.close();
});

test('ledger satırları yazılır ve query ile okunur', () => {
  const s = openStore(tmpDb());
  s.saveSnapshot({
    accounts: [],
    worlds: [],
    gemLedger: [
      { uid: 'u1', delta: 5, source: 'break', ref: 'W', ts: 1 },
      { uid: 'u1', delta: 7, source: 'break', ref: 'W', ts: 2 },
      { uid: 'u1', delta: -3, source: 'shop', ref: 'wl', ts: 3 }
    ],
    itemLedger: [{ uid: 'u1', itemId: 'world_lock', delta: 1, source: 'shop', ref: 'wl', ts: 3 }]
  });
  assert.equal(s.query("SELECT SUM(delta) AS t FROM gem_ledger WHERE source = ?", 'break')[0].t, 12);
  assert.equal(s.query('SELECT item_id FROM item_ledger')[0].item_id, 'world_lock');
  s.close();
});

test('meta get/set', () => {
  const s = openStore(tmpDb());
  assert.equal(s.getMeta('economy_version'), null);
  s.setMeta('economy_version', '1');
  assert.equal(s.getMeta('economy_version'), '1');
  s.close();
});
