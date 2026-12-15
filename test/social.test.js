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

test('arkadaş ekle, listele, sil', async () => {
  const s = await startServer();
  try {
    const a = await connect(s.port);
    const b = await connect(s.port);
    await a.register('arkA');
    await b.register('arkB');
    a.send({ type: 'friend', action: 'add', name: 'arkb' });
    const r = await a.waitFor('friend_result');
    assert.equal(r.ok, true);
    a.send({ type: 'friend', action: 'list' });
    const l = await a.waitFor('friend_list');
    assert.deepEqual(l.friends, [{ name: 'arkB', online: true }]);
    a.send({ type: 'friend', action: 'remove', name: 'ARKB' });
    assert.equal((await a.waitFor('friend_result')).ok, true);
    a.send({ type: 'friend', action: 'add', name: 'arkA' });
    assert.equal((await a.waitFor('friend_result')).ok, false);
    a.close(); b.close();
  } finally {
    await s.stop();
  }
});

test('/top sıralama satırları döner', async () => {
  const s = await startServer();
  try {
    const a = await connect(s.port);
    await a.register('topcu' + Math.floor(Math.random() * 1e6));
    a.send({ type: 'top' });
    const m = await a.waitFor('top');
    assert.ok(Array.isArray(m.rows));
    a.close();
  } finally { await s.stop(); }
});

test('arkadaş çevrimiçi olunca bildirim gelir', async () => {
  const s = await startServer();
  try {
    const a = await connect(s.port);
    await a.register('bildA');
    const b = await connect(s.port);
    await b.register('bildB');
    b.send({ type: 'friend', action: 'add', name: 'bildA' });
    assert.equal((await b.waitFor('friend_result')).ok, true);
    a.close();
    await new Promise((r) => setTimeout(r, 300));
    const a2 = await connect(s.port);
    await a2.login('bildA');
    const m = await b.waitFor('friend_online');
    assert.equal(m.name, 'bildA');
    a2.close(); b.close();
  } finally {
    await s.stop();
  }
});
