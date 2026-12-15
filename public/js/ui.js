'use strict';

// ============================================================
// 9. INVENTORY, CURRENCY & UI RENDERERS
// ============================================================
const MAX_ITEM_STACK = 300;

function addInv(itemId, count) {
  if (!ITEMS[itemId]) return;
  const cur = state.inventory[itemId] || 0;
  if (count > 0 && itemId !== 'fist' && itemId !== 'wrench') {
    state.inventory[itemId] = Math.min(MAX_ITEM_STACK, cur + count);
  } else {
    state.inventory[itemId] = cur + count;
  }
  if (state.inventory[itemId] <= 0 && itemId !== 'fist' && itemId !== 'wrench') {
    delete state.inventory[itemId];
    if (state.selectedItem === itemId) state.selectedItem = 'fist';
  }
  renderInventory();
  updateTopHud();
}

function addGems(amount) {
  state.gems += amount;
  updateTopHud();
}

// Ticaret kilidi durumunu çantada gösterir (sunucu her profil senkronunda gönderir).
function renderTradeLock(trade) {
  const el = document.getElementById('bp-trade-lock');
  if (!el) return;
  if (!trade || trade.unlocked || !NET.connected) { el.style.display = 'none'; return; }
  const parts = [];
  if (trade.ageLeftMs > 0) parts.push(`${Math.ceil(trade.ageLeftMs / 86400000)} gün`);
  if (trade.activeLeftSec > 0) parts.push(`${Math.ceil(trade.activeLeftSec / 3600)} saat aktif oyun`);
  el.textContent = `🔒 Ticaret: ${parts.join(' / ')} kaldı. O zamana kadar eşya atamaz, sandığa koyamazsın.`;
  el.style.display = 'block';
}

function applyServerProfile(prof) {
  if (!prof || typeof prof !== 'object') return;
  if (typeof prof.gems === 'number') state.gems = prof.gems;
  if (typeof prof.xp === 'number') { state.xp = prof.xp; let l = 1; while (50 * (l + 1) * l <= prof.xp && l < 100) l++; state.level = l; }
  if (prof.trade) renderTradeLock(prof.trade);
  if (prof.inventory && typeof prof.inventory === 'object') {
    state.inventory = Object.assign({ fist: 1, wrench: 1 }, prof.inventory);
    if (state.selectedItem && !state.inventory[state.selectedItem]) {
      state.selectedItem = 'fist';
    }
  }
  if (Array.isArray(prof.ownedClothes)) {
    state.ownedClothes = prof.ownedClothes.filter((id) => Boolean(CLOTHING[id]));
  }
  if (prof.equipped && typeof prof.equipped === 'object') {
    state.equipped = Object.assign({
      head: null, hair: null, face: null, shirt: null,
      pants: null, back: null, hand: null, feet: null
    }, prof.equipped);
  }
  if (typeof prof.skinTone === 'string' && prof.skinTone) {
    state.skinTone = prof.skinTone;
  }
  updateTopHud();
  renderInventory();
  if (document.getElementById('modal-shop')?.classList.contains('open')) renderShop();
  if (document.getElementById('modal-wardrobe')?.classList.contains('open')) renderWardrobe();
}

function convertWLAndDL() {
  if (NET.connected) {
    NET.send({ type: 'convert_locks' });
    return;
  }
  const wls = state.inventory.world_lock || 0;
  const dls = state.inventory.diamond_lock || 0;
  const gls = state.inventory.gem_lock || 0;
  if (dls >= 100) {
    if (gls + 1 > MAX_ITEM_STACK) { showToast(`⚠️ Gem Lock yığını dolu (Maks ${MAX_ITEM_STACK})!`); return; }
    addInv('diamond_lock', -100);
    addInv('gem_lock', 1);
    SFX.lock();
    showToast('💎 100 Diamond Lock → 1 Gem Lock dönüştürüldü!');
    addChat('100 DL birleştirilip 1 Gem Lock (GL) elde edildi!', 'rare');
    saveGame();
  } else if (wls >= 100) {
    if (dls + 1 > MAX_ITEM_STACK) { showToast(`⚠️ Diamond Lock yığını dolu (Maks ${MAX_ITEM_STACK})!`); return; }
    addInv('world_lock', -100);
    addInv('diamond_lock', 1);
    SFX.lock();
    showToast('💠 100 World Lock → 1 Diamond Lock dönüştürüldü!');
    addChat('100 WL birleştirilip 1 Diamond Lock elde edildi!', 'rare');
    saveGame();
  } else if (dls >= 1) {
    if (wls + 100 > MAX_ITEM_STACK) { showToast(`⚠️ World Lock için yer yok (Maks ${MAX_ITEM_STACK})!`); return; }
    addInv('diamond_lock', -1);
    addInv('world_lock', 100);
    SFX.lock();
    showToast('🔒 1 Diamond Lock → 100 World Lock bozduruldu!');
    addChat('1 DL bozdurulup 100 World Lock elde edildi.', 'sys');
    saveGame();
  } else if (gls >= 1) {
    if (dls + 100 > MAX_ITEM_STACK) { showToast(`⚠️ Diamond Lock için yer yok (Maks ${MAX_ITEM_STACK})!`); return; }
    addInv('gem_lock', -1);
    addInv('diamond_lock', 100);
    SFX.lock();
    showToast('💠 1 Gem Lock → 100 Diamond Lock bozduruldu!');
    addChat('1 GL bozdurulup 100 Diamond Lock elde edildi.', 'sys');
    saveGame();
  } else {
    showToast('Dönüştürmek için 100 WL, 1 DL, 100 DL veya 1 GL gerekiyor.');
  }
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
}

