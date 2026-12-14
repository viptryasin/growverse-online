'use strict';

// ============================================================
// 10. WORLD INTERACTION (PUNCH, PLACE, PLANT, SPLICE, LOCKS, WEATHER)
// ============================================================
function spawnParticles(wx, wy, color, count = 7) {
  if (state.particles.length > 220) {
    state.particles.splice(0, state.particles.length - 200);
  }
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: wx, y: wy,
      vx: (Math.random() - 0.5) * 170,
      vy: -45 - Math.random() * 145,
      size: 3 + Math.random() * 3.5,
      color,
      life: 0.35 + Math.random() * 0.25
    });
  }
}

function spawnGtPuff(wx, wy, kind) {
  if (!state.puffAnims) state.puffAnims = [];
  if (kind === 'break') {
    const offs = [[-10, -8, 34], [10, -6, 32], [-7, 8, 32], [9, 8, 34], [0, 0, 40]];
    offs.forEach(([dx, dy, sz]) => state.puffAnims.push({ x: wx + dx, y: wy + dy, t: 0, dur: 0.36, sz }));
  } else if (kind === 'place') {
    state.puffAnims.push({ x: wx - 5, y: wy + 2, t: 0, dur: 0.26, sz: 28 });
    state.puffAnims.push({ x: wx + 5, y: wy - 2, t: 0, dur: 0.26, sz: 28 });
  } else {
    state.puffAnims.push({ x: wx, y: wy, t: 0, dur: 0.28, sz: 36 });
  }
}

function spawnFloatingText(wx, wy, text, color, size) {
  if (state.floatingTexts.length > 40) state.floatingTexts.shift();
  state.floatingTexts.push({ x: wx, y: wy, text, color: color || '#fff', size: size || 10.5, life: 1.1 });
}

function spawnDrop(tx, ty, kind, itemId, amount) {
  state.drops.push({
    x: tx * TILE + 10 + Math.random() * 12,
    y: ty * TILE + 16,
    vx: (Math.random() - 0.5) * 65,
    vy: -115 - Math.random() * 45,
    kind, itemId, amount, age: 0,
    noVacuum: kind === 'item'
  });
}

function isSolid(tileId) {
  if (tileId === T.AIR) return false;
  const it = TILE_TO_ITEM[tileId];
  if (it && (it.passable || it.oneWay)) return false;
  return true;
}

function tileOverlapsPlayer(tx, ty) {
  const p = state.player;
  const rx = tx * TILE, ry = ty * TILE;
  return p.x < rx + TILE - 2 && p.x + p.w > rx + 2 && p.y < ry + TILE - 2 && p.y + p.h > ry + 2;
}

const _lockTileSetCache = new WeakMap();
function getLockTileSet(lk) {
  if (!lk || !Array.isArray(lk.tiles) || lk.tiles.length === 0) return null;
  let set = _lockTileSetCache.get(lk.tiles);
  if (!set) {
    set = new Set();
    for (const pair of lk.tiles) {
      if (Array.isArray(pair) && pair.length >= 2) {
        set.add((pair[1] | 0) * WORLD_W + (pair[0] | 0));
      }
    }
    _lockTileSetCache.set(lk.tiles, set);
  }
  return set;
}

function isTileCoveredByLock(w, lk, tx, ty) {
  if (!w || !lk) return false;
  if (tx === w.spawnX && ty === w.spawnY) return false;
  const set = getLockTileSet(lk);
  if (set) return set.has(ty * WORLD_W + tx);
  const r = Number(lk.radius || 0);
  return Math.abs(tx - lk.x) <= r && Math.abs(ty - lk.y) <= r;
}

function getTileLockOwner(w, tx, ty) {
  if (!w) return null;
  if (w.lockOwner) return w.lockOwner;
  if (Array.isArray(w.locks)) {
    for (const lk of w.locks) {
      if (lk && lk.owner && isTileCoveredByLock(w, lk, tx, ty)) {
        return lk.owner;
      }
    }
  }
  return null;
}

function getLockBlockOwner(w, tx, ty) {
  if (!w) return null;
  const fgTile = w.fg[ty] && w.fg[ty][tx];
  if (fgTile === T.WORLD_LOCK || fgTile === T.DIAMOND_LOCK || fgTile === T.GEM_LOCK || fgTile === T.EMERALD_LOCK) {
    return w.lockOwner || null;
  }
  if (Array.isArray(w.locks)) {
    const exact = w.locks.find((lk) => lk && lk.x === tx && lk.y === ty);
    if (exact && exact.owner) return exact.owner;
  }
  return getTileLockOwner(w, tx, ty);
}

