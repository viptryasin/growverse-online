'use strict';

// ============================================================
// 13. MODALS, CHAT & EVENTS
// ============================================================
function stopAdminPickMode(reopenModal) {
  const prev = state.pickingAdminFor;
  state.pickingAdminFor = null;
  const banner = document.getElementById('admin-pick-banner');
  if (banner) banner.style.display = 'none';
  if (reopenModal && prev) openLockAdminModal(prev.tx, prev.ty);
}

function getLockAdminContext(w, tx, ty) {
  if (!w) return null;
  const fgTile = w.fg[ty] && w.fg[ty][tx];
  const it = TILE_TO_ITEM[fgTile];
  if (!it || it.type !== 'lock') return null;
  if (fgTile === T.WORLD_LOCK || fgTile === T.DIAMOND_LOCK || fgTile === T.GEM_LOCK || fgTile === T.EMERALD_LOCK) {
    if (!Array.isArray(w.lockAdmins)) w.lockAdmins = [];
    return { scope: 'world', item: it, owner: w.lockOwner || 'Sahipsiz', admins: w.lockAdmins };
  }
  const lk = Array.isArray(w.locks) ? w.locks.find((l) => l && l.x === tx && l.y === ty) : null;
  if (!lk) return null;
  if (!Array.isArray(lk.admins)) lk.admins = [];
  return { scope: 'area', item: it, owner: lk.owner || 'Sahipsiz', admins: lk.admins, lockObj: lk };
}

function toggleLockAdmin(tx, ty, targetUid, targetName, action) {
  const w = getWorld();
  const ctxLock = getLockAdminContext(w, tx, ty);
  if (!ctxLock) return;
  const idx = ctxLock.admins.findIndex((a) => a && ((targetUid && a.uid === targetUid) || (targetName && a.name === targetName)));
  if (action === 'remove') {
    if (idx >= 0) ctxLock.admins.splice(idx, 1);
  } else if (idx < 0) {
    ctxLock.admins.push({ uid: targetUid, name: targetName || 'Oyuncu' });
  }
  if (NET.connected) {
    NET.send({ type: 'lock_admin_toggle', tx, ty, targetUid, targetName, action });
  }
  saveGame();
}

function renderLockAdminModal() {
  const ref = state.activeLockModal;
  if (!ref) return;
  const w = getWorld();
  const ctxLock = getLockAdminContext(w, ref.tx, ref.ty);
  if (!ctxLock) { closeAllModals(); return; }
  document.getElementById('lock-admin-title').textContent = `🔒 ${ctxLock.item.name} Ayarları`;
  document.getElementById('lock-admin-owner').textContent = ctxLock.owner;
  const wrapSection = document.getElementById('lock-wrap-section');
  if (wrapSection) {
    if (ctxLock.scope === 'area' && ctxLock.lockObj) {
      wrapSection.style.display = 'flex';
      const maxTiles = ctxLock.lockObj.maxTiles || ctxLock.item.lockTiles || 10;
      const isWrapped = Array.isArray(ctxLock.lockObj.tiles) && ctxLock.lockObj.tiles.length > 0;
      const statusEl = document.getElementById('lock-wrap-status');
      if (statusEl) {
        statusEl.textContent = isWrapped
          ? `${ctxLock.lockObj.tiles.length} / ${maxTiles} blok sarılı`
          : `Standart Kare (Limit: ${maxTiles} blok)`;
      }
      const airChk = document.getElementById('lock-wrap-include-air');
      if (airChk && ctxLock.lockObj.wrapMode) {
        airChk.checked = (ctxLock.lockObj.wrapMode === 'air');
      }
      const resetBtn = document.getElementById('btn-reset-lock-area');
      if (resetBtn) resetBtn.style.display = isWrapped ? 'inline-flex' : 'none';
    } else {
      wrapSection.style.display = 'none';
    }
  }
  const listEl = document.getElementById('lock-admin-list');
  listEl.innerHTML = '';
  if (ctxLock.admins.length === 0) {
    const empty = document.createElement('div');
    empty.style.cssText = 'font-size:11.5px;color:var(--ui-muted);padding:6px 0;';
    empty.textContent = 'Henüz admin eklenmedi.';
    listEl.appendChild(empty);
  } else {
    ctxLock.admins.forEach((adm) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 9px;background:rgba(15,36,58,0.85);border:1px solid var(--ui-border-soft);border-radius:8px;';
      const nameSpan = document.createElement('span');
      nameSpan.style.cssText = 'font-size:12px;font-weight:700;color:#e2f1ff;';
      nameSpan.textContent = `👑 ${adm.name || 'Oyuncu'}`;
      const rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'bp-act-btn trash';
      rmBtn.style.cssText = 'width:auto;padding:4px 9px;font-size:11px;';
      rmBtn.textContent = 'Çıkar';
      rmBtn.addEventListener('click', () => {
        toggleLockAdmin(ref.tx, ref.ty, adm.uid || '', adm.name || '', 'remove');
        renderLockAdminModal();
        showToast(`❌ ${adm.name || 'Oyuncu'} adminlikten çıkarıldı.`);
      });
      row.appendChild(nameSpan);
      row.appendChild(rmBtn);
      listEl.appendChild(row);
    });
  }
}

function renderGateConfigModal() {
  if (!state.activeGateModal) return;
  const { tx, ty } = state.activeGateModal;
  const w = getWorld();
  const cfg = w && w.gates && w.gates[`${tx},${ty}`];
  const ownerOnly = !!(cfg && cfg.ownerOnly);
  const statusEl = document.getElementById('gate-config-status');
  const noteEl = document.getElementById('gate-config-note');
  const pubBtn = document.getElementById('gate-btn-public');
  const lockBtn = document.getElementById('gate-btn-owner-only');
  if (statusEl) {
    statusEl.innerHTML = ownerOnly
      ? '<strong>Şu Anki Durum:</strong> <span style="color:#f87171;">🔴 Sadece Sahip ve Adminler</span><br><span style="opacity:0.85;">Ziyaretçiler bu kapıdan geçemez.</span>'
      : '<strong>Şu Anki Durum:</strong> <span style="color:#4ade80;">🟢 Herkes Geçebilir</span><br><span style="opacity:0.85;">Dünyaya gelen tüm oyuncular kapıdan geçebilir.</span>';
  }
  if (pubBtn) pubBtn.style.outline = ownerOnly ? 'none' : '2px solid #86efac';
  if (lockBtn) lockBtn.style.outline = ownerOnly ? '2px solid #fca5a5' : 'none';
  const lockOwner = getTileLockOwner(w, tx, ty);
  if (noteEl) {
    noteEl.textContent = lockOwner
      ? `Aktif kilit sahibi: ${lockOwner}. Kilit adminleri de bu kapıdan geçebilir.`
      : 'Not: Bu alanda henüz kilit yok. Kilit yerleştirdiğinde Sahip ve Admin koruması otomatik uygulanır.';
  }
}

