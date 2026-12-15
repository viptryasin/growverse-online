'use strict';
const { levelFor } = require('./xp');

// Başarımlar profil verisinden hesaplanır; ayrıca saklanacak durum yok.
const LIST = [
  { id: 'lvl5', label: 'Çırak: Seviye 5', test: (p) => levelFor(p.xp || 0) >= 5 },
  { id: 'lvl10', label: 'Usta: Seviye 10', test: (p) => levelFor(p.xp || 0) >= 10 },
  { id: 'lvl25', label: 'Efsane: Seviye 25', test: (p) => levelFor(p.xp || 0) >= 25 },
  { id: 'quest1', label: 'İlk görev', test: (p) => (p.questsCompleted || 0) >= 1 },
  { id: 'quest25', label: 'Görev avcısı: 25 görev', test: (p) => (p.questsCompleted || 0) >= 25 },
  { id: 'break1000', label: 'Kırıcı: 1000 blok', test: (p) => ((p.stats && p.stats.break) || 0) >= 1000 },
  { id: 'harvest100', label: 'Çiftçi: 100 hasat', test: (p) => ((p.stats && p.stats.harvest) || 0) >= 100 },
  { id: 'plant100', label: 'Bahçıvan: 100 ağaç', test: (p) => ((p.stats && p.stats.plant) || 0) >= 100 },
  { id: 'friend1', label: 'Sosyal: İlk arkadaş', test: (p) => Array.isArray(p.friends) && p.friends.length >= 1 },
  { id: 'streak7', label: 'Sadık: 7 günlük giriş serisi', test: (p) => (p.bestStreak || 0) >= 7 },
  { id: 'friend10', label: 'Popüler: 10 arkadaş', test: (p) => Array.isArray(p.friends) && p.friends.length >= 10 }
];

function achievementView(profile) {
  return LIST.map((a) => ({ id: a.id, label: a.label, earned: !!a.test(profile) }));
}

module.exports = { achievementView, LIST };
