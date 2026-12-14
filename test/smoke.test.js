'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, connect } = require('./helpers/harness');

test('kayıt olan yeni hesap auth_ok ve profil alır', async () => {
  const s = await startServer();
  try {
    const c = await connect(s.port);
    const ok = await c.register('smoke1');
    assert.equal(ok.type, 'auth_ok');
    assert.equal(typeof ok.profile.gems, 'number');
    c.close();
  } finally {
    await s.stop();
  }
});