function openGateConfigModal(tx, ty) {
  state.activeGateModal = { tx, ty };
  renderGateConfigModal();
  openModal('modal-gate-config');
}

function openLockAdminModal(tx, ty) {
  state.activeLockModal = { tx, ty };
  renderLockAdminModal();
  openModal('modal-lock-admin');
}

function clearHeldInputs() {
  state.keys.left = false;
  state.keys.right = false;
  state.keys.jump = false;
  state.mouse.down = false;
  state.mouse.rightDown = false;
  if (typeof window._stopTouchPunch === 'function') window._stopTouchPunch();
}

const _chestIconUrlCache = {};
function getChestItemIconUrl(itemId) {
  if (_chestIconUrlCache[itemId]) return _chestIconUrlCache[itemId];
  const it = ITEMS[itemId];
  if (!it) return '';
  const spr = spriteCache['item_' + itemId]
    || (it.tile !== undefined ? spriteCache['tile_' + it.tile] : null)
    || spriteCache['seed_' + itemId];
  if (spr && typeof spr.toDataURL === 'function') {
    try {
      const url = spr.toDataURL();
      _chestIconUrlCache[itemId] = url;
      return url;
    } catch (e) {}
  }
  return '';
}

function closeChestState() {
  state.activeChestModal = null;
  state.selectedChestSlot = -1;
}

function openChestModal(tx, ty) {
  const w = getWorld();
  if (!w) return;
  const fgTile = w.fg[ty] && w.fg[ty][tx];
  if (!isChestTileId(fgTile)) return;
  const key = `${tx},${ty}`;
  state.activeChestModal = { tx, ty, key, tileId: fgTile };
  state.selectedChestSlot = -1;
  SFX.splice();
  renderChestModal();
  openModal('modal-chest');
}

function depositToActiveChest(itemId, amount) {
  const ctxModal = state.activeChestModal;
  const w = getWorld();
  if (!ctxModal || !w) return;
  if (itemId === 'fist' || itemId === 'wrench') {
    showToast('⚠️ Yumruk ve Anahtar sandığa konulamaz.');
    return;
  }
  const have = state.inventory[itemId] || 0;
  if (have <= 0) return;
  const req = Math.floor(Number(amount));
  if (!Number.isFinite(req) || req <= 0) {
    showToast('⚠️ Geçerli bir miktar yaz (en az 1).');
    return;
  }
  const sendAmt = Math.min(have, req);
  if (NET.connected) {
    SFX.place();
    NET.send({ type: 'chest_deposit', tx: ctxModal.tx, ty: ctxModal.ty, itemId, amount: sendAmt });
    return;
  }
  let toMove = sendAmt;
  const list = getChestItems(w, ctxModal.key);
  let moved = 0;
  for (const slot of list) {
    if (toMove <= 0) break;
    if (slot.id === itemId && slot.count < CHEST_MAX_STACK) {
      const add = Math.min(toMove, CHEST_MAX_STACK - slot.count);
      slot.count += add; toMove -= add; moved += add;
    }
  }
  while (toMove > 0 && list.length < CHEST_MAX_SLOTS) {
    const add = Math.min(toMove, CHEST_MAX_STACK);
    list.push({ id: itemId, count: add });
    toMove -= add; moved += add;
  }
  if (moved <= 0) {
    showToast('📦 Sandık dolu! (40/40 slot sınırına ulaşıldı)');
    SFX.hurt();
    return;
  }
  state.inventory[itemId] -= moved;
  if (state.inventory[itemId] <= 0) {
    delete state.inventory[itemId];
    if (state.selectedItem === itemId) state.selectedItem = 'fist';
  }
  SFX.place();
  renderInventory();
  updateTopHud();
  renderChestModal();
}

function withdrawFromActiveChest(slotIdx, amount) {
  const ctxModal = state.activeChestModal;
  const w = getWorld();
  if (!ctxModal || !w) return;
  const list = getChestItems(w, ctxModal.key);
  const entry = list[slotIdx];
  if (!entry || entry.count <= 0) return;
  const req = Math.floor(Number(amount));
  if (!Number.isFinite(req) || req <= 0) {
    showToast('⚠️ Geçerli bir miktar yaz (en az 1).');
    return;
  }
  const curHave = state.inventory[entry.id] || 0;
  const freeSpace = Math.max(0, MAX_ITEM_STACK - curHave);
  if (freeSpace <= 0) {
    showToast(`🎒 Çantanda ${ITEMS[entry.id].name} zaten dolu (${MAX_ITEM_STACK}/${MAX_ITEM_STACK})!`);
    SFX.hurt();
    return;
  }
  const take = Math.min(entry.count, req, freeSpace);
  if (NET.connected) {
    SFX.place();
    NET.send({ type: 'chest_withdraw', tx: ctxModal.tx, ty: ctxModal.ty, slotIndex: slotIdx, amount: take });
    return;
  }
  addInv(entry.id, take);
  entry.count -= take;
  if (entry.count <= 0) {
    list.splice(slotIdx, 1);
    state.selectedChestSlot = -1;
  }
  SFX.place();
  renderInventory();
  updateTopHud();
  renderChestModal();
}