function isAdminInLockList(admins, playerName, playerUid) {
  if (!Array.isArray(admins)) return false;
  const uid = (playerUid !== undefined) ? playerUid : state.playerUid;
  return admins.some((a) => {
    if (!a) return false;
    if (a.uid) return Boolean(uid && a.uid === uid);
    return Boolean(a.name && playerName && a.name === playerName);
  });
}

function isLockOwnerAtTile(w, tx, ty, playerName, playerUid) {
  if (!w) return false;
  const uid = (playerUid !== undefined) ? playerUid : state.playerUid;
  const pname = (playerName !== undefined) ? playerName : state.player.name;
  const fgTile = w.fg[ty] && w.fg[ty][tx];
  if (fgTile === T.WORLD_LOCK || fgTile === T.DIAMOND_LOCK || fgTile === T.GEM_LOCK || fgTile === T.EMERALD_LOCK) {
    return w.lockOwnerId ? (w.lockOwnerId === uid) : (w.lockOwner === pname);
  }
  if (Array.isArray(w.locks)) {
    const exact = w.locks.find((lk) => lk && lk.x === tx && lk.y === ty);
    if (exact) return exact.ownerId ? (exact.ownerId === uid) : (exact.owner === pname);
  }
  if (w.lockOwnerId) return w.lockOwnerId === uid;
  if (w.lockOwner) return w.lockOwner === pname;
  return false;
}

function canPlayerPassGate(w, tx, ty, playerName, playerUid) {
  if (!w || !w.gates) return true;
  const cfg = w.gates[`${tx},${ty}`];
  if (!cfg || !cfg.ownerOnly) return true;
  const uid = (playerUid !== undefined) ? playerUid : state.playerUid;
  const pname = (playerName !== undefined) ? playerName : state.player.name;
  return canPlayerEditTile(w, tx, ty, pname, uid, false);
}

function isTileSolidForPlayer(w, tx, ty) {
  if (!w || !w.fg[ty]) return false;
  const tileId = w.fg[ty][tx];
  if (tileId === T.WOOD_GATE) {
    return !canPlayerPassGate(w, tx, ty, state.player.name, state.playerUid);
  }
  return isSolid(tileId);
}

const CHEST_TILE_IDS = new Set([311, 323, 335, 347, 359, 371, 383, 395, 407, 419]);
const CHEST_MAX_SLOTS = 40;
const CHEST_MAX_STACK = 300;
function isChestTileId(tileId) { return CHEST_TILE_IDS.has(tileId); }
function ensureWorldChests(w) {
  if (!w) return {};
  if (!w.chests || typeof w.chests !== 'object') w.chests = {};
  return w.chests;
}
function getChestItems(w, key) {
  const chests = ensureWorldChests(w);
  if (!Array.isArray(chests[key])) chests[key] = [];
  return chests[key];
}

function isTileWrenchConfigurable(w, tx, ty) {
  if (!w || !w.fg[ty]) return false;
  const fgTile = w.fg[ty][tx];
  if (!fgTile || fgTile === T.AIR) return false;
  if (fgTile === T.SIGN || fgTile === T.WOOD_GATE || isChestTileId(fgTile)) return canPlayerEditTile(w, tx, ty, state.player.name, state.playerUid, false);
  const it = TILE_TO_ITEM[fgTile];
  if (!it) return false;
  if (it.type === 'lock') return isLockOwnerAtTile(w, tx, ty, state.player.name, state.playerUid);
  if (it.type === 'weather') return canPlayerEditTile(w, tx, ty, state.player.name, state.playerUid, false);
  return false;
}

