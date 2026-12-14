'use strict';
// Mağaza fiyatlarını WL = 2.000 gem çapasına göre yeniden ayarlar (tek seferlik; çıktısı commit edilir).
// Kaynak: docs/superpowers/specs/2026-12-14-ekonomi-design.md, bölüm 5.5.
const { readCatalog, writeCatalog } = require('./catalog-io');

const cat = readCatalog();
const WL = cat.ECONOMY.WL_PRICE;
const S = cat.SHOP_OFFERS;

const fixed = {
  wl: WL,
  dl: 100 * WL,
  el: 5 * WL,
  sl: 100,
  bl: 300,
  hl: 700,
  wood_gate_shop: 400,
  spray3: 250,
  p_starter: 300,
  p_pepper: 600,
  p_lgrid: 1000,
  p_chand: 1800,
  p_plat: 400,
  ut_block: 6000,
  magplant_block: 8000
};
for (const [id, price] of Object.entries(fixed)) {
  if (!S[id]) throw new Error('Teklif yok: ' + id);
  S[id].price = price;
}
for (const [id, o] of Object.entries(S)) {
  if (id.startsWith('wm_')) o.price = 3000;
  if (id.startsWith('pack_')) o.price = 1500;
}
delete S.wl5;
delete S.gl;

// Kıyafetler: eski fiyata göre dört kademe.
const tier = (old) => (old <= 550 ? 2000 : old <= 900 ? 5000 : old <= 1250 ? 12000 : 30000);
for (const c of Object.values(cat.CLOTHING_META)) c.price = tier(c.price);
for (const o of Object.values(S)) {
  if (o.clothId && cat.CLOTHING_META[o.clothId]) o.price = cat.CLOTHING_META[o.clothId].price;
}

writeCatalog(cat);
console.log('Fiyatlar güncellendi.');