function renderChestModal() {
  const ctxModal = state.activeChestModal;
  const w = getWorld();
  if (!ctxModal || !w) return;
  const itMeta = TILE_TO_ITEM[ctxModal.tileId];
  const list = getChestItems(w, ctxModal.key);
  const titleEl = document.getElementById('chest-modal-title');
  const slotPill = document.getElementById('chest-slot-pill');
  const permPill = document.getElementById('chest-perm-pill');
  const posPill = document.getElementById('chest-pos-pill');
  if (titleEl) titleEl.textContent = `🧰 ${itMeta ? itMeta.name : 'Sandık'} — 40 Slot`;
  if (slotPill) slotPill.textContent = `${list.length} / ${CHEST_MAX_SLOTS} Slot`;
  const isOwner = w.lockOwnerId ? (w.lockOwnerId === state.playerUid) : (w.lockOwner === state.player.name);
  if (permPill) permPill.textContent = isOwner ? '👑 Dünya Sahibi' : '🛡️ Admin';
  if (posPill) posPill.textContent = `Konum: ${ctxModal.tx}, ${ctxModal.ty}`;

  const grid = document.getElementById('chest-grid');
  if (grid) {
    grid.innerHTML = '';
    for (let i = 0; i < CHEST_MAX_SLOTS; i++) {
      const entry = list[i];
      const cell = document.createElement('div');
      cell.className = 'chest-slot' + (entry ? ' filled' : '') + (state.selectedChestSlot === i ? ' selected' : '');
      const num = document.createElement('span');
      num.className = 'cs-num';
      num.textContent = String(i + 1);
      cell.appendChild(num);
      if (entry && ITEMS[entry.id]) {
        const url = getChestItemIconUrl(entry.id);
        if (url) {
          const img = document.createElement('img');
          img.src = url;
          img.alt = ITEMS[entry.id].name;
          cell.appendChild(img);
        }
        const cnt = document.createElement('span');
        cnt.className = 'cs-cnt';
        cnt.textContent = String(entry.count);
        cell.appendChild(cnt);
        cell.title = `${ITEMS[entry.id].name} (x${entry.count}) — Tıkla: miktar yaz | Çift tıkla: hepsini al`;
        cell.addEventListener('click', () => {
          state.selectedChestSlot = (state.selectedChestSlot === i) ? -1 : i;
          renderChestModal();
        });
        cell.addEventListener('dblclick', () => withdrawFromActiveChest(i, entry.count));
      }
      grid.appendChild(cell);
    }
  }

  const bar = document.getElementById('chest-action-bar');
  if (bar) {
    const selEntry = (state.selectedChestSlot >= 0) ? list[state.selectedChestSlot] : null;
    if (selEntry && ITEMS[selEntry.id]) {
      bar.innerHTML = `<div><strong>${ITEMS[selEntry.id].name}</strong> <span style="color:#fde68a;">(x${selEntry.count})</span></div>
        <div class="chest-action-btns">
          <input id="chest-wd-qty" class="chest-qty-input" type="number" min="1" max="${selEntry.count}" value="1" title="Alınacak miktar">
          <button id="chest-wd-btn" class="chest-btn primary" type="button">Al</button>
          <button id="chest-wd-all" class="chest-btn" type="button">Hepsi</button>
        </div>`;
      const wdInput = document.getElementById('chest-wd-qty');
      const doWd = () => {
        const val = Math.max(1, Math.min(selEntry.count, parseInt(wdInput?.value, 10) || 1));
        withdrawFromActiveChest(state.selectedChestSlot, val);
      };
      wdInput?.addEventListener('keydown', (ev) => {
        ev.stopPropagation();
        if (ev.key === 'Enter') doWd();
      });
      document.getElementById('chest-wd-btn')?.addEventListener('click', doWd);
      document.getElementById('chest-wd-all')?.addEventListener('click', () => withdrawFromActiveChest(state.selectedChestSlot, selEntry.count));
    } else {
      bar.innerHTML = '<span style="color:#94a3b8;">Çekmek için sandıktan bir eşyaya tıkla, sonra miktar yazıp <strong>Al</strong> de.</span>';
    }
  }

  const bpList = document.getElementById('chest-bp-list');
  const q = (document.getElementById('chest-bp-search')?.value || '').trim().toLowerCase();
  if (bpList) {
    bpList.innerHTML = '';
    const invEntries = Object.entries(state.inventory)
      .filter(([id, cnt]) => cnt > 0 && id !== 'fist' && id !== 'wrench' && ITEMS[id])
      .filter(([id]) => !q || ITEMS[id].name.toLowerCase().includes(q) || id.toLowerCase().includes(q))
      .sort((a, b) => ITEMS[a[0]].name.localeCompare(ITEMS[b[0]].name, 'tr'));
    if (invEntries.length === 0) {
      bpList.innerHTML = '<div style="padding:12px;text-align:center;color:#94a3b8;font-size:11.5px;">Uygun eşya bulunamadı.</div>';
    } else {
      for (const [id, cnt] of invEntries) {
        const row = document.createElement('div');
        row.className = 'chest-bp-row';
        const url = getChestItemIconUrl(id);
        row.innerHTML = `<div class="chest-bp-info">
            ${url ? `<img src="${url}" alt="">` : ''}
            <div style="min-width:0;">
              <div class="chest-bp-name">${ITEMS[id].name}</div>
              <div class="chest-bp-cnt">Çantada: ${cnt}</div>
            </div>
          </div>
          <div class="chest-action-btns">
            <input class="chest-qty-input" type="number" min="1" max="${cnt}" value="1" title="Konulacak miktar">
            <button class="chest-btn green" type="button" data-dep-custom="1">Koy</button>
            <button class="chest-btn" type="button" data-dep-all="1">Hepsi</button>
          </div>`;
        const qtyInput = row.querySelector('.chest-qty-input');
        const doDep = () => {
          const val = Math.max(1, Math.min(cnt, parseInt(qtyInput?.value, 10) || 1));
          depositToActiveChest(id, val);
        };
        qtyInput?.addEventListener('click', (ev) => ev.stopPropagation());
        qtyInput?.addEventListener('dblclick', (ev) => ev.stopPropagation());
        qtyInput?.addEventListener('keydown', (ev) => {
          ev.stopPropagation();
          if (ev.key === 'Enter') doDep();
        });
        row.querySelector('[data-dep-custom]')?.addEventListener('click', (ev) => {
          ev.stopPropagation();
          doDep();
        });
        row.querySelector('[data-dep-all]')?.addEventListener('click', (ev) => {
          ev.stopPropagation();
          depositToActiveChest(id, cnt);
        });
        bpList.appendChild(row);
      }
    }
  }
}

function closeAllModals() {
  document.querySelectorAll('.modal-backdrop').forEach((m) => m.classList.remove('open'));
  state.activeLockModal = null;
  state.activeGateModal = null;
  state.editingSignKey = null;
  closeChestState();
}

function openModal(id) {
  clearHeldInputs();
  document.querySelectorAll('.modal-backdrop').forEach((m) => m.classList.remove('open'));
  if (id !== 'modal-lock-admin') state.activeLockModal = null;
  if (id !== 'modal-gate-config') state.activeGateModal = null;
  if (id !== 'modal-sign') state.editingSignKey = null;
  if (id !== 'modal-chest') closeChestState();
  if (id === 'modal-shop') renderShop();
  if (id === 'modal-wardrobe') renderWardrobe();
  if (id === 'modal-recipes') renderRecipes();
  if (id === 'modal-world') renderPresetWorlds();
  document.getElementById(id).classList.add('open');
}