function canPlayerEditTile(w, tx, ty, playerName, playerUid, isLockTarget) {
  if (!w) return true;
  const uid = (playerUid !== undefined) ? playerUid : state.playerUid;
  if (w.lockOwnerId || w.lockOwner) {
    const isWorldOwner = w.lockOwnerId ? (w.lockOwnerId === uid) : (w.lockOwner === playerName);
    if (isWorldOwner) return true;
    if (isLockTarget) return false;
    if (isAdminInLockList(w.lockAdmins, playerName, uid)) return true;
    if (Array.isArray(w.locks)) {
      for (const lk of w.locks) {
        if (lk && (lk.ownerId || lk.owner) && isTileCoveredByLock(w, lk, tx, ty)) {
          const isAreaOwner = lk.ownerId ? (lk.ownerId === uid) : (lk.owner === playerName);
          if (isAreaOwner || isAdminInLockList(lk.admins, playerName, uid)) return true;
        }
      }
    }
    return false;
  }
  if (Array.isArray(w.locks)) {
    for (const lk of w.locks) {
      if (lk && (lk.ownerId || lk.owner) && isTileCoveredByLock(w, lk, tx, ty)) {
        const isOwner = lk.ownerId ? (lk.ownerId === uid) : (lk.owner === playerName);
        if (isOwner) return true;
        if (isLockTarget) return false;
        return isAdminInLockList(lk.admins, playerName, uid);
      }
    }
  }
  return true;
}

function isTileOwnedByLockIndex(w, lockIdx, x, y) {
  if (!w || !Array.isArray(w.locks) || x < 0 || x >= WORLD_W || y < 0 || y >= WORLD_H) return false;
  if (x === w.spawnX && y === w.spawnY) return false;
  const lk = w.locks[lockIdx];
  if (!lk) return false;
  if (!isTileCoveredByLock(w, lk, x, y)) return false;
  for (let j = 0; j < lockIdx; j++) {
    const prev = w.locks[j];
    const diffOwner = (prev && lk) ? ((prev.ownerId && lk.ownerId) ? (prev.ownerId !== lk.ownerId) : (prev.owner !== lk.owner)) : false;
    if (prev && (prev.ownerId || prev.owner) && diffOwner) {
      if (isTileCoveredByLock(w, prev, x, y)) return false;
    }
  }
  return true;
}

