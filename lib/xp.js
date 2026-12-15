'use strict';
const { dayKey } = require('./economy');

// Seviye n için gereken toplam XP: 50*n*(n-1) (1→0, 2→100, 3→300, 4→600 ...).
const XP_DAILY_CAP = 4000;
const XP = { BREAK: 1, HARVEST: 4 };

function levelFor(xp) {
  let lvl = 1;
  while (50 * (lvl + 1) * lvl <= xp && lvl < 100) lvl++;
  return lvl;
}

// Günlük sınıra tabi XP ekler. { gained, level, leveledUp } döner.
const TITLES = [[25, 'Efsane'], [15, 'Uzman'], [10, 'Usta'], [5, 'Çırak'], [1, 'Acemi']];
function titleFor(level) {
  for (const [min, name] of TITLES) if (level >= min) return name;
  return 'Acemi';
}

// Hafta sonu (Türkiye saatiyle Cumartesi/Pazar) 2 kat XP.
function xpMultiplier(nowMs) {
  const wd = (dayKey(nowMs) + 4) % 7; // 0=Pazar ... 6=Cumartesi
  return wd === 0 || wd === 6 ? 2 : 1;
}

function addXp(profile, amount, nowMs, mult = 1) {
  const today = dayKey(nowMs);
  if (profile.xpDay !== today) { profile.xpDay = today; profile.xpToday = 0; }
  if (!Number.isFinite(profile.xp) || profile.xp < 0) profile.xp = 0;
  const room = Math.max(0, XP_DAILY_CAP - (profile.xpToday || 0));
  const gained = Math.min(Math.max(0, Math.round(amount * mult)), room);
  const before = levelFor(profile.xp);
  profile.xp += gained;
  profile.xpToday = (profile.xpToday || 0) + gained;
  const level = levelFor(profile.xp);
  return { gained, level, leveledUp: level > before };
}

module.exports = { levelFor, titleFor, addXp, xpMultiplier, XP, XP_DAILY_CAP };
