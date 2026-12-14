'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { makeBackup } = require('../lib/backup');

const tmpPath = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gv-bk-')), 'g.db');
const ok = (body) => ({ ok: true, status: 200, json: async () => body });

test('push dosyayı gzip+base64 olarak set ile gönderir', async () => {
  const dbPath = tmpPath();
  fs.writeFileSync(dbPath, Buffer.from('veritabani-icerigi'));
  const calls = [];
  const b = makeBackup({ url: 'https://x.upstash.io', token: 'T', dbPath, fetchImpl: async (u, o) => { calls.push([u, o]); return ok({ result: 'OK' }); } });
  assert.equal(await b.push(), true);
  assert.equal(calls[0][0], 'https://x.upstash.io/set/growverse_db');
  assert.equal(calls[0][1].method, 'POST');
  assert.equal(calls[0][1].headers.Authorization, 'Bearer T');
  assert.equal(zlib.gunzipSync(Buffer.from(calls[0][1].body, 'base64')).toString(), 'veritabani-icerigi');
});

test('fetch hata verirse push false döner, throw etmez', async () => {
  const dbPath = tmpPath();
  fs.writeFileSync(dbPath, 'x');
  const b = makeBackup({ url: 'u', token: 't', dbPath, fetchImpl: async () => { throw new Error('ağ yok'); } });
  assert.equal(await b.push(), false);
});

test('yanıt gecikirse timeout ile false döner', async () => {
  const dbPath = tmpPath();
  fs.writeFileSync(dbPath, 'x');
  const b = makeBackup({
    url: 'u', token: 't', dbPath, timeoutMs: 50,
    fetchImpl: (u, o) => new Promise((resolve, reject) => {
      const t = setTimeout(() => resolve(ok({})), 9000);
      o.signal.addEventListener('abort', () => { clearTimeout(t); reject(new Error('aborted')); });
    })
  });
  const started = Date.now();
  assert.equal(await b.push(), false);
  assert.ok(Date.now() - started < 2000);
});

test('5 MB üstü yedek gönderilmez', async () => {
  const dbPath = tmpPath();
  fs.writeFileSync(dbPath, require('node:crypto').randomBytes(6 * 1024 * 1024)); // sıkıştırılamaz
  let called = false;
  const b = makeBackup({ url: 'u', token: 't', dbPath, fetchImpl: async () => { called = true; return ok({}); } });
  assert.equal(await b.push(), false);
  assert.equal(called, false);
});

test('restoreIfMissing dosya yoksa yazar, varsa dokunmaz', async () => {
  const dbPath = tmpPath();
  const payload = zlib.gzipSync(Buffer.from('yedek')).toString('base64');
  const b = makeBackup({ url: 'https://x', token: 't', dbPath, fetchImpl: async (u) => { assert.equal(u, 'https://x/get/growverse_db'); return ok({ result: payload }); } });
  assert.equal(await b.restoreIfMissing(), 'restored');
  assert.equal(fs.readFileSync(dbPath, 'utf8'), 'yedek');
  fs.writeFileSync(dbPath, 'yerel');
  assert.equal(await b.restoreIfMissing(), 'local');
  assert.equal(fs.readFileSync(dbPath, 'utf8'), 'yerel');
});

test('restoreIfMissing yedek yoksa absent döner', async () => {
  const dbPath = tmpPath();
  const b = makeBackup({ url: 'u', token: 't', dbPath, fetchImpl: async () => ok({ result: null }) });
  assert.equal(await b.restoreIfMissing(), 'absent');
  assert.equal(fs.existsSync(dbPath), false);
});

test('restoreIfMissing HTTP hatasında reddeder (boş başlamak yedeği ezerdi)', async () => {
  const dbPath = tmpPath();
  const b = makeBackup({ url: 'u', token: 't', dbPath, fetchImpl: async () => ({ ok: false, status: 503, json: async () => ({}) }) });
  await assert.rejects(b.restoreIfMissing(), /503/);
  assert.equal(fs.existsSync(dbPath), false);
});

test('restoreIfMissing ağ hatasında reddeder', async () => {
  const dbPath = tmpPath();
  const b = makeBackup({ url: 'u', token: 't', dbPath, fetchImpl: async () => { throw new Error('ağ yok'); } });
  await assert.rejects(b.restoreIfMissing(), /ağ yok/);
  assert.equal(fs.existsSync(dbPath), false);
});

test('fetchLegacy eski hesap ve dünya anahtarlarını okur', async () => {
  const dbPath = tmpPath();
  const seen = [];
  const b = makeBackup({ url: 'https://x', token: 't', dbPath, fetchImpl: async (u) => {
    seen.push(u);
    if (u.endsWith('/growverse_accounts')) return ok({ result: '{"a":1}' });
    return ok({ result: null });
  } });
  assert.deepEqual(await b.fetchLegacy(), { accounts: '{"a":1}', worlds: null });
  assert.deepEqual(seen, ['https://x/get/growverse_accounts', 'https://x/get/growverse_worlds']);
});
