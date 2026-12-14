'use strict';
// catalog.js'i okuyup aynı biçimde geri yazar (Infinity değerleri korunur).
const fs = require('node:fs');
const path = require('node:path');

const CATALOG_PATH = path.join(__dirname, '..', 'catalog.js');

function readCatalog() {
  delete require.cache[require.resolve(CATALOG_PATH)];
  return require(CATALOG_PATH);
}

function writeCatalog(cat) {
  const json = JSON.stringify(cat, (k, v) => (v === Infinity ? '__INFINITY__' : v), 2)
    .replace(/"__INFINITY__"/g, 'Infinity');
  fs.writeFileSync(CATALOG_PATH, 'module.exports = ' + json + ';\n');
}

module.exports = { readCatalog, writeCatalog, CATALOG_PATH };