function addChat(msg, cls) {
  const log = document.getElementById('chat-log');
  const div = document.createElement('div');
  div.className = 'chat-line' + (cls ? ' ' + cls : '');
  div.textContent = msg;
  log.appendChild(div);
  while (log.children.length > 36) log.removeChild(log.firstChild);
  log.scrollTop = log.scrollHeight;
}

function titleForLevel(l) {
  return l >= 25 ? 'Efsane' : l >= 15 ? 'Uzman' : l >= 10 ? 'Usta' : l >= 5 ? 'Çırak' : 'Acemi';
}

function updateTopHud() {
  const wls = state.inventory.world_lock || 0;
  const dls = state.inventory.diamond_lock || 0;
  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setTxt('world-name-label', state.worldName + (state.level ? '  •  Sv.' + state.level + ' ' + titleForLevel(state.level) : ''));
  setTxt('gem-count', state.gems.toLocaleString('tr-TR'));
  setTxt('wl-count', wls + ' WL');
  setTxt('dl-count', dls + ' DL');
  setTxt('shop-gems', state.gems.toLocaleString('tr-TR'));
  setTxt('shop-wls', wls + ' WL');
  setTxt('shop-dls', dls + ' DL');

  const menuLine = document.getElementById('menu-status-line');
  if (menuLine) {
    menuLine.textContent = `🌍 ${state.worldName} • 💎 ${state.gems.toLocaleString('tr-TR')} • ${wls} WL • ${dls} DL`;
  }

  const w = getWorld();
  const lockEl = document.getElementById('lock-status');
  if (lockEl) {
    if (w && w.lockOwner) {
      lockEl.style.display = 'inline-flex';
      const ico = w.lockType === 'emerald_lock' ? '💚' : (w.lockType === 'diamond_lock' || w.lockType === 'gem_lock') ? '💠' : '🔒';
      setTxt('lock-owner-text', `${ico} ${w.lockOwner} Sahibi`);
    } else {
      lockEl.style.display = 'none';
    }
  }

  const wb = document.getElementById('weather-badge');
  if (wb) {
    const wth = WEATHERS[(w && w.weather) || 'sunny'] || WEATHERS.sunny;
    wb.innerHTML = `${wth.icon} <span id="weather-label">${wth.name}</span>`;
  }
}

function getItemCategory(id) {
  const it = ITEMS[id];
  if (!it) return 'blocks';
  if (it.type === 'tool') return 'tools';
  if (it.type === 'lock') return 'locks';
  if (it.type === 'bg') return 'wallpapers';
  if (it.type === 'seed' || it.type === 'consumable') return 'seeds';
  if (it.type === 'weather' || id === 'magplant' || id === 'unstable_tesseract' || id === 'pinball' || it.bouncePad || id === 'laser_grid' || id === 'spikes') return 'machines';
  if (id.includes('_fence') || id.includes('fence') || id.includes('_door') || id === 'door' || id === 'wood_gate') return 'fences';
  if (id.includes('_lamp') || id === 'torch' || id === 'chandelier' || id.includes('_hearth') || id.includes('_chest') || id.includes('_throne') || id.includes('_banner') || id.includes('_statue') || id.includes('_bed') || id.includes('_bookshelf') || id.includes('_plant') || id === 'sign' || id === 'pine_tree' || it.sitChair || it.tallTree || it.tallDecor) return 'decor';
  return 'blocks';
}

function selectInventoryItem(id) {
  if (!id || !ITEMS[id]) return;
  state.selectedItem = id;
  if (id !== 'fist' && id !== 'wrench') {
    if (!Array.isArray(state.recentItems)) state.recentItems = [];
    state.recentItems = [id, ...state.recentItems.filter((x) => x !== id)].slice(0, 12);
  }
  renderInventory();
}

