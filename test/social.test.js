'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, connect } = require('./helpers/harness');

test('özel mesaj hedefe ulaşır, who sayıyı döner', async () => {
  const s = await startServer();
  try {
    const a = await connect(s.port);
    const b = await connect(s.port);
    await a.register('sosyalA');
    await b.register('sosyalB');
    a.send({ type: 'whisper', to: 'SOSYALB', text: 'selam' });
    const got = await b.waitFor('whisper');
    assert.equal(got.from, 'sosyalA');
    assert.equal(got.text, 'selam');
    await new Promise((r) => setTimeout(r, 900));
    a.send({ type: 'whisper', to: 'yokboyle', text: 'x' });
    const fail = await a.waitFor('whisper_fail');
    assert.ok(fail.message);
    a.send({ type: 'who' });
    const who = await a.waitFor('who');
    assert.equal(who.online, 2);
    a.close(); b.close();
  } finally {
    await s.stop();
  }
});