function handleChatCommand(raw) {
  const text = raw.trim();
  if (!text) return;
  if (text.startsWith('/')) {
    const parts = text.slice(1).split(/\s+/);
    const cmd = parts[0].toLowerCase();
    if (cmd === 'help') {
      addChat('Komutlar: /respawn, /warp <DÜNYA>, /w <OYUNCU> <MESAJ>, /r <MESAJ>, /who, /achievements, /top [break|harvest|plant], /stats, /quests, /daily, /ignore add|remove|list, /worlds, /item <AD>, /friend add|remove|list, /name <AD>, /gems, /clear', 'sys');
    } else if ((cmd === 'w' || cmd === 'pm') && parts[1] && parts[2]) {
      if (!NET.connected || !NET.authed) { addChat('Özel mesaj için sunucuya bağlı olmalısın.', 'warn'); return; }
      NET.send({ type: 'whisper', to: parts[1], text: parts.slice(2).join(' ') });
    } else if (cmd === 'r' && parts[1]) {
      if (!NET.connected || !NET.authed) { addChat('Özel mesaj için sunucuya bağlı olmalısın.', 'warn'); return; }
      if (!state._lastWhisperFrom) { addChat('Cevaplanacak özel mesaj yok.', 'warn'); return; }
      NET.send({ type: 'whisper', to: state._lastWhisperFrom, text: parts.slice(1).join(' ') });
    } else if (cmd === 'friend' || cmd === 'friends') {
      if (!NET.connected || !NET.authed) { addChat('Bu komut için sunucuya bağlı olmalısın.', 'warn'); return; }
      const sub = (parts[1] || 'list').toLowerCase();
      if (sub === 'add' || sub === 'remove') {
        if (!parts[2]) { addChat(`Kullanım: /friend ${sub} <ad>`, 'warn'); return; }
        NET.send({ type: 'friend', action: sub, name: parts[2] });
      } else NET.send({ type: 'friend', action: 'list' });
    } else if (cmd === 'achievements' || cmd === 'basarim') {
      if (!NET.connected || !NET.authed) { addChat('Bu komut için sunucuya bağlı olmalısın.', 'warn'); return; }
      NET.send({ type: 'achievements' });
    } else if (cmd === 'top') {
      if (!NET.connected || !NET.authed) { addChat('Bu komut için sunucuya bağlı olmalısın.', 'warn'); return; }
      NET.send({ type: 'top', category: (parts[1] || 'level').toLowerCase() });
    } else if (cmd === 'ignore' || cmd === 'sustur') {
      if (!NET.connected || !NET.authed) { addChat('Bu komut için sunucuya bağlı olmalısın.', 'warn'); return; }
      const sub = (parts[1] || 'list').toLowerCase();
      if (sub === 'add' || sub === 'remove') {
        if (!parts[2]) { addChat(`Kullanım: /ignore ${sub} <ad>`, 'warn'); return; }
        NET.send({ type: 'ignore', action: sub, name: parts[2] });
      } else NET.send({ type: 'ignore', action: 'list' });
    } else if (cmd === 'daily' || cmd === 'gunluk') {
      if (!NET.connected || !NET.authed) { addChat('Bu komut için sunucuya bağlı olmalısın.', 'warn'); return; }
      NET.send({ type: 'daily' });
    } else if (cmd === 'stats' || cmd === 'istatistik') {
      if (!NET.connected || !NET.authed) { addChat('Bu komut için sunucuya bağlı olmalısın.', 'warn'); return; }
      NET.send({ type: 'stats' });
    } else if (cmd === 'quests' || cmd === 'gorev') {
      if (!NET.connected || !NET.authed) { addChat('Bu komut için sunucuya bağlı olmalısın.', 'warn'); return; }
      NET.send({ type: 'quests' });
    } else if (cmd === 'item' || cmd === 'esya') {
      const q = parts.slice(1).join(' ').trim().toLocaleLowerCase('tr');
      if (q.length < 2) { addChat('Kullanım: /item <ad> (en az 2 harf)', 'warn'); return; }
      const hits = Object.values(ITEMS).filter((it) => it && it.name && (it.name.toLocaleLowerCase('tr').includes(q) || String(it.id).includes(q)));
      if (!hits.length) { addChat('Eşya bulunamadı.', 'warn'); return; }
      addChat(`🔎 ${hits.length} sonuç:`, 'sys');
      hits.slice(0, 8).forEach((it) => addChat(`${it.name} — envanter: ${state.inventory[it.id] || 0}`, 'sys'));
      if (hits.length > 8) addChat(`… ve ${hits.length - 8} tane daha, aramayı daralt.`, 'sys');
    } else if (cmd === 'worlds' || cmd === 'dunyalar') {
      if (!NET.connected || !NET.authed) { addChat('Bu komut için sunucuya bağlı olmalısın.', 'warn'); return; }
      NET.send({ type: 'worlds' });
    } else if (cmd === 'who' || cmd === 'online') {
      if (!NET.connected || !NET.authed) { addChat('Bu komut için sunucuya bağlı olmalısın.', 'warn'); return; }
      NET.send({ type: 'who' });
    } else if (cmd === 'respawn') {
      respawnPlayer(true);
      addChat('Başlangıç kapısına ışınlandın.', 'sys');
    } else if (cmd === 'gems') {
      addChat(`Elmas: ${state.gems} 💎 | WL: ${state.inventory.world_lock || 0} | DL: ${state.inventory.diamond_lock || 0}`, 'good');
    } else if (cmd === 'clear') {
      document.getElementById('chat-log').innerHTML = '';
    } else if (cmd === 'giveall') {
      if (NET.connected && NET.authed) {
        NET.send({ type: 'admin_giveall' });
      } else {
        addChat('Bu komut için sunucuya bağlı olmalısın.', 'warn');
      }
    } else if (cmd === 'warp' && parts[1]) {
      enterWorldFromLobby(parts[1]);
    } else if (cmd === 'name' && parts[1]) {
      if (NET.connected) {
        addChat('Online modda isim değiştirmek için Mağaza > İsim Değiştirme kartını kullan.', 'warn');
        return;
      }
      const newName = parts.slice(1).join('').trim().slice(0, 16);
      if (!/^[a-zA-Z0-9_çğıöşüÇĞİÖŞÜ.-]{3,16}$/.test(newName)) {
        addChat('Geçersiz ad: 3-16 karakter (harf, rakam, _, .) olmalıdır.', 'warn');
        return;
      }
      const w = getWorld();
      if (w.lockOwner === state.player.name) w.lockOwner = newName;
      state.player.name = newName;
      updateTopHud();
      saveGame();
      addChat(`Oyuncu adın güncellendi: ${newName}`, 'good');
    } else {
      addChat('Bilinmeyen komut. /help yazabilirsin.', 'warn');
    }
  } else {
    addChat(`${state.player.name}: ${text}`);
    if (NET.connected) NET.send({ type: 'chat', text });
    state.chatBubbles.push({ text, life: 4.0 });
  }
}