function getSortedInventoryKeys(filter = 'all', query = '') {
  let keys = Object.keys(state.inventory).filter((k) => state.inventory[k] > 0 && ITEMS[k]);
  if (filter && filter !== 'all') {
    keys = keys.filter((k) => getItemCategory(k) === filter);
  }
  if (query) {
    const q = query.toLowerCase();
    keys = keys.filter((k) => ITEMS[k].name.toLowerCase().includes(q) || k.toLowerCase().includes(q));
  }

  const order = { tool: 0, lock: 1, weather: 2, consumable: 3, block: 4, bg: 5, seed: 6 };
  keys.sort((a, b) => {
    if (a === 'fist') return -1;
    if (b === 'fist') return 1;
    if (a === 'wrench') return -1;
    if (b === 'wrench') return 1;
    return (order[ITEMS[a].type] - order[ITEMS[b].type]) || ITEMS[a].name.localeCompare(ITEMS[b].name, 'tr');
  });
  return keys;
}

function getHotbarKeys() {
  const allKeys = getSortedInventoryKeys('all');
  const hotbar = [];
  const addIfAvail = (id) => {
    if (id && state.inventory[id] > 0 && ITEMS[id] && !hotbar.includes(id)) hotbar.push(id);
  };
  addIfAvail('fist');
  addIfAvail('wrench');
  if (state.selectedItem && state.selectedItem !== 'fist' && state.selectedItem !== 'wrench') {
    addIfAvail(state.selectedItem);
  }
  if (Array.isArray(state.recentItems)) {
    for (const rid of state.recentItems) {
      if (hotbar.length >= 14) break;
      addIfAvail(rid);
    }
  }
  for (const k of allKeys) {
    if (hotbar.length >= 14) break;
    addIfAvail(k);
  }
  return hotbar;
}

let miaItemId = null;
let miaAction = null;
function isMobileHud() {
  return window.matchMedia('(pointer: coarse), (max-width: 920px) and (orientation: landscape), (max-height: 540px)').matches || ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
}
function openMobileItemActionModal(id) {
  const owned = state.inventory[id] || 0;
  if (owned <= 0) return;
  miaItemId = id;
  miaAction = null;
  const it = ITEMS[id];
  document.getElementById('mia-title').textContent = `📦 ${it ? it.name : id}`;
  document.getElementById('mia-item-info').textContent = `Çantada mevcut: ${owned} adet`;
  document.getElementById('mia-step-choose').style.display = 'flex';
  document.getElementById('mia-step-qty').style.display = 'none';
  openModal('modal-mobile-item-action');
}
function performDropItem(id, requestedQty) {
  if (!inWorld || state.worldLoading) return;
  if (!id || id === 'fist' || id === 'wrench') return;
  const owned = state.inventory[id] || 0;
  if (owned <= 0) return;
  const qty = Math.max(1, Math.min(owned, parseInt(requestedQty, 10) || 1));
  state.inventory[id] = owned - qty;
  if (state.inventory[id] <= 0) {
    delete state.inventory[id];
    state.selectedItem = 'fist';
  }
  const p = state.player;
  const w = getWorld();
  let dx = p.x + p.w / 2 + (p.facing || 1) * 24;
  let dy = p.y + p.h / 2 - 4;
  let vx = (p.facing || 1) * 95;
  const vy = -110;
  const dtx = Math.max(0, Math.min(WORLD_W - 1, Math.floor(dx / TILE)));
  const dty = Math.max(0, Math.min(WORLD_H - 1, Math.floor(dy / TILE)));
  if (w && w.fg[dty] && isSolid(w.fg[dty][dtx])) {
    dx = p.x + p.w / 2;
    dy = p.y + p.h / 2 - 4;
    vx = 0;
  }
  if (NET.connected) {
    NET.send({ type: 'drop_spawn', itemId: id, amount: qty, x: dx, y: dy, vx, vy });
  } else {
    state.drops.push({ x: dx, y: dy, vx, vy, kind: 'item', itemId: id, amount: qty, age: -0.9, noVacuum: true });
  }
  SFX.place();
  const it = ITEMS[id];
  showToast(`📤 ${qty}x ${it ? it.name : id} yere bırakıldı.`);
  renderInventory();
  saveGame();
}
function performTrashItem(id, requestedQty) {
  if (!id || id === 'fist' || id === 'wrench') return;
  const owned = state.inventory[id] || 0;
  if (owned <= 0) return;
  const qty = Math.max(1, Math.min(owned, parseInt(requestedQty, 10) || 1));
  state.inventory[id] = owned - qty;
  if (state.inventory[id] <= 0) {
    delete state.inventory[id];
    state.selectedItem = 'fist';
  }
  if (NET.connected) {
    NET.send({ type: 'trash_item', itemId: id, amount: qty });
  }
  SFX.hit();
  const it = ITEMS[id];
  showToast(`🗑️ ${qty}x ${it ? it.name : id} çöpe atıldı.`);
  renderInventory();
  saveGame();
}

