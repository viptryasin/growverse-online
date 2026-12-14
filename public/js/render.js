'use strict';

function wrapChatLines(g, text, maxWordsPerLine = 4, maxWidth = 142) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines = [];
  let cur = '';
  let curWords = 0;

  const pushLongWord = (word) => {
    let chunk = '';
    for (const ch of word) {
      const next = chunk + ch;
      if (chunk && g.measureText(next).width > maxWidth) {
        lines.push(chunk);
        chunk = ch;
      } else {
        chunk = next;
      }
    }
    if (chunk) {
      cur = chunk;
      curWords = 1;
    }
  };

  for (const w of words) {
    if (!cur) {
      if (g.measureText(w).width > maxWidth) {
        pushLongWord(w);
      } else {
        cur = w;
        curWords = 1;
      }
      continue;
    }
    const test = cur + ' ' + w;
    if (curWords >= maxWordsPerLine || g.measureText(test).width > maxWidth) {
      lines.push(cur);
      cur = '';
      curWords = 0;
      if (g.measureText(w).width > maxWidth) {
        pushLongWord(w);
      } else {
        cur = w;
        curWords = 1;
      }
    } else {
      cur = test;
      curWords++;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawChatBubble(g, centerX, bottomY, text, isRemote) {
  g.save();
  g.font = isRemote ? '7.5px "TerraGrowPixelSerif", Georgia, serif' : '8px "TerraGrowPixelSerif", Georgia, serif';
  const lines = wrapChatLines(g, text, 4, isRemote ? 96 : 104);
  let maxW = 0;
  for (const ln of lines) {
    maxW = Math.max(maxW, g.measureText(ln).width);
  }
  const padX = 5;
  const padY = 3;
  const lineH = isRemote ? 8 : 8.5;
  const bw = Math.round(Math.max(28, maxW + padX * 2));
  const bh = Math.round(lines.length * lineH + padY * 2);
  const bx = Math.round(centerX - bw / 2);
  const by = Math.round(bottomY - bh - 2);
  const bgCol = isRemote ? 'rgba(10, 24, 40, 0.92)' : 'rgba(255, 255, 255, 0.95)';
  const bdCol = isRemote ? '#38bdf8' : '#3fa7d6';
  const outCol = '#09131f';

  // Pixelated speech bubble fill (stepped 2px pixel corners)
  g.fillStyle = bgCol;
  g.fillRect(bx + 2, by + 1, bw - 4, bh - 2);
  g.fillRect(bx + 1, by + 2, bw - 2, bh - 4);

  // Inner colored pixel border
  g.fillStyle = bdCol;
  g.fillRect(bx + 2, by + 1, bw - 4, 1);
  g.fillRect(bx + 2, by + bh - 2, bw - 4, 1);
  g.fillRect(bx + 1, by + 2, 1, bh - 4);
  g.fillRect(bx + bw - 2, by + 2, 1, bh - 4);
  g.fillRect(bx + 2, by + 2, 1, 1);
  g.fillRect(bx + bw - 3, by + 2, 1, 1);
  g.fillRect(bx + 2, by + bh - 3, 1, 1);
  g.fillRect(bx + bw - 3, by + bh - 3, 1, 1);

  // Outer dark pixel outline
  g.fillStyle = outCol;
  g.fillRect(bx + 2, by, bw - 4, 1);
  g.fillRect(bx + 2, by + bh - 1, bw - 4, 1);
  g.fillRect(bx, by + 2, 1, bh - 4);
  g.fillRect(bx + bw - 1, by + 2, 1, bh - 4);
  g.fillRect(bx + 1, by + 1, 1, 1);
  g.fillRect(bx + bw - 2, by + 1, 1, 1);
  g.fillRect(bx + 1, by + bh - 2, 1, 1);
  g.fillRect(bx + bw - 2, by + bh - 2, 1, 1);

  // Pixelated speech bubble tail
  const tx = Math.round(centerX);
  g.fillStyle = bgCol;
  g.fillRect(tx - 1, by + bh - 2, 2, 2);
  g.fillStyle = bdCol;
  g.fillRect(tx - 2, by + bh - 1, 1, 1);
  g.fillRect(tx + 1, by + bh - 1, 1, 1);
  g.fillStyle = outCol;
  g.fillRect(tx - 2, by + bh, 1, 1);
  g.fillRect(tx + 1, by + bh, 1, 1);
  g.fillRect(tx - 1, by + bh + 1, 2, 1);

  g.fillStyle = isRemote ? '#f8fafc' : '#102438';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = 0; i < lines.length; i++) {
    g.fillText(lines[i], centerX, by + padY + lineH * (i + 0.5));
  }
  g.restore();
}

function drawRemotePlayers() {
  const now = Date.now();
  remotePlayers.forEach((rp) => {
    const sx = Math.round(rp.x - state.camera.x);
    const sy = Math.round(rp.y - state.camera.y);
    drawCharacterSprite(ctx, sx, sy, rp.facing || 1, rp.walkPhase || 0, rp.punchAnim || 0, false, rp.punchAngle || 0, rp.punchDist || 48, rp);

    ctx.save();
    ctx.font = '10px "TerraGrowPixelSerif", Georgia, serif';
    ctx.textAlign = 'center';
    const nx = sx + 11, ny = sy - 20;
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillText(rp.name || 'Oyuncu', nx + 0.8, ny + 0.8);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText(rp.name || 'Oyuncu', nx, ny);
    ctx.restore();

    drawHealthBar(ctx, sx + 11, sy - 29, rp.hp ?? 5, rp.maxHp ?? 5);

    if (rp.chatMsg && now < (rp.chatUntil || 0)) {
      drawChatBubble(ctx, nx, sy - 33, rp.chatMsg, true);
    }
  });
}

function drawHealthBar(g, cx, y, hp, maxHp) {
  const segW = 4, gap = 1;
  const totalW = maxHp * segW + (maxHp - 1) * gap;
  const x0 = Math.round(cx - totalW / 2);
  g.save();
  g.fillStyle = 'rgba(0, 0, 0, 0.78)';
  g.fillRect(x0 - 1, y - 1, totalW + 2, 6);
  for (let i = 0; i < maxHp; i++) {
    if (i < hp) {
      g.fillStyle = hp <= 1 ? '#ef4444' : (hp <= 2 ? '#f59e0b' : '#22c55e');
    } else {
      g.fillStyle = '#334155';
    }
    g.fillRect(x0 + i * (segW + gap), y, segW, 4);
  }
  g.restore();
}

function drawPlayer() {
  const p = state.player;
  const w = getWorld();
  const nowAnim = Date.now();
  const sx = Math.round(p.x - state.camera.x);
  const sy = Math.round(p.y - state.camera.y);

  if (p.deadUntil && nowAnim < p.deadUntil) {
    const dtRatio = Math.max(0, Math.min(1, (nowAnim - (p.deathStart || nowAnim)) / 750));
    const cx = sx + p.w / 2;
    const cy = sy + p.h / 2 - Math.sin(dtRatio * Math.PI) * 10;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - dtRatio * 1.05);
    ctx.translate(cx, cy);
    ctx.rotate((p.facing || 1) * dtRatio * 1.45);
    const sc = 1 - dtRatio * 0.35;
    ctx.scale(sc, sc);
    drawCharacterSprite(ctx, -p.w / 2, -p.h / 2, p.facing, p.walkPhase, 0, false, 0, 0);
    ctx.fillStyle = `rgba(239, 68, 68, ${0.42 * (1 - dtRatio)})`;
    ctx.fillRect(-p.w / 2 - 2, -p.h / 2 - 4, p.w + 4, p.h + 6);
    ctx.restore();

    // Rising soul/ghost effect
    ctx.save();
    ctx.globalAlpha = Math.max(0, (1 - dtRatio) * 0.9);
    const ghostY = sy - dtRatio * 34;
    const rg = ctx.createRadialGradient(cx, ghostY, 2, cx, ghostY, 16);
    rg.addColorStop(0, 'rgba(186, 230, 253, 0.55)');
    rg.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(cx, ghostY, 16, 0, Math.PI * 2); ctx.fill();
    ctx.font = '15px "TerraGrowPixelSerif", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('👻', cx, ghostY + 5);
    ctx.restore();
  } else if (p.respawnAnimUntil && nowAnim < p.respawnAnimUntil) {
    const rt = 1 - (p.respawnAnimUntil - nowAnim) / 420;
    const sc = 0.6 + 0.4 * Math.sin(rt * Math.PI * 0.5);
    const cx = sx + p.w / 2;
    const cy = sy + p.h / 2;
    ctx.save();
    const rg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 24);
    rg.addColorStop(0, `rgba(56, 189, 248, ${0.5 * (1 - rt)})`);
    rg.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    drawCharacterSprite(ctx, -p.w / 2, -p.h / 2, p.facing, p.walkPhase, p.punchAnim, false, p.punchAngle, p.punchDist);
    ctx.restore();
  } else {
    drawCharacterSprite(ctx, sx, sy, p.facing, p.walkPhase, p.punchAnim, false, p.punchAngle, p.punchDist);
  }

  // Nameplate (Compact, higher above crown, glowing RGB!)
  const nowName = performance.now();
  const hue = (nowName * 0.16) % 360;
  const nameX = sx + p.w / 2;
  const nameY = sy - 20;
  ctx.save();
  ctx.font = '10px "TerraGrowPixelSerif", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  ctx.fillText(p.name, nameX + 0.8, nameY + 0.8);
  const twName = Math.max(24, ctx.measureText(p.name).width);
  const rgbGrad = ctx.createLinearGradient(nameX - twName / 2, nameY, nameX + twName / 2, nameY);
  rgbGrad.addColorStop(0, `hsl(${hue}, 100%, 70%)`);
  rgbGrad.addColorStop(0.5, `hsl(${(hue + 75) % 360}, 100%, 72%)`);
  rgbGrad.addColorStop(1, `hsl(${(hue + 150) % 360}, 100%, 70%)`);
  ctx.shadowColor = `hsl(${(hue + 60) % 360}, 100%, 60%)`;
  ctx.shadowBlur = 7;
  ctx.fillStyle = rgbGrad;
  ctx.fillText(p.name, nameX, nameY);
  ctx.restore();

  drawHealthBar(ctx, sx + p.w / 2, sy - 29, p.hp, p.maxHp);

  // Chat bubble
  if (state.chatBubbles.length > 0) {
    const latest = state.chatBubbles[state.chatBubbles.length - 1];
    drawChatBubble(ctx, sx + p.w / 2, sy - 33, latest.text, false);
  }
}

