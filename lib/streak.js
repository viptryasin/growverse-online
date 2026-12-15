'use strict';
const { dayKey } = require('./economy');
const { levelFor } = require('./xp');

// Günlük giriş serisi: art arda her gün bir kez alınır. Ödül XP'dir (gem değil).
const MAX_STREAK_BONUS_DAYS = 7;
const BASE_XP = 100;
const PER_DAY_XP = 50;

function rewardFor(streak) {
  return BASE_XP + Math.min(streak, MAX_STREAK_BONUS_DAYS) * PER_DAY_XP;
}

// { ok, streak, xp, leveledUp, level } döner; bugün alınmışsa ok=false.
function claimDaily(profile, nowMs) {
  const today = dayKey(nowMs);
  if (profile.dailyClaimDay === today) {
    return { ok: false, streak: profile.dailyStreak || 0, nextXp: rewardFor((profile.dailyStreak || 0) + 1) };
  }
  const prev = Number.isFinite(profile.dailyStreak) ? profile.dailyStreak : 0;
  const streak = profile.dailyClaimDay === today - 1 ? prev + 1 : 1;
  profile.dailyClaimDay = today;
  profile.dailyStreak = streak;
  profile.bestStreak = Math.max(profile.bestStreak || 0, streak);
  const xp = rewardFor(streak);
  if (!Number.isFinite(profile.xp) || profile.xp < 0) profile.xp = 0;
  const before = levelFor(profile.xp);
  profile.xp += xp;
  const level = levelFor(profile.xp);
  return { ok: true, streak, xp, level, leveledUp: level > before };
}

module.exports = { claimDaily, rewardFor };