function createSlotEl(id, hotkey) {
  const slot = document.createElement('div');
  slot.className = 'inv-slot' + (state.selectedItem === id ? ' active' : '');
  slot.title = ITEMS[id].name;

  const icon = document.createElement('canvas');
  icon.width = TILE; icon.height = TILE;
  icon.getContext('2d').drawImage(getItemIconCanvas(id), 0, 0, TILE, TILE);
  slot.appendChild(icon);

  if (hotkey) {
    const hk = document.createElement('span');
    hk.className = 'inv-hotkey';
    hk.textContent = hotkey;
    slot.appendChild(hk);
  }
  if (id !== 'fist' && id !== 'wrench') {
    const cnt = document.createElement('span');
    cnt.className = 'inv-count';
    cnt.textContent = state.inventory[id];
    slot.appendChild(cnt);
  }
  let longPressTimer = null;
  let longPressed = false;
  let startX = 0, startY = 0;

  const startLP = (cx, cy) => {
    if (!isMobileHud() || id === 'fist' || id === 'wrench') return;
    longPressed = false;
    startX = cx;
    startY = cy;
    clearTimeout(longPressTimer);
    longPressTimer = setTimeout(() => {
      longPressed = true;
      longPressTimer = null;
      state.selectedItem = id;
      openMobileItemActionModal(id);
      renderInventory();
    }, 380);
  };
  const moveLP = (cx, cy) => {
    if (!longPressTimer) return;
    if (Math.hypot(cx - startX, cy - startY) > 18) {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    }
  };
  const cancelLP = () => {
    clearTimeout(longPressTimer);
    longPressTimer = null;
  };

  slot.addEventListener('touchstart', (ev) => {
    if (ev.touches && ev.touches[0]) startLP(ev.touches[0].clientX, ev.touches[0].clientY);
  }, { passive: true });
  slot.addEventListener('touchmove', (ev) => {
    if (ev.touches && ev.touches[0]) moveLP(ev.touches[0].clientX, ev.touches[0].clientY);
  }, { passive: true });
  slot.addEventListener('touchend', cancelLP);
  slot.addEventListener('touchcancel', cancelLP);

  slot.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'touch') return;
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    startLP(ev.clientX, ev.clientY);
  });
  slot.addEventListener('pointermove', (ev) => {
    if (ev.pointerType === 'touch') return;
    moveLP(ev.clientX, ev.clientY);
  });
  slot.addEventListener('pointerup', (ev) => { if (ev.pointerType !== 'touch') cancelLP(); });
  slot.addEventListener('pointercancel', (ev) => { if (ev.pointerType !== 'touch') cancelLP(); });

  slot.addEventListener('contextmenu', (ev) => {
    if (isMobileHud() && id !== 'fist' && id !== 'wrench') {
      ev.preventDefault();
      if (!longPressed) {
        longPressed = true;
        cancelLP();
        state.selectedItem = id;
        openMobileItemActionModal(id);
        renderInventory();
      }
    }
  });

  slot.addEventListener('click', (ev) => {
    if (longPressed) {
      longPressed = false;
      ev.preventDefault();
      ev.stopPropagation();
      return;
    }
    selectInventoryItem(id);
  });
  return slot;
}

