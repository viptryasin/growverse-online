'use strict';
const { dayKey } = require('./economy');

// Her gün 3 görev: kır, hasat et, ek. Hedefler güne göre değişir (deterministik).
const KINDS = [
  { kind: 'break', label: 'Blok kır', targets: [60, 90, 120], xp: 150 },
  { kind: 'harvest', label: 'Ağaç hasat et', targets: [6, 10, 14], xp: 150 },
  { kind: 'plant', label: 'Ağaç ek', targets: [8, 12, 16], xp: 100 }
];

function questsForDay(day) {
  return KINDS.map((k) => ({
    id: k.kind,
    label: k.label,
    target: k.targets[((day % 3) + 3) % 3],
    xp: k.xp
  }));
}

function ensureState(profile, nowMs) {
  const day = dayKey(nowMs);
  if (!profile.quests || profile.quests.day !== day) {
    profile.quests = { day, progress: {}, done: {} };
  }
  if (!Number.isFinite(profile.questsCompleted)) profile.questsCompleted = 0;
  return profile.quests;
}

// Olay kaydeder. Yeni tamamlanan görevleri döner.
function recordQuestEvent(profile, kind, nowMs, amount = 1) {
  const st = ensureState(profile, nowMs);
  const finished = [];
  for (const q of questsForDay(st.day)) {
    if (q.id !== kind || st.done[q.id]) continue;
    st.progress[q.id] = Math.min(q.target, (st.progress[q.id] || 0) + amount);
    if (st.progress[q.id] >= q.target) {
      st.done[q.id] = true;
      profile.questsCompleted++;
      finished.push(q);
    }
  }
  return finished;
}

function questView(profile, nowMs) {
  const st = ensureState(profile, nowMs);
  return questsForDay(st.day).map((q) => ({
    id: q.id, label: q.label, target: q.target, xp: q.xp,
    progress: st.progress[q.id] || 0, done: !!st.done[q.id]
  }));
}

module.exports = { questsForDay, recordQuestEvent, questView };
