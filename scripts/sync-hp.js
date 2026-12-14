'use strict';
// İstemcideki (public/js/*.js) blok "hp" ve el eşyası "breakDmg" değerlerini catalog.js'e yazar.
// Sunucu kırma denetimi bu değerleri kullanır. İstemcide değer değişirse bu betik yeniden çalıştırılır.
const fs = require('node:fs');
const path = require('node:path');
const { readCatalog, writeCatalog } = require('./catalog-io');

const jsDir = path.join(__dirname, '..', 'public', 'js');
const src = fs.readdirSync(jsDir).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(jsDir, f), 'utf8')).join('\n');
const hp = {};
for (const m of src.matchAll(/id: '([a-z0-9_]+)'[^\n]*?\bhp: (\d+)/g)) hp[m[1]] = Number(m[2]);
const breakDmg = {};
for (const m of src.matchAll(/id: '([a-z0-9_]+)'[^\n]*?\bbreakDmg: (\d+)/g)) breakDmg[m[1]] = Number(m[2]);

const cat = readCatalog();
let items = 0;
for (const [id, meta] of Object.entries(cat.ITEMS_META)) {
  if (hp[id] !== undefined) { meta.hp = hp[id]; items++; }
}
for (const meta of Object.values(cat.TILE_TO_ITEM)) {
  if (meta && hp[meta.id] !== undefined) meta.hp = hp[meta.id];
}
let clothes = 0;
for (const [id, meta] of Object.entries(cat.CLOTHING_META)) {
  if (breakDmg[id] !== undefined) { meta.breakDmg = breakDmg[id]; clothes++; }
}
writeCatalog(cat);
console.log(`hp yazıldı: ${items} eşya, breakDmg yazıldı: ${clothes} kıyafet`);
