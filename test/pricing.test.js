'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const CATALOG = require('../catalog.js');
const { startServer, connect } = require('./helpers/harness');

const { SHOP_OFFERS, CLOTHING_META, ECONOMY } = CATALOG;
const TIERS = [2000, 5000, 12000, 30000];

test('WL çapası 2000, her kilit teklifi = adet × kilit değeri (indirim yok)', () => {
  assert.equal(ECONOMY.WL_PRICE, 2000);
  const V = { world_lock: 2000, diamond_lock: 200000 };
  for (const o of Object.values(SHOP_OFFERS)) {
    for (const [id, n] of (o.items || [])) {
      if (V[id]) assert.equal(o.price, V[id] * n, `${o.title} fiyatı`);
    }
  }
  assert.equal(SHOP_OFFERS.wl.price, 2000);
  assert.equal(SHOP_OFFERS.dl.price, 200000);
  assert.equal(SHOP_OFFERS.el.price, 10000);
});

test('wl5 ve gl mağazada yok', () => {
  assert.equal(SHOP_OFFERS.wl5, undefined);
  assert.equal(SHOP_OFFERS.gl, undefined);
});

test('kilit dışı ürünler belgedeki fiyatlarda', () => {
  const expect = { sl: 100, bl: 300, hl: 700, wood_gate_shop: 400, spray3: 250, p_starter: 300, p_pepper: 600, p_lgrid: 1000, p_chand: 1800, p_plat: 400, ut_block: 6000, magplant_block: 8000 };
  for (const [id, price] of Object.entries(expect)) assert.equal(SHOP_OFFERS[id].price, price, id);
  for (const [id, o] of Object.entries(SHOP_OFFERS)) {
    if (id.startsWith('wm_')) assert.equal(o.price, 3000, id);
    if (id.startsWith('pack_')) assert.equal(o.price, 1500, id);
  }
});

test('tüm kıyafet fiyatları 2000/5000/12000/30000 kademelerinden biri', () => {
  for (const [id, c] of Object.entries(CLOTHING_META)) assert.ok(TIERS.includes(c.price), `${id}: ${c.price}`);
  for (const o of Object.values(SHOP_OFFERS)) {
    if (o.clothId) assert.equal(o.price, CLOTHING_META[o.clothId].price, o.clothId);
  }
  // örnek eşleme: 450 → 2000, 750 → 5000, 1200 → 12000, 1500 → 30000
  assert.equal(CLOTHING_META.gt_fairy_wings.price, 2000);
  assert.equal(CLOTHING_META.gt_bubble_wings.price, 5000);
  assert.equal(CLOTHING_META.davinci_wings.price, 12000);
  assert.equal(CLOTHING_META.imperial_velvet_crown.price, 30000);
});

test('yeni hesap 2000 gem ile başlar ve fiyatları sunucudan alır', async () => {
  const s = await startServer();
  try {
    const c = await connect(s.port);
    const ok = await c.register('fiyat1');
    assert.equal(ok.profile.gems, 2000);
    assert.equal(ok.shop.wl, 2000);
    assert.equal(ok.shop.wl5, undefined);
    assert.equal(ok.clothPrices.davinci_wings, 12000);
  } finally { await s.stop(); }
});

test('DL al → 100 WL bozdur → değer korunur (arbitraj yok)', async () => {
  const s = await startServer();
  try {
    const c = await connect(s.port);
    await c.register('testadmin');
    c.send({ type: 'admin_giveall' });
    const given = await c.waitFor('convert_ok');
    // admin_giveall her eşyadan 300 verir; DL yığınına yer açmak için çöpe at.
    c.send({ type: 'trash_item', itemId: 'diamond_lock', amount: 300 });
    await c.waitFor('profile_sync');
    c.send({ type: 'trash_item', itemId: 'world_lock', amount: 300 });
    const synced = await c.waitFor('profile_sync');
    const before = synced.profile.gems;
    c.send({ type: 'shop_buy', offerId: 'dl' });
    const bought = await c.waitFor('shop_buy_ok');
    const paid = before - bought.profile.gems;
    c.send({ type: 'convert_locks' });
    const conv = await c.waitFor('convert_ok', (m) => /bozduruldu/.test(m.message));
    assert.equal(conv.profile.inventory.world_lock, 100);
    assert.equal(paid, 100 * SHOP_OFFERS.wl.price);
  } finally { await s.stop(); }
});
