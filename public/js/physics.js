'use strict';

// ============================================================
// 11. PHYSICS & UPDATE
// ============================================================
function update(dt) {
  const w = getWorld();
  if (!w) return;
  const p = state.player;
  const st = getPlayerStats();

  // Clouds
  state.clouds.forEach((c) => {
    c.x += c.speed * dt;
    if (c.x > WORLD_W * TILE + 150) c.x = -160;
  });

  // Weather particles
  const wth = w.weather || 'sunny';
  if (wth !== 'sunny') {
    state.weatherParticles.forEach((wp) => {
      if (wth === 'rain') {
        wp.y += 420 * wp.speed * dt;
        wp.x -= 95 * dt;
      } else if (wth === 'snow') {
        wp.y += 55 * wp.speed * dt;
        wp.x += Math.sin(Date.now() * 0.002 + wp.y * 0.02) * 28 * dt;
      } else if (wth === 'warp') {
        wp.x -= 540 * wp.speed * dt;
      } else if (wth === 'spooky') {
        wp.y -= 28 * wp.speed * dt;
        wp.x += Math.sin(Date.now() * 0.003 + wp.x) * 30 * dt;
      }
      if (wp.y > canvas.height + 10) { wp.y = -10; wp.x = Math.random() * canvas.width; }
      if (wp.y < -15) { wp.y = canvas.height + 10; wp.x = Math.random() * canvas.width; }
      if (wp.x < -20) { wp.x = canvas.width + 10; wp.y = Math.random() * canvas.height; }
      if (wp.x > canvas.width + 20) { wp.x = -10; }
    });
  }

  const nowDeath = Date.now();
  let isDying = false;
  if (p.deadUntil) {
    if (nowDeath < p.deadUntil) {
      isDying = true;
    } else {
      p.deadUntil = 0;
      p.hp = p.maxHp;
      p.invulnUntil = nowDeath + 1000;
      p.respawnAnimUntil = nowDeath + 420;
      respawnPlayer(true);
      spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#38bdf8', 14);
    }
  }

  if (!isDying) {
  const triggerLavaHit = (bVx, bVy) => {
    p.vx = bVx;
    p.vy = bVy;
    p.onGround = false;
    p.lavaBounceUntil = Date.now() + 220;
    if (damagePlayer(1, '💀 Lavda yandın! Başlangıca döndün.')) {
      spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#f97316', 10);
      spawnFloatingText(p.x + p.w / 2, p.y - 6, '-1 Can!', '#ff6b6b');
    }
  };

  // Horizontal movement (keep brief bounce impulse after touching lava)
  const moveSpeed = 215 * st.speedMult;
  if (Date.now() >= (p.lavaBounceUntil || 0)) {
    if (state.keys.left && !state.keys.right) {
      p.vx = -moveSpeed;
      p.facing = -1;
      p.walkPhase += dt * 13;
    } else if (state.keys.right && !state.keys.left) {
      p.vx = moveSpeed;
      p.facing = 1;
      p.walkPhase += dt * 13;
    } else {
      p.vx *= Math.pow(0.72, dt * 60);
      if (Math.abs(p.vx) < 4) p.vx = 0;
    }
  } else {
    p.vx *= Math.pow(0.94, dt * 60);
  }

  // Gravity + Wing Glide (holding W / Jump) + Official Slow Fall (Legendary/Da Vinci/Dragon Knight/Rocket)
  const isGliding = !p.onGround && state.keys.jump && st.doubleJump && p.vy > 0;
  const isSlowFalling = !p.onGround && st.slowFall && p.vy > 0;
  p.vy += (isGliding ? (st.slowFall ? 220 : 320) : (isSlowFalling ? 520 : 1180)) * dt;
  const maxFall = isGliding ? (st.slowFall ? 68 : 95) : (isSlowFalling ? 185 : 640);
  if (p.vy > maxFall) p.vy = maxFall;

  // Move X
  p.x += p.vx * dt;
  if (p.x < 0) p.x = 0;
  if (p.x + p.w > WORLD_W * TILE) p.x = WORLD_W * TILE - p.w;

  const minY = Math.floor((p.y + 2) / TILE);
  const maxY = Math.floor((p.y + p.h - 2) / TILE);
  if (p.vx > 0) {
    const rt = Math.floor((p.x + p.w) / TILE);
    for (let ty = minY; ty <= maxY; ty++) {
      if (ty >= 0 && ty < WORLD_H && rt < WORLD_W && isTileSolidForPlayer(w, rt, ty)) {
        p.x = rt * TILE - p.w - 0.05;
        if (w.fg[ty][rt] === T.LAVA) {
          triggerLavaHit(-290, Math.min(p.vy, -190));
        } else {
          p.vx = 0;
        }
        break;
      }
    }
  } else if (p.vx < 0) {
    const lt = Math.floor(p.x / TILE);
    for (let ty = minY; ty <= maxY; ty++) {
      if (ty >= 0 && ty < WORLD_H && lt >= 0 && isTileSolidForPlayer(w, lt, ty)) {
        p.x = (lt + 1) * TILE + 0.05;
        if (w.fg[ty][lt] === T.LAVA) {
          triggerLavaHit(290, Math.min(p.vy, -190));
        } else {
          p.vx = 0;
        }
        break;
      }
    }
  }

  // Move Y
  const wasOnGround = p.onGround;
  const prevBottom = p.y + p.h;
  p.y += p.vy * dt;
  p.onGround = false;

  const minX = Math.floor((p.x + 3) / TILE);
  const maxX = Math.floor((p.x + p.w - 3) / TILE);

  if (p.vy >= 0) {
    const bt = Math.floor((p.y + p.h) / TILE);
    for (let tx = minX; tx <= maxX; tx++) {
      if (bt >= 0 && bt < WORLD_H && tx >= 0 && tx < WORLD_W) {
        const tId = w.fg[bt][tx];
        const _owIt = TILE_TO_ITEM[tId]; const isOneWayHit = (tId === T.PLATFORM || (_owIt && _owIt.oneWay)) && prevBottom <= bt * TILE + 6;
        if (isTileSolidForPlayer(w, tx, bt) || isOneWayHit) {
          p.y = bt * TILE - p.h;
          if (tId === T.PINBALL) {
            p.vy = -610;
            p.onGround = false;
            p.jumpsLeft = st.doubleJump ? 1 : 0;
            SFX.bounce();
            spawnParticles(p.x + p.w / 2, p.y + p.h, '#f472b6', 9);
          } else if (tId === T.LAVA) {
            triggerLavaHit(p.vx * -0.5, -340);
          } else {
            p.vy = 0;
            p.onGround = true;
            p.jumpsLeft = st.doubleJump ? 2 : 1;
          }
          break;
        }
      }
    }
  } else if (p.vy < 0) {
    const tt = Math.floor(p.y / TILE);
    for (let tx = minX; tx <= maxX; tx++) {
      if (tt >= 0 && tt < WORLD_H && tx >= 0 && tx < WORLD_W && isTileSolidForPlayer(w, tx, tt)) {
        p.y = (tt + 1) * TILE + 0.05;
        if (w.fg[tt][tx] === T.LAVA) {
          triggerLavaHit(p.vx * -0.5, 260);
        } else {
          p.vy = 0;
        }
        break;
      }
    }
  }

  // Consume ground jump after walking off a ledge (with brief 80ms coyote-time grace)
  if (p.onGround) {
    p.coyoteTimer = 0.08;
  } else if (p.coyoteTimer > 0) {
    p.coyoteTimer -= dt;
    if (p.coyoteTimer <= 0 && !wasOnGround) {
      const maxMidAir = st.doubleJump ? 1 : 0;
      if (p.jumpsLeft > maxMidAir) p.jumpsLeft = maxMidAir;
    }
  }

  // Interactive Bounce Pads (launch upward on contact) & Royal Thrones (sit after staying briefly on tile)
  if (p.bounceCd > 0) p.bounceCd = Math.max(0, p.bounceCd - dt);
  const _pcxTile = Math.floor((p.x + p.w / 2) / TILE);
  const _pcyTile = Math.floor((p.y + p.h - 4) / TILE);
  let _onChairNow = false;
  if (_pcyTile >= 0 && _pcyTile < WORLD_H && _pcxTile >= 0 && _pcxTile < WORLD_W) {
    const _footTid = w.fg[_pcyTile][_pcxTile];
    const _footMeta = TILE_TO_ITEM[_footTid];
    if (_footMeta && _footMeta.bouncePad && (!p.bounceCd || p.bounceCd <= 0)) {
      p.vy = -660;
      p.onGround = false;
      p.sitting = false;
      p.sitIdleTimer = 0;
      p.jumpsLeft = st.doubleJump ? 1 : 0;
      p.bounceCd = 0.24;
      SFX.bounce();
      spawnParticles(p.x + p.w / 2, p.y + p.h, _footMeta.color || '#38bdf8', 12);
    }
    if (_footMeta && _footMeta.sitChair && p.onGround && !state.keys.left && !state.keys.right && !state.keys.jump && Math.abs(p.vx) < 14) {
      _onChairNow = true;
      p.sitIdleTimer = (p.sitIdleTimer || 0) + dt;
      if (p.sitIdleTimer >= 0.45) {
        p.sitting = true;
        const _chairCenterX = _pcxTile * TILE + (TILE - p.w) / 2;
        p.x += (_chairCenterX - p.x) * Math.min(1, dt * 12);
        p.vx = 0;
      }
    }
  }
  if (!_onChairNow) {
    p.sitting = false;
    p.sitIdleTimer = 0;
  }

  // Check Spikes (instant death) & Lava overlap
  const hMinX = Math.floor((p.x + 3) / TILE), hMaxX = Math.floor((p.x + p.w - 3) / TILE);
  const hMinY = Math.floor((p.y + 4) / TILE), hMaxY = Math.floor((p.y + p.h - 2) / TILE);
  let hitSpike = false;
  for (let ty = hMinY; ty <= hMaxY && !hitSpike; ty++) {
    for (let tx = hMinX; tx <= hMaxX; tx++) {
      if (ty >= 0 && ty < WORLD_H && tx >= 0 && tx < WORLD_W) {
        const tOver = w.fg[ty][tx];
        if (tOver === T.SPIKES) {
          hitSpike = true;
          damagePlayer(p.maxHp, '💀 Dikene bastın! Başlangıca döndün.');
          break;
        } else if (tOver === T.LAVA) {
          p.vy = -320;
          if (damagePlayer(1, '💀 Lavda yandın! Başlangıca döndün.')) {
            spawnFloatingText(p.x + p.w / 2, p.y - 6, '-1 Can!', '#ff6b6b');
          }
        }
      }
    }
  }

  // 2-second out-of-combat health regeneration
  if (p.hp < p.maxHp && Date.now() - (p.lastDamageAt || 0) >= 2000) {
    p.regenTimer = (p.regenTimer || 0) + dt;
    if (p.regenTimer >= 0.4) {
      p.regenTimer = 0;
      p.hp = Math.min(p.maxHp, p.hp + 1);
      spawnParticles(p.x + p.w / 2, p.y + 8, '#4ade80', 4);
    }
  }
  }

  // Fiery Eyes rising ember spark effect
  if (state.equipped.face === 'fiery_eyes' && Math.random() < 0.22) {
    const emberCols = ['#ef4444', '#f97316', '#facc15'];
    state.particles.push({
      x: p.x + (p.facing > 0 ? 9 : 4) + Math.random() * 9,
      y: p.y + 4 + Math.random() * 3,
      vx: (Math.random() - 0.5) * 14,
      vy: -18 - Math.random() * 18,
      color: emberCols[Math.floor(Math.random() * emberCols.length)],
      size: 2,
      life: 0.28 + Math.random() * 0.16,
      glow: true,
      noGravity: true
    });
  }

  // Boots step sparkle & subtle frost crystal block trail
  if (state.equipped.feet && CLOTHING[state.equipped.feet]) {
    const fItem = CLOTHING[state.equipped.feet];
    if (fItem.frostBeam) {
      if (p.onGround && Math.abs(p.vx) > 35) {
        if (Math.random() < 0.20) {
          state.particles.push({
            x: p.x + p.w / 2 - p.facing * (8 + Math.random() * 4),
            y: p.y + p.h - 3.5 - Math.random() * 1.5,
            vx: -p.facing * (14 + Math.random() * 18),
            vy: -2 - Math.random() * 4,
            sprite: getFrostMiniBlockSprite(),
            color: '#a5f3fc',
            size: 7,
            life: 0.42 + Math.random() * 0.16,
            noGravity: true
          });
        }
        if (Math.random() < 0.24) {
          const icySpark = ['#ecfeff', '#67e8f9', '#22d3ee'][Math.floor(Math.random() * 3)];
          state.particles.push({
            x: p.x + p.w / 2 - p.facing * (6 + Math.random() * 7),
            y: p.y + p.h - 3 - Math.random() * 6,
            vx: -p.facing * (10 + Math.random() * 16),
            vy: -16 - Math.random() * 18,
            color: icySpark,
            size: 2.2,
            life: 0.28 + Math.random() * 0.14,
            glow: true,
            noGravity: true
          });
        }
      }

    } else if (p.onGround && Math.abs(p.vx) > 60 && Math.random() < 0.25) {
      spawnParticles(p.x + p.w / 2, p.y + p.h - 2, fItem.color, 1);
    }
  }

  // Flying / Moving Wing Light Beam Trail (crimson & black rays following the player!)
  if (state.equipped.back && CLOTHING[state.equipped.back]) {
    if (state.equipped.back === 'obsidian_phoenix' && (!p.onGround || Math.abs(p.vx) > 40)) {
      const pcxWing = p.x + p.w / 2;
      const pcyWing = p.y + 12;
      // Twin trailing crimson-black light beams from wing tips
      for (const side of [-1, 1]) {
        state.trailBeams.push({
          x1: pcxWing + side * 14,
          y1: pcyWing + (Math.random() - 0.5) * 6,
          x2: pcxWing + side * 14 - p.vx * 0.055 + (Math.random() - 0.5) * 6,
          y2: pcyWing - p.vy * 0.035 + (Math.random() - 0.5) * 6,
          isBlack: Math.random() < 0.38,
          life: 0.34
        });
      }

    } else if (window._GT_WINGS_DATA && window._GT_WINGS_DATA[state.equipped.back]) {
      spawnGtWingParticles(p, state.equipped.back, false);
    } else if (!p.onGround && Math.random() < 0.4) {
      const wObj = CLOTHING[state.equipped.back];
      state.particles.push({
        x: p.x + p.w / 2 + (Math.random() - 0.5) * 20,
        y: p.y + 14,
        vx: -p.vx * 0.15,
        vy: 20 + Math.random() * 25,
        size: 2.5 + Math.random() * 2.5,
        color: wObj.trail || '#fff',
        glow: true,
        life: 0.35 + Math.random() * 0.2
      });
    }
  }

  // Punch hold
  if (p.punchAnim > 0) p.punchAnim = Math.max(0, p.punchAnim - dt);
  if (p.punchCooldown > 0) p.punchCooldown = Math.max(0, p.punchCooldown - dt);
  if (!isDying && (state.mouse.down || state.mouse.rightDown) && p.punchCooldown <= 0) {
    interactAtTile(state.mouse.worldTileX, state.mouse.worldTileY, state.mouse.rightDown);
    p.punchCooldown = 0.2;
  }

  // Drops
  const pcx = p.x + p.w / 2, pcy = p.y + p.h / 2;
  for (let i = state.drops.length - 1; i >= 0; i--) {
    const d = state.drops[i];
    d.age += dt;

    const curTx = Math.max(0, Math.min(WORLD_W - 1, Math.floor(d.x / TILE)));
    const curTy = Math.max(0, Math.min(WORLD_H - 1, Math.floor(d.y / TILE)));
    const insidePlacedBlock = !!(w.fg[curTy] && isSolid(w.fg[curTy][curTx]));

    if (insidePlacedBlock) {
      d.vx = 0;
      d.vy = 0;
    } else {
      d.vy += 650 * dt;

      // Horizontal move with solid block collision so drops never clip into neighboring blocks
      d.x += d.vx * dt;
      d.x = Math.max(6, Math.min(WORLD_W * TILE - 6, d.x));
      if (Math.abs(d.vx) > 0.5) {
        const edgeX = d.x + (d.vx > 0 ? 6 : -6);
        const checkTx = Math.max(0, Math.min(WORLD_W - 1, Math.floor(edgeX / TILE)));
        const topCheckTy = Math.max(0, Math.min(WORLD_H - 1, Math.floor((d.y - 5) / TILE)));
        const botCheckTy = Math.max(0, Math.min(WORLD_H - 1, Math.floor((d.y + 5) / TILE)));
        if ((w.fg[topCheckTy] && isSolid(w.fg[topCheckTy][checkTx])) || (w.fg[botCheckTy] && isSolid(w.fg[botCheckTy][checkTx]))) {
          d.x = d.vx > 0 ? checkTx * TILE - 6.1 : (checkTx + 1) * TILE + 6.1;
          d.vx = -d.vx * 0.25;
        }
      }
      d.vx *= Math.pow(0.92, dt * 60);

      // Vertical move with ceiling & floor collision so drops never rise onto an upper block
      d.y += d.vy * dt;
      const dtx = Math.max(0, Math.min(WORLD_W - 1, Math.floor(d.x / TILE)));
      if (d.vy < 0) {
        const topTy = Math.floor((d.y - 6) / TILE);
        if (topTy < 0) {
          d.y = 6; d.vy = 0;
        } else if (w.fg[topTy] && isSolid(w.fg[topTy][dtx])) {
          d.y = (topTy + 1) * TILE + 6.1;
          d.vy = 0;
        }
      } else {
        const dty = Math.floor((d.y + 8) / TILE);
        if (dty >= 0 && dty < WORLD_H && (isSolid(w.fg[dty][dtx]) || w.fg[dty][dtx] === T.PLATFORM || (TILE_TO_ITEM[w.fg[dty][dtx]] && TILE_TO_ITEM[w.fg[dty][dtx]].oneWay))) {
          d.y = dty * TILE - 8;
          d.vy = 0;
        }
      }
    }

    const curCount = d.kind === 'item' ? (state.inventory[d.itemId] || 0) : 0;
    const itemSpace = d.kind === 'item' ? Math.max(0, MAX_ITEM_STACK - curCount) : 9999;
    const bgTileX = Math.max(0, Math.min(WORLD_W - 1, Math.floor(d.x / TILE)));
    const bgTileY = Math.max(0, Math.min(WORLD_H - 1, Math.floor(d.y / TILE)));
    const onSafeBg = !!(w.bg && w.bg[bgTileY] && w.bg[bgTileY][bgTileX] === T.BG_SAFE);
    const isWorldOwner = !(w.lockOwnerId || w.lockOwner) || (w.lockOwnerId ? (w.lockOwnerId === state.playerUid) : (w.lockOwner === state.player.name));
    const canPickupDrop = (itemSpace > 0) && (!onSafeBg || isWorldOwner);

    const dist = Math.hypot(pcx - d.x, pcy - d.y);
    if (canPickupDrop && !d.noVacuum && d.age > 0.22 && dist < 64) {
      d.x += (pcx - d.x) * Math.min(1, dt * 12);
      d.y += (pcy - d.y) * Math.min(1, dt * 12);
    }
    const pickupReady = canPickupDrop && (d.noVacuum
      ? (d.age > 0.15 && Math.abs(pcx - d.x) < 13 && Math.abs(pcy - d.y) < 16)
      : (d.age > 0.18 && dist < 21));
    if (pickupReady) {
      if (d.netDropId && NET.connected) {
        const nowMs = Date.now();
        if (!d.pickupSent || (nowMs - (d.pickupSentAt || 0) > 1200)) {
          d.pickupSent = true;
          d.pickupSentAt = nowMs;
          NET.send({ type: 'drop_pickup', netDropId: d.netDropId, maxTake: itemSpace });
        }
      } else {
        if (d.kind === 'gem') {
          addGems(d.amount);
          SFX.gem();
          spawnFloatingText(d.x, d.y - 6, `+${d.amount} 💎`, '#64e9ff');
          state.drops.splice(i, 1);
        } else {
          const take = Math.min(d.amount, itemSpace);
          if (take > 0) {
            addInv(d.itemId, take);
            SFX.place();
            spawnFloatingText(d.x, d.y - 6, `+${take} ${ITEMS[d.itemId].name}`, '#fff');
            d.amount -= take;
            if (d.amount <= 0) state.drops.splice(i, 1);
            else d.age = -0.35;
          }
        }
        saveGame();
      }
    }
  }

  // Trail Beams lifecycle
  for (let i = state.trailBeams.length - 1; i >= 0; i--) {
    state.trailBeams[i].life -= dt;
    if (state.trailBeams[i].life <= 0) state.trailBeams.splice(i, 1);
  }

  // Particles & Texts
  if (state.puffAnims) {
    for (let i = state.puffAnims.length - 1; i >= 0; i--) {
      state.puffAnims[i].t += dt;
      if (state.puffAnims[i].t >= state.puffAnims[i].dur) state.puffAnims.splice(i, 1);
    }
  }
  if (state.particles.length > 260) state.particles.splice(0, state.particles.length - 260);
  if (state.trailBeams.length > 80) state.trailBeams.splice(0, state.trailBeams.length - 80);
  if (state.puffAnims && state.puffAnims.length > 60) state.puffAnims.splice(0, state.puffAnims.length - 60);
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt; if (!pt.noGravity) pt.vy += 520 * dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.life -= dt; ft.y -= 32 * dt;
    if (ft.life <= 0) state.floatingTexts.splice(i, 1);
  }
  for (let i = state.chatBubbles.length - 1; i >= 0; i--) {
    state.chatBubbles[i].life -= dt;
    if (state.chatBubbles[i].life <= 0) state.chatBubbles.splice(i, 1);
  }

  const now = Date.now();
  for (const k in state.damageMap) {
    if (now - state.damageMap[k].lastHit > 4000) delete state.damageMap[k];
  }

  // Sway passable decorative pine trees when players walk through them
  const triggerSwayForActor = (ax, ay, aw, ah, avx, afacing) => {
    if (Math.abs(avx || 0) < 8) return;
    const x0 = Math.max(0, Math.floor((ax + 2) / TILE));
    const x1 = Math.min(WORLD_W - 1, Math.floor((ax + aw - 2) / TILE));
    const y0 = Math.max(0, Math.floor((ay + 4) / TILE));
    const y1 = Math.min(WORLD_H - 1, Math.floor((ay + ah - 2) / TILE));
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const k = `${tx},${ty}`;
        const _fgSway = w.fg[ty] && w.fg[ty][tx];
        if ((_fgSway && (_fgSway === T.PINE_TREE || (TILE_TO_ITEM[_fgSway] && TILE_TO_ITEM[_fgSway].swayOnPass))) || (w.trees && w.trees[k])) {
          const cur = state.tileSwayMap[k];
          const dir = Math.sign(avx) || afacing || 1;
          if (!cur) {
            state.tileSwayMap[k] = { amp: 0.9, phase: 0, dir };
          } else {
            cur.amp = Math.min(1, cur.amp + dt * 5.5);
            cur.dir = dir;
          }
        }
      }
    }
  };
  triggerSwayForActor(p.x, p.y, p.w, p.h, p.vx, p.facing);
  const rpAlpha = 1 - Math.exp(-15 * dt);
  remotePlayers.forEach((rp) => {
    rp.x += (rp.tx - rp.x) * rpAlpha;
    rp.y += (rp.ty - rp.y) * rpAlpha;
    triggerSwayForActor(rp.x, rp.y, 22, 30, rp.vx || 0, rp.facing || 1);
  });
  for (const k in state.tileSwayMap) {
    const sw = state.tileSwayMap[k];
    sw.phase += dt * 15;
    sw.amp -= dt * 1.65;
    if (sw.amp <= 0) delete state.tileSwayMap[k];
  }

  // Security Gate open/close animation for local & authorized remote players
  const activeGates = new Set();
  const markGatesForActor = (ax, ay, aw, ah, aname, auid) => {
    const x0 = Math.max(0, Math.floor((ax - 4) / TILE));
    const x1 = Math.min(WORLD_W - 1, Math.floor((ax + aw + 4) / TILE));
    const y0 = Math.max(0, Math.floor((ay + 2) / TILE));
    const y1 = Math.min(WORLD_H - 1, Math.floor((ay + ah - 2) / TILE));
    for (let gy = y0; gy <= y1; gy++) {
      for (let gx = x0; gx <= x1; gx++) {
        if (w.fg[gy] && w.fg[gy][gx] === T.WOOD_GATE && canPlayerPassGate(w, gx, gy, aname, auid)) {
          const gk = `${gx},${gy}`;
          activeGates.add(gk);
          if (!state.gateAnimMap[gk]) state.gateAnimMap[gk] = { prog: 0 };
        }
      }
    }
  };
  markGatesForActor(p.x, p.y, p.w, p.h, state.player.name, state.playerUid);
  remotePlayers.forEach((rp) => {
    markGatesForActor(rp.x, rp.y, 22, 30, rp.name, rp.uid);
  });
  for (const gk in state.gateAnimMap) {
    const ga = state.gateAnimMap[gk];
    if (activeGates.has(gk)) {
      ga.prog = Math.min(1, ga.prog + dt * 9.5);
    } else {
      ga.prog = Math.max(0, ga.prog - dt * 6.5);
      if (ga.prog <= 0) delete state.gateAnimMap[gk];
    }
  }

  // Camera with zoom support
  const z = state.camera.zoom || 1;
  const viewW = canvas.width / z;
  const viewH = canvas.height / z;
  const maxCamX = WORLD_W * TILE - viewW;
  const maxCamY = WORLD_H * TILE - viewH;

  const targetCamX = pcx - viewW / 2;
  const targetCamY = pcy - viewH / 2;
  state.camera.x += (targetCamX - state.camera.x) * Math.min(1, dt * 10);
  state.camera.y += (targetCamY - state.camera.y) * Math.min(1, dt * 10);

  if (maxCamX <= 0) state.camera.x = maxCamX / 2;
  else state.camera.x = Math.max(0, Math.min(maxCamX, state.camera.x));

  if (maxCamY <= 0) state.camera.y = maxCamY / 2;
  else state.camera.y = Math.max(0, Math.min(maxCamY, state.camera.y));

  state.mouse.worldTileX = Math.floor((state.mouse.x / z + state.camera.x) / TILE);
  state.mouse.worldTileY = Math.floor((state.mouse.y / z + state.camera.y) / TILE);
}

