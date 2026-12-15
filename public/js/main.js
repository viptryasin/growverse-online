'use strict';

// ============================================================
// 14. MAIN LOOP
// ============================================================
let lastTime = 0;
let rafId = null;

function loop(ts) {
  const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016);
  lastTime = ts;
  if (inWorld) {
    update(dt);
    NET.tickMove();
    render();
  }
  rafId = requestAnimationFrame(loop);
}

let authMode = 'register';
let pendingAuthCreds = null;
let pendingRenameName = null;

function getSavedAuth() {
  try {
    const raw = localStorage.getItem('growverse_auth');
    return raw ? JSON.parse(raw) : null;
  } catch (_) { return null; }
}
function hashLocalPw(pw) {
  let h = 2166136261;
  const s = 'tg_local_v1:' + String(pw || '');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return 'lh_' + (h >>> 0).toString(16);
}
function saveAuth(username, token, uid) {
  try {
    localStorage.setItem('growverse_auth', JSON.stringify({ username, token: token || null, uid }));
  } catch (_) {}
}
function openAuthOverlay() {
  const ov = document.getElementById('auth-overlay');
  if (ov) ov.classList.add('open');
}
function closeAuthOverlay() {
  const ov = document.getElementById('auth-overlay');
  if (ov) ov.classList.remove('open');
  const errEl = document.getElementById('auth-error');
  if (errEl) errEl.textContent = '';
}
function setAuthMode(mode) {
  authMode = mode;
  document.getElementById('auth-tab-register').classList.toggle('active', mode === 'register');
  document.getElementById('auth-tab-login').classList.toggle('active', mode === 'login');
  document.getElementById('auth-submit').textContent = mode === 'register' ? 'Kayıt Ol ve Oyna' : 'Giriş Yap ve Oyna';
  document.getElementById('auth-error').textContent = '';
}
function submitAuthForm() {
  const uname = (document.getElementById('auth-username').value || '').trim().replace(/\s+/g, '');
  const pw = String(document.getElementById('auth-password').value || '');
  const errEl = document.getElementById('auth-error');
  if (!/^[a-zA-Z0-9_çğıöşüÇĞİÖŞÜ.-]{3,16}$/.test(uname)) {
    errEl.textContent = 'Kullanıcı adı 3-16 karakter (harf, rakam, _, .) olmalıdır.';
    return;
  }
  if (authMode === 'register' && pw.length < 6) {
    errEl.textContent = 'Parola en az 6 karakter olmalıdır.';
    return;
  }
  errEl.textContent = '';
  if (NET.connected) {
    pendingAuthCreds = { username: uname, password: pw };
    NET.sendAuth(authMode, { username: uname, password: pw, uid: state.playerUid });
  } else {
    errEl.textContent = 'Sunucuya bağlanılıyor...';
    NET._pendingAuthSubmit = { mode: authMode, username: uname, password: pw };
    NET.connect();
    return;
  }
}

function applyCompletedRename(newName, serverProfile) {
  if (serverProfile) {
    applyServerProfile(serverProfile);
  } else {
    if (state.gems < 50000) return;
    state.gems -= 50000;
  }
  const oldName = state.player.name;
  state.player.name = newName;
  const saved = getSavedAuth();
  if (saved) saveAuth(newName, saved.token || null, state.playerUid);
  Object.values(state.worlds).forEach((w) => {
    if (w.lockOwnerId === state.playerUid) w.lockOwner = newName;
    if (Array.isArray(w.locks)) {
      w.locks.forEach((lk) => { if (lk && lk.ownerId === state.playerUid) lk.owner = newName; });
    }
  });
  pendingRenameName = null;
  SFX.buy();
  updateTopHud();
  saveGame();
  renderShop();
  showToast(`🏷️ Yeni kullanıcı adın: ${newName}! (-50.000 💎)`);
  addChat(`İsim değiştirildi: ${oldName} → ${newName} (-50.000 💎)`, 'rare');
}