function interactAtTile(tx, ty, forcePunch) {
  if (state.worldLoading) return;
  if (tx < 0 || tx >= WORLD_W || ty < 0 || ty >= WORLD_H) return;
  const p = state.player;
  const stats = getPlayerStats();
  const pcx = (p.x + p.w / 2) / TILE;
  const pcy = (p.y + p.h / 2) / TILE;
  if (!isTileInReach(tx, ty)) return;

  p.facing = (tx + 0.5 >= pcx) ? 1 : -1;
  p.punchAngle = Math.atan2((ty + 0.5) - pcy, (tx + 0.5) - pcx);
  const distPx = Math.hypot((tx + 0.5 - pcx) * TILE, (ty + 0.5 - pcy) * TILE);
  p.punchDist = Math.max(30, Math.min(62, distPx));
  p.punchAnim = 0.18;
  NET.sendMoveNow();
  if (state.equipped.face === 'fiery_eyes') {
    const hitX = (tx + 0.5) * TILE, hitY = (ty + 0.5) * TILE;
    const fCols = ['#dc2626', '#f97316', '#fb923c', '#facc15', '#fefce8'];
    for (let fi = 0; fi < 10; fi++) {
      state.particles.push({
        x: hitX + (Math.random() - 0.5) * 14,
        y: hitY + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 42,
        vy: -20 - Math.random() * 44,
        color: fCols[Math.floor(Math.random() * fCols.length)],
        size: 4 + Math.random() * 4.5,
        life: 0.28 + Math.random() * 0.22,
        glow: true,
        noGravity: true
      });
    }
  }

  const w = getWorld();
  const key = `${tx},${ty}`;
  const selId = forcePunch ? 'fist' : state.selectedItem;

  // PvP Knockback (Online players):
  // Side hit -> horizontal push ONLY (no upward jump); Below hit -> very slight upward lift!
  if (selId === 'fist' && NET.connected && remotePlayers.size > 0) {
    const punchX = (tx + 0.5) * TILE;
    const punchY = (ty + 0.5) * TILE;
    const myCx = p.x + p.w / 2;
    const myCy = p.y + p.h / 2;
    const computePvpKnockback = (rCx, rCy) => {
      const dx = rCx - myCx;
      const fromBelow = (myCy > rCy + 10);
      const dirX = fromBelow
        ? (Math.abs(dx) > 8 ? (dx > 0 ? 1 : -1) : 0)
        : (Math.abs(dx) > 2 ? (dx > 0 ? 1 : -1) : (p.facing || 1));
      const kbVx = dirX * (fromBelow ? 120 : 275);
      const kbVy = fromBelow ? -140 : 0;
      return { dirX, kbVx, kbVy, fromBelow };
    };
    const isPvpHit = (rCx, rCy) => {
      if (Math.hypot(rCx - punchX, rCy - punchY) < 34) return true;
      if (myCy > rCy + 8 && Math.abs(rCx - myCx) < 32 && Math.abs(rCy - myCy) < 58) return true;
      return (Math.hypot(rCx - myCx, rCy - myCy) < 48 && Math.sign(rCx - myCx || p.facing) === p.facing);
    };

    remotePlayers.forEach((rp) => {
      const rCx = rp.x + 11;
      const rCy = rp.y + 15;
      if (isPvpHit(rCx, rCy)) {
        const kb = computePvpKnockback(rCx, rCy);
        NET.send({ type: 'knockback', targetId: rp.id, dirX: kb.dirX, vx: kb.kbVx, vy: kb.kbVy, fromBelow: kb.fromBelow });
        SFX.hit();
        spawnParticles(rCx, rCy, '#fde047', 8);
      }
    });
  }
  const sel = ITEMS[selId] || ITEMS.fist;

  // 1. WRENCH
  if (selId === 'wrench') {
    if (w.fg[ty][tx] === T.SIGN) {
      if (!canPlayerEditTile(w, tx, ty, state.player.name, state.playerUid, false)) {
        showToast('🔒 Bu tabelayı düzenleme yetkin yok!');
        return;
      }
      state.editingSignKey = key;
      document.getElementById('sign-input').value = w.signs[key] || '';
      openModal('modal-sign');
      return;
    }
    if (w.fg[ty][tx] === T.WOOD_GATE) {
      if (!canPlayerEditTile(w, tx, ty, state.player.name, state.playerUid, false)) {
        const owner = getTileLockOwner(w, tx, ty) || 'Sahibi';
        showToast(`🔒 Bu kapının ayarını sadece sahibi ve adminleri (${owner}) değiştirebilir!`);
        return;
      }
      openGateConfigModal(tx, ty);
      return;
    }
    if (isChestTileId(w.fg[ty][tx])) {
      if (!canPlayerEditTile(w, tx, ty, state.player.name, state.playerUid, false)) {
        const owner = getTileLockOwner(w, tx, ty) || 'Dünya Sahibi';
        SFX.hurt();
        spawnParticles(tx * TILE + 16, ty * TILE + 16, '#ef4444', 8);
        showToast(`🔒 Bu sandığı sadece dünya sahibi ve adminler (${owner}) açabilir!`);
        return;
      }
      openChestModal(tx, ty);
      return;
    }
    const tree = w.trees[key];
    if (tree) {
      const rem = Math.max(0, Math.ceil((tree.plantedAt + tree.duration - Date.now()) / 1000));
      showToast(rem === 0 ? `🌳 ${ITEMS[tree.grows].name} Ağacı: Hasada HAZIR!` : `🌱 ${ITEMS[tree.grows].name} Ağacı: ${rem} saniye kaldı`);
      return;
    }
    const fgTile = w.fg[ty][tx];
    if (fgTile !== T.AIR) {
      const it = TILE_TO_ITEM[fgTile];
      if (it && it.type === 'lock') {
        const lkOwner = getLockBlockOwner(w, tx, ty) || 'Sahipsiz';
        if (isLockOwnerAtTile(w, tx, ty, state.player.name, state.playerUid)) {
          openLockAdminModal(tx, ty);
        } else {
          showToast(`🔒 ${it.name} — Sadece sahibi (${lkOwner}) ayarları değiştirebilir!`);
        }
      } else if (it && it.type === 'weather') {
        if (!canPlayerEditTile(w, tx, ty, state.player.name, state.playerUid, false)) {
          showToast('🔒 Hava durumu makinesini değiştirme yetkin yok!');
          return;
        }
        w.weather = (w.weather === it.weatherId) ? 'sunny' : it.weatherId;
        updateTopHud();
        SFX.splice();
        NET.sendTile('fg', tx, ty, fgTile, { weather: w.weather });
        showToast(`🌦️ Hava Durumu: ${WEATHERS[w.weather].name}`);
        saveGame();
      } else {
        showToast(it ? `${it.name}${it.farmable ? ' (⭐ Farmable)' : ''}` : 'Kırılmaz Ana Kaya (Bedrock)');
      }
    }
    return;
  }

  // LOCK PERMISSION CHECK (World Lock + Small / Big / Huge Lock; admins cannot break/modify locks)
  const targetFgTile = w.fg[ty] && w.fg[ty][tx];
  const targetFgItem = targetFgTile ? TILE_TO_ITEM[targetFgTile] : null;
  const isLockTarget = !!(targetFgItem && targetFgItem.type === 'lock') || (sel && sel.type === 'lock');
  if (state.worldLoading) return;
  if (!canPlayerEditTile(w, tx, ty, state.player.name, state.playerUid, isLockTarget)) {
    const owner = getLockBlockOwner(w, tx, ty) || getTileLockOwner(w, tx, ty);
    SFX.hurt();
    spawnParticles(tx * TILE + 16, ty * TILE + 16, '#ef4444', 6);
    spawnFloatingText(tx * TILE + 16, ty * TILE + 6, `🔒 ${owner}`, '#fde047', 9);
    showToast(isLockTarget ? `🔒 Sadece kilit sahibi (${owner}) kilidi kırabilir veya kilit koyabilir!` : `🔒 Sahibi: ${owner}`);
    return;
  }

  // 2. GROW SPRAY
  if (selId === 'spray') {
    const tree = w.trees[key];
    if (tree && Date.now() < tree.plantedAt + tree.duration) {
      tree.plantedAt = Date.now() - tree.duration - 100;
      addInv('spray', -1);
      if (NET.connected) NET.send({ type: 'tree_update', action: 'spray', tx, ty });
      SFX.splice();
      spawnParticles(tx * TILE + 16, ty * TILE + 16, '#6ef2a0', 14);
      spawnFloatingText(tx * TILE + 16, ty * TILE, 'OLGUNLAŞTI!', '#6ef2a0');
      saveGame();
    } else {
      showToast('Büyüme İksiri büyüyen bir ağaca uygulanır.');
    }
    return;
  }

  // 3. PUNCHING
  if (selId === 'fist') {
    // Harvest ripe tree
    const tree = w.trees[key];
    if (tree) {
      const ready = Date.now() >= tree.plantedAt + tree.duration;
      if (ready) {
        const targetItem = ITEMS[tree.grows];
        delete w.trees[key];
        SFX.break();
        spawnParticles(tx * TILE + 16, ty * TILE + 16, targetItem.color, 14);
        if (NET.connected) {
          NET.send({ type: 'tree_update', action: 'harvest', tx, ty });
        } else {
          const maxF = targetItem.maxFruit || 4;
          const minF = targetItem.farmable ? 4 : 2;
          const blockCount = minF + Math.floor(Math.random() * (maxF - minF + 1));
          spawnDrop(tx, ty, 'item', targetItem.id, blockCount);
          if (targetItem.seedId) {
            if (targetItem.farmable) {
              const seedCount = Math.random() < 0.35 ? 2 : 1;
              spawnDrop(tx, ty, 'item', targetItem.seedId, seedCount);
            } else if (Math.random() < 0.72) {
              spawnDrop(tx, ty, 'item', targetItem.seedId, 1);
            }
          }
          const baseGem = targetItem.gems[0] + Math.floor(Math.random() * (targetItem.gems[1] - targetItem.gems[0] + 1));
          const gemAmt = Math.round(baseGem * stats.gemMult);
          if (gemAmt > 0) spawnDrop(tx, ty, 'gem', null, gemAmt);
        }
        saveGame();
        return;
      } else {
        const tKey = 'tree:' + key;
        const cur = state.damageMap[tKey] || { dmg: 0, lastHit: 0 };
        cur.dmg += stats.breakDmg;
        if (NET.connected) NET.send({ type: 'tile_hit', layer: 'tree', tx, ty });
        cur.lastHit = Date.now();
        state.damageMap[tKey] = cur;
        const targetItem = ITEMS[tree.grows];
        spawnParticles(tx * TILE + 16, ty * TILE + 16, targetItem ? targetItem.color : '#6ef2a0', 5);
        spawnGtPuff(tx * TILE + 16, ty * TILE + 16, 'hit');
        if (cur.dmg >= 3) {
          delete state.damageMap[tKey];
          delete w.trees[key];
          SFX.break();
          spawnGtPuff(tx * TILE + 16, ty * TILE + 16, 'break');
          if (NET.connected) NET.send({ type: 'tree_update', action: 'break', tx, ty });
        } else {
          const rem = Math.ceil((tree.plantedAt + tree.duration - Date.now()) / 1000);
          spawnFloatingText(tx * TILE + 16, ty * TILE, `${rem}sn kaldı`, '#ffd166');
          SFX.punch();
        }
        return;
      }
    }

    // Punch foreground tile
    const fgTile = w.fg[ty][tx];
    if (fgTile !== T.AIR) {
      if (fgTile === T.DOOR && tx === w.spawnX && ty === w.spawnY) {
        SFX.punch();
        spawnParticles(tx * TILE + 16, ty * TILE + 16, '#e5d4b7', 3);
        showToast('🚪 Çıkış kapısı kırılamaz! Dünyadan çıkmak için kapıya tıkla.');
        return;
      }
      if (fgTile === T.BEDROCK) {
        SFX.punch();
        spawnParticles(tx * TILE + 16, ty * TILE + 16, '#555', 3);
        return;
      }
      const itemDef = TILE_TO_ITEM[fgTile];

      // Punching Weather Machine toggles weather on first hit!
      if (itemDef && itemDef.type === 'weather' && !state.damageMap[key]) {
        w.weather = (w.weather === itemDef.weatherId) ? 'sunny' : itemDef.weatherId;
        updateTopHud();
        SFX.splice();
        NET.sendTile('fg', tx, ty, fgTile, { weather: w.weather });
        spawnParticles(tx * TILE + 16, ty * TILE + 16, itemDef.color, 12);
        showToast(`🌦️ Hava Durumu: ${WEATHERS[w.weather].name} (Kırmak için tekrar yumrukla)`);
      }

      const maxHp = itemDef ? itemDef.hp : 4;
      const cur = state.damageMap[key] || { dmg: 0, lastHit: 0 };
      cur.dmg += stats.breakDmg;
      if (NET.connected) NET.send({ type: 'tile_hit', layer: 'fg', tx, ty });
      cur.lastHit = Date.now();
      state.damageMap[key] = cur;

      const partColor = state.equipped.hand === 'flame_sword' ? '#f97316' : (itemDef ? itemDef.color : '#aaa');
      spawnParticles(tx * TILE + 16, ty * TILE + 16, partColor, 5);
      spawnGtPuff(tx * TILE + 16, ty * TILE + 16, 'hit');

      if (cur.dmg >= maxHp) {
        delete state.damageMap[key];
        w.fg[ty][tx] = T.AIR;
        if (fgTile === T.SIGN) delete w.signs[key];
        if (fgTile === T.WOOD_GATE && w.gates) { delete w.gates[key]; delete state.gateAnimMap[key]; }
        if (isChestTileId(fgTile)) {
          const stored = (w.chests && Array.isArray(w.chests[key])) ? w.chests[key].slice() : [];
          if (w.chests) delete w.chests[key];
          if (state.activeChestModal && state.activeChestModal.key === key) {
            closeAllModals();
          }
          if (stored.length > 0 && !NET.connected) {
            for (const entry of stored) {
              if (entry && entry.id && entry.count > 0 && ITEMS[entry.id]) {
                spawnDrop(tx, ty, 'item', entry.id, entry.count);
              }
            }
          }
        }
        SFX.break();
        spawnGtPuff(tx * TILE + 16, ty * TILE + 16, 'break');

        if (itemDef && (itemDef.type === 'lock' || itemDef.type === 'weather')) {
          addInv(itemDef.id, 1);
          if (itemDef.worldLock) {
            w.lockOwner = null;
            w.lockOwnerId = null;
            w.lockType = null;
            w.lockAdmins = [];
            updateTopHud();
            showToast(`${itemDef.name} kaldırıldı.`);
          } else if (itemDef.type === 'lock') {
            w.locks = w.locks.filter((lk) => !(lk.x === tx && lk.y === ty));
          } else if (itemDef.type === 'weather' && w.weather === itemDef.weatherId) {
            w.weather = 'sunny';
            updateTopHud();
          }
          NET.sendTile('fg', tx, ty, T.AIR, { lockOwner: w.lockOwner, lockOwnerId: w.lockOwnerId, lockType: w.lockType, locks: w.locks, weather: w.weather });
        } else {
          NET.sendTile('fg', tx, ty, T.AIR);
        }
        if (!NET.connected && !(itemDef && (itemDef.type === 'lock' || itemDef.type === 'weather')) && itemDef) {
          // Farmable blocks have high seed & gem drop rates!
          const seedChance = itemDef.farmable ? 0.52 : 0.42;
          const roll = Math.random();
          if (itemDef.seedId && roll < seedChance) {
            spawnDrop(tx, ty, 'item', itemDef.seedId, 1);
          } else if (roll < seedChance + 0.22) {
            spawnDrop(tx, ty, 'item', itemDef.id, 1);
          }
          const gMin = itemDef.gems[0], gMax = itemDef.gems[1];
          const rawGem = gMin + Math.floor(Math.random() * (gMax - gMin + 1));
          const gemDrop = Math.round(rawGem * stats.gemMult);
          if (gemDrop > 0 && Math.random() < (itemDef.farmable ? 0.92 : 0.72)) {
            spawnDrop(tx, ty, 'gem', null, gemDrop);
          }
        }
        saveGame();
      } else {
        SFX.punch();
      }
      return;
    }

    // Punch background tile
    const bgTile = w.bg[ty][tx];
    if (bgTile !== T.BG_NONE) {
      const bgDef = TILE_TO_ITEM[bgTile];
      const maxHp = bgDef ? bgDef.hp : 2;
      const cur = state.damageMap[key] || { dmg: 0, lastHit: 0 };
      cur.dmg += stats.breakDmg;
      if (NET.connected) NET.send({ type: 'tile_hit', layer: 'bg', tx, ty });
      cur.lastHit = Date.now();
      state.damageMap[key] = cur;
      spawnParticles(tx * TILE + 16, ty * TILE + 16, bgDef ? bgDef.color : '#634', 4);
      if (cur.dmg >= maxHp) {
        delete state.damageMap[key];
        w.bg[ty][tx] = T.BG_NONE; NET.sendTile('bg', tx, ty, T.BG_NONE);
        SFX.break();
        spawnGtPuff(tx * TILE + 16, ty * TILE + 16, 'break');
        if (!NET.connected && bgDef && bgDef.seedId && Math.random() < 0.42) {
          spawnDrop(tx, ty, 'item', bgDef.seedId, 1);
        }
        saveGame();
      } else {
        SFX.punch();
      }
    }
    return;
  }

  // 4. PLANTING / SPLICING SEEDS
  if (sel.type === 'seed') {
    if ((state.inventory[selId] || 0) <= 0) return;
    const existingTree = w.trees[key];

    if (existingTree) {
      if (existingTree.seedId === selId) {
        showToast('Aynı iki tohum birleştirilemez!');
        return;
      }
      const resultId = findSplice(existingTree.seedId, selId);
      if (resultId && ITEMS[resultId]) {
        const resItem = ITEMS[resultId];
        w.trees[key] = {
          grows: resItem.id,
          seedId: resItem.seedId,
          plantedAt: Date.now(),
          duration: resItem.growTime * 1000
        };
        if (NET.connected) NET.send({ type: 'tree_update', action: 'plant', tx, ty, tree: w.trees[key], usedSeedId: selId });
        addInv(selId, -1);
        SFX.splice();
        spawnParticles(tx * TILE + 16, ty * TILE + 16, '#ffd166', 18);
        spawnFloatingText(tx * TILE + 16, ty * TILE - 4, `✨ ${resItem.name}!`, resItem.farmable ? '#6ef2a0' : '#ffd166');
        addChat(`Tohum birleştirildi: ${resItem.name}${resItem.farmable ? ' (⭐ FARMABLE!)' : ''}`, resItem.farmable ? 'rare' : 'good');
        saveGame();
      } else {
        showToast('Bu iki tohum birleşmiyor. Tarifler kitabına göz at!');
      }
      return;
    }

    if (w.fg[ty][tx] === T.AIR && ty + 1 < WORLD_H && (isSolid(w.fg[ty + 1][tx]) || w.fg[ty + 1][tx] === T.PLATFORM || (TILE_TO_ITEM[w.fg[ty + 1][tx]] && TILE_TO_ITEM[w.fg[ty + 1][tx]].oneWay))) {
      const targetItem = ITEMS[sel.grows];
      w.trees[key] = {
        grows: targetItem.id,
        seedId: selId,
        plantedAt: Date.now(),
        duration: targetItem.growTime * 1000
      };
      if (NET.connected) NET.send({ type: 'tree_update', action: 'plant', tx, ty, tree: w.trees[key] });
      addInv(selId, -1);
      SFX.plant();
      spawnParticles(tx * TILE + 16, ty * TILE + 24, '#6ef2a0', 6);
      saveGame();
    } else {
      showToast('Tohumu düz bir bloğun veya platformun üstüne ekmelisin.');
    }
    return;
  }

  // 5. PLACING BLOCKS, LOCKS, WEATHER MACHINES
  if (sel.type === 'block' || sel.type === 'lock' || sel.type === 'weather') {
    if ((state.inventory[selId] || 0) <= 0) return;
    if (w.fg[ty][tx] !== T.AIR || w.trees[key]) return;
    if (isSolid(sel.tile) && tileOverlapsPlayer(tx, ty)) return;

    if (sel.worldLock && w.lockOwner) {
      showToast('Bu dünya zaten bir World/Diamond Lock ile kilitli!');
      return;
    }
    if (sel.worldLock && Array.isArray(w.locks) && w.locks.some((lk) => (lk.ownerId ? lk.ownerId !== state.playerUid : (lk.owner && lk.owner !== state.player.name)))) {
      showToast('Başka bir oyuncunun alan kilidi varken World Lock koyamazsın!');
      return;
    }
    if (sel.type === 'lock' && !sel.worldLock) {
      const newRad = Number(sel.lockRadius || 0);
      if (Array.isArray(w.locks) && w.locks.some((lk) => {
        if (!lk) return false;
        const isMine = lk.ownerId ? (lk.ownerId === state.playerUid) : (lk.owner && lk.owner === state.player.name);
        if (isMine) return false;
        if (Array.isArray(lk.tiles) && lk.tiles.length > 0) {
          return lk.tiles.some((pair) => Array.isArray(pair) && Math.abs((pair[0] | 0) - tx) <= newRad && Math.abs((pair[1] | 0) - ty) <= newRad);
        }
        const rSum = newRad + Number(lk.radius || 0);
        return Math.abs(tx - lk.x) <= rSum && Math.abs(ty - lk.y) <= rSum;
      })) {
        showToast('Bu alan kilidi başka bir oyuncunun kilitli alanıyla çakışıyor!');
        return;
      }
    }


    w.fg[ty][tx] = sel.tile;
    addInv(selId, -1);
    spawnParticles(tx * TILE + 16, ty * TILE + 16, sel.color, 8);

    if (sel.worldLock) {
      w.lockOwner = state.player.name;
      w.lockOwnerId = state.playerUid;
      w.lockType = sel.id;
      SFX.lock();
      updateTopHud();
      showToast(`${sel.isDL ? '💠' : '🔒'} ${state.worldName} dünyası artık senin! İsmin yeşil oldu.`);
      addChat(`${sel.name} yerleştirildi! ${state.worldName} dünyasının sahibi oldun.`, 'rare');
      NET.sendTile('fg', tx, ty, sel.tile, { lockOwner: w.lockOwner, lockOwnerId: w.lockOwnerId, lockType: w.lockType, locks: w.locks });
    } else if (sel.type === 'lock') {
      w.locks.push({ x: tx, y: ty, id: sel.id, radius: sel.lockRadius, maxTiles: sel.lockTiles, color: sel.color, owner: state.player.name, ownerId: state.playerUid });
      SFX.lock();
      showToast(`🔒 ${sel.name} yerleştirildi (${sel.lockTiles} blok alan korundu).`);
      NET.sendTile('fg', tx, ty, sel.tile, { lockOwner: w.lockOwner, lockOwnerId: w.lockOwnerId, lockType: w.lockType, locks: w.locks });
    } else if (sel.type === 'weather') {
      w.weather = sel.weatherId;
      SFX.splice();
      updateTopHud();
      showToast(`🌦️ ${WEATHERS[w.weather].name} havası aktif edildi!`);
      NET.sendTile('fg', tx, ty, sel.tile, { weather: w.weather });
    } else {
      SFX.place();
      if (sel.tile === T.SIGN) {
        w.signs[key] = 'Tabela (Düzenlemek için Anahtar ile tıkla)';
        NET.sendTile('fg', tx, ty, sel.tile, { signText: w.signs[key] });
      } else {
        NET.sendTile('fg', tx, ty, sel.tile);
      }
    }
    saveGame();
    return;
  }

  // 6. PLACING BACKGROUNDS
  if (sel.type === 'bg') {
    if ((state.inventory[selId] || 0) <= 0) return;
    if (w.bg[ty][tx] === sel.tile) return;
    w.bg[ty][tx] = sel.tile; NET.sendTile('bg', tx, ty, sel.tile);
    addInv(selId, -1);
    SFX.place();
    saveGame();
  }
}
