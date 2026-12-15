'use strict';

const remotePlayers = new Map();
const NET = {
  ws: null,
  connected: false,
  playerId: null,
  serverUrl: null,
  lastMoveSent: 0,
  isOnlineOnly() {
    return true;
  },
  updatePill() {
    const el = document.getElementById('btn-online');
    const lbl = document.getElementById('online-status-label');
    if (!el || !lbl) return;
    if (this.connected) {
      const count = remotePlayers.size + 1;
      lbl.textContent = `🟢 Online (${count})`;
    } else {
      lbl.textContent = '🔴 Bağlantı Yok';
    }
  },
  getDefaultUrl() {
    const qp = new URLSearchParams(location.search).get('server');
    if (qp) return qp;
    if ((location.protocol === 'http:' || location.protocol === 'https:') && location.host) {
      return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;
    }
    return 'ws://localhost:3000';
  },
  connect(customUrl) {
    const url = customUrl || this.serverUrl || this.getDefaultUrl();
    if (!url) {
      this._pendingAuthSubmit = null;
      this.updatePill();
      return;
    }
    if (!customUrl && this.ws && (this.ws.readyState === 0 || this.ws.readyState === 1)) return;
    this.serverUrl = url;
    try { if (this.ws) this.ws.close(); } catch (_) {}
    try {
      const ws = new WebSocket(url);
      this.ws = ws;
      ws.onopen = () => {
        if (this.ws !== ws) return;
        this.connected = true;
        this._reconnectAttempt = 0;
        this._manualLogout = false;
        this._kicked = false;
        if (this._reconnectTimer) { clearTimeout(this._reconnectTimer); this._reconnectTimer = null; }
        if (this._pendingAuthSubmit) {
          const req = this._pendingAuthSubmit;
          this._pendingAuthSubmit = null;
          pendingAuthCreds = { username: req.username, password: req.password };
          this.sendAuth(req.mode, { username: req.username, password: req.password, uid: state.playerUid });
        } else {
          const savedAuth = getSavedAuth();
          if (savedAuth && savedAuth.username && savedAuth.token) {
            this.send({ type: 'login_token', username: savedAuth.username, token: savedAuth.token });
          }
        }
        this.updatePill();
        addChat('🌐 Online sunucuya bağlanıldı!', 'good');
      };
      ws.onmessage = (ev) => {
        if (this.ws !== ws) return;
        let msg;
        try { msg = JSON.parse(ev.data); } catch (_) { return; }
        this.onMessage(msg);
      };
      ws.onclose = () => {
        if (this.ws !== ws) return;
        const hadPendingAuth = Boolean(this._pendingAuthSubmit);
        this._pendingAuthSubmit = null;
        this.connected = false;
        this.authed = false;
        state.worldLoading = false;
        remotePlayers.clear();
        this.updatePill();
        const canAutoReconnect = !this._manualLogout && !this._kicked && !isTitleScreenOpen() && navigator.onLine !== false && (this._reconnectAttempt || 0) < 5;
        if (!isTitleScreenOpen()) {
          const errEl = document.getElementById('auth-error');
          if (errEl) {
            if (hadPendingAuth) {
              errEl.textContent = 'Sunucuya bağlanılamadı! Çevrimdışı oynanamaz; sunucunun çalıştığından emin ol.';
            } else if (canAutoReconnect) {
              errEl.textContent = 'Sunucu bağlantısı kesildi. Otomatik yeniden bağlanılıyor...';
            } else if (!errEl.textContent || errEl.textContent === 'Sunucuya bağlanılıyor...') {
              errEl.textContent = 'Sunucu bağlantısı kesildi. Çevrimdışı oynanamaz; tekrar giriş yap veya yeniden bağlan.';
            }
          }
          setInWorldState(false);
          closeWorldLobby();
          openAuthOverlay();
        }
        if (canAutoReconnect && !hadPendingAuth) {
          const delay = Math.min(10000, 2000 * Math.pow(2, this._reconnectAttempt || 0));
          this._reconnectAttempt = (this._reconnectAttempt || 0) + 1;
          if (this._reconnectTimer) clearTimeout(this._reconnectTimer);
          this._reconnectTimer = setTimeout(() => {
            this._reconnectTimer = null;
            if (!this.connected && !this._manualLogout && !this._kicked) this.connect();
          }, delay);
        }
      };
      ws.onerror = () => {
        if (this.ws !== ws) return;
        const hadPendingAuth = Boolean(this._pendingAuthSubmit);
        this._pendingAuthSubmit = null;
        this.connected = false;
        this.authed = false;
        this.updatePill();
        if (hadPendingAuth) {
          const errEl = document.getElementById('auth-error');
          if (errEl) {
            errEl.textContent = 'Sunucuya bağlanılamadı! Çevrimdışı oynanamaz; sunucunun (BASLAT.bat / node server.js) çalıştığından emin ol.';
          }
        }
      };
      if (!this._hbBound) {
        this._hbBound = true;
        setInterval(() => {
          if (this.connected && this.ws && this.ws.readyState === 1) {
            this.send({ type: 'ping' });
          }
        }, 3000);
        const forceDisconnectNow = () => {
          this._pendingAuthSubmit = null;
          if (this.ws && (this.ws.readyState === 0 || this.ws.readyState === 1)) {
            try { this.ws.close(1000, 'offline'); } catch (_) {}
          }
          this.connected = false;
          this.authed = false;
          state.worldLoading = false;
          remotePlayers.clear();
          this.updatePill();
          setInWorldState(false);
          closeWorldLobby();
          const errEl = document.getElementById('auth-error');
          if (errEl) errEl.textContent = 'İnternet bağlantın kesildi! Çevrimdışı oynanamaz; çevrimiçi olduğunda tekrar giriş yap.';
          openAuthOverlay();
        };
        window.addEventListener('offline', forceDisconnectNow);
        window.addEventListener('online', () => {
          if (!this.connected && !this._manualLogout && !this._kicked && !isTitleScreenOpen()) {
            this._reconnectAttempt = 0;
            this.connect();
          }
        });
        window.addEventListener('pagehide', () => {
          if (this.ws && this.ws.readyState === 1) {
            try { this.ws.close(1000, 'pagehide'); } catch (_) {}
          }
        });
        window.addEventListener('beforeunload', () => {
          if (this.ws && this.ws.readyState === 1) {
            try { this.ws.close(1000, 'unload'); } catch (_) {}
          }
        });
      }
    } catch (_) {
      this.connected = false;
      this.updatePill();
    }
  },
  send(obj) {
    if (this.ws && this.ws.readyState === 1) {
      try { this.ws.send(JSON.stringify(obj)); } catch (_) {}
    }
  },
  onMessage(msg) {
    if (msg.type === 'welcome') {
      this.playerId = msg.playerId;
      if (msg.world && Array.isArray(msg.world.fg) && msg.world.fg.length === WORLD_H && Array.isArray(msg.world.fg[0]) && msg.world.fg[0].length === WORLD_W) {
        if (!Array.isArray(msg.world.locks)) msg.world.locks = [];
        if (!msg.world.signs) msg.world.signs = {};
        if (!msg.world.trees) msg.world.trees = {};
        if (!msg.world.gates || typeof msg.world.gates !== 'object') msg.world.gates = {};
        state.worlds[msg.worldName] = msg.world;
        state.worldName = msg.worldName;
        state.worldLoading = false;
        state.damageMap = {};
        state.gateAnimMap = {};
        respawnPlayer(false);
        updateTopHud();
      }
      state.drops = (msg.drops || []).map((dr) => Object.assign({ age: 0.3 }, dr));
      remotePlayers.clear();
      (msg.players || []).forEach((rp) => {
        remotePlayers.set(rp.id, Object.assign({ tx: rp.x, ty: rp.y, chatMsg: '', chatUntil: 0 }, rp));
      });
      this.updatePill();
    } else if (msg.type === 'player_joined' && msg.player) {
      const rp = msg.player;
      remotePlayers.set(rp.id, Object.assign({ tx: rp.x, ty: rp.y, chatMsg: '', chatUntil: 0 }, rp));
      this.updatePill();
      addChat(`➕ ${rp.name} dünyaya katıldı.`, 'sys');
    } else if (msg.type === 'player_left') {
      const old = remotePlayers.get(msg.playerId);
      remotePlayers.delete(msg.playerId);
      this.updatePill();
      if (old) addChat(`➖ ${old.name} ayrıldı.`, 'sys');
    } else if (msg.type === 'player_moved') {
      const rp = remotePlayers.get(msg.playerId);
      if (rp) {
        rp.tx = msg.x; rp.ty = msg.y;
        rp.facing = msg.facing;
        rp.onGround = msg.onGround;
        rp.punchAnim = msg.punchAnim;
        if (typeof msg.punchAngle === 'number') rp.punchAngle = msg.punchAngle;
        if (typeof msg.punchDist === 'number') rp.punchDist = msg.punchDist;
        rp.walkPhase = msg.walkPhase;
        rp.vx = msg.vx || 0;
        if (typeof msg.hp === 'number') rp.hp = msg.hp;
        if (typeof msg.maxHp === 'number') rp.maxHp = msg.maxHp;
      }
    } else if (msg.type === 'player_cosmetics') {
      const rp = remotePlayers.get(msg.playerId);
      if (rp) {
        if (msg.name) rp.name = msg.name;
        if (msg.equipped) rp.equipped = msg.equipped;
        if (msg.skinTone) rp.skinTone = msg.skinTone;
      }
    } else if (msg.type === 'tile_updated' && msg.worldName === state.worldName) {
      const w = getWorld();
      if (w) {
        if (msg.layer === 'bg') w.bg[msg.ty][msg.tx] = msg.tileId;
        else w.fg[msg.ty][msg.tx] = msg.tileId;
        if (typeof msg.signText === 'string') w.signs[`${msg.tx},${msg.ty}`] = msg.signText;
        else if (msg.tileId === 0 && msg.layer !== 'bg') {
          const tk = `${msg.tx},${msg.ty}`;
          delete w.signs[tk];
          if (w.gates) delete w.gates[tk];
          delete state.gateAnimMap[tk];
          if (state.activeLockModal && state.activeLockModal.tx === msg.tx && state.activeLockModal.ty === msg.ty) {
            state.activeLockModal = null;
            document.getElementById('modal-lock-admin')?.classList.remove('open');
          }
          if (state.activeGateModal && state.activeGateModal.tx === msg.tx && state.activeGateModal.ty === msg.ty) {
            state.activeGateModal = null;
            document.getElementById('modal-gate-config')?.classList.remove('open');
          }
          if (w.chests) delete w.chests[tk];
          if (state.activeChestModal && state.activeChestModal.key === tk) {
            closeChestState();
            document.getElementById('modal-chest')?.classList.remove('open');
          }
          if (state.editingSignKey === tk) {
            state.editingSignKey = null;
            document.getElementById('modal-sign')?.classList.remove('open');
          }
          if (state.pickingAdminFor && state.pickingAdminFor.tx === msg.tx && state.pickingAdminFor.ty === msg.ty) {
            stopAdminPickMode(false);
          }
        }
        if (msg.weather) { w.weather = msg.weather; updateTopHud(); }
        if ('lockOwnerId' in msg) { w.lockOwnerId = msg.lockOwnerId; }
        if ('lockOwner' in msg) { w.lockOwner = msg.lockOwner; updateTopHud(); }
        if ('lockType' in msg) { w.lockType = msg.lockType; updateTopHud(); }
        if (Array.isArray(msg.locks)) w.locks = msg.locks;
      }
    } else if (msg.type === 'chest_updated' && msg.worldName === state.worldName) {
      const w = getWorld();
      if (w) {
        if (!w.chests || typeof w.chests !== 'object') w.chests = {};
        const ck = `${msg.tx},${msg.ty}`;
        if (Array.isArray(msg.items) && msg.items.length > 0) w.chests[ck] = msg.items;
        else delete w.chests[ck];
        if (state.activeChestModal && state.activeChestModal.key === ck) {
          if (state.selectedChestSlot >= (w.chests[ck] ? w.chests[ck].length : 0)) {
            state.selectedChestSlot = -1;
          }
          renderChestModal();
        }
      }
    } else if (msg.type === 'tree_updated' && msg.worldName === state.worldName) {
      const w = getWorld();
      if (w) {
        if (!w.trees || typeof w.trees !== 'object') w.trees = {};
        const tk = `${msg.tx},${msg.ty}`;
        if (msg.tree) w.trees[tk] = msg.tree;
        else delete w.trees[tk];
      }
    } else if (msg.type === 'knockback') {
      const p = state.player;
      const kbVx = (typeof msg.vx === 'number') ? msg.vx : ((msg.dirX || 1) * 275);
      const kbVy = (typeof msg.vy === 'number') ? msg.vy : 0;
      p.vx = kbVx;
      p.lavaBounceUntil = Date.now() + 210;
      if (kbVy < 0) {
        p.vy = kbVy;
        p.onGround = false;
      }
      SFX.hurt();
      spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#fde047', 10);
    } else if (msg.type === 'worlds_lobby') {
      lobbyData.myWorlds = Array.isArray(msg.myWorlds) ? msg.myWorlds : [];
      lobbyData.popularWorlds = Array.isArray(msg.popularWorlds) ? msg.popularWorlds : [];
      renderWorldLobby();
    } else if (msg.type === 'auth_ok') {
      applyServerPrices(msg.shop, msg.clothPrices);
      NET.authed = true;
      state.player.name = msg.username;
      if (msg.uid) {
        state.playerUid = msg.uid;
        try { localStorage.setItem('growverse_uid', msg.uid); } catch (_) {}
      }
      if (msg.sessionToken || pendingAuthCreds) {
        saveAuth(msg.username, msg.sessionToken || null, state.playerUid);
        pendingAuthCreds = null;
      }
      if (msg.profile) {
        applyServerProfile(msg.profile);
      }
      if (msg.lobby) {
        lobbyData.myWorlds = Array.isArray(msg.lobby.myWorlds) ? msg.lobby.myWorlds : [];
        lobbyData.popularWorlds = Array.isArray(msg.lobby.popularWorlds) ? msg.lobby.popularWorlds : [];
      }
      closeAuthOverlay();
      updateTopHud();
      saveGame();
      if (!isTitleScreenOpen() || userClickedPlay) {
        userClickedPlay = false;
        closeTitleScreen();
        openWorldLobby(false);
        showToast(`✅ Hoş geldin, ${msg.username}! Bir dünya seç.`);
      }
    } else if (msg.type === 'auth_error') {
      NET.authed = false;
      if (!pendingAuthCreds && msg.code !== 'already_online') {
        try { localStorage.removeItem('growverse_auth'); } catch (_) {}
      }
      pendingAuthCreds = null;
      const errEl = document.getElementById('auth-error');
      if (errEl) errEl.textContent = msg.message || 'Giriş/kayıt başarısız!';
      if (msg.code === 'already_online') {
        showToast('⛔ ' + (msg.message || 'Bu hesap başka bir cihazda aktif!'));
      }
      if (!isTitleScreenOpen() || userClickedPlay) {
        openAuthOverlay();
      }
    } else if (msg.type === 'session_kicked') {
      const reason = msg.reason || 'Bu hesap başka bir cihazda oyunda olduğu için bağlantın kapatıldı.';
      pendingAuthCreds = null;
      remotePlayers.clear();
      NET._kicked = true;
      if (NET._reconnectTimer) { clearTimeout(NET._reconnectTimer); NET._reconnectTimer = null; }
      NET.connected = false;
      NET.authed = false;
      state.worldLoading = false;
      clearHeldInputs();
      if (state.pickingAdminFor) stopAdminPickMode(false);
      setInWorldState(false);
      closeAllModals();
      closeWorldLobby();
      NET.updatePill();
      if (NET.ws) { try { NET.ws.close(); } catch (_) {} }
      const errEl = document.getElementById('auth-error');
      if (errEl) errEl.textContent = reason;
      showToast('⛔ ' + reason);
      openAuthOverlay();
    } else if (msg.type === 'rename_ok') {
      applyCompletedRename(msg.username, msg.profile);
    } else if (msg.type === 'profile_sync' && msg.profile) {
      applyServerProfile(msg.profile);
    } else if (msg.type === 'shop_buy_ok') {
      if (msg.profile) applyServerProfile(msg.profile);
      SFX.buy();
      showToast(msg.clothId ? `✨ ${msg.title} satın alındı ve giyildi!` : `${msg.title} satın alındı!`);
      addChat(`${msg.title} satın alındı (-${msg.price || 0} 💎).`, 'good');
    } else if (msg.type === 'shop_error') {
      showToast('❌ ' + (msg.message || 'İşlem başarısız!'));
    } else if (msg.type === 'convert_ok') {
      if (msg.profile) applyServerProfile(msg.profile);
      SFX.lock();
      if (msg.message) { showToast(msg.message); addChat(msg.message, 'rare'); }
    } else if (msg.type === 'loot_grant') {
      if (msg.profile) applyServerProfile(msg.profile);
      const lx = ((msg.tx || 0) + 0.5) * TILE;
      let ly = (msg.ty || 0) * TILE;
      (msg.loot || []).forEach((it) => {
        if (it.kind === 'gem') {
          SFX.gem();
          spawnFloatingText(lx, ly, `+${it.amount} 💎`, '#64e9ff');
        } else if (it.kind === 'item') {
          const def = ITEMS[it.itemId];
          spawnFloatingText(lx, ly, `+${it.amount} ${def ? def.name : it.itemId}`, '#fff');
        }
        ly -= 14;
      });
    } else if (msg.type === 'rename_error') {
      pendingRenameName = null;
      showToast('❌ ' + (msg.message || 'İsim değiştirilemedi!'));
    } else if (msg.type === 'drop_spawned' && msg.drop) {
      const initAge = msg.drop.noVacuum ? -0.9 : 0;
      state.drops.push(Object.assign({ age: initAge }, msg.drop));
    } else if (msg.type === 'drop_removed' && msg.netDropId) {
      const idx = state.drops.findIndex((d) => d.netDropId === msg.netDropId);
      if (idx >= 0) state.drops.splice(idx, 1);
    } else if (msg.type === 'gate_updated' && msg.worldName === state.worldName) {
      const w = getWorld();
      if (w) {
        if (!w.gates || typeof w.gates !== 'object') w.gates = {};
        w.gates[`${msg.tx},${msg.ty}`] = { ownerOnly: !!msg.ownerOnly };
        if (state.activeGateModal && state.activeGateModal.tx === msg.tx && state.activeGateModal.ty === msg.ty) {
          renderGateConfigModal();
        }
        saveGame();
      }
    } else if (msg.type === 'world_locks_updated' && msg.worldName === state.worldName) {
      const w = getWorld();
      if (w) {
        if ('lockOwner' in msg) w.lockOwner = msg.lockOwner;
        if ('lockOwnerId' in msg) w.lockOwnerId = msg.lockOwnerId;
        if ('lockType' in msg) w.lockType = msg.lockType;
        if (Array.isArray(msg.lockAdmins)) w.lockAdmins = msg.lockAdmins;
        if (Array.isArray(msg.locks)) w.locks = msg.locks;
        updateTopHud();
        if (state.activeLockModal) renderLockAdminModal();
      }
    } else if (msg.type === 'lock_wrap_result' && msg.worldName === state.worldName) {
      if (!msg.ok) {
        showToast(`⚠️ ${msg.error || 'Alan sarma işlemi başarısız.'}`);
      } else if (msg.mode === 'reset') {
        SFX.lock();
        showToast('⬜ Kilit standart kare alan moduna döndürüldü.');
      } else if (msg.count <= 1 && !msg.includeAir) {
        showToast('ℹ️ Kilidin bitişiğinde sarılacak blok yok. Boş alanı sarmak için "Boş havayı da sar" kutusunu işaretle.');
      } else {
        SFX.lock();
        showToast(`🧲 Kilit ${msg.count} / ${msg.maxTiles} blok alanı sardı!`);
      }
      if (state.activeLockModal) renderLockAdminModal();
    } else if (msg.type === 'lock_admins_updated' && msg.worldName === state.worldName) {
      const w = getWorld();
      if (w) {
        if (msg.scope === 'world') {
          w.lockAdmins = Array.isArray(msg.admins) ? msg.admins : [];
        } else if (Array.isArray(w.locks)) {
          const lk = w.locks.find((l) => l && l.x === msg.tx && l.y === msg.ty);
          if (lk) lk.admins = Array.isArray(msg.admins) ? msg.admins : [];
        }
        if (state.activeLockModal && state.activeLockModal.tx === msg.tx && state.activeLockModal.ty === msg.ty) {
          renderLockAdminModal();
        }
        saveGame();
      }
    } else if (msg.type === 'drop_updated' && msg.netDropId) {
      const dr = state.drops.find((d) => d.netDropId === msg.netDropId);
      if (dr) {
        dr.amount = msg.amount;
        dr.pickupSent = false;
        dr.age = -0.35;
      }
    } else if (msg.type === 'drop_grant') {
      if (msg.capped && !state.gemCapToastShown) {
        state.gemCapToastShown = true;
        showToast('💎 Bugünlük farm gem sınırına ulaştın: kırma ve hasattan artık daha az gem geliyor. Gece yarısı sıfırlanır.');
      }
      const idx = state.drops.findIndex((d) => d.netDropId === msg.netDropId);
      if (idx >= 0) {
        if (msg.partial) {
          state.drops[idx].pickupSent = false;
          state.drops[idx].age = -0.35;
        } else {
          state.drops.splice(idx, 1);
        }
      }
      if (msg.profile) applyServerProfile(msg.profile);
      if (msg.kind === 'gem') {
        if (!msg.profile) addGems(msg.amount || 1);
        SFX.gem();
        spawnFloatingText(state.player.x + state.player.w / 2, state.player.y - 6, `+${msg.amount || 1} 💎`, '#64e9ff');
      } else if (msg.itemId) {
        if (!msg.profile) addInv(msg.itemId, msg.amount || 1);
        SFX.place();
        const it = ITEMS[msg.itemId];
        spawnFloatingText(state.player.x + state.player.w / 2, state.player.y - 6, `+${msg.amount || 1} ${it ? it.name : msg.itemId}`, '#fff');
      }
      saveGame();
    } else if (msg.type === 'chat') {
      if (msg.playerId !== this.playerId) {
        addChat(`${msg.name}: ${msg.text}`, 'normal');
      }
      const rp = remotePlayers.get(msg.playerId);
      if (rp) {
        rp.chatMsg = msg.text;
        rp.chatUntil = Date.now() + 4500;
      }
    } else if (msg.type === 'xp') {
      state.xp = msg.xp;
      state.level = msg.level;
      if (msg.bonus && !state._bonusShown) { state._bonusShown = true; addChat('🎊 Hafta sonu etkinliği: 2 kat XP!', 'good'); }
      if (msg.leveledUp) {
        addChat(`🎉 Seviye atladın! Seviye ${msg.level}${msg.title ? ' — ' + msg.title : ''}`, 'good');
        spawnFloatingText(state.player.x + state.player.w / 2, state.player.y - 20, `Seviye ${msg.level}!`, '#ffd34d');
      }
      updateTopHud();
    } else if (msg.type === 'achievements') {
      const got = msg.list.filter((a) => a.earned).length;
      addChat(`🏅 Başarımlar (${got}/${msg.list.length})`, 'sys');
      for (const a of msg.list) addChat(`${a.earned ? '🏅' : '🔒'} ${a.label}`, a.earned ? 'good' : 'sys');
    } else if (msg.type === 'top') {
      const names = { level: 'Seviye', break: 'Kırılan blok', harvest: 'Hasat', plant: 'Ekilen ağaç' };
      addChat(`🏆 En iyi 10 — ${names[msg.category] || 'Seviye'}`, 'sys');
      msg.rows.forEach((r, i) => addChat(`${i + 1}. ${r.name} — ${msg.category === 'level' ? 'Sv.' + r.level + ' ' + (r.title || '') + ' (' + r.value + ' XP)' : r.value}`, 'sys'));
      if (!msg.rows.length) addChat('Henüz kayıt yok.', 'sys');
    } else if (msg.type === 'ignore_result') {
      addChat(msg.message, msg.ok ? 'good' : 'warn');
    } else if (msg.type === 'ignore_list') {
      addChat(msg.names.length ? 'Susturulanlar: ' + msg.names.join(', ') : 'Susturulan kimse yok. /ignore add <ad>', 'sys');
    } else if (msg.type === 'worlds') {
      addChat(msg.rows.length ? '🌍 Aktif dünyalar: ' + msg.rows.map((r) => `${r.name} (${r.players})`).join(', ') : 'Şu an aktif dünya yok.', 'sys');
    } else if (msg.type === 'daily') {
      if (msg.ok) addChat(`🎁 Günlük ödül: +${msg.xp} XP (seri: ${msg.streak} gün)`, 'good');
      else addChat(`Bugünkü ödülü zaten aldın (seri: ${msg.streak} gün). Yarın gel: +${msg.nextXp} XP`, 'sys');
    } else if (msg.type === 'stats') {
      const st = msg.stats;
      addChat(`📊 Sv.${st.level} ${st.title || ''} • ${st.xp} XP • ${st.break} blok kırdın • ${st.harvest} hasat • ${st.plant} ağaç ektin • ${st.quests} görev • ${st.friends} arkadaş`, 'sys');
    } else if (msg.type === 'quests') {
      addChat('📜 Günlük görevler (toplam tamamlanan: ' + msg.completed + ')', 'sys');
      for (const q of msg.quests) addChat(`${q.done ? '✅' : '▫️'} ${q.label}: ${q.progress}/${q.target} (+${q.xp} XP)`, q.done ? 'good' : 'sys');
    } else if (msg.type === 'quest_done') {
      addChat(`✅ Görev tamamlandı: ${msg.label} (+${msg.xp} XP)`, 'good');
    } else if (msg.type === 'whisper') {
      state._lastWhisperFrom = msg.from;
      addChat(`✉ ${msg.from} → sen: ${msg.text}`, 'good');
    } else if (msg.type === 'whisper_sent') {
      addChat(`✉ sen → ${msg.to}: ${msg.text}`, 'good');
    } else if (msg.type === 'whisper_fail') {
      addChat(msg.message, 'warn');
    } else if (msg.type === 'friend_result') {
      addChat(msg.message, msg.ok ? 'good' : 'warn');
    } else if (msg.type === 'friend_online') {
      addChat(`🟢 Arkadaşın ${msg.name} çevrimiçi oldu.`, 'good');
    } else if (msg.type === 'friend_list') {
      addChat(msg.friends.length ? 'Arkadaşlar: ' + msg.friends.map((f) => (f.online ? '🟢 ' : '⚪ ') + f.name).join(', ') : 'Arkadaş listen boş. /friend add <ad>', 'sys');
    } else if (msg.type === 'who') {
      addChat(`Çevrimiçi: ${msg.online}. ${msg.world ? msg.world + ': ' : ''}${msg.players.join(', ')}`, 'sys');
    }
  },
  sendMoveNow() {
    if (!this.connected || state.worldLoading) return;
    this.lastMoveSent = performance.now();
    const p = state.player;
    this.send({
      type: 'move',
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
      facing: p.facing,
      onGround: p.onGround,
      punchAnim: Math.round(p.punchAnim * 100) / 100,
      punchAngle: Math.round((p.punchAngle || 0) * 1000) / 1000,
      punchDist: Math.round(p.punchDist || 56),
      walkPhase: Math.round(p.walkPhase * 100) / 100,
      vx: Math.round(p.vx),
      hp: p.hp,
      maxHp: p.maxHp
    });
  },
  tickMove() {
    if (!this.connected) return;
    const now = performance.now();
    if (now - this.lastMoveSent < 50) return;
    this.sendMoveNow();
  },
  sendCosmetics() {
    if (!this.connected) return;
    this.send({
      type: 'cosmetics',
      name: state.player.name,
      equipped: state.equipped,
      skinTone: state.skinTone
    });
  },
  sendAuth(type, payload) {
    if (!this.connected) return false;
    this.send(Object.assign({ type }, payload));
    return true;
  },
  sendTile(layer, tx, ty, tileId, extra) {
    if (!this.connected) return;
    this.send(Object.assign({
      type: 'tile_update',
      worldName: state.worldName,
      layer, tx, ty, tileId
    }, extra || {}));
  }
};