function handleShopRename(rawName) {
  const newName = String(rawName || '').trim().replace(/\s+/g, '');
  if (!/^[a-zA-Z0-9_çğıöşüÇĞİÖŞÜ.-]{3,16}$/.test(newName)) {
    showToast('❌ Kullanıcı adı 3-16 karakter (harf, rakam, _, .) olmalıdır.');
    return;
  }
  if (newName.toLowerCase() === state.player.name.toLowerCase()) {
    showToast('❌ Zaten bu kullanıcı adını kullanıyorsun!');
    return;
  }
  if (state.gems < 50000) {
    showToast('❌ Yetersiz Gem! İsim değiştirmek için 50.000 💎 gerekli.');
    return;
  }
  if (!NET.connected || !NET.authed) {
    showToast('❌ Sunucu bağlantısı yok! Çevrimdışı isim değiştirilemez.');
    return;
  }
  pendingRenameName = newName;
  NET.send({ type: 'rename', newUsername: newName, uid: state.playerUid });
}

let userClickedPlay = false;
let inWorld = false;
const lobbyData = { myWorlds: [], popularWorlds: [] };

function setInWorldState(active) {
  inWorld = Boolean(active);
  document.body.classList.toggle('in-lobby', !inWorld);
  if (!inWorld && canvas && ctx) {
    try { ctx.clearRect(0, 0, canvas.width, canvas.height); } catch (_) {}
  }
}
function isTitleScreenOpen() {
  return !!document.getElementById('title-screen')?.classList.contains('open');
}
function openTitleScreen() {
  setInWorldState(false);
  closeWorldLobby();
  closeAuthOverlay();
  document.getElementById('title-screen')?.classList.add('open');
}
function closeTitleScreen() {
  document.getElementById('title-screen')?.classList.remove('open');
}
function closeWorldLobby() {
  document.getElementById('world-lobby')?.classList.remove('open');
}
function buildLocalLobbyFallback() {
  const myKey = String(state.player.name || '').toLowerCase();
  const myUid = String(state.playerUid || '');
  const featured = !NET.connected ? ['ITEMTEST', 'WEATHERTEST', 'START', 'TRADE', 'PARKOUR', 'SHOP'] : ['START', 'TRADE', 'PARKOUR', 'SHOP'];
  const featuredSet = new Set(featured);
  const allNames = new Set(Object.keys(state.worlds || {}));
  featured.forEach((n) => allNames.add(n));
  const myWorlds = [];
  const popularWorlds = [];
  allNames.forEach((wName) => {
    const w = state.worlds[wName];
    const lockOwner = w && w.lockOwner ? w.lockOwner : null;
    const lockOwnerId = w && w.lockOwnerId ? String(w.lockOwnerId) : '';
    const isOwned = Boolean(
      w && (
        (lockOwnerId && myUid && lockOwnerId === myUid) ||
        (lockOwner && myKey && lockOwner.toLowerCase() === myKey)
      )
    );
    if (isOwned) {
      myWorlds.push({ name: wName, players: 0, lockOwner });
    }
    popularWorlds.push({ name: wName, players: 0, lockOwner, featured: featuredSet.has(wName) });
  });
  myWorlds.sort((a, b) => a.name.localeCompare(b.name));
  popularWorlds.sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  return { myWorlds, popularWorlds };
}
function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function renderWorldLobby() {
  const userPill = document.getElementById('lobby-user-pill');
  if (userPill) userPill.textContent = `👤 ${state.player.name || 'Misafir'}`;

  const useServer = NET.connected && (lobbyData.popularWorlds.length > 0 || lobbyData.myWorlds.length > 0);
  const data = useServer ? lobbyData : buildLocalLobbyFallback();

  const myWrap = document.getElementById('lobby-my-worlds');
  const myCnt = document.getElementById('lobby-my-count');
  const popWrap = document.getElementById('lobby-popular-worlds');

  if (myCnt) myCnt.textContent = `(${data.myWorlds.length})`;
  if (myWrap) {
    myWrap.innerHTML = '';
    if (!data.myWorlds.length) {
      myWrap.innerHTML = '<div class="lobby-empty">Henüz kilitlediğin bir dünya yok. Bir dünyaya <strong>World Lock</strong> koyduğunda burada altın kart olarak görünecek!</div>';
    } else {
      data.myWorlds.forEach((w) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lobby-world-card owned';
        const isLive = (w.players || 0) > 0;
        btn.innerHTML = `
          ${isLive ? `<span class="lobby-card-badge">🟢 ${w.players}</span>` : ''}
          <span class="lobby-card-name">${escapeHtml(w.name)}</span>
        `;
        btn.addEventListener('click', () => enterWorldFromLobby(w.name));
        myWrap.appendChild(btn);
      });
    }
  }

  if (popWrap) {
    popWrap.innerHTML = '';
    if (!data.popularWorlds.length) {
      popWrap.innerHTML = '<div class="lobby-empty">Şu an listelenecek dünya yok. Yukarıdan yeni bir dünya adı yazıp oluşturabilirsin!</div>';
    } else {
      data.popularWorlds.forEach((w) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lobby-world-card popular';
        const isLive = (w.players || 0) > 0;
        btn.innerHTML = `
          <span class="lobby-card-name">${escapeHtml(w.name)}</span>
          <span class="lobby-card-count ${isLive ? '' : 'idle'}">👤 ${w.players || 0} ON</span>
        `;
        btn.addEventListener('click', () => enterWorldFromLobby(w.name));
        popWrap.appendChild(btn);
      });
    }
  }
}
function openWorldLobby(requestFresh = true) {
  if (!NET.connected || !NET.authed) {
    setInWorldState(false);
    closeWorldLobby();
    openAuthOverlay();
    return;
  }
  setInWorldState(false);
  closeAllModals();
  closeTitleScreen();
  closeAuthOverlay();
  const lb = document.getElementById('world-lobby');
  if (lb) lb.classList.add('open');
  renderWorldLobby();
  if (requestFresh && NET.connected) {
    NET.send({ type: 'get_worlds_lobby' });
  }
  const inp = document.getElementById('lobby-world-input');
  if (inp) {
    inp.value = '';
    setTimeout(() => { try { inp.focus(); } catch (_) {} }, 60);
  }
}
function enterWorldFromLobby(rawName) {
  if (!NET.connected || !NET.authed) {
    const errEl = document.getElementById('auth-error');
    if (errEl) errEl.textContent = 'Sunucu bağlantısı yok! Çevrimdışı dünyaya girilemez.';
    setInWorldState(false);
    closeWorldLobby();
    openAuthOverlay();
    return;
  }
  const clean = String(rawName || '').trim().toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 14);
  if (!clean) {
    showToast('⚠️ Lütfen geçerli bir dünya adı yaz!');
    return;
  }
  closeWorldLobby();
  closeTitleScreen();
  closeAuthOverlay();
  closeAllModals();
  setInWorldState(true);
  resizeCanvas();
  enterWorld(clean);
}
function exitCurrentWorldToLobby() {
  clearHeldInputs();
  if (state.pickingAdminFor) stopAdminPickMode(false);
  remotePlayers.clear();
  setInWorldState(false);
  if (NET.connected && NET.authed) {
    NET.send({ type: 'leave_world' });
    openWorldLobby(false);
  } else {
    closeWorldLobby();
    openAuthOverlay();
  }
}
function triggerAccountSwitch() {
  if (confirm(`Hesap: ${state.player.name}\nÇıkış yapıp başka bir hesapla giriş yapmak ister misin?`)) {
    try { localStorage.removeItem('growverse_auth'); } catch (_) {}
    NET._manualLogout = true;
    if (NET._reconnectTimer) { clearTimeout(NET._reconnectTimer); NET._reconnectTimer = null; }
    NET.authed = false;
    if (NET.connected) {
      NET.send({ type: 'logout' });
    }
    resetClientProfileState();
    state.worlds = {};
    state.drops = [];
    remotePlayers.clear();
    setInWorldState(false);
    updateTopHud();
    renderInventory();
    closeAllModals();
    closeWorldLobby();
    openAuthOverlay();
  }
}
function handleTitlePlayClick() {
  userClickedPlay = true;
  if (NET.connected && NET.authed) {
    userClickedPlay = false;
    closeTitleScreen();
    openWorldLobby(true);
    return;
  }
  if (!NET.connected) {
    NET.connect();
  }
  closeTitleScreen();
  openAuthOverlay();
  const savedAuth = getSavedAuth();
  if (savedAuth && savedAuth.username) {
    setAuthMode('login');
    const uEl = document.getElementById('auth-username');
    const pEl = document.getElementById('auth-password');
    if (uEl) uEl.value = savedAuth.username;
    if (pEl) pEl.value = '';
  } else {
    setAuthMode('register');
  }
}