function renderInventory() {
  const bar = document.getElementById('inv-bar');
  const grid = document.getElementById('backpack-grid');
  const bpTabs = document.getElementById('bp-tabs');
  bar.innerHTML = '';
  grid.innerHTML = '';
  bpTabs.innerHTML = '';

  const allKeys = getSortedInventoryKeys('all');
  const hotbarKeys = getHotbarKeys();
  hotbarKeys.forEach((id, idx) => bar.appendChild(createSlotEl(id, idx < 9 ? idx + 1 : null)));

  const bpBtn = document.createElement('button');
  bpBtn.className = 'inv-slot' + (state.backpackOpen ? ' active' : '');
  bpBtn.title = 'Tüm Çanta';
  bpBtn.style.fontSize = '19px';
  bpBtn.textContent = '🎒';
  bpBtn.addEventListener('click', () => {
    state.backpackOpen = !state.backpackOpen;
    document.getElementById('backpack-drawer').classList.toggle('open', state.backpackOpen);
    renderInventory();
  });
  bar.appendChild(bpBtn);

  [
    ['all', 'Tümü'],
    ['blocks', '🧱 Bloklar'],
    ['wallpapers', '🖼️ Duvar Kağıtları'],
    ['locks', '🔒 Kilitler'],
    ['machines', '⚙️ Makineler'],
    ['fences', '🚧 Çit & Kapı'],
    ['decor', '🪑 Dekor & Işık'],
    ['seeds', '🌱 Tohumlar']
  ].forEach(([f, lbl]) => {
    const t = document.createElement('button');
    t.className = 'bp-tab' + (state.backpackFilter === f ? ' active' : '');
    t.textContent = lbl;
    t.addEventListener('click', () => { state.backpackFilter = f; renderInventory(); });
    bpTabs.appendChild(t);
  });

  const bpSearchEl = document.getElementById('bp-search');
  const bpQuery = bpSearchEl ? bpSearchEl.value.trim() : '';
  const filteredKeys = getSortedInventoryKeys(state.backpackFilter, bpQuery);
  const totalEl = document.getElementById('bp-item-total');
  if (totalEl) totalEl.textContent = allKeys.length;
  filteredKeys.forEach((id) => grid.appendChild(createSlotEl(id, null)));

  const sel = ITEMS[state.selectedItem] || ITEMS.fist;
  const hint = sel.type === 'seed' ? '— Ekmek veya başka tohumla birleştirmek (Splice) için tıkla' :
               sel.type === 'lock' ? '— Yerleştirerek alanı veya tüm dünyayı kilitle' :
               sel.type === 'weather' ? '— Yerleştirip yumruklayarak hava durumunu değiştir' :
               sel.type === 'block' ? (sel.farmable ? '— ⭐ FARMABLE! Kırarak bol Gem & tohum kazan' : '— Yerleştirmek için tıkla') :
               sel.type === 'bg' ? '— Arka plan olarak yerleştir' :
               sel.desc ? `— ${sel.desc}` : '';
  const selLbl = document.getElementById('selected-label');
  if (selLbl) selLbl.textContent = `${sel.name} ${hint}`;

  const pullL = document.getElementById('inv-pull-arrow');
  const pullR = document.getElementById('inv-pull-arrow-r');
  if (pullL) pullL.textContent = state.backpackOpen ? '▼' : '▲';
  if (pullR) pullR.textContent = state.backpackOpen ? '▼' : '▲';
  const pullIcon = document.getElementById('inv-pull-icon');
  if (pullIcon) {
    const pctx = pullIcon.getContext('2d');
    pctx.clearRect(0, 0, 16, 16);
    pctx.imageSmoothingEnabled = false;
    try { pctx.drawImage(getItemIconCanvas(sel.id), 0, 0, 16, 16); } catch (_) {}
  }
  const pullName = document.getElementById('inv-pull-name');
  if (pullName) {
    const isToolSel = (sel.id === 'fist' || sel.id === 'wrench');
    const selCnt = state.inventory[sel.id] || 0;
    pullName.textContent = isToolSel ? sel.name : `${sel.name} (×${selCnt})`;
  }

  const actName = document.getElementById('bp-act-name');
  const actCount = document.getElementById('bp-act-count');
  const dropBtn = document.getElementById('btn-drop-item');
  const trashBtn = document.getElementById('btn-trash-item');
  const qtyInp = document.getElementById('bp-action-qty');
  if (actName && actCount && dropBtn && trashBtn) {
    const isTool = (state.selectedItem === 'fist' || state.selectedItem === 'wrench');
    const ownedCnt = isTool ? 0 : (state.inventory[state.selectedItem] || 0);
    actName.textContent = sel.name;
    actCount.textContent = isTool ? 'Temel araç (atılamaz)' : `Çantada: ${ownedCnt} adet`;
    dropBtn.disabled = isTool || ownedCnt <= 0;
    trashBtn.disabled = isTool || ownedCnt <= 0;
    const bpMaxEl = document.getElementById('bp-qty-max');
    if (bpMaxEl) bpMaxEl.textContent = isTool ? '∞' : String(ownedCnt);
    if (qtyInp) {
      qtyInp.disabled = isTool || ownedCnt <= 0;
      if (!isTool && ownedCnt > 0) {
        qtyInp.max = String(ownedCnt);
        if ((parseInt(qtyInp.value, 10) || 1) > ownedCnt) qtyInp.value = String(ownedCnt);
      } else {
        qtyInp.value = '1';
      }
    }
  }
}