function render() {
  const w = getWorld();
  if (!w) return;
  const now = Date.now();
  drawSkyAndWeather(now);
  const z = state.camera.zoom || 1;
  const viewW = canvas.width / z;
  const viewH = canvas.height / z;
  const startX = Math.max(0, Math.floor(state.camera.x / TILE) - 1);
  const endX = Math.min(WORLD_W - 1, Math.ceil((state.camera.x + viewW) / TILE) + 1);
  const startY = Math.max(0, Math.floor(state.camera.y / TILE) - 1);
  const endY = Math.min(WORLD_H - 1, Math.ceil((state.camera.y + viewH) / TILE) + 1);

  ctx.save();
  ctx.scale(z, z);

  // 1. Background tiles + Depth Shading
  for (let y = startY; y <= endY; y++) {
    const depthDark = Math.max(0, Math.min(0.45, (y - SURFACE_Y) * 0.015));
    for (let x = startX; x <= endX; x++) {
      const bgId = w.bg[y][x];
      if (bgId !== T.BG_NONE && spriteCache['tile_' + bgId]) {
        const sx = x * TILE - state.camera.x;
        const sy = y * TILE - state.camera.y;
        ctx.drawImage(spriteCache['tile_' + bgId], sx, sy, TILE, TILE);
        if (depthDark > 0) {
          ctx.fillStyle = `rgba(5, 10, 20, ${depthDark})`;
          ctx.fillRect(sx, sy, TILE, TILE);
        }
      }
    }
  }

  // 2. Area Lock Auras (per-tile owned tint so later locks wrap around earlier ones)
  if (w.locks && w.locks.length > 0) {
    w.locks.forEach((lk, idx) => {
      const col = lk.color || '#60a5fa';
      ctx.fillStyle = col + '22';
      if (Array.isArray(lk.tiles) && lk.tiles.length > 0) {
        for (let i = 0; i < lk.tiles.length; i++) {
          const pair = lk.tiles[i];
          if (!Array.isArray(pair)) continue;
          const x = pair[0] | 0;
          const y = pair[1] | 0;
          if (x < startX || x > endX || y < startY || y > endY) continue;
          if (isTileOwnedByLockIndex(w, idx, x, y)) {
            ctx.fillRect(x * TILE - state.camera.x, y * TILE - state.camera.y, TILE, TILE);
          }
        }
      } else {
        const minX = Math.max(startX, lk.x - lk.radius);
        const maxX = Math.min(endX, lk.x + lk.radius);
        const minY = Math.max(startY, lk.y - lk.radius);
        const maxY = Math.min(endY, lk.y + lk.radius);
        for (let y = minY; y <= maxY; y++) {
          for (let x = minX; x <= maxX; x++) {
            if (isTileOwnedByLockIndex(w, idx, x, y)) {
              ctx.fillRect(x * TILE - state.camera.x, y * TILE - state.camera.y, TILE, TILE);
            }
          }
        }
      }
    });
  }

  // 3. Foreground tiles + Edge Lighting + Soft Glows + Cracks
  for (let y = startY; y <= endY; y++) {
    for (let x = startX; x <= endX; x++) {
      const fgId = w.fg[y][x];
      if (fgId !== T.AIR && spriteCache['tile_' + fgId]) {
        const sx = x * TILE - state.camera.x;
        const sy = y * TILE - state.camera.y;
        const isEntDoor = (fgId === T.DOOR && x === w.spawnX && y === w.spawnY);
        const _itMeta = TILE_TO_ITEM[fgId];
        const isTallTree = !!(_itMeta && _itMeta.tallTree);
        const isTallDecor = !!(_itMeta && _itMeta.tallDecor);
        const drawW = isTallTree ? Math.round(TILE * 1.48) : (isTallDecor ? Math.round(TILE * 1.08) : TILE);
        const drawH = isTallTree ? Math.round(TILE * 1.56) : (isTallDecor ? Math.round(TILE * 1.24) : TILE);
        const drawOx = Math.round((TILE - drawW) / 2);
        const drawOy = TILE - drawH;
        const sw = (fgId === T.PINE_TREE || (_itMeta && _itMeta.swayOnPass)) ? state.tileSwayMap[`${x},${y}`] : null;
        if (sw && sw.amp > 0.01) {
          const ang = Math.sin(sw.phase) * 0.14 * sw.amp + (sw.dir || 1) * 0.05 * sw.amp;
          ctx.save();
          ctx.translate(sx + TILE / 2, sy + TILE);
          ctx.rotate(ang);
          ctx.drawImage(spriteCache['tile_' + fgId], -drawW / 2, -drawH, drawW, drawH);
          ctx.restore();
        } else if (fgId === T.WOOD_GATE) {
          const gk = `${x},${y}`;
          const gateCfg = w.gates && w.gates[gk];
          const isOwnerOnly = !!(gateCfg && gateCfg.ownerOnly);
          const ga = state.gateAnimMap[gk];
          const prog = ga ? ga.prog : 0;
          const frame = prog >= 0.78 ? 3 : prog >= 0.45 ? 2 : prog >= 0.16 ? 1 : 0;
          const gSprite = spriteCache[(isOwnerOnly ? 'wood_gate_lock_' : 'wood_gate_pub_') + frame] || spriteCache['tile_' + fgId];
          ctx.drawImage(gSprite, sx, sy, TILE, TILE);
        } else {
          let _tileSpr = isEntDoor ? spriteCache['tile_entrance_door'] : spriteCache['tile_' + fgId];
          let _dW = drawW, _dH = drawH, _dOx = drawOx, _dOy = drawOy;
          if (_itMeta && _itMeta.verticalAutoTile) {
            const _hasAbove = y > 0 && w.fg[y - 1][x] === fgId;
            const _hasBelow = y < WORLD_H - 1 && w.fg[y + 1][x] === fgId;
            let _vKey = '_single';
            if (_hasAbove && _hasBelow) {
              let _distTop = 0;
              for (let _yy = y - 1; _yy >= 0 && w.fg[_yy][x] === fgId; _yy--) _distTop++;
              _vKey = (_distTop % 2 === 1) ? '_mid' : '_mid_flip';
            } else if (_hasAbove) {
              _vKey = '_bottom';
            } else if (_hasBelow) {
              _vKey = '_top';
            }
            if (spriteCache['tile_' + fgId + _vKey]) {
              _tileSpr = spriteCache['tile_' + fgId + _vKey];
              _dW = Math.round(TILE * 1.5);
              _dH = TILE;
              _dOx = Math.round((TILE - _dW) / 2);
              _dOy = 0;
            }
          }
          ctx.drawImage(_tileSpr, sx + _dOx, sy + _dOy, _dW, _dH);
        }
        if (isEntDoor) {
          const pPulse = 0.25 + 0.25 * Math.sin(now * 0.005);
          ctx.fillStyle = `rgba(125, 211, 252, ${pPulse})`;
          ctx.fillRect(sx + 12, sy + 11, 8, 16);
        }
        if (w.weather && w.weather !== 'sunny' && w.weather !== 'terragrow' && _itMeta && _itMeta.type === 'weather' && _itMeta.weatherId === w.weather) {
          const pulse = 0.55 + 0.35 * Math.sin(now * 0.005);
          ctx.save();
          ctx.strokeStyle = `rgba(255, 224, 102, ${pulse.toFixed(2)})`;
          ctx.lineWidth = 2.2;
          ctx.strokeRect(sx - 1, sy - 1, TILE + 2, TILE + 2);
          ctx.restore();
        }

        // Top sunlight edge highlight if air is above solid ground
        if (y > 0 && w.fg[y - 1][x] === T.AIR && isSolid(fgId)) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.fillRect(sx, sy, TILE, 2);
        }

        // 100% Official 4-Layer Growtopia Animations for Unstable Tesseract & MAGPLANT 5000
        if (fgId === T.UNSTABLE_TESSERACT) {
          const utFrame = getGtAnimImg((Math.floor(now * 0.005 + x + y) % 2 === 0) ? 'ut_2' : 'ut_3');
          if (utFrame) {
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(utFrame, sx, sy, TILE, TILE);
            ctx.restore();
          }
        } else if (fgId === T.MAGPLANT) {
          const magLed = getGtAnimImg('mag_2');
          const magScan = getGtAnimImg('mag_3');
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          if (magLed) ctx.drawImage(magLed, sx, sy, TILE, TILE);
          if (magScan) {
            const scanPhase = ((now * 0.0022) + x * 0.17) % 1;
            ctx.globalAlpha = 0.42 + 0.58 * Math.sin(scanPhase * Math.PI);
            ctx.drawImage(magScan, sx, sy - Math.round(Math.sin(scanPhase * Math.PI) * 2), TILE, TILE);
          }
          ctx.restore();
        }

        // Soft radial glow for themed lanterns
        if (_itMeta && _itMeta.glowColor) {
          const lPulse = 0.17 + 0.07 * Math.sin(now * 0.0055 + x * 1.3 + y);
          const lrg = ctx.createRadialGradient(sx + 16, sy + 14, 3, sx + 16, sy + 14, 42);
          lrg.addColorStop(0, `rgba(${_itMeta.glowColor}, ${lPulse})`);
          lrg.addColorStop(1, `rgba(${_itMeta.glowColor}, 0)`);
          ctx.fillStyle = lrg;
          ctx.fillRect(sx - 26, sy - 28, 84, 84);
        }

        // Soft radial glow for luminous blocks (Torch, Lava, Chandelier, Laser Grid, Sorcerer, Locks)
        if (fgId === T.TORCH || fgId === T.LAVA || fgId === T.CHANDELIER || fgId === T.LASER_GRID || fgId === T.SORCERER || fgId === T.WORLD_LOCK || fgId === T.DIAMOND_LOCK || fgId === T.GEM_LOCK || fgId === T.EMERALD_LOCK) {
          const glowCol = fgId === T.TORCH || fgId === T.LAVA ? '251, 146, 60' :
                          fgId === T.CHANDELIER || fgId === T.WORLD_LOCK ? '250, 204, 21' :
                          fgId === T.LASER_GRID || fgId === T.EMERALD_LOCK ? '52, 211, 153' :
                          fgId === T.SORCERER ? '192, 132, 252' : '56, 189, 248';
          const pulse = 0.14 + 0.06 * Math.sin(now * 0.005 + x + y);
          const rg = ctx.createRadialGradient(sx + 16, sy + 16, 4, sx + 16, sy + 16, 36);
          rg.addColorStop(0, `rgba(${glowCol}, ${pulse})`);
          rg.addColorStop(1, `rgba(${glowCol}, 0)`);
          ctx.fillStyle = rg;
          ctx.fillRect(sx - 20, sy - 20, 72, 72);
        }

        // Crown-style twinkling pixel glints for DL, EL, GL placed in world
        if (fgId === T.DIAMOND_LOCK || fgId === T.EMERALD_LOCK || fgId === T.GEM_LOCK) {
          const lockGlints = [
            { x: 4, y: 5, p: 0.3 },
            { x: 27, y: 7, p: 1.9 },
            { x: 6, y: 24, p: 3.5 },
            { x: 26, y: 22, p: 5.0 }
          ];
          const glintTip = fgId === T.EMERALD_LOCK ? '#86efac' : (fgId === T.GEM_LOCK ? '#67e8f9' : '#bae6fd');
          for (let gi = 0; gi < lockGlints.length; gi++) {
            const gl = lockGlints[gi];
            const pulse = Math.pow(Math.max(0, Math.sin(now * 0.0044 + gl.p + x * 0.7 + y * 0.9)), 3);
            if (pulse > 0.14) {
              const gx = Math.round(sx + gl.x);
              const gy = Math.round(sy + gl.y);
              ctx.save();
              ctx.globalAlpha = Math.min(1, pulse);
              if (pulse > 0.55) {
                ctx.fillStyle = glintTip;
                ctx.fillRect(gx - 2, gy, 1, 1); ctx.fillRect(gx + 2, gy, 1, 1);
                ctx.fillRect(gx, gy - 2, 1, 1); ctx.fillRect(gx, gy + 2, 1, 1);
              }
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(gx - 1, gy, 3, 1);
              ctx.fillRect(gx, gy - 1, 1, 3);
              ctx.restore();
            }
          }
        }

        const dmgInfo = state.damageMap[`${x},${y}`];
        if (dmgInfo && dmgInfo.dmg > 0) {
          const it = TILE_TO_ITEM[fgId];
          const ratio = Math.min(1, dmgInfo.dmg / (it ? it.hp : 4));
          ctx.strokeStyle = 'rgba(0,0,0,0.78)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sx + 6, sy + 6); ctx.lineTo(sx + 16, sy + 16);
          if (ratio > 0.35) ctx.lineTo(sx + 25, sy + 11);
          if (ratio > 0.65) { ctx.moveTo(sx + 16, sy + 16); ctx.lineTo(sx + 10, sy + 27); }
          ctx.stroke();
        }
      }
    }
  }

  // 4. Trees
  for (const key in w.trees) {
    const [tx, ty] = key.split(',').map(Number);
    if (tx >= startX && tx <= endX && ty >= startY && ty <= endY) {
      drawTree(tx, ty, w.trees[key], now);
    }
  }

  // 5. Drops
  state.drops.forEach((d) => {
    const sx = d.x - state.camera.x;
    const sy = d.y - state.camera.y + Math.sin(now * 0.007 + d.x) * 2.5;
    if (d.kind === 'gem') {
      ctx.fillStyle = d.amount >= 20 ? '#22c55e' : d.amount >= 10 ? '#ef4444' : d.amount >= 5 ? '#38bdf8' : '#ffd166';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 7); ctx.lineTo(sx + 6, sy); ctx.lineTo(sx, sy + 7); ctx.lineTo(sx - 6, sy);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
    } else {
      const bx = Math.round(sx - 11);
      const by = Math.round(sy - 11);
      ctx.save();
      ctx.fillStyle = 'rgba(10, 24, 40, 0.52)';
      ctx.beginPath();
      ctx.roundRect(bx, by, 22, 22, 3.5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(126, 224, 255, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.drawImage(getItemIconCanvas(d.itemId), bx + 3, by + 3, 16, 16);
      const amtStr = String(d.amount || 1);
      ctx.font = '8px "TerraGrowPixelSerif", Georgia, serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.92)';
      ctx.strokeText(amtStr, bx + 20.5, by + 20.5);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(amtStr, bx + 20.5, by + 20.5);
      ctx.restore();
    }
  });

  // 5.5 Wing & Shoe Light Beams
  state.trailBeams.forEach((b) => {
    const alpha = Math.max(0, Math.min(1, b.life / (b.maxLife || 0.34)));
    const x1 = b.x1 - state.camera.x, y1 = b.y1 - state.camera.y;
    const x2 = b.x2 - state.camera.x, y2 = b.y2 - state.camera.y;
    ctx.save();
    if (b.outerColor && b.innerColor) {
      ctx.lineCap = 'square';
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.outerColor;
      ctx.lineWidth = 8.5 * alpha;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = b.innerColor;
      ctx.lineWidth = 4.2 * alpha;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    } else {
      ctx.lineCap = 'round';
      ctx.strokeStyle = b.isBlack ? `rgba(15, 15, 20, ${alpha * 0.72})` : `rgba(220, 38, 38, ${alpha * 0.55})`;
      ctx.lineWidth = 6 * alpha;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = b.isBlack ? `rgba(39, 10, 15, ${alpha * 0.9})` : `rgba(248, 113, 113, ${alpha * 0.92})`;
      ctx.lineWidth = 2.2 * alpha;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    ctx.restore();
  });

  // 6. Player
  drawRemotePlayers();
  drawPlayer();

  // 6.9 Official 10-frame Growtopia White Puff Cloud Bursts (particles.png Row 0)
  if (state.puffAnims && state.puffAnims.length) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    state.puffAnims.forEach((pf) => {
      const fi = Math.min(9, Math.floor((pf.t / pf.dur) * 10));
      const im = getGtAnimImg('gt_puff_' + fi);
      if (im && im.complete && im.naturalWidth) {
        const px = Math.round(pf.x - state.camera.x - pf.sz / 2);
        const py = Math.round(pf.y - state.camera.y - pf.sz / 2);
        ctx.drawImage(im, px, py, pf.sz, pf.sz);
      }
    });
    ctx.restore();
  }

  // 7. Particles (in world space, with luminous light halos)
  state.particles.forEach((pt) => {
    const px = pt.x - state.camera.x;
    const py = pt.y - state.camera.y;
    ctx.globalAlpha = Math.min(1, Math.max(0, pt.life * 2));
    if (pt.glow) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.min(0.32, Math.max(0, pt.life * 0.55));
      ctx.beginPath(); ctx.arc(px + pt.size / 2, py + pt.size / 2, pt.size * 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = Math.min(1, Math.max(0, pt.life * 2));
    }
    if (pt.sprite) {
      ctx.imageSmoothingEnabled = false;
      if (pt.rot) {
        ctx.save();
        ctx.translate(px + pt.size / 2, py + pt.size / 2);
        ctx.rotate(pt.rot);
        ctx.drawImage(pt.sprite, -pt.size / 2, -pt.size / 2, pt.size, pt.size);
        ctx.restore();
      } else {
        ctx.drawImage(pt.sprite, px, py, pt.size, pt.size);
      }
    } else {
      ctx.fillStyle = pt.color;
      ctx.fillRect(px, py, pt.size, pt.size);
    }
  });
  ctx.globalAlpha = 1;

  // 7.5 Area Lock Borders (SL, BL, HL - wraps around earlier players' locks and sits ON TOP of blocks)
  if (w.locks && w.locks.length > 0) {
    w.locks.forEach((lk, idx) => {
      const col = lk.color || '#60a5fa';
      const perimeter = new Path2D();
      let badgeAnchor = null;
      const traceTile = (x, y) => {
        if (!isTileOwnedByLockIndex(w, idx, x, y)) return;
        const sx = x * TILE - state.camera.x;
        const sy = y * TILE - state.camera.y;
        if (!badgeAnchor) badgeAnchor = { sx, sy };
        if (!isTileOwnedByLockIndex(w, idx, x, y - 1)) {
          perimeter.moveTo(sx, sy); perimeter.lineTo(sx + TILE, sy);
        }
        if (!isTileOwnedByLockIndex(w, idx, x, y + 1)) {
          perimeter.moveTo(sx, sy + TILE); perimeter.lineTo(sx + TILE, sy + TILE);
        }
        if (!isTileOwnedByLockIndex(w, idx, x - 1, y)) {
          perimeter.moveTo(sx, sy); perimeter.lineTo(sx, sy + TILE);
        }
        if (!isTileOwnedByLockIndex(w, idx, x + 1, y)) {
          perimeter.moveTo(sx + TILE, sy); perimeter.lineTo(sx + TILE, sy + TILE);
        }
      };
      if (Array.isArray(lk.tiles) && lk.tiles.length > 0) {
        for (let i = 0; i < lk.tiles.length; i++) {
          const pair = lk.tiles[i];
          if (Array.isArray(pair)) traceTile(pair[0] | 0, pair[1] | 0);
        }
      } else {
        const minX = Math.max(0, lk.x - lk.radius);
        const maxX = Math.min(WORLD_W - 1, lk.x + lk.radius);
        const minY = Math.max(0, lk.y - lk.radius);
        const maxY = Math.min(WORLD_H - 1, lk.y + lk.radius);
        for (let y = minY; y <= maxY; y++) {
          for (let x = minX; x <= maxX; x++) {
            traceTile(x, y);
          }
        }
      }
      if (!badgeAnchor) return;
      ctx.save();
      ctx.lineCap = 'square';
      // Outer dark contrast border so it pops on any block or sky
      ctx.strokeStyle = 'rgba(8, 13, 24, 0.88)';
      ctx.lineWidth = 5;
      ctx.stroke(perimeter);
      // Main glowing colored border
      ctx.shadowColor = col;
      ctx.shadowBlur = 10;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.6;
      ctx.stroke(perimeter);
      ctx.shadowBlur = 0;
      // Subtle white dashed highlight along the exact perimeter
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.lineWidth = 1.2;
      ctx.stroke(perimeter);
      ctx.setLineDash([]);
      ctx.restore();
    });
  }

  // 7.5 Wrench Configurable Indicators
  if (state.selectedItem === 'wrench') {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let wy = startY; wy <= endY; wy++) {
      for (let wx = startX; wx <= endX; wx++) {
        if (!isTileWrenchConfigurable(w, wx, wy)) continue;
        const cx = wx * TILE + 16 - state.camera.x;
        const cy = wy * TILE + 16 - state.camera.y + Math.sin(now * 0.006 + wx + wy) * 1.0;
        ctx.fillStyle = 'rgba(10, 24, 40, 0.9)';
        ctx.beginPath();
        ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.font = '10px "TerraGrowPixelSerif", Georgia, serif';
        ctx.fillText('🔧', cx, cy + 0.5);
      }
    }
    ctx.restore();
  }

  // 8. Hover Box & Sign Tooltip
  const mtx = state.mouse.worldTileX, mty = state.mouse.worldTileY;
  if (mtx >= 0 && mtx < WORLD_W && mty >= 0 && mty < WORLD_H) {
    const st = getPlayerStats();
    const pcx = (state.player.x + state.player.w / 2) / TILE;
    const pcy = (state.player.y + state.player.h / 2) / TILE;
    const inReach = isTileInReach(mtx, mty);
    ctx.strokeStyle = inReach ? 'rgba(255, 224, 102, 0.92)' : 'rgba(255, 107, 107, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(mtx * TILE - state.camera.x + 1, mty * TILE - state.camera.y + 1, TILE - 2, TILE - 2);

    // Lock range preview when holding SL, BL, or HL (wraps around existing other-player locks)
    const selItem = ITEMS[state.selectedItem];
    if (selItem && selItem.type === 'lock' && selItem.lockRadius && inReach && canPlayerEditTile(w, mtx, mty, state.player.name, state.playerUid, true)) {
      const pr = selItem.lockRadius;
      const minX = Math.max(0, mtx - pr), maxX = Math.min(WORLD_W - 1, mtx + pr);
      const minY = Math.max(0, mty - pr), maxY = Math.min(WORLD_H - 1, mty + pr);
      const isPrevOwned = (px, py) => {
        if (px < minX || px > maxX || py < minY || py > maxY) return false;
        if (px === w.spawnX && py === w.spawnY) return false;
        return canPlayerEditTile(w, px, py, state.player.name, state.playerUid);
      };
      const pPath = new Path2D();
      ctx.save();
      ctx.fillStyle = selItem.color + '20';
      for (let py = minY; py <= maxY; py++) {
        for (let px = minX; px <= maxX; px++) {
          if (!isPrevOwned(px, py)) continue;
          const sx = px * TILE - state.camera.x;
          const sy = py * TILE - state.camera.y;
          ctx.fillRect(sx, sy, TILE, TILE);
          if (!isPrevOwned(px, py - 1)) { pPath.moveTo(sx, sy); pPath.lineTo(sx + TILE, sy); }
          if (!isPrevOwned(px, py + 1)) { pPath.moveTo(sx, sy + TILE); pPath.lineTo(sx + TILE, sy + TILE); }
          if (!isPrevOwned(px - 1, py)) { pPath.moveTo(sx, sy); pPath.lineTo(sx, sy + TILE); }
          if (!isPrevOwned(px + 1, py)) { pPath.moveTo(sx + TILE, sy); pPath.lineTo(sx + TILE, sy + TILE); }
        }
      }
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = selItem.color;
      ctx.lineWidth = 2.5;
      ctx.stroke(pPath);
      ctx.restore();
    }



    // Show sign text or Weather Machine name on hover
    const sk = `${mtx},${mty}`;
    const hoverTileIt = TILE_TO_ITEM[w.fg[mty][mtx]];
    if (w.fg[mty][mtx] === T.SIGN && w.signs && w.signs[sk]) {
      const txt = w.signs[sk];
      ctx.font = '13px "TerraGrowPixelSerif", Georgia, serif';
      const tw = ctx.measureText(txt).width + 16;
      const bx = mtx * TILE - state.camera.x + 16 - tw / 2;
      const by = mty * TILE - state.camera.y - 30;
      ctx.fillStyle = 'rgba(12, 28, 46, 0.94)';
      ctx.beginPath(); ctx.roundRect(bx, by, tw, 24, 7); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      ctx.fillText(txt, bx + tw / 2, by + 16);
    } else if (hoverTileIt && hoverTileIt.type === 'weather') {
      const wMeta = WEATHERS[hoverTileIt.weatherId];
      const isActive = w.weather === hoverTileIt.weatherId;
      const txt = `${wMeta ? wMeta.icon : '🌦️'} ${wMeta ? wMeta.name : hoverTileIt.name}${isActive ? ' (Aktif ✓)' : ''}`;
      ctx.font = '12px "TerraGrowPixelSerif", Georgia, serif';
      const tw = ctx.measureText(txt).width + 16;
      const bx = mtx * TILE - state.camera.x + 16 - tw / 2;
      const by = mty * TILE - state.camera.y - 28;
      ctx.fillStyle = isActive ? 'rgba(26, 48, 28, 0.95)' : 'rgba(22, 16, 12, 0.92)';
      ctx.beginPath(); ctx.roundRect(bx, by, tw, 22, 6); ctx.fill();
      ctx.strokeStyle = isActive ? '#6ef2a0' : '#ffd166'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = isActive ? '#bbf7d0' : '#fef3c7'; ctx.textAlign = 'center';
      ctx.fillText(txt, bx + tw / 2, by + 15);
    }
  }

  // 9. Floating Texts
  ctx.textAlign = 'center';
  state.floatingTexts.forEach((ft) => {
    ctx.font = `${ft.size || 12}px "TerraGrowPixelSerif", Georgia, serif`;
    ctx.globalAlpha = Math.min(1, ft.life * 1.4);
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillText(ft.text, ft.x - state.camera.x + 1, ft.y - state.camera.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x - state.camera.x, ft.y - state.camera.y);
  });
  ctx.globalAlpha = 1;

  ctx.restore();
  // Weather overlay in screen space
  drawForegroundWeather();
}