window.onload = function () {
  document.getElementById('title-btn-play')?.addEventListener('click', handleTitlePlayClick);
  document.getElementById('title-btn-options')?.addEventListener('click', () => openModal('modal-settings'));
  document.getElementById('title-btn-about')?.addEventListener('click', () => openModal('modal-about'));
  document.getElementById('auth-back-title')?.addEventListener('click', () => {
    userClickedPlay = false;
    closeAuthOverlay();
    openTitleScreen();
  });
  document.getElementById('lobby-enter-btn')?.addEventListener('click', () => {
    enterWorldFromLobby(document.getElementById('lobby-world-input')?.value);
  });
  document.getElementById('lobby-world-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') enterWorldFromLobby(e.currentTarget.value);
  });
  document.getElementById('lobby-refresh-btn')?.addEventListener('click', () => {
    if (NET.connected && NET.authed) {
      NET.send({ type: 'get_worlds_lobby' });
      showToast('🔄 Dünya listesi yenilendi');
    } else {
      const errEl = document.getElementById('auth-error');
      if (errEl) errEl.textContent = 'Sunucu bağlantısı kesildi. Tekrar giriş yap.';
      closeWorldLobby();
      openAuthOverlay();
    }
  });
  document.getElementById('lobby-switch-acc-btn')?.addEventListener('click', triggerAccountSwitch);
  const goHomeFromLobby = () => {
    userClickedPlay = false;
    openTitleScreen();
  };
  document.getElementById('lobby-title-btn')?.addEventListener('click', goHomeFromLobby);
  document.getElementById('lobby-back-home-btn')?.addEventListener('click', goHomeFromLobby);

  document.getElementById('auth-tab-register').addEventListener('click', () => setAuthMode('register'));
  document.getElementById('auth-tab-login').addEventListener('click', () => setAuthMode('login'));
  document.getElementById('auth-submit').addEventListener('click', submitAuthForm);
  document.getElementById('auth-username').addEventListener('keydown', (e) => { if (e.key === 'Enter') submitAuthForm(); });
  document.getElementById('auth-password').addEventListener('keydown', (e) => { if (e.key === 'Enter') submitAuthForm(); });
  const savedAuth = getSavedAuth();
  if (savedAuth && savedAuth.username) {
    state.player.name = savedAuth.username;
    if (savedAuth.uid) state.playerUid = savedAuth.uid;
  }
  buildSprites();
  resizeCanvas();
  setupListeners();
  const _chestBpSearch = document.getElementById('chest-bp-search');
  if (_chestBpSearch) {
    _chestBpSearch.addEventListener('input', () => renderChestModal());
    _chestBpSearch.addEventListener('keydown', (ev) => ev.stopPropagation());
  }

  if (!loadGame()) {
    state.worlds['START'] = generateWorld('START');
    state.worldName = 'START';
  }

  respawnPlayer(false);
  updateTopHud();
  renderInventory();
  addChat('🌍 TerraGrow Online\'a hoş geldin! /help yazarak sohbet komutlarını görebilirsin.', 'good');
  addChat('İpucu: Sağ alttaki 🎒 çanta simgesine tıklayarak genişletilmiş tüm envanterine erişebilirsin.', 'good');

  if (rafId) cancelAnimationFrame(rafId);
  lastTime = performance.now();
  NET.connect();
  rafId = requestAnimationFrame(loop);
};