function renderShop() {
  const tabs = document.getElementById('shop-tabs');
  const grid = document.getElementById('shop-grid');
  tabs.innerHTML = '';
  grid.innerHTML = '';

  // Name Change Card (50,000 Gems, unique username)
  const renameCard = document.createElement('div');
  renameCard.className = 'shop-item';
  renameCard.style.cssText = 'grid-column: 1 / -1; border-color: #facc15; background: rgba(250, 204, 21, 0.08);';
  renameCard.innerHTML = `
    <div class="shop-item-top">
      <span class="shop-item-title">🏷️ İsim Değiştirme (Kullanıcı Adı)</span>
      <span class="gem-text" style="font-weight:800;font-size:12px;">💎 50.000</span>
    </div>
    <div class="shop-item-desc">Mevcut adın: <strong>${escapeHtml(state.player.name)}</strong> • Benzersiz bir kullanıcı adına geç (başkasında olmayan).</div>
    <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
      <input id="shop-rename-input" type="text" maxlength="16" placeholder="Yeni kullanıcı adı..." style="flex:1;min-width:140px;padding:7px 10px;border-radius:8px;border:1px solid #475569;background:#0b1a2d;color:#fff;font-size:13px;" />
      <button id="shop-rename-btn" class="buy-btn" style="width:auto;padding:7px 14px;" ${state.gems < 50000 ? 'disabled' : ''}>Değiştir (50.000 💎)</button>
    </div>
  `;
  grid.appendChild(renameCard);
  setTimeout(() => {
    const rBtn = document.getElementById('shop-rename-btn');
    const rInp = document.getElementById('shop-rename-input');
    if (rBtn && rInp) {
      rBtn.addEventListener('click', () => handleShopRename(rInp.value));
      rInp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') handleShopRename(rInp.value); });
    }
  }, 0);

  SHOP_TABS.forEach((tb) => {
    const b = document.createElement('button');
    b.className = 'tab-btn' + (state.shopTab === tb.id ? ' active' : '');
    b.textContent = tb.label;
    b.addEventListener('click', () => { state.shopTab = tb.id; renderShop(); });
    tabs.appendChild(b);
  });

  getShopItems(state.shopTab).filter(withServerPrice).forEach((offer) => {
    const owned = offer.clothId && state.ownedClothes.includes(offer.clothId);
    const card = document.createElement('div');
    card.className = 'shop-item';
    const clIconKey = (offer.clothId && CLOTHING[offer.clothId] && CLOTHING[offer.clothId].themeSprite) || offer.iconKey || null;
    const shopIconSrc = (clIconKey && window._TG_THEME_DATAURLS && window._TG_THEME_DATAURLS[clIconKey])
      || (offer.clothId && window._GT_WINGS_DATA && window._GT_WINGS_DATA[offer.clothId] && window._GT_WINGS_DATA[offer.clothId].frames[0])
      || '';
    const shopIconHtml = shopIconSrc ? `<img src="${shopIconSrc}" style="width:30px;height:30px;image-rendering:pixelated;object-fit:contain;background:rgba(15,23,42,0.72);border-radius:6px;padding:2px;flex-shrink:0;">` : '';
    card.innerHTML = `
      <div class="shop-item-top" style="gap:6px;">
        <div style="display:flex;align-items:center;gap:6px;min-width:0;">
          ${shopIconHtml}
          <span class="shop-item-title">${offer.title}</span>
        </div>
        <span class="gem-text" style="font-weight:800;font-size:12px;flex-shrink:0;">💎 ${offer.price.toLocaleString('tr-TR')}</span>
      </div>
      <div class="shop-item-desc">${offer.desc}</div>
    `;
    const btn = document.createElement('button');
    btn.className = 'buy-btn';
    btn.textContent = owned ? '✓ Gardırobunda Var' : `Satın Al (${offer.price.toLocaleString('tr-TR')} 💎)`;
    btn.disabled = owned || state.gems < offer.price;
    btn.addEventListener('click', () => {
      if (owned || state.gems < offer.price) return;
      if (NET.connected) {
        NET.send({ type: 'shop_buy', offerId: offer.id, clothId: offer.clothId || undefined });
        return;
      }
      if (offer.clothId) {
        state.gems -= offer.price;
        state.ownedClothes.push(offer.clothId);
        const cl = CLOTHING[offer.clothId];
        state.equipped[cl.slot] = offer.clothId; // auto-equip!
        NET.sendCosmetics();
        showToast(`✨ ${cl.name} satın alındı ve giyildi!`);
        addChat(`${cl.name} satın alındı ve kuşanıldı (-${offer.price} 💎).`, 'good');
      } else if (offer.buy) {
        const beforeInv = Object.assign({}, state.inventory);
        offer.buy();
        const gainedAny = Object.keys(state.inventory).some((k) => (state.inventory[k] || 0) > (beforeInv[k] || 0));
        if (!gainedAny) {
          showToast(`⚠️ Çantanda bu eşya zaten maksimum (${MAX_ITEM_STACK}) adette!`);
          return;
        }
        state.gems -= offer.price;
        showToast(`${offer.title} satın alındı!`);
        addChat(`${offer.title} satın alındı (-${offer.price} 💎).`, 'good');
      }
      SFX.buy();
      updateTopHud();
      renderShop();
      saveGame();
    });
    card.appendChild(btn);
    grid.appendChild(card);
  });
}