function setupListeners() {
  window.addEventListener('blur', clearHeldInputs);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearHeldInputs();
  });

  window.addEventListener('keydown', (e) => {
    if (document.getElementById('auth-overlay')?.classList.contains('open') || document.getElementById('title-screen')?.classList.contains('open') || document.getElementById('world-lobby')?.classList.contains('open')) return;
    if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
      if (e.key === 'Escape') {
        if (document.activeElement.id === 'chat-input') {
          document.activeElement.value = '';
          document.getElementById('chat-input-row')?.classList.remove('open');
        }
        document.activeElement.blur();
      }
      return;
    }
    if (document.querySelector('.modal-backdrop.open')) {
      if (e.key === 'Escape') closeAllModals();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      clearHeldInputs();
      const chatRow = document.getElementById('chat-input-row');
      const chatInp = document.getElementById('chat-input');
      if (chatRow && chatInp) {
        chatRow.classList.add('open');
        chatInp.focus();
      }
      return;
    }
    if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') state.keys.left = true;
    if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') state.keys.right = true;
    if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp' || e.key === ' ') {
      if (!state.keys.jump) tryJump();
      state.keys.jump = true;
      e.preventDefault();
    }
    if (e.key === 'Escape') { if (state.pickingAdminFor) { stopAdminPickMode(true); } else { closeAllModals(); } }
    if ((e.key === 'f' || e.key === 'F') && state.player.punchCooldown <= 0) {
      const p = state.player;
      const tx = Math.floor((p.x + p.w / 2) / TILE) + p.facing;
      const ty = Math.floor((p.y + p.h / 2) / TILE);
      interactAtTile(tx, ty, false);
      p.punchCooldown = 0.2;
    }
    if (e.key === '+' || e.key === '=') {
      state.camera.zoom = Math.max(0.50, Math.min(3.50, Math.round((state.camera.zoom + 0.15) * 100) / 100));
      document.getElementById('btn-zoom-reset').textContent = Math.round(state.camera.zoom * 100) + '%';
    }
    if (e.key === '-' || e.key === '_') {
      state.camera.zoom = Math.max(0.50, Math.min(3.50, Math.round((state.camera.zoom - 0.15) * 100) / 100));
      document.getElementById('btn-zoom-reset').textContent = Math.round(state.camera.zoom * 100) + '%';
    }
    if (e.key >= '1' && e.key <= '9') {
      const keys = getHotbarKeys();
      const pick = keys[Number(e.key) - 1];
      if (pick) { state.selectedItem = pick; renderInventory(); }
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') state.keys.left = false;
    if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') state.keys.right = false;
    if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp' || e.key === ' ') state.keys.jump = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    state.mouse.x = e.clientX - rect.left;
    state.mouse.y = e.clientY - rect.top;
  });
  let pinchActive = false;
  let pinchStartDist = 0;
  let pinchStartZoom = 2.5;

  canvas.addEventListener('touchstart', (e) => {
    if (e.touches && e.touches.length >= 2) {
      e.preventDefault();
      pinchActive = true;
      state.mouse.down = false;
      state.mouse.rightDown = false;
      const t0 = e.touches[0], t1 = e.touches[1];
      pinchStartDist = Math.max(12, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
      pinchStartZoom = state.camera.zoom || 2.5;
    }
  }, { passive: false });

  canvas.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches.length >= 2) {
      e.preventDefault();
      state.mouse.down = false;
      state.mouse.rightDown = false;
      const t0 = e.touches[0], t1 = e.touches[1];
      const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
      if (!pinchActive) {
        pinchActive = true;
        pinchStartDist = Math.max(12, dist);
        pinchStartZoom = state.camera.zoom || 2.5;
      } else {
        const nextZoom = pinchStartZoom * (dist / pinchStartDist);
        state.camera.zoom = Math.max(0.50, Math.min(3.50, Math.round(nextZoom * 100) / 100));
        const lbl = document.getElementById('btn-zoom-reset');
        if (lbl) lbl.textContent = Math.round(state.camera.zoom * 100) + '%';
      }
    }
  }, { passive: false });

  const endPinch = (e) => {
    if (!e.touches || e.touches.length < 2) {
      pinchActive = false;
    }
  };
  canvas.addEventListener('touchend', endPinch, { passive: true });
  canvas.addEventListener('touchcancel', endPinch, { passive: true });

  canvas.addEventListener('pointerdown', (e) => {
    if (pinchActive || !inWorld || state.worldLoading) return;
    if (document.querySelector('.modal-backdrop.open')) return;
    if (state.player.deadUntil && Date.now() < state.player.deadUntil) return;
    ensureAudio();
    const rect = canvas.getBoundingClientRect();
    state.mouse.x = e.clientX - rect.left;
    state.mouse.y = e.clientY - rect.top;
    const z = state.camera.zoom || 1;
    if (state.pickingAdminFor) {
      const wx = state.mouse.x / z + state.camera.x;
      const wy = state.mouse.y / z + state.camera.y;
      let picked = null;
      remotePlayers.forEach((rp) => {
        if (!picked && wx >= rp.x - 10 && wx <= rp.x + 32 && wy >= rp.y - 26 && wy <= rp.y + 36) {
          picked = rp;
        }
      });
      if (picked) {
        const targetLock = state.pickingAdminFor;
        stopAdminPickMode(false);
        toggleLockAdmin(targetLock.tx, targetLock.ty, picked.uid || picked.id, picked.name, 'add');
        openLockAdminModal(targetLock.tx, targetLock.ty);
        showToast(`👑 ${picked.name} admin olarak eklendi!`);
      } else {
        showToast('👆 Admin yapmak istediğin arkadaşının karakterine tıkla (İptal: ESC)');
      }
      return;
    }
    state.mouse.worldTileX = Math.floor((state.mouse.x / z + state.camera.x) / TILE);
    state.mouse.worldTileY = Math.floor((state.mouse.y / z + state.camera.y) / TILE);
    const wNow = getWorld();
    const cTx = state.mouse.worldTileX, cTy = state.mouse.worldTileY;
    const ptx = Math.floor((state.player.x + state.player.w / 2) / TILE);
    const pty = Math.floor((state.player.y + state.player.h / 2) / TILE);
    if (e.button !== 2 && wNow && wNow.fg[cTy] && wNow.fg[cTy][cTx] === T.DOOR && cTx === wNow.spawnX && cTy === wNow.spawnY && ptx === wNow.spawnX && pty === wNow.spawnY) {
      state.mouse.down = false;
      exitCurrentWorldToLobby();
      return;
    }
    if (e.button === 2) {
      state.mouse.rightDown = true;
      interactAtTile(cTx, cTy, true);
    } else {
      state.mouse.down = true;
      interactAtTile(cTx, cTy, false);
    }
    state.player.punchCooldown = 0.2;
  });
  window.addEventListener('pointerup', () => { state.mouse.down = false; state.mouse.rightDown = false; });

  // Touch controls (multi-touch safe with pointer capture & continuous punch)
  const bindHold = (id, key) => {
    const el = document.getElementById(id);
    const release = () => { state.keys[key] = false; };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      ensureAudio();
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      state.keys[key] = true;
    });
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('lostpointercapture', release);
  };
  bindHold('touch-left', 'left');
  bindHold('touch-right', 'right');

  const tj = document.getElementById('touch-jump');
  const releaseJump = () => { state.keys.jump = false; };
  tj.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    ensureAudio();
    try { tj.setPointerCapture(e.pointerId); } catch (_) {}
    if (!state.keys.jump) tryJump();
    state.keys.jump = true;
  });
  tj.addEventListener('pointerup', releaseJump);
  tj.addEventListener('pointercancel', releaseJump);
  tj.addEventListener('lostpointercapture', releaseJump);

  const tp = document.getElementById('touch-punch');
  let punchTimer = null;
  const doTouchPunch = () => {
    if (!inWorld || state.worldLoading || document.querySelector('.modal-backdrop.open')) return;
    const p = state.player;
    if (p.deadUntil && Date.now() < p.deadUntil) return;
    interactAtTile(Math.floor((p.x + p.w / 2) / TILE) + p.facing, Math.floor((p.y + p.h / 2) / TILE), false);
  };
  const stopPunch = () => {
    if (punchTimer) { clearInterval(punchTimer); punchTimer = null; }
  };
  window._stopTouchPunch = stopPunch;
  tp.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    ensureAudio();
    try { tp.setPointerCapture(e.pointerId); } catch (_) {}
    doTouchPunch();
    stopPunch();
    punchTimer = setInterval(doTouchPunch, 210);
  });
  tp.addEventListener('pointerup', stopPunch);
  tp.addEventListener('pointercancel', stopPunch);
  tp.addEventListener('lostpointercapture', stopPunch);

  // Fullscreen & Immediate Landscape Lock (Mobile Landscape-Only)
  async function enterLandscapeFullscreen() {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (!document.fullscreenElement && el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
    } catch (_) {}
    try {
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock('landscape');
      }
    } catch (_) {}
    updateResponsiveUiScale();
  try { document.fonts && document.fonts.load && Promise.all([document.fonts.load('400 16px "TerraGrowPixelSerif"'), document.fonts.load('700 16px "TerraGrowPixelSerif"')]); } catch (_) {}
  }
  function updateResponsiveUiScale() {
    const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
    const vh = window.innerHeight || document.documentElement.clientHeight || 720;
    const root = document.documentElement.style;
    const titleScale = Math.max(0.46, Math.min(1.12, Math.min(vw / 1080, vh / 620)));
    const authScale = Math.max(0.45, Math.min(1.30, Math.min((vw * 0.92) / 380, (vh * 0.92) / 412)));
    const lobbyScale = Math.max(0.42, Math.min(1.22, Math.min((vw * 0.94) / 580, (vh * 0.95) / 660)));
    root.setProperty('--tg-title-scale', titleScale.toFixed(3));
    root.setProperty('--tg-auth-scale', authScale.toFixed(3));
    root.setProperty('--tg-lobby-scale', lobbyScale.toFixed(3));
  }
  let _resizeDebounce = null;
  const syncFullscreenAndLayout = () => {
    if (_resizeDebounce) clearTimeout(_resizeDebounce);
    _resizeDebounce = setTimeout(() => {
      resizeCanvas();
      updateResponsiveUiScale();
    }, 60);
  };
  window.addEventListener('resize', syncFullscreenAndLayout);
  window.addEventListener('orientationchange', syncFullscreenAndLayout);
  document.addEventListener('fullscreenchange', syncFullscreenAndLayout);
  document.addEventListener('webkitfullscreenchange', syncFullscreenAndLayout);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncFullscreenAndLayout);
  }
  if (typeof ResizeObserver !== 'undefined') {
    try { new ResizeObserver(syncFullscreenAndLayout).observe(document.documentElement); } catch (_) {}
  }
  updateResponsiveUiScale();

  // Try immediate landscape lock on mobile open + on first tap
  const isMobileDevice = window.matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  if (isMobileDevice) {
    try { screen.orientation?.lock?.('landscape').catch(() => {}); } catch (_) {}
    const firstTapLandscape = () => { enterLandscapeFullscreen(); };
    window.addEventListener('pointerdown', firstTapLandscape, { once: true, passive: true });
  }

  document.getElementById('btn-fullscreen')?.addEventListener('click', () => {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    } else {
      enterLandscapeFullscreen();
    }
  });
  document.getElementById('btn-enter-landscape')?.addEventListener('click', enterLandscapeFullscreen);

  // HUD buttons
  document.getElementById('btn-shop').addEventListener('click', () => openModal('modal-shop'));
  document.getElementById('btn-wardrobe').addEventListener('click', () => openModal('modal-wardrobe'));
  document.getElementById('btn-recipes').addEventListener('click', () => openModal('modal-recipes'));
  document.getElementById('btn-world').addEventListener('click', () => exitCurrentWorldToLobby());
  document.getElementById('btn-help').addEventListener('click', () => openModal('modal-help'));
  document.getElementById('btn-online').addEventListener('click', () => {
    triggerAccountSwitch();
  });
  document.getElementById('btn-settings-exit-world')?.addEventListener('click', () => {
    closeAllModals();
    exitCurrentWorldToLobby();
  });
  function setZoom(val) {
    state.camera.zoom = Math.max(0.50, Math.min(3.50, Math.round(val * 100) / 100));
    const lbl = document.getElementById('btn-zoom-reset');
    if (lbl) lbl.textContent = Math.round(state.camera.zoom * 100) + '%';
  }
  document.getElementById('btn-zoom-in').addEventListener('click', () => setZoom(state.camera.zoom + 0.15));
  document.getElementById('btn-zoom-out').addEventListener('click', () => setZoom(state.camera.zoom - 0.15));
  document.getElementById('btn-zoom-reset').addEventListener('click', () => setZoom(2.50));
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    setZoom(state.camera.zoom + delta);
  }, { passive: false });
  document.getElementById('btn-sound').addEventListener('click', (e) => {
    soundEnabled = !soundEnabled;
    e.currentTarget.textContent = soundEnabled ? '🔊 Ses: Açık' : '🔇 Ses: Kapalı';
  });

  // Top-Left Hamburger Menu & Settings
  const mainMenuBtn = document.getElementById('btn-main-menu');
  const mainMenuDrop = document.getElementById('main-menu-dropdown');
  if (mainMenuBtn && mainMenuDrop) {
    mainMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      mainMenuDrop.classList.toggle('open');
    });
    document.addEventListener('click', (e) => {
      if (!mainMenuDrop.contains(e.target) && e.target !== mainMenuBtn) {
        mainMenuDrop.classList.remove('open');
      }
    });
    mainMenuDrop.querySelectorAll('.menu-item-btn').forEach((b) => {
      b.addEventListener('click', () => mainMenuDrop.classList.remove('open'));
    });
  }
  document.getElementById('btn-settings')?.addEventListener('click', () => openModal('modal-settings'));
  document.getElementById('btn-respawn')?.addEventListener('click', () => respawnPlayer(true));

  // Top-Center Chat Pull-Down Handle (always slightly open at 48px, drags down to read older messages)
  const chatPull = document.getElementById('chat-pull-handle');
  const chatLogEl = document.getElementById('chat-log');
  const chatArrowL = document.getElementById('chat-pull-arrow');
  const chatArrowR = document.getElementById('chat-pull-arrow-r');
  if (chatPull && chatLogEl) {
    let cStartY = 0;
    const getMinChatH = () => window.matchMedia('(pointer: coarse), (max-width: 920px)').matches ? 34 : 76;
    let cStartH = getMinChatH();
    let cMoved = false;
    let cDragging = false;
    const updateChatArrows = (h) => {
      const expanded = h > 90;
      if (chatArrowL) chatArrowL.textContent = expanded ? '▲' : '▼';
      if (chatArrowR) chatArrowR.textContent = expanded ? '▲' : '▼';
    };

    chatPull.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      cDragging = true;
      cStartY = e.clientY;
      cStartH = chatLogEl.getBoundingClientRect().height || 48;
      cMoved = false;
      try { chatPull.setPointerCapture(e.pointerId); } catch (_) {}
    });
    chatPull.addEventListener('pointermove', (e) => {
      if (!cDragging) return;
      const dy = e.clientY - cStartY; // positive when dragged downward
      if (Math.abs(dy) > 5) cMoved = true;
      if (!cMoved) return;
      const maxH = Math.max(160, Math.round(window.innerHeight * 0.56));
      const nextH = Math.max(getMinChatH(), Math.min(maxH, cStartH + dy));
      chatLogEl.style.height = nextH + 'px';
      chatLogEl.scrollTop = chatLogEl.scrollHeight;
      updateChatArrows(nextH);
    });
    const endChatPull = (e) => {
      if (!cDragging) return;
      cDragging = false;
      try { chatPull.releasePointerCapture(e.pointerId); } catch (_) {}
      if (!cMoved) {
        const curH = chatLogEl.getBoundingClientRect().height || 48;
        const nextH = curH > 95 ? getMinChatH() : 210;
        chatLogEl.style.height = nextH + 'px';
        chatLogEl.scrollTop = chatLogEl.scrollHeight;
        updateChatArrows(nextH);
      }
    };
    chatPull.addEventListener('pointerup', endChatPull);
    chatPull.addEventListener('pointercancel', endChatPull);
  }
  document.getElementById('btn-convert-dl').addEventListener('click', convertWLAndDL);
  document.getElementById('btn-shop-convert').addEventListener('click', convertWLAndDL);
  document.getElementById('recipe-search').addEventListener('input', renderRecipes);
  document.getElementById('bp-search').addEventListener('input', renderInventory);

  // Sign save
  document.getElementById('sign-save-btn').addEventListener('click', () => {
    if (state.editingSignKey) {
      const w = getWorld();
      const [stx, sty] = state.editingSignKey.split(',').map(Number);
      if (!w || !Number.isInteger(stx) || !Number.isInteger(sty) || !w.fg[sty] || w.fg[sty][stx] !== T.SIGN) {
        showToast('⚠️ Bu tabela artık mevcut değil!');
        closeAllModals();
        return;
      }
      const newText = (document.getElementById('sign-input').value.trim() || 'Tabela').slice(0, 120);
      w.signs[state.editingSignKey] = newText;
      NET.sendTile('fg', stx, sty, T.SIGN, { signText: newText });
      saveGame();
      showToast('🪧 Tabela güncellendi!');
    }
    closeAllModals();
  });

  function applyGateConfig(ownerOnly) {
    if (!state.activeGateModal) return;
    const { tx, ty } = state.activeGateModal;
    const w = getWorld();
    if (!w || !w.fg[ty] || w.fg[ty][tx] !== T.WOOD_GATE) { closeAllModals(); return; }
    if (!canPlayerEditTile(w, tx, ty, state.player.name, state.playerUid, false)) {
      showToast('🔒 Bu kapıyı düzenleme yetkin yok!');
      return;
    }
    if (!w.gates || typeof w.gates !== 'object') w.gates = {};
    w.gates[`${tx},${ty}`] = { ownerOnly: !!ownerOnly };
    SFX.lock();
    saveGame();
    if (NET.connected) {
      NET.send({ type: 'gate_config', tx, ty, ownerOnly: !!ownerOnly });
    }
    showToast(ownerOnly ? '🔴 Kapı artık sadece Sahip ve Adminlere açık!' : '🟢 Kapı artık herkese açık!');
    closeAllModals();
  }
  document.getElementById('gate-btn-public').addEventListener('click', () => applyGateConfig(false));
  document.getElementById('gate-btn-owner-only').addEventListener('click', () => applyGateConfig(true));

  // Lock Admin pick mode
  document.getElementById('btn-pick-lock-admin')?.addEventListener('click', () => {
    if (!state.activeLockModal) return;
    if (remotePlayers.size === 0) {
      showToast('⚠️ Şu anda dünyada başka oyuncu yok!');
      return;
    }
    state.pickingAdminFor = { tx: state.activeLockModal.tx, ty: state.activeLockModal.ty };
    closeAllModals();
    const banner = document.getElementById('admin-pick-banner');
    if (banner) banner.style.display = 'block';
  });
  document.getElementById('admin-pick-banner')?.addEventListener('click', () => stopAdminPickMode(true));
  document.getElementById('btn-wrap-lock-area')?.addEventListener('click', () => {
    if (!state.activeLockModal) return;
    const includeAir = Boolean(document.getElementById('lock-wrap-include-air')?.checked);
    if (NET.connected) {
      NET.send({
        type: 'lock_wrap_area',
        tx: state.activeLockModal.tx,
        ty: state.activeLockModal.ty,
        mode: 'wrap',
        includeAir
      });
    }
  });
  document.getElementById('btn-reset-lock-area')?.addEventListener('click', () => {
    if (!state.activeLockModal) return;
    if (NET.connected) {
      NET.send({
        type: 'lock_wrap_area',
        tx: state.activeLockModal.tx,
        ty: state.activeLockModal.ty,
        mode: 'reset'
      });
    }
  });

  // Modal closes
  document.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', closeAllModals));
  document.querySelectorAll('.modal-backdrop').forEach((bd) => bd.addEventListener('click', (e) => { if (e.target === bd) closeAllModals(); }));

  // World go & reset
  const goWorld = () => {
    const inp = document.getElementById('world-input');
    if (inp.value.trim()) { enterWorldFromLobby(inp.value.trim()); inp.value = ''; }
  };
  document.getElementById('world-go-btn').addEventListener('click', goWorld);
  document.getElementById('world-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') goWorld(); });
  document.getElementById('btn-reset-world').addEventListener('click', () => {
    showToast('🌐 Online modda mevcut dünya sıfırlanamaz; yeni bir dünya adı yazarak oluşturabilirsin.');
  });

  // Chat (Enter opens -> send closes)
  const closeChatRow = () => {
    const inp = document.getElementById('chat-input');
    const row = document.getElementById('chat-input-row');
    if (inp) { inp.value = ''; inp.blur(); }
    if (row) row.classList.remove('open');
  };
  const sendChat = () => {
    const inp = document.getElementById('chat-input');
    if (inp && inp.value.trim()) handleChatCommand(inp.value);
    closeChatRow();
  };
  document.getElementById('chat-send').addEventListener('click', sendChat);
  document.getElementById('btn-mobile-chat')?.addEventListener('click', () => {
    const chatRow = document.getElementById('chat-input-row');
    const chatInp = document.getElementById('chat-input');
    if (!chatRow || !chatInp) return;
    if (chatRow.classList.contains('open')) {
      closeChatRow();
    } else {
      clearHeldInputs();
      chatRow.classList.add('open');
      chatInp.focus();
    }
  });
  document.getElementById('chat-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      sendChat();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeChatRow();
    }
  });

  // Inventory pull-up handle (attached to top of inventory, drags smoothly up/down; min = collapsed bar)
  const pullHandle = document.getElementById('inv-pull-handle');
  const bpDrawer = document.getElementById('backpack-drawer');
  if (pullHandle && bpDrawer) {
    let dragStartY = 0;
    let dragStartH = 0;
    let dragMoved = false;
    let dragging = false;

    pullHandle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dragging = true;
      dragStartY = e.clientY;
      dragStartH = state.backpackOpen ? bpDrawer.getBoundingClientRect().height : 0;
      dragMoved = false;
      try { pullHandle.setPointerCapture(e.pointerId); } catch (_) {}
    });

    pullHandle.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dy = dragStartY - e.clientY; // positive when dragged upward
      if (Math.abs(dy) > 5) dragMoved = true;
      if (!dragMoved) return;
      const maxH = Math.max(220, window.innerHeight - 130);
      const nextH = Math.max(0, Math.min(maxH, dragStartH + dy));
      if (nextH <= 24) {
        if (state.backpackOpen) {
          state.backpackOpen = false;
          bpDrawer.classList.remove('open');
          bpDrawer.style.height = '';
          bpDrawer.style.maxHeight = '';
          renderInventory();
        }
      } else {
        if (!state.backpackOpen) {
          state.backpackOpen = true;
          bpDrawer.classList.add('open');
          renderInventory();
        }
        bpDrawer.style.maxHeight = nextH + 'px';
        bpDrawer.style.height = nextH + 'px';
      }
    });

    const endPull = (e) => {
      if (!dragging) return;
      dragging = false;
      try { pullHandle.releasePointerCapture(e.pointerId); } catch (_) {}
      if (!dragMoved) {
        state.backpackOpen = !state.backpackOpen;
        bpDrawer.classList.toggle('open', state.backpackOpen);
        if (!state.backpackOpen) {
          bpDrawer.style.height = '';
          bpDrawer.style.maxHeight = '';
        }
        renderInventory();
      }
    };
    pullHandle.addEventListener('pointerup', endPull);
    pullHandle.addEventListener('pointercancel', endPull);
  }

  // Backpack Drop & Trash controls
  const getActionQty = (id) => {
    const owned = state.inventory[id] || 0;
    const inp = document.getElementById('bp-action-qty');
    const raw = parseInt(inp ? inp.value : '1', 10);
    return Math.max(1, Math.min(owned, isNaN(raw) ? 1 : raw));
  };
  document.getElementById('btn-drop-item')?.addEventListener('click', () => {
    const id = state.selectedItem;
    performDropItem(id, getActionQty(id));
  });
  document.getElementById('btn-trash-item')?.addEventListener('click', () => {
    const id = state.selectedItem;
    performTrashItem(id, getActionQty(id));
  });

  // Mobile Long-Press Action Modal logic
  function showMiaQtyStep(action) {
    if (!miaItemId) return;
    const owned = state.inventory[miaItemId] || 0;
    if (owned <= 0) { closeAllModals(); return; }
    miaAction = action;
    const inp = document.getElementById('mia-qty-input');
    inp.max = String(owned);
    inp.value = '1';
    const maxEl = document.getElementById('mia-qty-max');
    if (maxEl) maxEl.textContent = String(owned);
    const promptEl = document.getElementById('mia-qty-prompt');
    const confirmBtn = document.getElementById('mia-confirm-btn');
    if (action === 'drop') {
      promptEl.textContent = '📤 Kaç adet yere atılsın?';
      confirmBtn.className = 'bp-act-btn drop';
      confirmBtn.textContent = '✓ Yere At';
    } else {
      promptEl.textContent = '🗑️ Kaç adet çöpe atılsın?';
      confirmBtn.className = 'bp-act-btn trash';
      confirmBtn.textContent = '✓ Çöpe At';
    }
    document.getElementById('mia-step-choose').style.display = 'none';
    document.getElementById('mia-step-qty').style.display = 'flex';
    setTimeout(() => { inp.focus(); inp.select(); }, 30);
  }
  document.getElementById('mia-choose-drop')?.addEventListener('click', () => showMiaQtyStep('drop'));
  document.getElementById('mia-choose-trash')?.addEventListener('click', () => showMiaQtyStep('trash'));
  document.getElementById('mia-back-btn')?.addEventListener('click', () => {
    document.getElementById('mia-step-qty').style.display = 'none';
    document.getElementById('mia-step-choose').style.display = 'flex';
  });
  document.getElementById('mia-confirm-btn')?.addEventListener('click', () => {
    if (!miaItemId || !miaAction) return;
    const raw = parseInt(document.getElementById('mia-qty-input').value, 10) || 1;
    const id = miaItemId;
    const act = miaAction;
    closeAllModals();
    if (act === 'drop') performDropItem(id, raw);
    else performTrashItem(id, raw);
  });
}
