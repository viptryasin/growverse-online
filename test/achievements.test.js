'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { achievementView } = require('../lib/achievements');

test('başarımlar profilden hesaplanır', () => {
  const earned = (p) => achievementView(p).filter((a) => a.earned).map((a) => a.id);
  assert.deepEqual(earned({}), []);
  assert.deepEqual(earned({ xp: 100, questsCompleted: 1, friends: ['a'] }), ['quest1', 'friend1']);
  assert.ok(earned({ xp: 50 * 5 * 4 }).includes('lvl5'));
});