function renderWardrobe() {
  const tabs = document.getElementById('wardrobe-tabs');
  const grid = document.getElementById('wardrobe-grid');
  tabs.innerHTML = '';
  grid.innerHTML = '';

  Object.entries(SLOT_LABELS).forEach(([slotKey, label]) => {
    const b = document.createElement('button');
    b.className = 'tab-btn' + (state.wardrobeTab === slotKey ? ' active' : '');
    b.textContent = label;
    b.addEventListener('click', () => { state.wardrobeTab = slotKey; renderWardrobe(); });
    tabs.appendChild(b);
  });

  // Unequip card
  const noneCard = document.createElement('div');
  noneCard.className = 'wardrobe-card' + (!state.equipped[state.wardrobeTab] ? ' equipped' : '');
  noneCard.innerHTML = `<div class="shop-item-title">Çıkar (Boş)</div><div class="shop-item-desc">Bu yuvadaki eşyayı çıkar.</div>`;
  const noneBtn = document.createElement('button');
  noneBtn.className = 'buy-btn secondary';
  noneBtn.textContent = !state.equipped[state.wardrobeTab] ? '✓ Boş' : 'Çıkar';
  noneBtn.disabled = !state.equipped[state.wardrobeTab];
  noneBtn.addEventListener('click', () => {
    state.equipped[state.wardrobeTab] = null;
    NET.sendCosmetics();
    renderWardrobe();
    saveGame();
  });
  noneCard.appendChild(noneBtn);
  grid.appendChild(noneCard);

  const slotItems = Object.values(CLOTHING).filter((c) => c.slot === state.wardrobeTab);
  slotItems.forEach((c) => {
    const owned = state.ownedClothes.includes(c.id);
    const isEq = state.equipped[c.slot] === c.id;
    const card = document.createElement('div');
    card.className = 'wardrobe-card' + (isEq ? ' equipped' : '');
    const gtIconSrc = (c.themeSprite && window._TG_THEME_DATAURLS && window._TG_THEME_DATAURLS[c.themeSprite]) || (window._GT_WINGS_DATA && window._GT_WINGS_DATA[c.id] && window._GT_WINGS_DATA[c.id].frames[0]) || '';
    const iconHtml = gtIconSrc ? `<img src="${gtIconSrc}" style="width:28px;height:28px;image-rendering:pixelated;object-fit:contain;background:rgba(15,23,42,0.7);border-radius:6px;padding:2px;flex-shrink:0;">` : '';
    card.innerHTML = `
      <div class="shop-item-top" style="gap:6px;">
        <div style="display:flex;align-items:center;gap:6px;min-width:0;">
          ${iconHtml}
          <span class="shop-item-title">${c.name}</span>
        </div>
        ${owned ? '<span class="badge farm">Sahip</span>' : `<span class="gem-text" style="font-size:11px;font-weight:800;">💎 ${c.price}</span>`}
      </div>
      <div class="shop-item-desc">${c.desc}</div>
    `;
    const btn = document.createElement('button');
    btn.className = 'buy-btn' + (owned ? ' secondary' : '');
    if (isEq) {
      btn.textContent = '✓ Kuşanıldı';
      btn.disabled = true;
    } else if (owned) {
      btn.textContent = 'Giy / Kuşan';
      btn.addEventListener('click', () => {
        state.equipped[c.slot] = c.id;
        NET.sendCosmetics();
        SFX.place();
        renderWardrobe();
        saveGame();
      });
    } else {
      btn.textContent = `Satın Al & Giy (${c.price} 💎)`;
      btn.disabled = state.gems < c.price;
      btn.addEventListener('click', () => {
        if (state.gems < c.price) return;
        if (NET.connected) {
          NET.send({ type: 'shop_buy', clothId: c.id });
          return;
        }
        state.gems -= c.price;
        state.ownedClothes.push(c.id);
        state.equipped[c.slot] = c.id;
        NET.sendCosmetics();
        SFX.buy();
        updateTopHud();
        renderWardrobe();
        saveGame();
        showToast(`✨ ${c.name} giyildi!`);
      });
    }
    card.appendChild(btn);
    grid.appendChild(card);
  });

  // Skin tone quick switcher inside wardrobe stats
  const skinRow = document.createElement('div');
  skinRow.style.cssText = 'grid-column:1/-1;display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:6px 8px;background:rgba(8,20,34,0.8);border-radius:10px;border:1px solid var(--ui-border-soft);';
  skinRow.innerHTML = '<span style="font-size:11.5px;font-weight:800;color:var(--ui-gold);">Ten Rengi:</span>';
  SKIN_TONES.forEach((sk) => {
    const dot = document.createElement('button');
    dot.title = sk.name;
    dot.style.cssText = `width:20px;height:20px;border-radius:50%;background:${sk.base};border:2px solid ${state.skinTone === sk.id ? '#ffd166' : '#334155'};cursor:pointer;`;
    dot.addEventListener('click', () => { state.skinTone = sk.id; NET.sendCosmetics(); renderWardrobe(); saveGame(); });
    skinRow.appendChild(dot);
  });
  grid.prepend(skinRow);

  // Update preview canvas & stats
  const pCanvas = document.getElementById('wardrobe-preview');
  const pg = pCanvas.getContext('2d');
  pg.clearRect(0, 0, 120, 120);
  pg.save();
  pg.imageSmoothingEnabled = false;
  pg.translate(38, 28);
  pg.scale(2, 2);
  drawCharacterSprite(pg, 0, 0, 1, 0, 0, true);
  pg.restore();

  const st = getPlayerStats();
  document.getElementById('wardrobe-stats').innerHTML =
    `Hasar: <strong>${st.breakDmg}x</strong> • Hız: <strong>%${Math.round(st.speedMult * 100)}</strong><br>` +
    `Çift Zıplama: <strong>${st.doubleJump ? 'AÇIK' : 'Kapalı'}</strong> • Gem: <strong>+%${Math.round((st.gemMult - 1) * 100)}</strong>`;
}

