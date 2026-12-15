'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { questsForDay, recordQuestEvent, questView } = require('../lib/quests');
const { startServer, connect } = require('./helpers/harness');

const T0 = Date.UTC(2026, 0, 10, 12);

test('görev ilerler, tamamlanınca bir kez bildirir', () => {
  const p = {};
  const q = questsForDay(require('../lib/economy').dayKey(T0)).find((x) => x.id === 'harvest');
  let finished = [];
  for (let i = 0; i < q.target + 3; i++) finished = finished.concat(recordQuestEvent(p, 'harvest', T0));
  assert.equal(finished.length, 1);
  assert.equal(p.questsCompleted, 1);
  assert.equal(questView(p, T0).find((x) => x.id === 'harvest').done, true);
});

test('ertesi gün görevler sıfırlanır', () => {
  const p = {};
  recordQuestEvent(p, 'break', T0, 5);
  assert.equal(questView(p, T0).find((x) => x.id === 'break').progress, 5);
  assert.equal(questView(p, T0 + 86400000).find((x) => x.id === 'break').progress, 0);
});

test('sunucu /quests yanıtı döner', async () => {
  const s = await startServer();
  try {
    const a = await connect(s.port);
    await a.register('gorevci' + Math.floor(Math.random() * 1e6));
    a.send({ type: 'quests' });
    const m = await a.waitFor('quests');
    assert.equal(m.quests.length, 3);
    assert.equal(m.quests[0].progress, 0);
    a.close();
  } finally { await s.stop(); }
});