function tryJump() {
  const p = state.player;
  if (p.deadUntil && Date.now() < p.deadUntil) return;
  const st = getPlayerStats();
  if (p.jumpsLeft > 0) {
    const isDouble = !p.onGround;
    p.vy = (isDouble ? -435 : -460) * st.jumpMult;
    p.onGround = false;
    p.jumpsLeft--;
    const fObjJump = state.equipped.feet ? CLOTHING[state.equipped.feet] : null;
    if (fObjJump && fObjJump.frostBeam) {
      for (const fx of [p.x + 6, p.x + p.w - 6]) {
        state.trailBeams.push({
          x1: fx,
          y1: p.y + p.h,
          x2: fx,
          y2: p.y + p.h + 72,
          outerColor: '#a5f3fc',
          innerColor: '#ffffff',
          life: 0.36,
          maxLife: 0.36
        });
      }
      spawnParticles(p.x + p.w / 2, p.y + p.h, '#67e8f9', 4);
      spawnParticles(p.x + p.w / 2, p.y + p.h, '#ecfeff', 2);
    }
    if (isDouble) {
      SFX.doubleJump();
      const wObj = state.equipped.back ? CLOTHING[state.equipped.back] : null;
      if (wObj && window._GT_WINGS_DATA && window._GT_WINGS_DATA[wObj.id]) {
        spawnGtWingParticles(p, wObj.id, true);
      } else if (!wObj || wObj.id !== 'obsidian_phoenix') {
        spawnParticles(p.x + p.w / 2, p.y + p.h, (wObj && wObj.trail) || '#ffffff', 10);
      }
    } else {
      SFX.jump();
    }
  }
}
