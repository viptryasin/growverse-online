'use strict';
// Bulut yedeğiyle açılış: geri yükleme hatasında boş başlanmaz, eski Upstash kayıtları taşınır.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');
const { startServer, connect, sleep } = require('./helpers/harness');

function fakeUpstash(handler) {
  const calls = [];
  const srv = http.createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => {
      calls.push({ method: req.method, url: req.url });
      const [status, json] = handler(req.url, body);
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(json));
    });
  });
  return new Promise((resolve) => srv.listen(0, '127.0.0.1', () => resolve({
    url: `http://127.0.0.1:${srv.address().port}`, calls, close: () => new Promise((r) => srv.close(r))
  })));
}

test('yedek okunamazsa sunucu boş başlamaz ve yedeği ezmez', async () => {
  const up = await fakeUpstash(() => [503, { error: 'down' }]);
  try {
    await assert.rejects(startServer({ env: {
      UPSTASH_REDIS_REST_URL: up.url, UPSTASH_REDIS_REST_TOKEN: 'T', GROWVERSE_RESTORE_RETRY_MS: '20'
    } }), /Sunucu çıktı/);
    assert.ok(up.calls.filter((c) => c.url === '/get/growverse_db').length >= 2, 'yeniden denemeli');
    assert.equal(up.calls.filter((c) => c.url.startsWith('/set/')).length, 0);
  } finally {
    await up.close();
  }
});

test('bulutta yeni yedek yoksa eski Upstash hesap ve dünyaları taşınır', async () => {
  const salt = 'abcd1234';
  const hash = crypto.scryptSync('eskiparola', salt, 64).toString('hex');
  const legacyAccounts = JSON.stringify({
    bulutoyuncu: { username: 'BulutOyuncu', usernameLower: 'bulutoyuncu', salt, hashAlgo: 'scrypt', passwordHash: hash,
      uid: 'u_bulut', profile: { gems: 50, inventory: { fist: 1, wrench: 1 } }, createdAt: 1 }
  });
  const up = await fakeUpstash((url) => {
    if (url === '/get/growverse_accounts') return [200, { result: legacyAccounts }];
    if (url === '/get/growverse_worlds') return [200, { result: null }];
    return [200, { result: null }];
  });
  const s = await startServer({ env: { UPSTASH_REDIS_REST_URL: up.url, UPSTASH_REDIS_REST_TOKEN: 'T' } });
  try {
    const c = await connect(s.port);
    const ok = await c.login('BulutOyuncu', 'eskiparola');
    assert.equal(ok.type, 'auth_ok');
    assert.equal(ok.uid, 'u_bulut');
    c.close();
  } finally {
    await s.stop();
    await up.close();
  }
});