function renderRecipes() {
  const tabs = document.getElementById('recipe-tabs');
  const grid = document.getElementById('recipe-grid');
  const q = (document.getElementById('recipe-search').value || '').toLowerCase().trim();
  tabs.innerHTML = '';
  grid.innerHTML = '';

  [['all', 'Tümü (35)'], ['farm', '⭐ Farmables (10)'], ['temel', 'Temel (Tier 2)'], ['yapi', 'Yapı & Dekor'], ['renk', 'Renkli Bloklar']].forEach(([id, lbl]) => {
    const b = document.createElement('button');
    b.className = 'tab-btn' + (state.recipeTab === id ? ' active' : '');
    b.textContent = lbl;
    b.addEventListener('click', () => { state.recipeTab = id; renderRecipes(); });
    tabs.appendChild(b);
  });

  SPLICE_RECIPES.filter((r) => {
    if (state.recipeTab !== 'all' && r.cat !== state.recipeTab) return false;
    if (!q) return true;
    const res = ITEMS[r.result];
    return res.name.toLowerCase().includes(q) || ITEMS[r.a].name.toLowerCase().includes(q) || ITEMS[r.b].name.toLowerCase().includes(q);
  }).forEach((r) => {
    const res = ITEMS[r.result];
    const hasA = (state.inventory[r.a] || 0) > 0;
    const hasB = (state.inventory[r.b] || 0) > 0;
    const canCraft = hasA && hasB;

    const card = document.createElement('div');
    card.className = 'recipe-card' + (canCraft ? ' craftable' : '');
    card.innerHTML = `
      <div class="shop-item-top">
        <span class="shop-item-title" style="color:var(--ui-gold);">${res.name}</span>
        ${res.farmable ? '<span class="badge farm">FARMABLE</span>' : `<span class="badge">Tier ${res.tier}</span>`}
      </div>
      <div style="font-size:12px;color:#e2f3ff;">
        <span style="color:${hasA ? '#6ef2a0' : '#cbd5e1'}">${ITEMS[r.a].name}</span> +
        <span style="color:${hasB ? '#6ef2a0' : '#cbd5e1'}">${ITEMS[r.b].name}</span>
      </div>
      <div style="font-size:11px;color:var(--ui-muted);">Büyüme: ${res.growTime}sn • Gem: ${res.gems[0]}–${res.gems[1]} 💎 ${canCraft ? '• <strong style="color:#6ef2a0;">Şimdi Yapılabilir!</strong>' : ''}</div>
    `;
    grid.appendChild(card);
  });
}

function renderPresetWorlds() {
  const wrap = document.getElementById('preset-worlds');
  wrap.innerHTML = '';
  const basePresets = !NET.connected ? ['ITEMTEST', 'WEATHERTEST', 'START', 'FARM', 'TRADE', 'BUYWL', 'PARKOUR'] : ['START', 'FARM', 'TRADE', 'BUYWL', 'PARKOUR'];
  const names = Array.from(new Set([...basePresets, ...Object.keys(state.worlds)]));
  names.forEach((n) => {
    const w = state.worlds[n];
    const b = document.createElement('button');
    b.className = 'preset-btn';
    const lockMark = w && w.lockOwner ? ' 🔒' : '';
    b.textContent = n + lockMark + (n === state.worldName ? ' •' : '');
    b.addEventListener('click', () => { enterWorldFromLobby(n); });
    wrap.appendChild(b);
  });
}
