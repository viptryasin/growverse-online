'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, connect } = require('./helpers/harness');

const api = (s, p, token) => fetch(s.url + p, { headers: token ? { Authorization: 'Bearer ' + token } : {} });

test('panel API: token yoksa 401, admin değilse 403', async () => {
  const s = await startServer();
  try {
    assert.equal((await api(s, '/admin/api/supply')).status, 401);
    const c = await connect(s.port);
    const ok = await c.register('siradan');
    assert.equal((await api(s, '/admin/api/supply', ok.sessionToken)).status, 403);
    assert.equal((await api(s, '/admin/api/supply', 'yanlis-token')).status, 401);
  } finally { await s.stop(); }
});

test('panel sayfası /admin adresinden sunulur', async () => {
  const s = await startServer();
  try {
    const res = await fetch(s.url + '/admin');
    assert.equal(res.status, 200);
    assert.match(await res.text(), /Yönetim Paneli/);
  } finally { await s.stop(); }
});

test('mağaza alımı akışlarda ve arzda görünür', async () => {
  const s = await startServer();
  try {
    const admin = await connect(s.port);
    const aOk = await admin.register('testadmin');
    const token = aOk.sessionToken;

    const before = await (await api(s, '/admin/api/supply', token)).json();

    const c = await connect(s.port);
    await c.register('alici9');
    c.send({ type: 'shop_buy', offerId: 'wl' });
    await c.waitFor('shop_buy_ok');
    await new Promise((r) => setTimeout(r, 1200)); // ledger diske yazılsın

    const flows = await (await api(s, '/admin/api/flows?days=7', token)).json();
    const shop = flows.filter((f) => f.source === 'shop');
    assert.equal(shop.reduce((t, f) => t + f.sumOut, 0), 2000);
    const start = flows.filter((f) => f.source === 'start_bonus');
    assert.equal(start.reduce((t, f) => t + f.sumIn, 0), 4000); // iki hesap × 2000

    const after = await (await api(s, '/admin/api/supply', token)).json();
    assert.equal(after.wlEquivalent - before.wlEquivalent, 1);
    assert.equal(after.gems - before.gems, 0); // yeni hesap +2000, WL alımı -2000

    const shopStats = await (await api(s, '/admin/api/shop?days=7', token)).json();
    assert.deepEqual(shopStats.find((r) => r.ref === 'wl'), { ref: 'wl', count: 1, gems: 2000 });

    const trade = await (await api(s, '/admin/api/trade', token)).json();
    assert.equal(trade.locked + trade.unlocked, 2);

    const suspects = await (await api(s, '/admin/api/suspects', token)).json();
    assert.ok(Array.isArray(suspects));
  } finally { await s.stop(); }
});

test('aynı IP’den 3 hesap şüpheliler listesinde görünür', async () => {
  const s = await startServer();
  try {
    const admin = await connect(s.port);
    const token = (await admin.register('testadmin')).sessionToken;
    for (let i = 0; i < 3; i++) {
      const c = await connect(s.port, { ip: '7.7.7.7' });
      await c.register('coklu' + i);
    }
    const suspects = await (await api(s, '/admin/api/suspects', token)).json();
    const ipRows = suspects.filter((r) => r.reason === 'same_ip');
    assert.equal(ipRows.length, 3);
    assert.equal(ipRows[0].value, 3);
  } finally { await s.stop(); }
});
