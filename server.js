'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const CATALOG = require('./catalog.js');
const { openStore } = require('./lib/store');
const { makeChangeGems, isLedgerItem, applyDailyCap, dayKey } = require('./lib/economy');

// Testlerde saati kaydırmak için (GROWVERSE_TEST_CLOCK_OFFSET_MS). Yeni ekonomi kodu Date.now() yerine bunu kullanır.
const CLOCK_OFFSET_MS = Number(process.env.GROWVERSE_TEST_CLOCK_OFFSET_MS) || 0;
const now = () => Date.now() + CLOCK_OFFSET_MS;
const { makeBackup } = require('./lib/backup');
const { HitTracker, RateLimiter } = require('./lib/actionGuard');
const { recordActivity, isTradeUnlocked, tradeLockStatus, describeRemaining, IpRegLimiter } = require('./lib/tradeLock');

// Sayaç SQLite meta tablosunda tutulur (IP sha256 ile saklanır); store açılmadan önce bellek içi çalışır.
const ipRegLimiter = new IpRegLimiter({
  perDay: CATALOG.ECONOMY.IP_REG_LIMIT_PER_DAY,
  storage: {
    key(ip) { return 'ipreg:' + crypto.createHash('sha256').update(String(ip)).digest('hex').slice(0, 24); },
    get(ip) {
      if (!store) return null;
      try { return JSON.parse(store.getMeta(this.key(ip)) || 'null'); } catch { return null; }
    },
    set(ip, e) { if (store) store.setMeta(this.key(ip), JSON.stringify(e)); }
  }
});
const adminApi = require('./lib/adminApi');
const xpLib = require('./lib/xp');
const questLib = require('./lib/quests');
const achLib = require('./lib/achievements');
const streakLib = require('./lib/streak');
const moveViolations = new Map(); // uid -> beklenenden hızlı hareket sayısı (sadece ölçülür, reddedilmez)

// Yönetim paneli API'si: Authorization: Bearer <oturum anahtarı>, sadece ADMIN_USERNAMES hesapları.
function handleAdminApi(req, res, urlPath, query) {
  const send = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(JSON.stringify(body));
  };
  const auth = String(req.headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const acc = token ? Object.values(accounts).find((a) => a && verifySessionToken(token, a)) : null;
  if (!acc) return send(401, { error: 'Giriş gerekli' });
  if (!isAdminAccount(acc)) return send(403, { error: 'Yetkin yok' });
  const days = Math.max(1, Math.min(60, Number(query.get('days')) || 7));
  const t = now();
  switch (urlPath) {
    case '/admin/api/flows': return send(200, adminApi.flows(store, days, t));
    case '/admin/api/shop': return send(200, adminApi.shop(store, days, t));
    case '/admin/api/supply': return send(200, adminApi.supply(accounts, worlds, worldDrops));
    case '/admin/api/suspects': return send(200, adminApi.suspects(store, accounts, { rateViolations: actionLimiter.counts, moveViolations }, t));
    case '/admin/api/trade': return send(200, adminApi.trade(accounts, hasTradeRights));
    default: return send(404, { error: 'Bulunamadı' });
  }
}

// Hesabın ticaret hakkı var mı? (Adminler muaf.) Hak ilk kez açılırsa kalıcı olarak kaydedilir.
function hasTradeRights(acc) {
  if (!acc) return false;
  const had = Boolean(acc.tradeUnlockedAt);
  const ok = isTradeUnlocked(acc, now(), isAdminAccount(acc));
  if (ok && !had && acc.tradeUnlockedAt) markAccountDirty(acc);
  return ok;
}

function tradeDeniedMessage(acc, action) {
  return `🔒 Ticaret hakkın henüz açılmadı. ${action} için ${describeRemaining(tradeLockStatus(acc, now()))}.`;
}

// İstemcinin hesabını önbellekten verir (hareket gibi sık mesajlarda tüm hesapları taramamak için).
function accountOf(client) {
  if (!client || !client.uid) return null;
  if (client._acc && client._acc.uid === client.uid) return client._acc;
  client._acc = findAccountByUid(client.uid);
  return client._acc;
}

const MOVE_ACTIVITY_MIN_PX = 48;
function noteActivity(acc) {
  if (!acc) return;
  recordActivity(acc, now());
  markAccountDirty(acc);
}

// Değer taşıyan (ticaret kilidinin koruduğu) yerleştirilebilir eşya mı?
function isGuardedPlaceable(meta) {
  return Boolean(meta && (meta.type === 'lock' || meta.type === 'weather' || isLedgerItem(meta.id)));
}

function findOnlineClientByUid(uid) {
  for (const c of clients.values()) {
    if (c && !c.closed && c.authed && c.uid === uid) return c;
  }
  return null;
}

const hitTracker = new HitTracker({ minIntervalMs: CATALOG.ECONOMY.HIT_MIN_INTERVAL_MS });
const actionLimiter = new RateLimiter({ perSec: CATALOG.ECONOMY.MAX_ACTIONS_PER_SEC });
// Sandık, kapı, kilit alanı, yerden alma/bırakma gibi daha seyrek eylemler için ayrı ve biraz geniş sınır.
const miscLimiter = new RateLimiter({ perSec: 30 });
const MAX_MSGS_PER_SEC = 60; // bağlantı başına tüm mesajlar (move dahil)
const TREE_HP = 3;

// Elindeki eşyaya göre bir yumruğun verdiği hasar (istemcideki stats.breakDmg ile aynı).
function getBreakDmg(profile) {
  const hand = profile && profile.equipped && profile.equipped.hand;
  const meta = hand && CATALOG.CLOTHING_META[hand];
  return (meta && meta.breakDmg) || 1;
}

// Bir karenin kırılması için gereken toplam hasar.
function getTileHp(layer, tileId) {
  if (layer === 'tree') return TREE_HP;
  const meta = CATALOG.TILE_TO_ITEM[tileId];
  if (meta && Number.isInteger(meta.hp)) return meta.hp;
  return layer === 'bg' ? 2 : 4;
}

// İstemci mağazası fiyatları sunucudan alır (tek doğru kaynak catalog.js).
const SHOP_PRICES = Object.fromEntries(Object.entries(CATALOG.SHOP_OFFERS).map(([id, o]) => [id, o.price]));
const CLOTH_PRICES = Object.fromEntries(Object.entries(CATALOG.CLOTHING_META).map(([id, c]) => [id, c.price]));

const hitKey = (worldName, layer, tx, ty) => `${worldName}|${layer}|${tx},${ty}`;

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const WORLDS_FILE = path.join(DATA_DIR, 'worlds.json');
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');
const ACCOUNTS_BACKUP_FILE = path.join(DATA_DIR, 'accounts.backup.json');

const UPSTASH_URL = (process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/$/, '');
const UPSTASH_TOKEN = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
const ADMIN_USERNAMES = new Set(
  String(process.env.ADMIN_USERNAMES || 'viptryasin')
    .split(',')
    .map((s) => s.trim().toLocaleLowerCase('tr-TR'))
    .filter(Boolean)
);

function isAdminName(username) {
  if (!username) return false;
  const norm = normalizeUsername(username);
  return ADMIN_USERNAMES.has(norm.toLocaleLowerCase('tr-TR')) || ADMIN_USERNAMES.has(norm.toLowerCase());
}

// Admin yetkisi ada değil, ilk eşleşen hesabın uid'ine bağlanır: admin adını değiştirirse veya
// veritabanı yenilenirse o adı sonradan alan başka biri admin olamaz.
function isAdminAccount(acc) {
  if (!acc || !acc.uid || !isAdminName(acc.username)) return false;
  if (!store) return false;
  const bindKey = 'admin_uid:' + toUsernameKey(acc.username);
  const bound = store.getMeta(bindKey);
  if (bound == null) { store.setMeta(bindKey, acc.uid); return true; }
  return bound === acc.uid;
}

const WORLD_W = 110;
const WORLD_H = 64;
const SURFACE_Y = 26;

const T = {
  AIR: 0, DIRT: 1, ROCK: 2, LAVA: 3, BEDROCK: 4,
  DOOR: 5, GRASS: 6, SIGN: 9, BG_CAVE: 101
};

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

// ============================================================
// 1. PERSISTENT WORLD STORE (data/worlds.json)
// ============================================================
let worlds = {};
let accounts = {};

function hashPasswordLegacy(pw, salt) {
  return crypto.createHash('sha256').update(String(salt) + ':' + String(pw)).digest('hex');
}

function hashPasswordAsync(pw, salt) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(String(pw), String(salt), 64, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey.toString('hex'));
    });
  });
}

async function verifyPasswordAsync(pw, acc) {
  if (!acc || !acc.salt || !acc.passwordHash) return false;
  if (acc.hashAlgo === 'scrypt') {
    const hex = await hashPasswordAsync(pw, acc.salt);
    const computed = Buffer.from(hex, 'hex');
    const stored = Buffer.from(acc.passwordHash, 'hex');
    if (computed.length !== stored.length) return false;
    return crypto.timingSafeEqual(computed, stored);
  }
  // Legacy SHA-256 fallback: if valid, upgrade account to scrypt
  const legacy = hashPasswordLegacy(pw, acc.salt);
  if (legacy === acc.passwordHash) {
    acc.passwordHash = await hashPasswordAsync(pw, acc.salt);
    acc.hashAlgo = 'scrypt';
    saveAccountsNow(acc);
    return true;
  }
  return false;
}

function issueSessionToken(acc) {
  const token = crypto.randomBytes(24).toString('hex');
  acc.sessionTokenHash = crypto.createHash('sha256').update(token).digest('hex');
  saveAccountsNow(acc);
  return token;
}

function verifySessionToken(token, acc) {
  if (!token || !acc || !acc.sessionTokenHash) return false;
  const h = crypto.createHash('sha256').update(String(token)).digest('hex');
  const a = Buffer.from(h, 'hex');
  const b = Buffer.from(acc.sessionTokenHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function loadAccounts() {
  for (const filePath of [ACCOUNTS_FILE, ACCOUNTS_BACKUP_FILE]) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8').trim();
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          accounts = parsed;
          return;
        }
      }
    } catch (err) {
      console.error('Hesap dosyası okunamadı (' + path.basename(filePath) + '):', err.message);
    }
  }
}

// ---- SQLite kalıcılığı (lib/store.js) ----
const DB_PATH = path.join(DATA_DIR, 'growverse.db');
let store = null;
const dirtyAccounts = new Set(); // hesap nesneleri
const dirtyWorlds = new Set();   // dünya adları
let pendingGemLedger = [];
let pendingItemLedger = [];
// Test: sunucu dinlemeye başladıktan sonraki ilk kayıt denemesi başarısız olur.
let failFlushOnce = false;

let backup = null;
let backupDirty = false; // son yedekten beri kayıt değişti mi?

// Diski checkpoint'leyip veritabanını buluta gönderir (yedek ayarlıysa).
async function pushBackup() {
  if (!backup || !store) return false;
  flushSnapshot();
  if (!backupDirty) return true;
  try { store.checkpoint(); } catch (err) { console.error('Checkpoint hatası:', err.message); }
  const ok = await backup.push();
  if (ok) backupDirty = false;
  return ok;
}

function markAccountDirty(acc) { if (acc) dirtyAccounts.add(acc); }
function markWorldDirty(worldName) { if (worldName) dirtyWorlds.add(String(worldName)); }
function queueGemLedger(row) { pendingGemLedger.push(row); }
function queueItemLedger(row) { pendingItemLedger.push(row); }

// Tüm gem değişimleri buradan geçer (ledger + kirli işareti).
const changeGemsRaw = makeChangeGems({ onLedger: queueGemLedger });
function grantXp(client, acc, amount) {
  if (!acc || !client) return;
  const prof = ensureProfile(acc);
  const mult = xpLib.xpMultiplier(now());
  const r = xpLib.addXp(prof, amount, now(), mult);
  if (r.gained <= 0) return;
  scheduleAccountsSave(acc);
  sendTo(client, { type: 'xp', xp: prof.xp, level: r.level, title: xpLib.titleFor(r.level), gained: r.gained, leveledUp: r.leveledUp, bonus: mult > 1 });
}

// Giriş yapan oyuncuyu, onu arkadaş listesinde tutan çevrimiçi oyunculara bildirir.
function notifyFriendsOnline(client) {
  if (!client || !client.name) return;
  const me = String(client.name).toLowerCase();
  for (const c of clients.values()) {
    if (c.id === client.id || !c.authed || c.closed || !c.uid) continue;
    const a = findAccountByUid(c.uid);
    const friends = a && a.profile && a.profile.friends;
    if (Array.isArray(friends) && friends.some((n) => String(n).toLowerCase() === me)) {
      sendTo(c, { type: 'friend_online', name: client.name });
    }
  }
}

function questEvent(client, acc, kind) {
  if (!acc || !client) return;
  const prof = ensureProfile(acc);
  if (!prof.stats || typeof prof.stats !== 'object') prof.stats = {};
  prof.stats[kind] = (Number(prof.stats[kind]) || 0) + 1;
  const done = questLib.recordQuestEvent(prof, kind, now());
  scheduleAccountsSave(acc);
  for (const q of done) {
    sendTo(client, { type: 'quest_done', id: q.id, label: q.label, xp: q.xp });
    grantXp(client, acc, q.xp);
  }
}

function changeGems(acc, delta, source, ref) {
  const next = changeGemsRaw(acc, delta, source, ref);
  markAccountDirty(acc);
  return next;
}

// Bir dünyayı kayda uygun hale getirir. Kaydetmeye değmeyen boş dünyalar için null döner.
function serializeWorld(k, w, now = Date.now()) {
  if (!w) return null;
  const map = worldDrops.get(k);
  const liveDrops = [];
  if (map && map.size > 0) {
    for (const dr of map.values()) {
      if (now - (dr.createdAt || now) <= DROP_TTL_MS) liveDrops.push(dr);
    }
  }
  const keep = (
    k === 'START' ||
    w._modified ||
    Boolean(w.lockOwner || w.lockOwnerId) ||
    (Array.isArray(w.locks) && w.locks.length > 0) ||
    (w.trees && Object.keys(w.trees).length > 0) ||
    liveDrops.length > 0 ||
    (w.weather && w.weather !== 'sunny')
  );
  if (!keep) return null;
  const copy = Object.assign({}, w);
  delete copy._modified;
  if (liveDrops.length > 0) copy.drops = liveDrops;
  else delete copy.drops;
  return copy;
}

// Kirli hesapları, dünyaları ve bekleyen ledger satırlarını TEK işlemde yazar.
// Aynı anın görüntüsü birlikte yazıldığı için çökmede yarım durum (dupe) oluşmaz.
function flushSnapshot() {
  if (!store) return false;
  if (dirtyAccounts.size === 0 && dirtyWorlds.size === 0 && pendingGemLedger.length === 0 && pendingItemLedger.length === 0) return true;
  const now = Date.now();
  const accs = Array.from(dirtyAccounts);
  const ws = [];
  const deletedWorlds = [];
  for (const name of dirtyWorlds) {
    const data = serializeWorld(name, worlds[name], now);
    if (data) ws.push([name, data]);
    else deletedWorlds.push(name);
  }
  try {
    if (failFlushOnce) { failFlushOnce = false; throw new Error('test: flush hatası'); }
    store.saveSnapshot({ accounts: accs, worlds: ws, deletedWorlds, gemLedger: pendingGemLedger, itemLedger: pendingItemLedger });
  } catch (err) {
    console.error('Kayıt hatası (tekrar denenecek):', err.message);
    return false;
  }
  backupDirty = true;
  dirtyAccounts.clear();
  dirtyWorlds.clear();
  pendingGemLedger = [];
  pendingItemLedger = [];
  return true;
}

function saveAccountsNow(acc) {
  markAccountDirty(acc);
  flushSnapshot();
}

function scheduleAccountsSave(acc) {
  markAccountDirty(acc);
}

const MAX_ITEM_STACK = 300;
const CHEST_TILE_IDS = new Set([311, 323, 335, 347, 359, 371, 383, 395, 407, 419]);
const CHEST_MAX_SLOTS = 40;
const EQUIP_SLOTS = ['head', 'hair', 'face', 'shirt', 'pants', 'back', 'hand', 'feet'];

function createDefaultProfile() {
  return {
    gems: 0,
    inventory: {
      fist: 1,
      wrench: 1,
      dirt: 25,
      dirt_seed: 10,
      wood: 15,
      sign: 2,
      small_lock: 1
    },
    ownedClothes: [],
    equipped: {
      head: null, hair: null, face: null, shirt: null,
      pants: null, back: null, hand: null, feet: null
    },
    skinTone: 'classic'
  };
}

function ensureProfile(acc) {
  if (!acc) return createDefaultProfile();
  if (!acc.profile || typeof acc.profile !== 'object') {
    acc.profile = createDefaultProfile();
    scheduleAccountsSave(acc);
  }
  const p = acc.profile;
  if (typeof p.gems !== 'number' || !Number.isFinite(p.gems) || p.gems < 0) p.gems = 0;
  p.trade = hasTradeRights(acc)
    ? { unlocked: true, ageLeftMs: 0, activeLeftSec: 0 }
    : tradeLockStatus(acc, now());
  if (!p.inventory || typeof p.inventory !== 'object') p.inventory = { fist: 1, wrench: 1 };
  p.inventory.fist = 1;
  p.inventory.wrench = 1;
  if (!Array.isArray(p.ownedClothes)) p.ownedClothes = [];
  if (!p.equipped || typeof p.equipped !== 'object') p.equipped = {};
  for (const sl of EQUIP_SLOTS) {
    const cid = p.equipped[sl];
    if (cid && (!CATALOG.CLOTHING_META[cid] || !p.ownedClothes.includes(cid))) {
      p.equipped[sl] = null;
    } else if (cid === undefined) {
      p.equipped[sl] = null;
    }
  }
  if (typeof p.skinTone !== 'string' || !p.skinTone) p.skinTone = 'classic';
  if (!Array.isArray(p.friends)) p.friends = [];
  return p;
}

function addProfileInv(acc, itemId, delta, source, ref) {
  if (!acc || !itemId || !CATALOG.ITEMS_META[itemId]) return 0;
  const p = ensureProfile(acc);
  if (itemId === 'fist' || itemId === 'wrench') return 0;
  const cur = p.inventory[itemId] || 0;
  let next;
  if (delta > 0) {
    next = Math.min(MAX_ITEM_STACK, cur + delta);
  } else {
    next = Math.max(0, cur + delta);
  }
  const actual = next - cur;
  if (next <= 0) delete p.inventory[itemId];
  else p.inventory[itemId] = next;
  if (actual !== 0) {
    scheduleAccountsSave(acc);
    if (source && isLedgerItem(itemId)) {
      queueItemLedger({ uid: acc.uid, itemId, delta: actual, source, ref: ref == null ? null : String(ref), ts: Date.now() });
    }
  }
  return actual;
}

function getProfileGemMult(profile) {
  let mult = 1;
  if (profile && profile.equipped) {
    for (const cid of Object.values(profile.equipped)) {
      if (cid && CATALOG.CLOTHING_META[cid] && CATALOG.CLOTHING_META[cid].gemMult > 1) {
        mult *= CATALOG.CLOTHING_META[cid].gemMult;
      }
    }
  }
  return mult;
}

function sendProfileSync(client, acc) {
  if (!client || !acc) return;
  sendTo(client, { type: 'profile_sync', profile: ensureProfile(acc) });
}

function toUsernameKey(raw) {
  return normalizeUsername(raw).toLocaleLowerCase('tr-TR');
}

function findAccountByUsername(raw) {
  const norm = normalizeUsername(raw);
  if (!norm) return null;
  const trKey = norm.toLocaleLowerCase('tr-TR');
  const enKey = norm.toLowerCase();
  if (accounts[trKey]) return accounts[trKey];
  if (accounts[enKey]) return accounts[enKey];
  return Object.values(accounts).find((a) => {
    if (!a || !a.username) return false;
    const u = normalizeUsername(a.username);
    return u.toLocaleLowerCase('tr-TR') === trKey || u.toLowerCase() === enKey;
  }) || null;
}

const uidIndex = new Map(); // uid -> hesap (her çağrıda tüm hesapları taramamak için)
function findAccountByUid(uid) {
  if (!uid) return null;
  const hit = uidIndex.get(uid);
  if (hit && hit.uid === uid && accounts[hit.usernameLower] === hit) return hit;
  const found = Object.values(accounts).find((a) => a && a.uid === uid) || null;
  if (found) uidIndex.set(uid, found);
  return found;
}

function normalizeUsername(raw) {
  return String(raw || '').trim().replace(/\s+/g, '');
}

function isValidUsername(u) {
  return /^[a-zA-Z0-9_çğıöşüÇĞİÖŞÜ.-]{3,16}$/.test(u);
}

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createWorld(rawName) {
  const name = String(rawName || 'START').toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 14) || 'START';
  const rand = makeRng(hashStr(name));
  const fg = Array.from({ length: WORLD_H }, () => new Array(WORLD_W).fill(T.AIR));
  const bg = Array.from({ length: WORLD_H }, () => new Array(WORLD_W).fill(0));
  const spawnX = Math.floor(WORLD_W / 2);
  const spawnY = SURFACE_Y - 1;

  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      if (y >= WORLD_H - 3) {
        fg[y][x] = T.BEDROCK;
        bg[y][x] = T.BG_CAVE;
      } else if (y >= SURFACE_Y) {
        bg[y][x] = T.BG_CAVE;
        if (y === SURFACE_Y) {
          fg[y][x] = rand() < 0.42 ? T.GRASS : T.DIRT;
        } else if (y > WORLD_H - 7 && rand() < 0.16) {
          fg[y][x] = T.LAVA;
        } else if (y > SURFACE_Y + 3 && rand() < 0.18) {
          fg[y][x] = T.ROCK;
        } else {
          fg[y][x] = T.DIRT;
        }
      }
    }
  }

  fg[spawnY][spawnX] = T.DOOR;
  fg[SURFACE_Y][spawnX] = T.BEDROCK;
  const signX = spawnX + 3;
  fg[spawnY][signX] = T.SIGN;

  return {
    name,
    fg,
    bg,
    trees: {},
    signs: { [`${signX},${spawnY}`]: `${name} Online Dünyasına Hoş Geldin!` },
    gates: {},
    locks: [],
    lockOwner: null,
    lockType: null,
    weather: 'sunny',
    spawnX,
    spawnY
  };
}

function getOrCreateWorld(name) {
  const clean = String(name || 'START').toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 14) || 'START';
  if (!worlds[clean]) {
    worlds[clean] = createWorld(clean);
    markWorldDirty(clean);
  }
  return worlds[clean];
}

// Oyuncusu kalmayan ve kaydedilmeye değmeyen (hiç değiştirilmemiş) dünya bellekten atılır.
// Rastgele dünya adlarıyla sunucu belleğini doldurmak engellenir.
function evictWorldIfIdle(name) {
  if (!name || name === 'START' || !worlds[name]) return;
  for (const c of clients.values()) {
    if (c && !c.closed && c.worldName === name) return;
  }
  if (serializeWorld(name, worlds[name], Date.now())) return;
  delete worlds[name];
  worldDrops.delete(name);
  dirtyWorlds.delete(name);
}

function hydrateWorldDrops(worldName, w) {
  if (!w || !Array.isArray(w.drops) || w.drops.length === 0) return;
  const now = Date.now();
  const map = new Map();
  for (const dr of w.drops) {
    if (!dr || (dr.kind !== 'gem' && (!dr.itemId || !CATALOG.ITEMS_META[dr.itemId]))) continue;
    if (now - (dr.createdAt || now) > DROP_TTL_MS) continue;
    const dropId = 'd' + (nextDropId++);
    map.set(dropId, Object.assign({}, dr, { netDropId: dropId }));
  }
  if (map.size > 0) worldDrops.set(worldName, map);
  delete w.drops;
}

function sanitizeLoadedWorld(k, w) {
  if (!w || typeof w !== 'object') return null;
  if (!Array.isArray(w.fg) || w.fg.length !== WORLD_H || !Array.isArray(w.fg[0]) || w.fg[0].length !== WORLD_W) return null;
  if (!Array.isArray(w.bg) || w.bg.length !== WORLD_H || !Array.isArray(w.bg[0]) || w.bg[0].length !== WORLD_W) {
    w.bg = Array.from({ length: WORLD_H }, (_, y) => new Array(WORLD_W).fill(y >= SURFACE_Y ? T.BG_CAVE : 0));
  }
  if (!Array.isArray(w.locks)) w.locks = [];
  w.locks = w.locks.filter((lk) => lk && typeof lk === 'object' && Number.isInteger(lk.x) && Number.isInteger(lk.y));
  for (const lk of w.locks) {
    if (Array.isArray(lk.tiles)) {
      const cleaned = [];
      const seen = new Set();
      for (const pair of lk.tiles) {
        if (Array.isArray(pair) && pair.length >= 2) {
          const px = pair[0] | 0;
          const py = pair[1] | 0;
          if (px >= 0 && px < WORLD_W && py >= 0 && py < WORLD_H) {
            const key = py * WORLD_W + px;
            if (!seen.has(key)) {
              seen.add(key);
              cleaned.push([px, py]);
              if (cleaned.length >= 200) break;
            }
          }
        }
      }
      lk.tiles = cleaned.length > 0 ? cleaned : undefined;
      if (!lk.tiles) delete lk.tiles;
    }
  }
  if (!Array.isArray(w.lockAdmins)) w.lockAdmins = [];
  if (!w.signs || typeof w.signs !== 'object' || Array.isArray(w.signs)) w.signs = {};
  if (!w.trees || typeof w.trees !== 'object' || Array.isArray(w.trees)) w.trees = {};
  if (!w.placedBy || typeof w.placedBy !== 'object' || Array.isArray(w.placedBy)) w.placedBy = {};
  if (!w.gates || typeof w.gates !== 'object' || Array.isArray(w.gates)) w.gates = {};
  if (!w.chests || typeof w.chests !== 'object' || Array.isArray(w.chests)) w.chests = {};
  else {
    const cleanChests = {};
    for (const [ck, rawArr] of Object.entries(w.chests)) {
      if (!Array.isArray(rawArr)) continue;
      const cleanArr = [];
      for (const entry of rawArr) {
        if (!entry || typeof entry !== 'object') continue;
        const eid = String(entry.id || '');
        const ecnt = Math.min(MAX_ITEM_STACK, Math.max(0, entry.count | 0));
        if (!eid || eid === 'fist' || eid === 'wrench' || ecnt <= 0 || !CATALOG.ITEMS_META[eid]) continue;
        cleanArr.push({ id: eid, count: ecnt });
        if (cleanArr.length >= 40) break;
      }
      if (cleanArr.length > 0) cleanChests[ck] = cleanArr;
    }
    w.chests = cleanChests;
  }
  if (typeof w.weather !== 'string' || !w.weather) w.weather = 'sunny';
  if (!Number.isInteger(w.spawnX) || w.spawnX < 0 || w.spawnX >= WORLD_W) w.spawnX = Math.floor(WORLD_W / 2);
  if (!Number.isInteger(w.spawnY) || w.spawnY < 0 || w.spawnY >= WORLD_H) w.spawnY = SURFACE_Y - 1;
  if (!w.name) w.name = k;
  w._modified = true;
  return w;
}

function loadWorlds() {
  try {
    if (fs.existsSync(WORLDS_FILE)) {
      const raw = fs.readFileSync(WORLDS_FILE, 'utf8').trim();
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          for (const [k, w] of Object.entries(parsed)) {
            const cleanW = sanitizeLoadedWorld(k, w);
            if (cleanW) {
              worlds[k] = cleanW;
              hydrateWorldDrops(k, cleanW);
            }
          }
        }
      }
    }
  } catch (err) {
    console.error('Dünya dosyası okunamadı, sıfırdan oluşturuluyor:', err.message);
  }
  getOrCreateWorld('START');
}

// Eski JSON kayıtlarını (varsa) bir kez SQLite'a taşır.
function migrateJsonIfNeeded() {
  if (store.getMeta('migrated_json') === '1') return false;
  const hadAccounts = fs.existsSync(ACCOUNTS_FILE) || fs.existsSync(ACCOUNTS_BACKUP_FILE);
  const hadWorlds = fs.existsSync(WORLDS_FILE);
  if (hadAccounts) loadAccounts();
  if (hadWorlds) loadWorlds();
  const now = Date.now();
  for (const acc of Object.values(accounts)) {
    markAccountDirty(acc);
    const g = acc && acc.profile && Number.isFinite(acc.profile.gems) ? Math.floor(acc.profile.gems) : 0;
    if (g !== 0) queueGemLedger({ uid: acc.uid, delta: g, source: 'migration', ref: null, ts: now });
  }
  for (const name of Object.keys(worlds)) markWorldDirty(name);
  if (!flushSnapshot() && !flushSnapshot()) throw new Error('JSON taşıması yazılamadı');
  for (const f of [ACCOUNTS_FILE, ACCOUNTS_BACKUP_FILE, WORLDS_FILE]) {
    if (fs.existsSync(f)) fs.renameSync(f, f + '.migrated');
  }
  store.setMeta('migrated_json', '1');
  if (hadAccounts || hadWorlds) console.log('📦 JSON kayıtları SQLite\'a taşındı. Hesap:', Object.keys(accounts).length);
  return hadAccounts || hadWorlds;
}

function loadFromStore() {
  accounts = store.loadAccounts();
  const raw = store.loadWorlds();
  for (const [k, w] of Object.entries(raw)) {
    const cleanW = sanitizeLoadedWorld(k, w);
    if (cleanW) {
      worlds[k] = cleanW;
      hydrateWorldDrops(k, cleanW);
    }
  }
}

// Yeni ekonomiye geçiş (oyuncu yokken, tek seferlik): gem'ler başlangıç değerine iner, kilitler,
// mağaza eşyaları ve kıyafetler silinir. Dünyalar, bloklar ve yerleşik kilitlerin sahipliği kalır.
const ECONOMY_VERSION = '1';
function runEconomyResetIfNeeded() {
  if (store.getMeta('economy_version') === ECONOMY_VERSION) return false;
  let accCount = 0;
  for (const acc of Object.values(accounts)) {
    if (!acc || !acc.uid) continue;
    const prof = ensureProfile(acc);
    const delta = CATALOG.ECONOMY.START_GEMS - prof.gems;
    if (delta !== 0) changeGems(acc, delta, 'reset');
    for (const [id, cnt] of Object.entries(prof.inventory)) {
      if (isLedgerItem(id) && cnt > 0) addProfileInv(acc, id, -cnt, 'reset');
    }
    prof.ownedClothes = [];
    for (const sl of EQUIP_SLOTS) prof.equipped[sl] = null;
    markAccountDirty(acc);
    accCount++;
  }
  for (const [name, w] of Object.entries(worlds)) {
    let changed = false;
    if (w.chests && typeof w.chests === 'object') {
      for (const [key, list] of Object.entries(w.chests)) {
        const kept = Array.isArray(list) ? list.filter((e) => e && !isLedgerItem(e.id)) : [];
        if (kept.length !== (Array.isArray(list) ? list.length : 0)) changed = true;
        if (kept.length > 0) w.chests[key] = kept;
        else delete w.chests[key];
      }
    }
    const map = worldDrops.get(name);
    if (map) {
      for (const [dropId, d] of map) {
        if (d && d.kind === 'item' && isLedgerItem(d.itemId)) { map.delete(dropId); changed = true; }
      }
    }
    if (changed) markWorldDirty(name);
  }
  if (!flushSnapshot() && !flushSnapshot()) throw new Error('Ekonomi sıfırlaması yazılamadı');
  store.setMeta('economy_version', ECONOMY_VERSION);
  console.log('♻️ Ekonomi sıfırlandı. Hesap:', accCount);
  return true;
}

let shuttingDown = false;
async function gracefulShutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  flushSnapshot();
  await pushBackup();
  try { if (store) store.close(); } catch (_) {}
  process.exit(0);
}
process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);
process.on('unhandledRejection', (reason) => {
  console.error('Yakalanmayan Promise hatası:', reason && reason.stack ? reason.stack : reason);
});
process.on('uncaughtException', (err) => {
  console.error('Yakalanmayan sunucu hatası:', err && err.stack ? err.stack : err);
  // Bozuk durumda çalışmaya devam etmek yerine bekleyen kaydı yazıp çık; Render yeniden başlatır.
  try { flushSnapshot(); } catch (_) {}
  process.exit(1);
});

// ============================================================
// 2. ZERO-DEPENDENCY RFC 6455 WEBSOCKET HELPERS
// ============================================================
function encodeWsFrame(str) {
  const payload = Buffer.from(str, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function encodePingFrame() {
  return Buffer.from([0x89, 0x00]);
}

function encodePongFrame(payload) {
  const len = Math.min(125, payload.length);
  const header = Buffer.from([0x8A, len]);
  return Buffer.concat([header, payload.subarray(0, len)]);
}

const MAX_WS_PAYLOAD = 64 * 1024; // 64 KB max single message
const MAX_RX_BUF = 128 * 1024;    // 128 KB max receive buffer

function decodeWsFrames(buffer, fragState, onMessage, onPing, onClose, onPong) {
  let offset = 0;
  while (offset + 2 <= buffer.length) {
    const b0 = buffer[offset];
    const b1 = buffer[offset + 1];
    const fin = (b0 & 0x80) !== 0;
    const opcode = b0 & 0x0f;
    const masked = (b1 & 0x80) !== 0;
    let payloadLen = b1 & 0x7f;
    let cursor = offset + 2;

    if (!masked || (opcode >= 0x8 && (payloadLen > 125 || !fin))) {
      onClose();
      return Buffer.alloc(0);
    }

    if (payloadLen === 126) {
      if (cursor + 2 > buffer.length) break;
      payloadLen = buffer.readUInt16BE(cursor);
      cursor += 2;
    } else if (payloadLen === 127) {
      if (cursor + 8 > buffer.length) break;
      const bigLen = buffer.readBigUInt64BE(cursor);
      if (bigLen > BigInt(MAX_WS_PAYLOAD)) {
        onClose();
        return Buffer.alloc(0);
      }
      payloadLen = Number(bigLen);
      cursor += 8;
    }

    if (payloadLen > MAX_WS_PAYLOAD) {
      onClose();
      return Buffer.alloc(0);
    }

    const maskLen = masked ? 4 : 0;
    if (cursor + maskLen + payloadLen > buffer.length) break;

    let maskKey = null;
    if (masked) {
      maskKey = buffer.subarray(cursor, cursor + 4);
      cursor += 4;
    }

    const payload = Buffer.allocUnsafe(payloadLen);
    for (let i = 0; i < payloadLen; i++) {
      payload[i] = masked ? (buffer[cursor + i] ^ maskKey[i & 3]) : buffer[cursor + i];
    }
    offset = cursor + payloadLen;

    if (opcode === 0x8) {
      onClose();
      return Buffer.alloc(0);
    } else if (opcode === 0x9) {
      onPing(payload);
    } else if (opcode === 0xA) {
      if (onPong) onPong();
    } else if (opcode === 0x1 || opcode === 0x0) {
      if (opcode === 0x1) {
        fragState.chunks = [payload];
        fragState.total = payload.length;
      } else if (fragState.chunks.length > 0) {
        fragState.total += payload.length;
        if (fragState.total > MAX_WS_PAYLOAD) {
          fragState.chunks = [];
          fragState.total = 0;
          onClose();
          return Buffer.alloc(0);
        }
        fragState.chunks.push(payload);
      }
      if (fin && fragState.chunks.length > 0) {
        const full = fragState.chunks.length === 1 ? fragState.chunks[0] : Buffer.concat(fragState.chunks);
        fragState.chunks = [];
        fragState.total = 0;
        onMessage(full.toString('utf8'));
      }
    }
  }
  return buffer.subarray(offset);
}

// ============================================================
// 3. HTTP STATIC SERVER + WEBSOCKET MULTIPLAYER HUB
// ============================================================
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

const server = http.createServer((req, res) => {
  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', Allow: 'GET, HEAD' });
    res.end('Method Not Allowed');
    return;
  }

  let urlPath = (req.url || '/').split('?')[0];
  const query = new URLSearchParams((req.url || '').split('?')[1] || '');
  try { urlPath = decodeURIComponent(urlPath); } catch (_) { urlPath = '/'; }
  if (urlPath.startsWith('/admin/api/')) {
    handleAdminApi(req, res, urlPath, query);
    return;
  }
  if (urlPath === '/admin' || urlPath === '/admin/') urlPath = '/admin.html';
  if (urlPath === '/health') {
    const body = JSON.stringify({ ok: true, players: clients.size, worlds: Object.keys(worlds).length });
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store'
    });
    res.end(method === 'HEAD' ? undefined : body);
    return;
  }

  const candidate = path.resolve(PUBLIC_DIR, (urlPath === '/' ? 'index.html' : urlPath).replace(/^\/+/, ''));
  const rel = path.relative(PUBLIC_DIR, candidate);
  let filePath = candidate;
  if (rel.startsWith('..') || path.isAbsolute(rel) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(PUBLIC_DIR, 'index.html');
  }
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch (_) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }
  const etag = `"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, { ETag: etag });
    res.end();
    return;
  }
  const ext = path.extname(filePath);
  const headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    ETag: etag,
    // html/js/css her istekte ETag ile doğrulanır: yayından sonra eski istemci kodu kalmaz.
    // /assets/ dosya adları içerik özetini taşır, değişmez: uzun süre önbellekte kalabilir.
    'Cache-Control': (ext === '.html' || ext === '.js' || ext === '.css') ? 'no-cache'
      : (rel.startsWith('assets' + path.sep) ? 'public, max-age=31536000, immutable' : 'public, max-age=86400'),
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN'
  };
  if (method === 'HEAD') {
    res.writeHead(200, headers);
    res.end();
    return;
  }
  const acceptEnc = String(req.headers['accept-encoding'] || '');
  const stream = fs.createReadStream(filePath);
  stream.on('error', () => {
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    try { res.end(); } catch (_) {}
  });
  if (acceptEnc.includes('gzip') && (ext === '.html' || ext === '.js' || ext === '.css' || ext === '.json' || ext === '.svg')) {
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
    res.writeHead(200, headers);
    stream.pipe(zlib.createGzip()).pipe(res);
  } else {
    res.writeHead(200, headers);
    stream.pipe(res);
  }
});

const clients = new Map(); // playerId -> clientObj
const worldDrops = new Map();
let nextPlayerId = 1;
let nextDropId = 1;

function sendTo(client, obj) {
  if (!client || client.closed || client.socket.destroyed) return;
  try {
    client.socket.write(encodeWsFrame(JSON.stringify(obj)));
  } catch (_) {}
}

function broadcastToWorld(worldName, obj, excludeId = null) {
  const frame = encodeWsFrame(JSON.stringify(obj));
  for (const c of clients.values()) {
    if (c.worldName === worldName && c.id !== excludeId && !c.closed && !c.socket.destroyed) {
      try { c.socket.write(frame); } catch (_) {}
    }
  }
}

function clientIgnores(c, senderName) {
  const a = c && c.uid ? findAccountByUid(c.uid) : null;
  const list = a && a.profile && a.profile.ignored;
  if (!Array.isArray(list) || !list.length) return false;
  const n = String(senderName || '').toLowerCase();
  return list.some((x) => x.toLowerCase() === n);
}

function getWorldPlayers(worldName, excludeId = null) {
  const list = [];
  for (const c of clients.values()) {
    if (c.worldName === worldName && c.id !== excludeId) {
      list.push({
        id: c.id,
        uid: c.uid || c.id,
        name: c.name,
        x: c.x,
        y: c.y,
        facing: c.facing,
        onGround: c.onGround,
        punchAnim: c.punchAnim,
        punchAngle: c.punchAngle || 0,
        punchDist: c.punchDist || 56,
        walkPhase: c.walkPhase,
        hp: c.hp,
        maxHp: c.maxHp,
        equipped: c.equipped,
        skinTone: c.skinTone
      });
    }
  }
  return list;
}

function getWorldPlayerCounts() {
  const counts = {};
  for (const c of clients.values()) {
    if (!c || c.closed || !c.worldName) continue;
    counts[c.worldName] = (counts[c.worldName] || 0) + 1;
  }
  return counts;
}

function getWorldSummary() {
  const counts = getWorldPlayerCounts();
  return Object.keys(worlds)
    .map((wName) => ({ name: wName, players: counts[wName] || 0 }))
    .sort((a, b) => (b.players - a.players) || a.name.localeCompare(b.name))
    .slice(0, 50);
}

function buildWorldLobbyPayload(client) {
  const counts = getWorldPlayerCounts();
  const cUid = client && client.uid ? String(client.uid) : '';
  const cNameKey = client && client.name ? toUsernameKey(client.name) : '';
  const myWorlds = [];
  const featuredNames = ['START', 'TRADE', 'PARKOUR', 'SHOP'];
  const featuredSet = new Set(featuredNames);
  const allNames = new Set(Object.keys(worlds));
  for (const fn of featuredNames) allNames.add(fn);

  const popularWorlds = [];
  for (const wName of allNames) {
    const w = worlds[wName];
    const players = counts[wName] || 0;
    const lockOwner = w && w.lockOwner ? w.lockOwner : null;
    const lockOwnerId = w && w.lockOwnerId ? String(w.lockOwnerId) : '';
    const isOwned = Boolean(
      w && (
        (lockOwnerId && cUid && lockOwnerId === cUid) ||
        (lockOwner && cNameKey && toUsernameKey(lockOwner) === cNameKey)
      )
    );
    if (isOwned) {
      myWorlds.push({ name: wName, players, lockOwner });
    }
    popularWorlds.push({
      name: wName,
      players,
      lockOwner,
      featured: featuredSet.has(wName)
    });
  }

  myWorlds.sort((a, b) => (b.players - a.players) || a.name.localeCompare(b.name));
  popularWorlds.sort((a, b) => {
    if (b.players !== a.players) return b.players - a.players;
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return {
    myWorlds,
    popularWorlds: popularWorlds.slice(0, 24)
  };
}

// Render gibi bir ters vekilin ardında istemcinin yazdığı X-Forwarded-For değerleri listenin BAŞINDA,
// vekilin eklediği gerçek adres SONUNDA olur. İlk değeri almak IP sınırlarını sahteletirdi.
function getClientIp(req) {
  const xff = String(req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean);
  return (xff.length ? xff[xff.length - 1] : '') || req.socket.remoteAddress || 'unknown';
}

const MAX_CLIENTS = 200;
const MAX_CLIENTS_PER_IP = 8;
const UNAUTHED_TIMEOUT_MS = 45000;

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key || String(req.headers.upgrade || '').toLowerCase() !== 'websocket') { socket.destroy(); return; }
  try { socket.setNoDelay(true); } catch (_) {}
  const reqIp = getClientIp(req);
  let ipCount = 0;
  for (const c of clients.values()) {
    if (c && !c.closed && c.ip === reqIp) ipCount++;
  }
  if (clients.size >= MAX_CLIENTS || ipCount >= MAX_CLIENTS_PER_IP) {
    try { socket.write('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n'); } catch (_) {}
    socket.destroy();
    return;
  }

  const accept = crypto
    .createHash('sha1')
    .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
    .digest('base64');

  socket.write([
    'HTTP/1.1 101 Switching Protocols',
    'Upgrade: websocket',
    'Connection: Upgrade',
    `Sec-WebSocket-Accept: ${accept}`,
    '', ''
  ].join('\r\n'));

  const ip = reqIp;
  const id = 'p' + (nextPlayerId++);
  const client = {
    id,
    ip,
    connectedAt: Date.now(),
    socket,
    closed: false,
    authed: false,
    uid: null,
    worldName: null,
    name: 'Oyuncu_' + id,
    x: Math.floor(WORLD_W / 2) * 32,
    y: (SURFACE_Y - 1) * 32,
    facing: 1,
    onGround: true,
    punchAnim: 0,
    punchAngle: 0,
    punchDist: 56,
    walkPhase: 0,
    hp: 5,
    maxHp: 5,
    equipped: {},
    skinTone: 'classic'
  };
  clients.set(id, client);

  let rxBuf = Buffer.alloc(0);
  const fragState = { chunks: [], total: 0 };

  client.lastSeen = Date.now();
  const cleanup = () => {
    if (client.closed) return;
    client.closed = true;
    clients.delete(id);
    const leftWorld = client.worldName;
    if (leftWorld) {
      broadcastToWorld(leftWorld, { type: 'player_left', playerId: id }, id);
      evictWorldIfIdle(leftWorld);
    }
    if (client.uid && !findOnlineClientByUid(client.uid)) {
      hitTracker.forget(client.uid);
      actionLimiter.forget(client.uid);
      miscLimiter.forget(client.uid);
    }
  };
  client.cleanup = cleanup;

  socket.on('data', (chunk) => {
    client.lastSeen = Date.now();
    if (rxBuf.length + chunk.length > MAX_RX_BUF) {
      cleanup();
      try { socket.destroy(); } catch (_) {}
      return;
    }
    rxBuf = Buffer.concat([rxBuf, chunk]);
    try {
    rxBuf = decodeWsFrames(
      rxBuf,
      fragState,
      (text) => {
        client.lastSeen = Date.now();
        const sec = Math.floor(Date.now() / 1000);
        if (client._msgSec !== sec) { client._msgSec = sec; client._msgCount = 0; }
        if (++client._msgCount > MAX_MSGS_PER_SEC) return;
        let msg;
        try { msg = JSON.parse(text); } catch (_) { return; }
        if (msg && msg.type === 'ping') {
          sendTo(client, { type: 'pong' });
          return;
        }
        handleMessage(client, msg).catch((err) => {
          console.error('Mesaj işleme hatası:', err && err.message ? err.message : err);
        });
      },
      (pingPayload) => {
        client.lastSeen = Date.now();
        try { socket.write(encodePongFrame(pingPayload)); } catch (_) {}
      },
      () => {
        cleanup();
        socket.end();
      },
      () => {
        client.lastSeen = Date.now();
      }
    );
    } catch (err) {
      console.error('Bağlantı işleme hatası:', err && err.message ? err.message : err);
      cleanup();
      try { socket.destroy(); } catch (_) {}
    }
  });

  socket.on('close', cleanup);
  socket.on('error', cleanup);
});

// Heartbeat: ping every 5s and clean up dead sockets after 18s of inactivity
setInterval(() => {
  const now = Date.now();
  for (const c of Array.from(clients.values())) {
    if (!c || c.closed) continue;
    if (!c.socket || c.socket.destroyed || (now - (c.lastSeen || now)) > 18000 || (!c.authed && (now - (c.connectedAt || now)) > UNAUTHED_TIMEOUT_MS)) {
      if (typeof c.cleanup === 'function') c.cleanup();
      try { if (c.socket) c.socket.destroy(); } catch (_) {}
      continue;
    }
    try { c.socket.write(encodePingFrame()); } catch (_) {
      if (typeof c.cleanup === 'function') c.cleanup();
      try { if (c.socket) c.socket.destroy(); } catch (__) {}
    }
  }
}, 5000);

// Expire abandoned ground drops after 15 minutes to prevent memory leaks
const DROP_TTL_MS = 15 * 60 * 1000;
setInterval(() => {
  const now = Date.now();
  for (const [wName, map] of worldDrops.entries()) {
    for (const [dropId, dr] of map.entries()) {
      if (now - (dr.createdAt || now) > DROP_TTL_MS) {
        map.delete(dropId);
        broadcastToWorld(wName, { type: 'drop_removed', netDropId: dropId });
      }
    }
    if (map.size === 0) worldDrops.delete(wName);
  }
}, 60000);

const LOCK_TILE_IDS = new Set([40, 41, 42, 43, 44, 45, 46]);
const WORLD_LOCK_META = {
  43: { id: 'world_lock' },
  44: { id: 'diamond_lock' },
  45: { id: 'gem_lock' },
  46: { id: 'emerald_lock' }
};
const AREA_LOCK_META = {
  40: { id: 'small_lock', radius: 2, maxTiles: 10, color: '#60a5fa' },
  41: { id: 'big_lock', radius: 4, maxTiles: 48, color: '#4ade80' },
  42: { id: 'huge_lock', radius: 7, maxTiles: 200, color: '#c084fc' }
};
const AREA_LOCK_MAX_BY_ID = { small_lock: 10, big_lock: 48, huge_lock: 200 };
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

function getLockMaxTiles(w, lk) {
  if (!lk) return 10;
  if (lk.maxTiles && Number(lk.maxTiles) > 0) return Math.min(200, Math.max(1, Number(lk.maxTiles) | 0));
  if (lk.id && AREA_LOCK_MAX_BY_ID[lk.id]) return AREA_LOCK_MAX_BY_ID[lk.id];
  const fg = (w && w.fg && w.fg[lk.y]) ? w.fg[lk.y][lk.x] : 0;
  if (AREA_LOCK_META[fg]) return AREA_LOCK_META[fg].maxTiles;
  return 10;
}

function computeLockWrapTiles(w, lk, includeAir) {
  const maxTiles = getLockMaxTiles(w, lk);
  const blocked = new Set();
  if (Array.isArray(w.locks)) {
    for (const other of w.locks) {
      if (!other || other === lk || (other.x === lk.x && other.y === lk.y)) continue;
      if (Array.isArray(other.tiles) && other.tiles.length > 0) {
        for (const pair of other.tiles) {
          if (Array.isArray(pair) && pair.length >= 2) {
            blocked.add((pair[1] | 0) * WORLD_W + (pair[0] | 0));
          }
        }
      } else {
        const r = Number(other.radius || 0);
        const minX = Math.max(0, other.x - r);
        const maxX = Math.min(WORLD_W - 1, other.x + r);
        const minY = Math.max(0, other.y - r);
        const maxY = Math.min(WORLD_H - 1, other.y + r);
        for (let y = minY; y <= maxY; y++) {
          for (let x = minX; x <= maxX; x++) {
            blocked.add(y * WORLD_W + x);
          }
        }
      }
    }
  }

  const startKey = lk.y * WORLD_W + lk.x;
  const visited = new Set([startKey]);
  const result = [[lk.x, lk.y]];
  const queue = [[lk.x, lk.y]];
  const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  let head = 0;

  while (head < queue.length && result.length < maxTiles) {
    const [cx, cy] = queue[head++];
    for (let d = 0; d < dirs.length && result.length < maxTiles; d++) {
      const nx = cx + dirs[d][0];
      const ny = cy + dirs[d][1];
      if (nx < 0 || nx >= WORLD_W || ny < 0 || ny >= WORLD_H) continue;
      if (ny >= WORLD_H - 3) continue;
      if (nx === w.spawnX && (ny === w.spawnY || ny === w.spawnY + 1)) continue;
      const key = ny * WORLD_W + nx;
      if (visited.has(key) || blocked.has(key)) continue;
      const fg = (w.fg[ny] && w.fg[ny][nx]) || 0;
      if (fg === T.BEDROCK) continue;
      if (WORLD_LOCK_META[fg] || AREA_LOCK_META[fg]) continue;
      if (!includeAir) {
        if (fg === T.AIR) continue;
      } else {
        if (fg !== T.AIR) continue;
      }
      visited.add(key);
      result.push([nx, ny]);
      queue.push([nx, ny]);
    }
  }
  return result;
}

function isAdminInList(admins, client) {
  if (!Array.isArray(admins) || !client) return false;
  return admins.some((a) => {
    if (!a) return false;
    if (a.uid) return Boolean(client.uid && a.uid === client.uid);
    return Boolean(a.name && client.name && a.name === client.name);
  });
}

function canEditTileServer(w, tx, ty, client, isLockTileTarget) {
  if (w.lockOwnerId || w.lockOwner) {
    const isWorldOwner = w.lockOwnerId ? (w.lockOwnerId === client.uid) : (w.lockOwner === client.name);
    if (isWorldOwner) return true;
    if (isLockTileTarget) return false;
    if (isAdminInList(w.lockAdmins, client)) return true;
    if (Array.isArray(w.locks)) {
      for (const lk of w.locks) {
        if (lk && (lk.ownerId || lk.owner) && isTileCoveredByLock(w, lk, tx, ty)) {
          const isAreaOwner = lk.ownerId ? (lk.ownerId === client.uid) : (lk.owner === client.name);
          if (isAreaOwner || isAdminInList(lk.admins, client)) return true;
        }
      }
    }
    return false;
  }
  if (Array.isArray(w.locks)) {
    for (const lk of w.locks) {
      if (lk && (lk.ownerId || lk.owner) && isTileCoveredByLock(w, lk, tx, ty)) {
        const isOwner = lk.ownerId ? (lk.ownerId === client.uid) : (lk.owner === client.name);
        if (isOwner) return true;
        if (isLockTileTarget) return false;
        return isAdminInList(lk.admins, client);
      }
    }
  }
  return true;
}

const authRateMap = new Map(); // ip -> { count, resetAt }
function checkAuthRateLimit(ip) {
  const now = Date.now();
  const key = ip || 'unknown';
  let entry = authRateMap.get(key);
  if (!entry || now > entry.resetAt) {
    entry = { count: 0, resetAt: now + 30000 };
    authRateMap.set(key, entry);
  }
  entry.count++;
  return entry.count <= 10;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of authRateMap.entries()) {
    if (now > v.resetAt) authRateMap.delete(k);
  }
}, 60000);

function areaLockOverlapsOther(w, tx, ty, radius, myUid, myName) {
  if (!Array.isArray(w.locks)) return false;
  for (const lk of w.locks) {
    if (!lk) continue;
    const isMine = lk.ownerId ? (lk.ownerId === myUid) : (lk.owner && lk.owner === myName);
    if (isMine) continue;
    if (Array.isArray(lk.tiles) && lk.tiles.length > 0) {
      for (const pair of lk.tiles) {
        if (Array.isArray(pair) && Math.abs((pair[0] | 0) - tx) <= radius && Math.abs((pair[1] | 0) - ty) <= radius) {
          return true;
        }
      }
    } else {
      const rSum = radius + Number(lk.radius || 0);
      if (Math.abs(tx - lk.x) <= rSum && Math.abs(ty - lk.y) <= rSum) {
        return true;
      }
    }
  }
  return false;
}

function isWithinTileReach(client, tx, ty, maxPx) {
  const px = (Number.isFinite(client.x) ? client.x : 0) + 12;
  const py = (Number.isFinite(client.y) ? client.y : 0) + 16;
  const cx = (tx + 0.5) * 32;
  const cy = (ty + 0.5) * 32;
  return Math.hypot(px - cx, py - cy) <= maxPx;
}

function sendTileRollback(client, w, layer, tx, ty, acc) {
  const curTile = layer === 'bg' ? ((w.bg[ty] && w.bg[ty][tx]) || 0) : ((w.fg[ty] && w.fg[ty][tx]) || 0);
  sendTo(client, {
    type: 'tile_updated',
    worldName: client.worldName,
    layer, tx, ty,
    tileId: curTile,
    weather: w.weather,
    lockOwner: w.lockOwner,
    lockOwnerId: w.lockOwnerId,
    lockType: w.lockType,
    locks: w.locks
  });
  if (acc) sendProfileSync(client, acc);
}

function spawnServerDrop(worldName, w, tx, ty, kind, itemId, amount, src) {
  if (!amount || amount <= 0) return null;
  const normKind = kind === 'gem' ? 'gem' : 'item';
  const normItemId = normKind === 'gem' ? null : itemId;
  if (normKind !== 'gem' && (!normItemId || !CATALOG.ITEMS_META[normItemId])) return null;
  if (!worldDrops.has(worldName)) worldDrops.set(worldName, new Map());
  const map = worldDrops.get(worldName);
  const dropX = Math.max(6, Math.min(WORLD_W * 32 - 6, (tx + 0.5) * 32 + (Math.random() - 0.5) * 10));
  const dropY = Math.max(6, Math.min(WORLD_H * 32 - 6, (ty + 0.5) * 32));
  const maxStack = normKind === 'gem' ? 50000 : MAX_ITEM_STACK;
  for (const existing of map.values()) {
    if (
      existing &&
      !existing.noVacuum &&
      existing.kind === normKind &&
      existing.itemId === normItemId &&
      existing.amount + amount <= maxStack &&
      Math.hypot((existing.x || 0) - dropX, (existing.y || 0) - dropY) <= 32
    ) {
      existing.amount += amount;
      markWorldDirty(worldName);
      broadcastToWorld(worldName, { type: 'drop_updated', netDropId: existing.netDropId, amount: existing.amount });
      return existing;
    }
  }
  if (map.size >= 250) {
    const oldestKey = map.keys().next().value;
    if (oldestKey) {
      map.delete(oldestKey);
      broadcastToWorld(worldName, { type: 'drop_removed', netDropId: oldestKey });
    }
  }
  const landTx = Math.max(0, Math.min(WORLD_W - 1, Math.floor(dropX / 32)));
  let landTy = Math.max(0, Math.min(WORLD_H - 1, Math.floor(dropY / 32)));
  while (landTy + 1 < WORLD_H && w.fg[landTy + 1] && w.fg[landTy + 1][landTx] === 0) {
    landTy++;
  }
  const dropId = 'd' + (nextDropId++);
  const drop = {
    netDropId: dropId,
    x: dropX,
    y: dropY,
    landTx,
    landTy,
    vx: (Math.random() - 0.5) * 85,
    vy: -120 - Math.random() * 55,
    kind: kind === 'gem' ? 'gem' : 'item',
    itemId: kind === 'gem' ? null : itemId,
    amount,
    noVacuum: false,
    createdAt: Date.now(),
    src: normKind === 'gem' && src ? src : undefined
  };
  map.set(dropId, drop);
  markWorldDirty(worldName);
  broadcastToWorld(worldName, { type: 'drop_spawned', drop });
  return drop;
}

const MISC_LIMITED = new Set(['chest_deposit', 'chest_withdraw', 'gate_config', 'lock_admin_toggle', 'lock_wrap_area',
  'drop_spawn', 'drop_pickup', 'cosmetics', 'convert_locks', 'trash_item', 'shop_buy', 'rename', 'knockback']);

async function handleMessage(client, msg) {
  if (!msg || typeof msg.type !== 'string') return;
  if (MISC_LIMITED.has(msg.type) && client.uid && !miscLimiter.allow(client.uid, Date.now())) return;

  if (msg.type === 'register') {
    if (!checkAuthRateLimit(client.ip)) {
      sendTo(client, { type: 'auth_error', message: 'Çok fazla deneme yaptın! Lütfen 30 saniye bekleyip tekrar dene.' });
      return;
    }
    const uname = normalizeUsername(msg.username);
    const pw = String(msg.password || '');
    if (!isValidUsername(uname)) {
      sendTo(client, { type: 'auth_error', message: 'Kullanıcı adı 3-16 karakter (harf, rakam, _, .) olmalıdır.' });
      return;
    }
    if (pw.length < 6) {
      sendTo(client, { type: 'auth_error', message: 'Parola en az 6 karakter olmalıdır.' });
      return;
    }
    const key = toUsernameKey(uname);
    if (isAdminName(uname) && store && store.getMeta('admin_uid:' + key) != null) {
      sendTo(client, { type: 'auth_error', message: 'Bu kullanıcı adı ayrılmış! Başka bir ad seç.' });
      return;
    }
    if (findAccountByUsername(uname)) {
      sendTo(client, { type: 'auth_error', message: 'Bu kullanıcı adı zaten alınmış! Başka bir ad seç.' });
      return;
    }
    // Hak yalnızca geçerli bir kayıt için ayrılır; kayıt tamamlanmazsa geri verilir.
    const regAt = now();
    if (!ipRegLimiter.allow(client.ip, regAt)) {
      sendTo(client, { type: 'auth_error', message: 'Bu bağlantıdan bugün çok fazla hesap açıldı. Yarın tekrar dene.' });
      return;
    }
    const salt = crypto.randomBytes(8).toString('hex');
    const uid = 'u_' + crypto.randomBytes(8).toString('hex');
    const pwHash = await hashPasswordAsync(pw, salt);
    if (client.closed) { ipRegLimiter.refund(client.ip, regAt); return; }
    if (findAccountByUsername(uname)) {
      ipRegLimiter.refund(client.ip, regAt);
      sendTo(client, { type: 'auth_error', message: 'Bu kullanıcı adı zaten alınmış! Başka bir ad seç.' });
      return;
    }
    accounts[key] = {
      username: uname,
      usernameLower: key,
      salt,
      hashAlgo: 'scrypt',
      passwordHash: pwHash,
      uid,
      profile: createDefaultProfile(),
      createdAt: now(),
      regIp: client.ip
    };
    if (client.worldName) {
      broadcastToWorld(client.worldName, { type: 'player_left', playerId: client.id }, client.id);
      client.worldName = null;
    }
    changeGems(accounts[key], CATALOG.ECONOMY.START_GEMS, 'start_bonus');
    const sessionToken = issueSessionToken(accounts[key]);
    const prof = ensureProfile(accounts[key]);
    client.name = uname;
    client.uid = uid;
    client.authed = true;
    client.equipped = Object.assign({}, prof.equipped);
    client.skinTone = prof.skinTone;
    sendTo(client, { type: 'auth_ok', username: uname, uid, sessionToken, profile: prof, lobby: buildWorldLobbyPayload(client), shop: SHOP_PRICES, clothPrices: CLOTH_PRICES });
    notifyFriendsOnline(client);
    return;
  }

  const findActiveClientForAccount = (uid, username, excludeClientId) => {
    const uKey = username ? toUsernameKey(username) : '';
    for (const c of clients.values()) {
      if (!c || c.closed || c.id === excludeClientId) continue;
      if (!c.socket || c.socket.destroyed) continue;
      if (!c.authed) continue;
      if (uid && c.uid && c.uid === uid) return c;
      if (uKey && c.name && toUsernameKey(c.name) === uKey) return c;
    }
    return null;
  };

  if (msg.type === 'logout') {
    if (client.uid) {
      const accOut = findAccountByUid(client.uid);
      if (accOut && accOut.sessionTokenHash) {
        accOut.sessionTokenHash = null;
        saveAccountsNow(accOut);
      }
    }
    if (client.worldName) {
      broadcastToWorld(client.worldName, { type: 'player_left', playerId: client.id }, client.id);
    }
    client.worldName = null;
    client.authed = false;
    client.uid = null;
    client.name = '';
    return;
  }

  if (msg.type === 'login' || msg.type === 'login_token') {
    if (!checkAuthRateLimit(client.ip)) {
      sendTo(client, { type: 'auth_error', message: 'Çok fazla deneme yaptın! Lütfen 30 saniye bekleyip tekrar dene.' });
      return;
    }
    const uname = normalizeUsername(msg.username);
    const acc = findAccountByUsername(uname);
    const valid = msg.type === 'login_token'
      ? verifySessionToken(msg.token, acc)
      : await verifyPasswordAsync(String(msg.password || ''), acc);
    if (client.closed) return;
    if (!acc || !valid) {
      sendTo(client, { type: 'auth_error', message: msg.type === 'login_token' ? 'Oturum süresi doldu, lütfen tekrar giriş yap.' : 'Kullanıcı adı veya parola hatalı!' });
      return;
    }
    const activeClient = findActiveClientForAccount(acc.uid, acc.username, client.id);
    if (activeClient) {
      const idleMs = Date.now() - (activeClient.lastSeen || 0);
      if (idleMs > 6000) {
        if (typeof activeClient.cleanup === 'function') activeClient.cleanup();
        try { if (activeClient.socket) activeClient.socket.destroy(); } catch (_) {}
      } else {
        sendTo(client, {
          type: 'auth_error',
          code: 'already_online',
          message: 'Bu hesap şu anda başka bir cihazda oyunda! Aynı anda birden fazla kişi giremez.'
        });
        return;
      }
    }
    if (client.worldName) {
      broadcastToWorld(client.worldName, { type: 'player_left', playerId: client.id }, client.id);
      client.worldName = null;
    }
    const sessionToken = issueSessionToken(acc);
    const prof = ensureProfile(acc);
    client.name = acc.username;
    client.uid = acc.uid;
    client.authed = true;
    client.equipped = Object.assign({}, prof.equipped);
    client.skinTone = prof.skinTone;
    sendTo(client, { type: 'auth_ok', username: acc.username, uid: acc.uid, sessionToken, profile: prof, lobby: buildWorldLobbyPayload(client), shop: SHOP_PRICES, clothPrices: CLOTH_PRICES });
    notifyFriendsOnline(client);
    return;
  }

  if (msg.type === 'rename') {
    if (!client.authed || !client.uid) {
      sendTo(client, { type: 'rename_error', message: 'İsim değiştirmek için önce giriş yapmalısın.' });
      return;
    }
    const newName = normalizeUsername(msg.newUsername);
    if (!isValidUsername(newName)) {
      sendTo(client, { type: 'rename_error', message: 'Yeni ad 3-16 karakter (harf, rakam, _, .) olmalıdır.' });
      return;
    }
    const uid = client.uid;
    const newKey = toUsernameKey(newName);
    const curAcc = findAccountByUid(uid);
    if (isAdminAccount(curAcc)) {
      sendTo(client, { type: 'rename_error', message: 'Admin hesabının adı değiştirilemez.' });
      return;
    }
    if (isAdminName(newName)) {
      sendTo(client, { type: 'rename_error', message: 'Bu kullanıcı adı ayrılmış.' });
      return;
    }
    const existingAcc = findAccountByUsername(newName);
    if (existingAcc && existingAcc.uid !== uid) {
      sendTo(client, { type: 'rename_error', message: 'Bu kullanıcı adı başka bir oyuncuya ait veya zaten kullanılıyor!' });
      return;
    }
    const acc = findAccountByUid(uid);
    if (!acc) {
      sendTo(client, { type: 'rename_error', message: 'Hesap bulunamadı.' });
      return;
    }
    const prof = ensureProfile(acc);
    if (prof.gems < 50000) {
      sendTo(client, { type: 'rename_error', message: 'Yetersiz Gem! İsim değiştirmek için 50.000 💎 gerekli.' });
      sendProfileSync(client, acc);
      return;
    }
    changeGems(acc, -50000, 'rename');
    if (acc.usernameLower && accounts[acc.usernameLower] === acc) {
      delete accounts[acc.usernameLower];
    }
    acc.username = newName;
    acc.usernameLower = newKey;
    accounts[newKey] = acc;
    saveAccountsNow(acc);
    client.name = newName;
    for (const w of Object.values(worlds)) {
      if (w.lockOwnerId === uid) { w.lockOwner = newName; w._modified = true; markWorldDirty(w.name); }
      if (Array.isArray(w.lockAdmins)) {
        for (const adm of w.lockAdmins) {
          if (adm && adm.uid === uid) { adm.name = newName; w._modified = true; markWorldDirty(w.name); }
        }
      }
      if (Array.isArray(w.locks)) {
        for (const lk of w.locks) {
          if (!lk) continue;
          if (lk.ownerId === uid) { lk.owner = newName; w._modified = true; markWorldDirty(w.name); }
          if (Array.isArray(lk.admins)) {
            for (const adm of lk.admins) {
              if (adm && adm.uid === uid) { adm.name = newName; w._modified = true; markWorldDirty(w.name); }
            }
          }
        }
      }
    }
    if (client.worldName) {
      broadcastToWorld(client.worldName, {
        type: 'player_cosmetics',
        playerId: client.id,
        name: client.name,
        equipped: client.equipped,
        skinTone: client.skinTone
      }, client.id);
    }
    for (const [wName, wObj] of Object.entries(worlds)) {
      const touched = Boolean(
        wObj && (
          wObj.lockOwnerId === uid ||
          (Array.isArray(wObj.lockAdmins) && wObj.lockAdmins.some((a) => a && a.uid === uid)) ||
          (Array.isArray(wObj.locks) && wObj.locks.some((lk) => lk && (lk.ownerId === uid || (Array.isArray(lk.admins) && lk.admins.some((a) => a && a.uid === uid)))))
        )
      );
      if (touched) {
        broadcastToWorld(wName, {
          type: 'world_locks_updated',
          worldName: wName,
          lockOwner: wObj.lockOwner,
          lockOwnerId: wObj.lockOwnerId,
          lockType: wObj.lockType,
          lockAdmins: wObj.lockAdmins || [],
          locks: wObj.locks || []
        });
      }
    }
    sendTo(client, { type: 'rename_ok', username: newName, profile: prof });
    return;
  }

  if (msg.type === 'get_worlds_lobby') {
    sendTo(client, Object.assign({ type: 'worlds_lobby' }, buildWorldLobbyPayload(client)));
    return;
  }

  if (msg.type === 'leave_world') {
    if (client.worldName) {
      const oldWorld = client.worldName;
      broadcastToWorld(oldWorld, { type: 'player_left', playerId: client.id }, client.id);
      client.worldName = null;
      evictWorldIfIdle(oldWorld);
    }
    sendTo(client, Object.assign({ type: 'worlds_lobby' }, buildWorldLobbyPayload(client)));
    return;
  }

  if (msg.type === 'join_world') {
    if (!client.authed || !client.uid) {
      sendTo(client, { type: 'auth_error', message: 'Dünyaya girmek için önce giriş yapmalısın.' });
      return;
    }
    const prevWorld = client.worldName;
    const targetWorld = String(msg.worldName || 'START').toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 14) || 'START';
    const activeDup = findActiveClientForAccount(client.uid, client.name, client.id);
    if (activeDup) {
      sendTo(client, {
        type: 'session_kicked',
        reason: 'Bu hesap şu anda başka bir cihazda oyunda! Aynı anda birden fazla kişi giremez.'
      });
      setTimeout(() => { try { client.socket.end(); } catch (_) {} }, 120);
      return;
    }
    const accJoin = findAccountByUid(client.uid);
    if (accJoin) {
      const pJoin = ensureProfile(accJoin);
      client.equipped = Object.assign({}, pJoin.equipped);
      client.skinTone = pJoin.skinTone;
    }

    if (prevWorld && prevWorld !== targetWorld) {
      broadcastToWorld(prevWorld, { type: 'player_left', playerId: client.id }, client.id);
    }
    const nowJoin = Date.now();
    if (!worlds[targetWorld]) {
      if (!client._worldCreateWindow || nowJoin > client._worldCreateWindow.resetAt) {
        client._worldCreateWindow = { count: 0, resetAt: nowJoin + 60000 };
      }
      if (client._worldCreateWindow.count >= 12) {
        sendTo(client, { type: 'shop_error', message: 'Çok hızlı yeni dünya oluşturuyorsun! Lütfen biraz bekle.' });
        return;
      }
      client._worldCreateWindow.count++;
    }
    client.worldName = targetWorld;
    if (prevWorld && prevWorld !== targetWorld) evictWorldIfIdle(prevWorld);
    const w = getOrCreateWorld(targetWorld);
    client.x = w.spawnX * 32;
    client.y = w.spawnY * 32;

    sendTo(client, {
      type: 'welcome',
      playerId: client.id,
      worldName: targetWorld,
      world: w,
      players: getWorldPlayers(targetWorld, client.id),
      drops: Array.from((worldDrops.get(targetWorld) || new Map()).values()),
      worldList: getWorldSummary()
    });

    broadcastToWorld(targetWorld, {
      type: 'player_joined',
      player: {
        id: client.id,
        uid: client.uid || client.id,
        name: client.name,
        x: client.x,
        y: client.y,
        facing: client.facing,
        onGround: client.onGround,
        punchAnim: client.punchAnim,
        punchAngle: client.punchAngle || 0,
        punchDist: client.punchDist || 56,
        walkPhase: client.walkPhase,
        hp: client.hp,
        maxHp: client.maxHp,
        equipped: client.equipped,
        skinTone: client.skinTone
      }
    }, client.id);
    return;
  }

  if (msg.type === 'move') {
    if (!client.authed || !client.worldName) return;
    const prevX = client.x;
    const prevY = client.y;
    if (Number.isFinite(msg.x)) client.x = Math.max(0, Math.min(WORLD_W * 32, msg.x));
    if (Number.isFinite(msg.y)) client.y = Math.max(0, Math.min(WORLD_H * 32, msg.y));
    // Aktiflik: son sayılan konumdan en az MOVE_ACTIVITY_MIN_PX uzaklaşmak gerekir (1 piksellik titreme sayılmaz).
    if (!Number.isFinite(client._actX) || Math.hypot(client.x - client._actX, client.y - client._actY) >= MOVE_ACTIVITY_MIN_PX) {
      if (Number.isFinite(client._actX)) noteActivity(accountOf(client));
      client._actX = client.x;
      client._actY = client.y;
    }
    // Hareket ölçümü: beklenenden hızlı yer değiştirmeler sayılır (yay/fan/portal için cömert pay).
    const tMove = Date.now();
    if (client._lastMoveAt && client.uid && Number.isFinite(prevX) && Number.isFinite(prevY)) {
      const dist = Math.hypot(client.x - prevX, client.y - prevY);
      if (dist > ((tMove - client._lastMoveAt) / 1000) * 900 + 200) {
        moveViolations.set(client.uid, (moveViolations.get(client.uid) || 0) + 1);
      }
    }
    client._lastMoveAt = tMove;
    if (msg.facing === 1 || msg.facing === -1) client.facing = msg.facing;
    if (typeof msg.onGround === 'boolean') client.onGround = msg.onGround;
    if (Number.isFinite(msg.punchAnim)) client.punchAnim = Math.max(0, Math.min(1, msg.punchAnim));
    if (Number.isFinite(msg.punchAngle)) client.punchAngle = msg.punchAngle;
    if (Number.isFinite(msg.punchDist)) client.punchDist = Math.max(0, Math.min(200, msg.punchDist));
    if (Number.isFinite(msg.walkPhase)) client.walkPhase = msg.walkPhase;
    if (Number.isFinite(msg.vx)) client.vx = Math.max(-1500, Math.min(1500, msg.vx));
    if (Number.isFinite(msg.hp)) client.hp = Math.max(0, Math.min(100, msg.hp));
    if (Number.isFinite(msg.maxHp)) client.maxHp = Math.max(1, Math.min(100, msg.maxHp));

    broadcastToWorld(client.worldName, {
      type: 'player_moved',
      playerId: client.id,
      x: client.x,
      y: client.y,
      facing: client.facing,
      onGround: client.onGround,
      punchAnim: client.punchAnim,
      punchAngle: client.punchAngle || 0,
      punchDist: client.punchDist || 56,
      walkPhase: client.walkPhase,
      vx: client.vx || 0,
      hp: client.hp,
      maxHp: client.maxHp
    }, client.id);
    return;
  }

  if (msg.type === 'cosmetics') {
    if (!client.authed || !client.uid) return;
    const acc = findAccountByUid(client.uid);
    if (!acc) return;
    const prof = ensureProfile(acc);
    if (msg.equipped && typeof msg.equipped === 'object') {
      const cleanEq = {};
      for (const sl of EQUIP_SLOTS) {
        const cid = msg.equipped[sl];
        if (cid && CATALOG.CLOTHING_META[cid] && CATALOG.CLOTHING_META[cid].slot === sl && prof.ownedClothes.includes(cid)) {
          cleanEq[sl] = cid;
        } else {
          cleanEq[sl] = null;
        }
      }
      prof.equipped = cleanEq;
      client.equipped = Object.assign({}, cleanEq);
      scheduleAccountsSave(acc);
    }
    if (typeof msg.skinTone === 'string' && msg.skinTone.length <= 24) {
      prof.skinTone = msg.skinTone;
      client.skinTone = prof.skinTone;
      scheduleAccountsSave(acc);
    }
    if (client.worldName) {
      broadcastToWorld(client.worldName, {
        type: 'player_cosmetics',
        playerId: client.id,
        name: client.name,
        equipped: client.equipped,
        skinTone: client.skinTone
      }, client.id);
    }
    return;
  }

  if (msg.type === 'shop_buy') {
    if (!client.authed || !client.uid) return;
    const acc = findAccountByUid(client.uid);
    if (!acc) return;
    const prof = ensureProfile(acc);
    const offerId = msg.offerId ? String(msg.offerId) : null;
    const clothId = msg.clothId ? String(msg.clothId) : null;
    let offer = offerId ? CATALOG.SHOP_OFFERS[offerId] : null;
    if (!offer && clothId && CATALOG.CLOTHING_META[clothId]) {
      const cm = CATALOG.CLOTHING_META[clothId];
      offer = { title: cm.name, price: cm.price, clothId };
    }
    if (!offer) {
      sendTo(client, { type: 'shop_error', message: 'Geçersiz mağaza ürünü!' });
      return;
    }
    if (offer.clothId) {
      const cm = CATALOG.CLOTHING_META[offer.clothId];
      if (!cm) return;
      if (prof.ownedClothes.includes(offer.clothId)) {
        sendTo(client, { type: 'shop_error', message: 'Bu kıyafete zaten sahipsin!' });
        sendProfileSync(client, acc);
        return;
      }
      if (prof.gems < offer.price) {
        sendTo(client, { type: 'shop_error', message: 'Yetersiz Gem!' });
        sendProfileSync(client, acc);
        return;
      }
      changeGems(acc, -offer.price, 'shop', offer.clothId);
      prof.ownedClothes.push(offer.clothId);
      prof.equipped[cm.slot] = offer.clothId;
      client.equipped = Object.assign({}, prof.equipped);
      saveAccountsNow(acc);
      if (client.worldName) {
        broadcastToWorld(client.worldName, {
          type: 'player_cosmetics',
          playerId: client.id,
          name: client.name,
          equipped: client.equipped,
          skinTone: client.skinTone
        }, client.id);
      }
      sendTo(client, { type: 'shop_buy_ok', title: cm.name, clothId: offer.clothId, price: offer.price, profile: prof });
      return;
    }
    if (Array.isArray(offer.items) && offer.items.length > 0) {
      if (prof.gems < offer.price) {
        sendTo(client, { type: 'shop_error', message: 'Yetersiz Gem!' });
        sendProfileSync(client, acc);
        return;
      }
      const hasRoom = offer.items.every(([id, qty]) => (prof.inventory[id] || 0) + (Number(qty) || 1) <= MAX_ITEM_STACK);
      if (!hasRoom) {
        sendTo(client, { type: 'shop_error', message: `Çantanda bu paket için yeterli yer yok (Eşya başı maks ${MAX_ITEM_STACK})!` });
        sendProfileSync(client, acc);
        return;
      }
      changeGems(acc, -offer.price, 'shop', offerId);
      for (const [id, qty] of offer.items) {
        addProfileInv(acc, id, qty, 'shop', offerId);
      }
      saveAccountsNow(acc);
      sendTo(client, { type: 'shop_buy_ok', title: offer.title, price: offer.price, profile: prof });
      return;
    }
    return;
  }

  if (msg.type === 'convert_locks') {
    if (!client.authed || !client.uid) return;
    const acc = findAccountByUid(client.uid);
    if (!acc) return;
    const prof = ensureProfile(acc);
    const wls = prof.inventory.world_lock || 0;
    const dls = prof.inventory.diamond_lock || 0;
    const gls = prof.inventory.gem_lock || 0;
    let message = null;
    if (dls >= 100) {
      if (gls + 1 > MAX_ITEM_STACK) { sendTo(client, { type: 'shop_error', message: `Gem Lock yığını dolu (Maks ${MAX_ITEM_STACK})!` }); return; }
      addProfileInv(acc, 'diamond_lock', -100, 'convert');
      addProfileInv(acc, 'gem_lock', 1, 'convert');
      message = '💎 100 Diamond Lock → 1 Gem Lock dönüştürüldü!';
    } else if (wls >= 100) {
      if (dls + 1 > MAX_ITEM_STACK) { sendTo(client, { type: 'shop_error', message: `Diamond Lock yığını dolu (Maks ${MAX_ITEM_STACK})!` }); return; }
      addProfileInv(acc, 'world_lock', -100, 'convert');
      addProfileInv(acc, 'diamond_lock', 1, 'convert');
      message = '💠 100 World Lock → 1 Diamond Lock dönüştürüldü!';
    } else if (dls >= 1) {
      if (wls + 100 > MAX_ITEM_STACK) { sendTo(client, { type: 'shop_error', message: `World Lock için yer yok (Maks ${MAX_ITEM_STACK})!` }); return; }
      addProfileInv(acc, 'diamond_lock', -1, 'convert');
      addProfileInv(acc, 'world_lock', 100, 'convert');
      message = '🔒 1 Diamond Lock → 100 World Lock bozduruldu!';
    } else if (gls >= 1) {
      if (dls + 100 > MAX_ITEM_STACK) { sendTo(client, { type: 'shop_error', message: `Diamond Lock için yer yok (Maks ${MAX_ITEM_STACK})!` }); return; }
      addProfileInv(acc, 'gem_lock', -1, 'convert');
      addProfileInv(acc, 'diamond_lock', 100, 'convert');
      message = '💠 1 Gem Lock → 100 Diamond Lock bozduruldu!';
    } else {
      sendTo(client, { type: 'shop_error', message: 'Dönüştürmek için 100 WL, 1 DL, 100 DL veya 1 GL gerekiyor.' });
      return;
    }
    saveAccountsNow(acc);
    sendTo(client, { type: 'convert_ok', message, profile: prof });
    return;
  }

  if (msg.type === 'trash_item') {
    if (!client.authed || !client.uid) return;
    const acc = findAccountByUid(client.uid);
    if (!acc) return;
    const itemId = String(msg.itemId || '').slice(0, 48);
    const amount = Math.max(1, Math.min(MAX_ITEM_STACK, msg.amount | 0));
    if (!itemId || itemId === 'fist' || itemId === 'wrench') return;
    const prof = ensureProfile(acc);
    if ((prof.inventory[itemId] || 0) <= 0) return;
    addProfileInv(acc, itemId, -amount);
    sendProfileSync(client, acc);
    return;
  }

  if (msg.type === 'tile_hit') {
    if (!client.authed || !client.worldName || !client.uid) return;
    if (!actionLimiter.allow(client.uid, Date.now())) return;
    const tx = msg.tx | 0;
    const ty = msg.ty | 0;
    if (tx < 0 || tx >= WORLD_W || ty < 0 || ty >= WORLD_H) return;
    const layer = msg.layer === 'bg' ? 'bg' : (msg.layer === 'tree' ? 'tree' : 'fg');
    if (!isWithinTileReach(client, tx, ty, 240)) return;
    const accHit = accountOf(client);
    if (!accHit) return;
    noteActivity(accHit);
    hitTracker.hit(client.uid, hitKey(client.worldName, layer, tx, ty), Date.now(), getBreakDmg(ensureProfile(accHit)));
    return;
  }

  if (msg.type === 'tile_update') {
    if (!client.authed || !client.worldName) return;
    if (!client.uid || !actionLimiter.allow(client.uid, Date.now())) return;
    const w = getOrCreateWorld(client.worldName);
    const tx = msg.tx | 0;
    const ty = msg.ty | 0;
    if (tx < 0 || tx >= WORLD_W || ty < 0 || ty >= WORLD_H) return;

    const accTile = findAccountByUid(client.uid);
    const layer = msg.layer === 'bg' ? 'bg' : 'fg';
    const nextTileId = msg.tileId | 0;
    const curFg = (w.fg[ty] && w.fg[ty][tx]) || 0;
    const curLayerTile = layer === 'bg' ? ((w.bg[ty] && w.bg[ty][tx]) || 0) : curFg;
    const isLockTarget = (layer === 'fg') && (LOCK_TILE_IDS.has(curFg) || LOCK_TILE_IDS.has(nextTileId));

    // Enforce World Lock / Small / Big / Huge Lock permissions (admins cannot break/modify locks)
    if (!canEditTileServer(w, tx, ty, client, isLockTarget)) {
      sendTileRollback(client, w, layer, tx, ty, accTile);
      return;
    }

    // Enforce reach distance (~7 tiles max to prevent cross-map griefing)
    if (!isWithinTileReach(client, tx, ty, 240)) {
      sendTileRollback(client, w, layer, tx, ty, accTile);
      return;
    }

    // Protect entrance door & bedrock layer
    if (layer === 'fg') {
      if ((tx === w.spawnX && ty === w.spawnY) || (tx === w.spawnX && ty === w.spawnY + 1) || curFg === T.BEDROCK || ty >= WORLD_H - 3) {
        sendTileRollback(client, w, layer, tx, ty, accTile);
        return;
      }
    }

    const isPlacing = (nextTileId !== 0 && curLayerTile !== nextTileId);
    const isBreaking = (nextTileId === 0 && curLayerTile !== 0);
    // Aktiflik yalnızca erişim ve izin denetimlerinden geçen gerçek bir değişiklikte sayılır.
    if (isPlacing || isBreaking) noteActivity(accountOf(client));

    // Kırma, sunucunun saydığı vuruşlarla doğrulanır (script ile anında kırma engellenir).
    if (isBreaking && !hitTracker.consume(client.uid, hitKey(client.worldName, layer, tx, ty), getTileHp(layer, curLayerTile))) {
      sendTileRollback(client, w, layer, tx, ty, accTile);
      return;
    }
    if (isBreaking) { grantXp(client, accTile, xpLib.XP.BREAK); questEvent(client, accTile, 'break'); }

    // Ticaret hakkı olmayan bir hesabın yerleştirdiği değerli eşya, kırılınca kırana değil yerleştirene döner.
    const placedKey = `${tx},${ty}`;
    let returnTo = null;
    if (isBreaking && layer === 'fg' && w.placedBy && w.placedBy[placedKey]) {
      const ownerAcc = findAccountByUid(w.placedBy[placedKey]);
      const ownerMeta = CATALOG.TILE_TO_ITEM[curLayerTile];
      if (ownerAcc && ownerMeta && !hasTradeRights(ownerAcc)) {
        if ((ensureProfile(ownerAcc).inventory[ownerMeta.id] || 0) >= MAX_ITEM_STACK) {
          sendTileRollback(client, w, layer, tx, ty, accTile);
          return;
        }
        returnTo = { acc: ownerAcc, meta: ownerMeta };
      }
    }

    // Disallow overwriting an existing non-air foreground tile directly (prevents lock/block corruption); wallpapers (bg) may replace existing bg
    if (layer === 'fg' && isPlacing && curLayerTile !== 0) {
      sendTileRollback(client, w, layer, tx, ty, accTile);
      return;
    }
    // Disallow placing a foreground tile onto an existing tree
    if (layer === 'fg' && isPlacing && w.trees && w.trees[`${tx},${ty}`]) {
      sendTileRollback(client, w, layer, tx, ty, accTile);
      return;
    }

    // Pre-validate world lock & area lock conflicts before deducting inventory
    if (layer === 'fg' && isPlacing) {
      if (WORLD_LOCK_META[nextTileId]) {
        const hasOtherAreaLock = Array.isArray(w.locks) && w.locks.some((lk) => lk && (lk.ownerId ? lk.ownerId !== client.uid : (lk.owner && lk.owner !== client.name)));
        if (w.lockOwnerId || w.lockOwner || hasOtherAreaLock) {
          sendTileRollback(client, w, layer, tx, ty, accTile);
          return;
        }
      } else if (AREA_LOCK_META[nextTileId]) {
        const meta = AREA_LOCK_META[nextTileId];
        if (areaLockOverlapsOther(w, tx, ty, meta.radius, client.uid, client.name)) {
          sendTileRollback(client, w, layer, tx, ty, accTile);
          return;
        }
      }
    }

    // Verify layer match & deduct placed item from server-side inventory BEFORE mutating world/lock state
    let placeMeta = null;
    if (accTile && isPlacing) {
      placeMeta = CATALOG.TILE_TO_ITEM[nextTileId] || null;
      const validLayerType = placeMeta && (
        layer === 'bg'
          ? placeMeta.type === 'bg'
          : (placeMeta.type === 'block' || placeMeta.type === 'lock' || placeMeta.type === 'weather')
      );
      const profTile = ensureProfile(accTile);
      if (!validLayerType || (profTile.inventory[placeMeta.id] || 0) < 1) {
        sendTileRollback(client, w, layer, tx, ty, accTile);
        return;
      }
      addProfileInv(accTile, placeMeta.id, -1);
      if (layer === 'fg' && isGuardedPlaceable(placeMeta) && !hasTradeRights(accTile)) {
        if (!w.placedBy || typeof w.placedBy !== 'object') w.placedBy = {};
        w.placedBy[`${tx},${ty}`] = client.uid;
      }
    }

    // Server-authoritative Lock state transitions
    let locksChanged = false;
    if (layer === 'fg') {
      if (WORLD_LOCK_META[nextTileId] && curFg === T.AIR) {
        w.lockOwner = client.name;
        w.lockOwnerId = client.uid;
        w.lockType = WORLD_LOCK_META[nextTileId].id;
        w.lockAdmins = [];
        locksChanged = true;
      } else if (WORLD_LOCK_META[curFg] && nextTileId === T.AIR) {
        w.lockOwner = null;
        w.lockOwnerId = null;
        w.lockType = null;
        w.lockAdmins = [];
        locksChanged = true;
      } else if (AREA_LOCK_META[nextTileId] && curFg === T.AIR) {
        const meta = AREA_LOCK_META[nextTileId];
        if (!Array.isArray(w.locks)) w.locks = [];
        w.locks.push({ x: tx, y: ty, id: meta.id, radius: meta.radius, maxTiles: meta.maxTiles, color: meta.color, owner: client.name, ownerId: client.uid, admins: [] });
        locksChanged = true;
      } else if (AREA_LOCK_META[curFg] && nextTileId === T.AIR) {
        if (Array.isArray(w.locks)) {
          w.locks = w.locks.filter((lk) => !(lk && lk.x === tx && lk.y === ty));
        }
        locksChanged = true;
      }
    }

    if (layer === 'bg') {
      w.bg[ty][tx] = nextTileId;
    } else {
      w.fg[ty][tx] = nextTileId;
    }

    if (isBreaking && layer === 'fg' && w.placedBy && w.placedBy[placedKey]) delete w.placedBy[placedKey];

    if (returnTo) {
      addProfileInv(returnTo.acc, returnTo.meta.id, 1, 'placed_return', client.worldName);
      const ownerClient = findOnlineClientByUid(returnTo.acc.uid);
      if (ownerClient) sendProfileSync(ownerClient, returnTo.acc);
      if (accTile) sendProfileSync(client, accTile);
    } else if (accTile && isBreaking) {
      const brokenMeta = CATALOG.TILE_TO_ITEM[curLayerTile];
      const profTile = ensureProfile(accTile);
      if (brokenMeta) {
        if (brokenMeta.type === 'lock' || brokenMeta.type === 'weather') {
          const added = addProfileInv(accTile, brokenMeta.id, 1);
          if (added <= 0) {
            spawnServerDrop(client.worldName, w, tx, ty, 'item', brokenMeta.id, 1);
          }
          sendProfileSync(client, accTile);
        } else if (layer === 'bg') {
          if (brokenMeta.seedId && Math.random() < 0.42) {
            spawnServerDrop(client.worldName, w, tx, ty, 'item', brokenMeta.seedId, 1);
          }
        } else {
          const seedChance = brokenMeta.farmable ? 0.52 : 0.42;
          const roll = Math.random();
          if (brokenMeta.seedId && roll < seedChance) {
            spawnServerDrop(client.worldName, w, tx, ty, 'item', brokenMeta.seedId, 1);
          } else if (roll < seedChance + 0.22) {
            spawnServerDrop(client.worldName, w, tx, ty, 'item', brokenMeta.id, 1);
          }
          const gMin = brokenMeta.gems[0] || 0;
          const gMax = brokenMeta.gems[1] || 0;
          const rawGem = gMin + Math.floor(Math.random() * (gMax - gMin + 1));
          const gemDrop = Math.round(rawGem * getProfileGemMult(profTile));
          if (gemDrop > 0 && Math.random() < (brokenMeta.farmable ? 0.92 : 0.72)) {
            spawnServerDrop(client.worldName, w, tx, ty, 'gem', null, gemDrop, 'break');
          }
        }
      }
    } else if (accTile && isPlacing) {
      sendProfileSync(client, accTile);
    }

    let cleanSignText;
    if (typeof msg.signText === 'string' && layer === 'fg' && nextTileId === T.SIGN) {
      cleanSignText = msg.signText.slice(0, 120);
      w.signs[`${tx},${ty}`] = cleanSignText;
    } else if (nextTileId === 0 && layer !== 'bg') {
      const brokenKey = `${tx},${ty}`;
      delete w.signs[brokenKey];
      if (w.gates) delete w.gates[brokenKey];
      if (w.trees) delete w.trees[brokenKey];
      if (CHEST_TILE_IDS.has(curLayerTile) && w.chests && Array.isArray(w.chests[brokenKey])) {
        const storedEntries = w.chests[brokenKey].slice();
        delete w.chests[brokenKey];
        if (storedEntries.length > 0) {
          if (!worldDrops.has(client.worldName)) worldDrops.set(client.worldName, new Map());
          const dropMap = worldDrops.get(client.worldName);
          let idxDrop = 0;
          for (const entry of storedEntries) {
            if (!entry || !entry.id || (entry.count | 0) <= 0 || !CATALOG.ITEMS_META[entry.id]) continue;
            const dId = 'd' + (nextDropId++);
            const jitterX = ((idxDrop % 5) - 2) * 3;
            const dropObj = {
              netDropId: dId,
              x: tx * 32 + 16 + jitterX,
              y: ty * 32 + 16,
              landTx: tx,
              landTy: ty,
              vx: jitterX * 8,
              vy: -75 - (idxDrop % 3) * 18,
              kind: 'item',
              itemId: entry.id,
              amount: Math.min(MAX_ITEM_STACK, entry.count | 0),
              noVacuum: true,
              createdAt: Date.now()
            };
            dropMap.set(dId, dropObj);
            broadcastToWorld(client.worldName, { type: 'drop_spawned', drop: dropObj });
            idxDrop++;
          }
        }
      }
    }

    // Server-authoritative weather: placing, toggling by punch, or breaking a weather machine
    let nextWeather;
    if (layer === 'fg') {
      if (isPlacing && placeMeta && placeMeta.type === 'weather' && placeMeta.weatherId) {
        nextWeather = placeMeta.weatherId;
        w.weather = nextWeather;
      } else if (!isPlacing && !isBreaking && curFg === nextTileId) {
        const curFgMeta = CATALOG.TILE_TO_ITEM[curFg];
        if (curFgMeta && curFgMeta.type === 'weather' && curFgMeta.weatherId) {
          nextWeather = (w.weather === curFgMeta.weatherId) ? 'sunny' : curFgMeta.weatherId;
          w.weather = nextWeather;
        }
      } else if (isBreaking) {
        const brokenFgMeta = CATALOG.TILE_TO_ITEM[curLayerTile];
        if (brokenFgMeta && brokenFgMeta.type === 'weather' && brokenFgMeta.weatherId && w.weather === brokenFgMeta.weatherId) {
          nextWeather = 'sunny';
          w.weather = nextWeather;
        }
      }
    }

    w._modified = true;
    markWorldDirty(client.worldName);
    const out = {
      type: 'tile_updated',
      worldName: client.worldName,
      layer,
      tx, ty,
      tileId: nextTileId,
      signText: cleanSignText,
      weather: nextWeather,
      by: client.id
    };
    if (locksChanged) {
      out.lockOwner = w.lockOwner;
      out.lockOwnerId = w.lockOwnerId;
      out.lockType = w.lockType;
      out.locks = w.locks;
    }
    broadcastToWorld(client.worldName, out, client.id);
    return;
  }

  if (msg.type === 'tree_update') {
    if (!client.authed || !client.worldName) return;
    if (!client.uid || !actionLimiter.allow(client.uid, Date.now())) return;
    const accTree = findAccountByUid(client.uid);
    noteActivity(accTree);
    if (!accTree) return;
    const profTree = ensureProfile(accTree);
    const w = getOrCreateWorld(client.worldName);
    const tx = msg.tx | 0;
    const ty = msg.ty | 0;
    if (tx < 0 || tx >= WORLD_W || ty < 0 || ty >= WORLD_H) return;
    if (!canEditTileServer(w, tx, ty, client, false)) return;
    if (!w.trees || typeof w.trees !== 'object') w.trees = {};
    const key = `${tx},${ty}`;
    if (msg.action === 'harvest') {
      const tree = w.trees[key];
      if (!tree || !isWithinTileReach(client, tx, ty, 240) || Date.now() < tree.plantedAt + tree.duration - 500) {
        sendTo(client, { type: 'tree_updated', worldName: client.worldName, tx, ty, tree: tree || null });
        return;
      }
      delete w.trees[key];
      grantXp(client, accTree, xpLib.XP.HARVEST);
      questEvent(client, accTree, 'harvest');
      const meta = CATALOG.ITEMS_META[tree.grows];
      if (meta) {
        const maxF = meta.maxFruit || 4;
        const minF = meta.farmable ? 4 : 2;
        const blockCount = minF + Math.floor(Math.random() * (maxF - minF + 1));
        spawnServerDrop(client.worldName, w, tx, ty, 'item', tree.grows, blockCount);
        if (meta.seedId) {
          let seedCount = 0;
          if (meta.farmable) seedCount = Math.random() < 0.35 ? 2 : 1;
          else if (Math.random() < 0.72) seedCount = 1;
          if (seedCount > 0) {
            spawnServerDrop(client.worldName, w, tx, ty, 'item', meta.seedId, seedCount);
          }
        }
        const gMin = meta.gems[0] || 0;
        const gMax = meta.gems[1] || 0;
        const baseGem = gMin + Math.floor(Math.random() * (gMax - gMin + 1));
        const gemAmt = Math.round(baseGem * getProfileGemMult(profTree));
        if (gemAmt > 0) {
          spawnServerDrop(client.worldName, w, tx, ty, 'gem', null, gemAmt, 'harvest');
        }
      }
    } else if (msg.action === 'break') {
      const tree = w.trees[key];
      if (!tree || !isWithinTileReach(client, tx, ty, 240) || !hitTracker.consume(client.uid, hitKey(client.worldName, 'tree', tx, ty), TREE_HP)) {
        sendTo(client, { type: 'tree_updated', worldName: client.worldName, tx, ty, tree: tree || null });
        return;
      }
      delete w.trees[key];
    } else if (msg.action === 'spray') {
      const spTree = w.trees[key];
      const spAlreadyRipe = spTree && Date.now() >= (Number(spTree.plantedAt) || 0) + (Number(spTree.duration) || 0);
      if (!spTree || spAlreadyRipe || !isWithinTileReach(client, tx, ty, 240) || (profTree.inventory.spray || 0) < 1) {
        sendProfileSync(client, accTree);
        return;
      }
      addProfileInv(accTree, 'spray', -1);
      spTree.plantedAt = Date.now() - (Number(spTree.duration) || 1000) - 100;
      sendProfileSync(client, accTree);
    } else if (msg.action === 'plant' && msg.tree && typeof msg.tree === 'object') {
      const usedSeedId = String(msg.usedSeedId || msg.tree.seedId || '').slice(0, 48);
      const usedSeedMeta = CATALOG.ITEMS_META[usedSeedId];
      if (!isWithinTileReach(client, tx, ty, 240) || !usedSeedMeta || usedSeedMeta.type !== 'seed' || (profTree.inventory[usedSeedId] || 0) < 1) {
        sendTo(client, { type: 'tree_updated', worldName: client.worldName, tx, ty, tree: w.trees[key] || null });
        sendProfileSync(client, accTree);
        return;
      }
      const existingTree = w.trees[key];
      let resolvedGrows = null;
      let resolvedSeedId = usedSeedId;
      if (existingTree) {
        // Authoritative splice validation
        if (!existingTree.seedId || existingTree.seedId === usedSeedId) {
          sendTo(client, { type: 'tree_updated', worldName: client.worldName, tx, ty, tree: existingTree });
          sendProfileSync(client, accTree);
          return;
        }
        const spliceKey = [existingTree.seedId, usedSeedId].sort().join('|');
        const spliceRes = CATALOG.SPLICE_MAP && CATALOG.SPLICE_MAP[spliceKey];
        if (!spliceRes || !CATALOG.ITEMS_META[spliceRes]) {
          sendTo(client, { type: 'tree_updated', worldName: client.worldName, tx, ty, tree: existingTree });
          sendProfileSync(client, accTree);
          return;
        }
        resolvedGrows = spliceRes;
        resolvedSeedId = CATALOG.ITEMS_META[spliceRes].seedId || usedSeedId;
      } else {
        // Authoritative normal planting validation
        const belowTile = (ty + 1 < WORLD_H && w.fg[ty + 1]) ? w.fg[ty + 1][tx] : 0;
        if (!w.fg[ty] || w.fg[ty][tx] !== T.AIR || !belowTile) {
          sendTo(client, { type: 'tree_updated', worldName: client.worldName, tx, ty, tree: null });
          sendProfileSync(client, accTree);
          return;
        }
        resolvedGrows = usedSeedMeta.grows;
        resolvedSeedId = usedSeedId;
      }
      const growsMeta = resolvedGrows ? CATALOG.ITEMS_META[resolvedGrows] : null;
      if (!growsMeta) {
        sendTo(client, { type: 'tree_updated', worldName: client.worldName, tx, ty, tree: w.trees[key] || null });
        sendProfileSync(client, accTree);
        return;
      }
      const duration = Math.max(5000, Math.round((Number(growsMeta.growTime) || 15) * 1000));
      addProfileInv(accTree, usedSeedId, -1);
      w.trees[key] = { grows: resolvedGrows, seedId: resolvedSeedId, plantedAt: Date.now(), duration };
      questEvent(client, accTree, 'plant');
      sendTo(client, { type: 'tree_updated', worldName: client.worldName, tx, ty, tree: w.trees[key] });
      sendProfileSync(client, accTree);
    } else {
      return;
    }
    w._modified = true;
    markWorldDirty(client.worldName);
    broadcastToWorld(client.worldName, {
      type: 'tree_updated',
      worldName: client.worldName,
      tx, ty,
      tree: w.trees[key] || null
    }, client.id);
    return;
  }

  if (msg.type === 'knockback' && msg.targetId) {
    if (!client.authed || !client.worldName) return;
    const nowKb = Date.now();
    if (nowKb - (client._lastKbAt || 0) < 350) return;
    const target = clients.get(String(msg.targetId));
    if (target && target.worldName === client.worldName && target.id !== client.id) {
      if (Math.hypot((client.x || 0) - (target.x || 0), (client.y || 0) - (target.y || 0)) > 140) return;
      client._lastKbAt = nowKb;
      const fromBelow = Boolean(msg.fromBelow);
      const dirX = msg.dirX === -1 ? -1 : (msg.dirX === 1 ? 1 : 0);
      const kbVx = dirX * (fromBelow ? 120 : 275);
      const kbVy = fromBelow ? -140 : 0;
      sendTo(target, {
        type: 'knockback',
        fromId: client.id,
        fromName: client.name,
        dirX,
        vx: kbVx,
        vy: kbVy,
        fromBelow
      });
    }
    return;
  }

  if (msg.type === 'gate_config') {
    if (!client.authed || !client.worldName) return;
    const w = getOrCreateWorld(client.worldName);
    const tx = msg.tx | 0;
    const ty = msg.ty | 0;
    if (tx < 0 || tx >= WORLD_W || ty < 0 || ty >= WORLD_H) return;
    if (!w.fg[ty] || w.fg[ty][tx] !== 48) return;
    if (!isWithinTileReach(client, tx, ty, 260)) return;
    if (!canEditTileServer(w, tx, ty, client, false)) return;
    if (!w.gates || typeof w.gates !== 'object') w.gates = {};
    const ownerOnly = !!msg.ownerOnly;
    w.gates[`${tx},${ty}`] = { ownerOnly };
    w._modified = true;
    markWorldDirty(client.worldName);
    broadcastToWorld(client.worldName, {
      type: 'gate_updated',
      worldName: client.worldName,
      tx, ty,
      ownerOnly
    });
    return;
  }

  if (msg.type === 'chest_deposit' || msg.type === 'chest_withdraw') {
    if (!client.authed || !client.worldName) return;
    const accChest = findAccountByUid(client.uid);
    if (!accChest) return;
    if (msg.type === 'chest_deposit' && !hasTradeRights(accChest)) {
      sendTo(client, { type: 'shop_error', message: tradeDeniedMessage(accChest, 'Sandığa eşya koyabilmek') });
      return;
    }
    const profChest = ensureProfile(accChest);
    const w = getOrCreateWorld(client.worldName);
    const tx = msg.tx | 0;
    const ty = msg.ty | 0;
    if (tx < 0 || tx >= WORLD_W || ty < 0 || ty >= WORLD_H) return;
    const tileId = (w.fg[ty] && w.fg[ty][tx]) || 0;
    if (!CHEST_TILE_IDS.has(tileId)) return;
    if (!isWithinTileReach(client, tx, ty, 260)) return;
    if (!canEditTileServer(w, tx, ty, client, false)) {
      sendTo(client, { type: 'shop_error', message: '🔒 Bu sandığı sadece dünya sahibi ve adminler açabilir!' });
      return;
    }
    if (!w.chests || typeof w.chests !== 'object') w.chests = {};
    const cKey = `${tx},${ty}`;
    if (!Array.isArray(w.chests[cKey])) w.chests[cKey] = [];
    const list = w.chests[cKey];

    if (msg.type === 'chest_deposit') {
      const itemId = String(msg.itemId || '').slice(0, 48);
      const req = Math.max(1, Math.min(MAX_ITEM_STACK, msg.amount | 0));
      if (!itemId || itemId === 'fist' || itemId === 'wrench' || !CATALOG.ITEMS_META[itemId]) return;
      const have = profChest.inventory[itemId] || 0;
      if (have <= 0) {
        sendProfileSync(client, accChest);
        return;
      }
      let toMove = Math.min(have, req);
      let moved = 0;
      for (const slot of list) {
        if (toMove <= 0) break;
        if (slot.id === itemId && slot.count < MAX_ITEM_STACK) {
          const add = Math.min(toMove, MAX_ITEM_STACK - slot.count);
          slot.count += add;
          toMove -= add;
          moved += add;
        }
      }
      while (toMove > 0 && list.length < CHEST_MAX_SLOTS) {
        const add = Math.min(toMove, MAX_ITEM_STACK);
        list.push({ id: itemId, count: add });
        toMove -= add;
        moved += add;
      }
      if (moved <= 0) {
        sendTo(client, { type: 'shop_error', message: '📦 Sandık dolu! (40/40 slot sınırına ulaşıldı)' });
        return;
      }
      addProfileInv(accChest, itemId, -moved);
      sendProfileSync(client, accChest);
    } else {
      const slotIndex = msg.slotIndex | 0;
      const req = Math.max(1, Math.min(MAX_ITEM_STACK, msg.amount | 0));
      if (slotIndex < 0 || slotIndex >= list.length) return;
      const entry = list[slotIndex];
      if (!entry || !entry.id || entry.count <= 0 || !CATALOG.ITEMS_META[entry.id]) return;
      const curHave = profChest.inventory[entry.id] || 0;
      const freeSpace = Math.max(0, MAX_ITEM_STACK - curHave);
      if (freeSpace <= 0) {
        sendTo(client, { type: 'shop_error', message: `🎒 Çantanda bu eşya zaten dolu (${MAX_ITEM_STACK}/${MAX_ITEM_STACK})!` });
        return;
      }
      const take = Math.min(entry.count, req, freeSpace);
      addProfileInv(accChest, entry.id, take);
      entry.count -= take;
      if (entry.count <= 0) list.splice(slotIndex, 1);
      sendProfileSync(client, accChest);
    }

    if (list.length === 0) delete w.chests[cKey];
    w._modified = true;
    markWorldDirty(client.worldName);
    broadcastToWorld(client.worldName, {
      type: 'chest_updated',
      worldName: client.worldName,
      tx, ty,
      items: w.chests[cKey] || []
    });
    return;
  }

  if (msg.type === 'lock_admin_toggle') {
    if (!client.authed || !client.worldName) return;
    const w = getOrCreateWorld(client.worldName);
    const tx = msg.tx | 0;
    const ty = msg.ty | 0;
    if (tx < 0 || tx >= WORLD_W || ty < 0 || ty >= WORLD_H) return;
    const targetUid = String(msg.targetUid || '').slice(0, 48);
    const targetName = String(msg.targetName || '').slice(0, 18);
    const action = msg.action === 'remove' ? 'remove' : 'add';
    if (!targetUid && !targetName) return;
    const verifiedAcc = targetUid ? findAccountByUid(targetUid) : findAccountByUsername(targetName);
    const resolvedUid = verifiedAcc ? verifiedAcc.uid : targetUid;
    const resolvedName = verifiedAcc ? verifiedAcc.username : (targetName || 'Oyuncu');

    const fgTile = (w.fg[ty] && w.fg[ty][tx]) || 0;
    const isWorldLockTile = (fgTile === 43 || fgTile === 44 || fgTile === 45 || fgTile === 46);
    if (isWorldLockTile) {
      const isOwner = w.lockOwnerId ? (w.lockOwnerId === client.uid) : (w.lockOwner === client.name);
      if (!isOwner) return;
      if (!Array.isArray(w.lockAdmins)) w.lockAdmins = [];
      const idx = w.lockAdmins.findIndex((a) => a && ((resolvedUid && a.uid === resolvedUid) || (resolvedName && a.name === resolvedName)));
      if (action === 'remove') {
        if (idx >= 0) w.lockAdmins.splice(idx, 1);
      } else if (idx < 0 && resolvedUid !== client.uid && verifiedAcc && w.lockAdmins.length < 20) {
        w.lockAdmins.push({ uid: resolvedUid, name: resolvedName });
      }
      w._modified = true;
      markWorldDirty(client.worldName);
      broadcastToWorld(client.worldName, {
        type: 'lock_admins_updated',
        worldName: client.worldName,
        scope: 'world',
        tx, ty,
        admins: w.lockAdmins
      });
      return;
    }

    if (Array.isArray(w.locks)) {
      const lk = w.locks.find((l) => l && l.x === tx && l.y === ty);
      if (!lk) return;
      const isOwner = lk.ownerId ? (lk.ownerId === client.uid) : (lk.owner === client.name);
      if (!isOwner) return;
      if (!Array.isArray(lk.admins)) lk.admins = [];
      const idx = lk.admins.findIndex((a) => a && ((resolvedUid && a.uid === resolvedUid) || (resolvedName && a.name === resolvedName)));
      if (action === 'remove') {
        if (idx >= 0) lk.admins.splice(idx, 1);
      } else if (idx < 0 && resolvedUid !== client.uid && verifiedAcc && lk.admins.length < 20) {
        lk.admins.push({ uid: resolvedUid, name: resolvedName });
      }
      w._modified = true;
      markWorldDirty(client.worldName);
      broadcastToWorld(client.worldName, {
        type: 'lock_admins_updated',
        worldName: client.worldName,
        scope: 'area',
        tx, ty,
        admins: lk.admins
      });
    }
    return;
  }

  if (msg.type === 'lock_wrap_area') {
    if (!client.authed || !client.worldName) return;
    const w = getOrCreateWorld(client.worldName);
    const tx = msg.tx | 0;
    const ty = msg.ty | 0;
    if (tx < 0 || tx >= WORLD_W || ty < 0 || ty >= WORLD_H) return;
    if (!Array.isArray(w.locks)) return;
    const lk = w.locks.find((l) => l && l.x === tx && l.y === ty);
    if (!lk) return;
    const isOwner = lk.ownerId ? (lk.ownerId === client.uid) : (lk.owner === client.name);
    if (!isOwner) return;
    const maxTiles = getLockMaxTiles(w, lk);
    const mode = msg.mode === 'reset' ? 'reset' : 'wrap';
    const includeAir = Boolean(msg.includeAir);

    if (mode === 'reset') {
      const r = Number(lk.radius || 0);
      let conflict = false;
      for (const other of w.locks) {
        if (!other || other === lk) continue;
        const isMine = other.ownerId ? (other.ownerId === client.uid) : (other.owner && other.owner === client.name);
        if (isMine) continue;
        if (Array.isArray(other.tiles) && other.tiles.length > 0) {
          for (const pair of other.tiles) {
            if (Array.isArray(pair) && Math.abs((pair[0] | 0) - lk.x) <= r && Math.abs((pair[1] | 0) - lk.y) <= r) {
              conflict = true;
              break;
            }
          }
        } else {
          const rSum = r + Number(other.radius || 0);
          if (Math.abs(lk.x - other.x) <= rSum && Math.abs(lk.y - other.y) <= rSum) {
            conflict = true;
          }
        }
        if (conflict) break;
      }
      if (conflict) {
        sendTo(client, {
          type: 'lock_wrap_result',
          worldName: client.worldName,
          tx, ty,
          ok: false,
          error: 'Kare alan başka bir oyuncunun kilidiyle çakıştığı için sıfırlanamadı.'
        });
        return;
      }
      delete lk.tiles;
      delete lk.wrapMode;
      w._modified = true;
      markWorldDirty(client.worldName);
      broadcastToWorld(client.worldName, {
        type: 'world_locks_updated',
        worldName: client.worldName,
        lockOwner: w.lockOwner,
        lockOwnerId: w.lockOwnerId,
        lockType: w.lockType,
        lockAdmins: w.lockAdmins || [],
        locks: w.locks
      });
      sendTo(client, {
        type: 'lock_wrap_result',
        worldName: client.worldName,
        tx, ty,
        ok: true,
        mode: 'reset',
        count: 0,
        maxTiles
      });
      return;
    }

    const wrappedTiles = computeLockWrapTiles(w, lk, includeAir);
    lk.tiles = wrappedTiles;
    lk.maxTiles = maxTiles;
    lk.wrapMode = includeAir ? 'air' : 'blocks';
    w._modified = true;
    markWorldDirty(client.worldName);
    broadcastToWorld(client.worldName, {
      type: 'world_locks_updated',
      worldName: client.worldName,
      lockOwner: w.lockOwner,
      lockOwnerId: w.lockOwnerId,
      lockType: w.lockType,
      lockAdmins: w.lockAdmins || [],
      locks: w.locks
    });
    sendTo(client, {
      type: 'lock_wrap_result',
      worldName: client.worldName,
      tx, ty,
      ok: true,
      mode: 'wrap',
      includeAir,
      count: wrappedTiles.length,
      maxTiles
    });
    return;
  }

  if (msg.type === 'drop_spawn') {
    if (!client.authed || !client.worldName) return;
    const accDrop = findAccountByUid(client.uid);
    if (!accDrop) return;
    if (!hasTradeRights(accDrop)) {
      sendTo(client, { type: 'shop_error', message: tradeDeniedMessage(accDrop, 'Eşya atabilmek') });
      sendProfileSync(client, accDrop);
      return;
    }
    const profDrop = ensureProfile(accDrop);
    const itemId = String(msg.itemId || '').slice(0, 40);
    const amount = Math.max(1, Math.min(MAX_ITEM_STACK, msg.amount | 0));
    if (!itemId || itemId === 'fist' || itemId === 'wrench' || !CATALOG.ITEMS_META[itemId]) return;
    if ((profDrop.inventory[itemId] || 0) < amount) {
      sendProfileSync(client, accDrop);
      return;
    }
    if (!worldDrops.has(client.worldName)) worldDrops.set(client.worldName, new Map());
    const existingWorldDrops = worldDrops.get(client.worldName);
    if (existingWorldDrops.size >= 200) {
      sendTo(client, { type: 'shop_error', message: 'Bu dünyada yerde çok fazla eşya var!' });
      sendProfileSync(client, accDrop);
      return;
    }
    addProfileInv(accDrop, itemId, -amount);
    sendProfileSync(client, accDrop);
    const w = getOrCreateWorld(client.worldName);
    const rawX = Number.isFinite(msg.x) ? msg.x : (client.x + 12);
    const rawY = Number.isFinite(msg.y) ? msg.y : (client.y + 16);
    const maxDropOffset = 96;
    const clampedX = Math.max(client.x + 12 - maxDropOffset, Math.min(client.x + 12 + maxDropOffset, rawX));
    const clampedY = Math.max(client.y + 16 - maxDropOffset, Math.min(client.y + 16 + maxDropOffset, rawY));
    let dropX = Math.max(6, Math.min(WORLD_W * 32 - 6, clampedX));
    let dropY = Math.max(6, Math.min(WORLD_H * 32 - 6, clampedY));
    const checkTx = Math.max(0, Math.min(WORLD_W - 1, Math.floor(dropX / 32)));
    const checkTy = Math.max(0, Math.min(WORLD_H - 1, Math.floor(dropY / 32)));
    const targetFg = (w.fg[checkTy] && w.fg[checkTy][checkTx]) || 0;
    if (targetFg !== 0 && targetFg !== T.DOOR && targetFg !== T.SIGN && targetFg !== 48) {
      dropX = Math.max(6, Math.min(WORLD_W * 32 - 6, (Number.isFinite(client.x) ? client.x : 0) + 12));
      dropY = Math.max(6, Math.min(WORLD_H * 32 - 6, (Number.isFinite(client.y) ? client.y : 0) + 16));
    }
    // Estimate landing tile for BG_SAFE protection checks
    const landTx = Math.max(0, Math.min(WORLD_W - 1, Math.floor(dropX / 32)));
    let landTy = Math.max(0, Math.min(WORLD_H - 1, Math.floor(dropY / 32)));
    while (landTy + 1 < WORLD_H && w.fg[landTy + 1] && w.fg[landTy + 1][landTx] === 0) {
      landTy++;
    }
    const dropId = 'd' + (nextDropId++);
    const drop = {
      netDropId: dropId,
      x: dropX,
      y: dropY,
      landTx,
      landTy,
      vx: Number.isFinite(msg.vx) ? Math.max(-400, Math.min(400, msg.vx)) : 0,
      vy: Number.isFinite(msg.vy) ? Math.max(-400, Math.min(400, msg.vy)) : -90,
      kind: 'item',
      itemId,
      amount,
      noVacuum: true,
      createdAt: Date.now()
    };
    existingWorldDrops.set(dropId, drop);
    markWorldDirty(client.worldName);
    broadcastToWorld(client.worldName, { type: 'drop_spawned', drop });
    return;
  }

  if (msg.type === 'drop_pickup' && msg.netDropId) {
    if (!client.authed || !client.worldName) return;
    const map = worldDrops.get(client.worldName);
    if (!map) return;
    const dropId = String(msg.netDropId);
    const drop = map.get(dropId);
    if (!drop) return;

    // Prevent remote drop stealing across the map (check against drop spawn & landed position)
    const landPxX = ((typeof drop.landTx === 'number' ? drop.landTx : Math.floor((drop.x || 0) / 32)) + 0.5) * 32;
    const landPxY = ((typeof drop.landTy === 'number' ? drop.landTy : Math.floor((drop.y || 0) / 32)) + 0.5) * 32;
    const distSpawn = Math.hypot((client.x + 12) - (drop.x || 0), (client.y + 16) - (drop.y || 0));
    const distLand = Math.hypot((client.x + 12) - landPxX, (client.y + 16) - landPxY);
    if (Math.min(distSpawn, distLand) > 192) return;

    // Check Korumali Seffaf Arka Plan (BG_SAFE = 105): check both spawn & dynamic landing tile
    const w = getOrCreateWorld(client.worldName);
    const stx = Math.max(0, Math.min(WORLD_W - 1, Math.floor((drop.x || 0) / 32)));
    const sty = Math.max(0, Math.min(WORLD_H - 1, Math.floor((drop.y || 0) / 32)));
    let curLandTy = sty;
    while (curLandTy + 1 < WORLD_H && w.fg[curLandTy + 1] && w.fg[curLandTy + 1][stx] === 0) {
      curLandTy++;
    }
    const isSafeBg = Boolean(
      w.bg && (
        (w.bg[sty] && w.bg[sty][stx] === 105) ||
        (w.bg[curLandTy] && w.bg[curLandTy][stx] === 105)
      )
    );
    if (isSafeBg && (w.lockOwnerId || w.lockOwner)) {
      const isWorldOwner = w.lockOwnerId ? (w.lockOwnerId === client.uid) : (w.lockOwner === client.name);
      if (!isWorldOwner) return;
    }

    const accPick = findAccountByUid(client.uid);
    if (!accPick) return;
    const profPick = ensureProfile(accPick);

    if (drop.kind === 'gem') {
      // Günlük azalan getiri: drop ham miktarı taşır, alan hesabın o günkü sayacına göre ödenir.
      const rawGem = Math.max(1, drop.amount | 0);
      const today = dayKey(now());
      const earnedToday = (profPick.dailyGems && profPick.dailyGems.day === today) ? (profPick.dailyGems.earned || 0) : 0;
      const { paid, earnedAfter } = applyDailyCap(earnedToday, rawGem);
      profPick.dailyGems = { day: today, earned: earnedAfter };
      if (paid > 0) changeGems(accPick, paid, drop.src || 'pickup', client.worldName);
      scheduleAccountsSave(accPick);
      map.delete(dropId);
      markWorldDirty(client.worldName);
      sendTo(client, { type: 'drop_grant', netDropId: dropId, kind: 'gem', itemId: null, amount: paid, capped: paid < rawGem, x: drop.x, y: drop.y, profile: profPick });
      broadcastToWorld(client.worldName, { type: 'drop_removed', netDropId: dropId }, client.id);
      return;
    }

    const curAmt = profPick.inventory[drop.itemId] || 0;
    const availSpace = Math.max(0, MAX_ITEM_STACK - curAmt);
    const take = Math.min(drop.amount, availSpace);
    if (take <= 0) return;

    addProfileInv(accPick, drop.itemId, take);
    markWorldDirty(client.worldName);
    if (take < drop.amount) {
      drop.amount -= take;
      sendTo(client, { type: 'drop_grant', netDropId: dropId, kind: 'item', itemId: drop.itemId, amount: take, partial: true, x: drop.x, y: drop.y, profile: profPick });
      broadcastToWorld(client.worldName, { type: 'drop_updated', netDropId: dropId, amount: drop.amount });
    } else {
      map.delete(dropId);
      sendTo(client, { type: 'drop_grant', netDropId: dropId, kind: 'item', itemId: drop.itemId, amount: take, x: drop.x, y: drop.y, profile: profPick });
      broadcastToWorld(client.worldName, { type: 'drop_removed', netDropId: dropId }, client.id);
    }
    return;
  }

  if (msg.type === 'admin_giveall') {
    if (!client.authed || !client.uid) return;
    const accAdm = findAccountByUid(client.uid);
    if (!accAdm || !isAdminAccount(accAdm)) {
      sendTo(client, { type: 'shop_error', message: 'Bu komut için yetkin yok!' });
      return;
    }
    const profAdm = ensureProfile(accAdm);
    if ((profAdm.gems || 0) < 999999) changeGems(accAdm, 999999 - (profAdm.gems || 0), 'admin');
    for (const itemId of Object.keys(CATALOG.ITEMS_META)) {
      if (itemId === 'fist' || itemId === 'wrench') continue;
      const missing = MAX_ITEM_STACK - (profAdm.inventory[itemId] || 0);
      if (missing > 0) addProfileInv(accAdm, itemId, missing, 'admin');
    }
    profAdm.ownedClothes = Object.keys(CATALOG.CLOTHING_META);
    saveAccountsNow(accAdm);
    sendTo(client, {
      type: 'convert_ok',
      message: '👑 Tasarımcı paketi yüklendi! Tüm eşyalar (300x), tüm kıyafetler ve 999.999 💎 hesabına eklendi.',
      profile: profAdm
    });
    return;
  }

  if (msg.type === 'chat') {
    if (!client.authed || !client.worldName) return;
    const nowChat = Date.now();
    if (nowChat - (client._lastChatAt || 0) < 450) return;
    client._lastChatAt = nowChat;
    const text = String(msg.text || '').trim().slice(0, 100);
    if (!text) return;
    const chatMsg = { type: 'chat', playerId: client.id, name: client.name, text };
    const chatFrame = encodeWsFrame(JSON.stringify(chatMsg));
    for (const c of clients.values()) {
      if (c.worldName !== client.worldName || c.closed || c.socket.destroyed) continue;
      if (c.id !== client.id && clientIgnores(c, client.name)) continue;
      try { c.socket.write(chatFrame); } catch (_) {}
    }
  }

  if (msg.type === 'whisper') {
    if (!client.authed) return;
    const nowW = Date.now();
    if (nowW - (client._lastWhisperAt || 0) < 800) return;
    client._lastWhisperAt = nowW;
    const text = String(msg.text || '').trim().slice(0, 100);
    const target = String(msg.to || '').trim().toLowerCase();
    if (!text || !target) return;
    let dest = null;
    for (const c of clients.values()) {
      if (c.authed && !c.closed && c.name && c.name.toLowerCase() === target) { dest = c; break; }
    }
    if (!dest) { sendTo(client, { type: 'whisper_fail', message: 'Oyuncu çevrimiçi değil.' }); return; }
    if (dest.id === client.id) { sendTo(client, { type: 'whisper_fail', message: 'Kendine mesaj atamazsın.' }); return; }
    if (!clientIgnores(dest, client.name)) sendTo(dest, { type: 'whisper', from: client.name, text });
    sendTo(client, { type: 'whisper_sent', to: dest.name, text });
    return;
  }

  if (msg.type === 'ignore') {
    if (!client.authed || !client.uid) return;
    const accI = findAccountByUid(client.uid);
    if (!accI) return;
    const profI = ensureProfile(accI);
    if (!Array.isArray(profI.ignored)) profI.ignored = [];
    const action = String(msg.action || 'list');
    const iname = String(msg.name || '').trim().slice(0, 24);
    if (action === 'add') {
      if (!iname || iname.toLowerCase() === String(client.name).toLowerCase()) { sendTo(client, { type: 'ignore_result', ok: false, message: 'Geçersiz oyuncu adı.' }); return; }
      if (profI.ignored.length >= 50) { sendTo(client, { type: 'ignore_result', ok: false, message: 'Engel listesi dolu (50).' }); return; }
      if (!profI.ignored.some((x) => x.toLowerCase() === iname.toLowerCase())) { profI.ignored.push(iname); scheduleAccountsSave(accI); }
      sendTo(client, { type: 'ignore_result', ok: true, message: `${iname} susturuldu.` });
      return;
    }
    if (action === 'remove') {
      const before = profI.ignored.length;
      profI.ignored = profI.ignored.filter((x) => x.toLowerCase() !== iname.toLowerCase());
      if (profI.ignored.length !== before) scheduleAccountsSave(accI);
      sendTo(client, { type: 'ignore_result', ok: profI.ignored.length !== before, message: profI.ignored.length !== before ? 'Susturma kaldırıldı.' : 'Listede yok.' });
      return;
    }
    sendTo(client, { type: 'ignore_list', names: profI.ignored.slice() });
    return;
  }

  if (msg.type === 'friend') {
    if (!client.authed || !client.uid) return;
    const acc = findAccountByUid(client.uid);
    if (!acc) return;
    const prof = ensureProfile(acc);
    const action = String(msg.action || '');
    const fname = String(msg.name || '').trim();
    const isOnline = (n) => {
      for (const c of clients.values()) if (c.authed && !c.closed && c.name && c.name.toLowerCase() === n.toLowerCase()) return true;
      return false;
    };
    if (action === 'add') {
      if (!fname || fname.toLowerCase() === String(client.name).toLowerCase()) {
        sendTo(client, { type: 'friend_result', ok: false, message: 'Geçersiz oyuncu adı.' }); return;
      }
      if (prof.friends.length >= 50) { sendTo(client, { type: 'friend_result', ok: false, message: 'Arkadaş listesi dolu (50).' }); return; }
      if (prof.friends.some((n) => n.toLowerCase() === fname.toLowerCase())) {
        sendTo(client, { type: 'friend_result', ok: false, message: 'Zaten arkadaşsınız.' }); return;
      }
      let realName = null;
      for (const c of clients.values()) if (c.authed && c.name && c.name.toLowerCase() === fname.toLowerCase()) realName = c.name;
      if (!realName) { sendTo(client, { type: 'friend_result', ok: false, message: 'Oyuncu çevrimdışı; eklemek için çevrimiçi olmalı.' }); return; }
      prof.friends.push(realName);
      scheduleAccountsSave(acc);
      sendTo(client, { type: 'friend_result', ok: true, message: `${realName} arkadaş eklendi.` });
      return;
    }
    if (action === 'remove') {
      const before = prof.friends.length;
      prof.friends = prof.friends.filter((n) => n.toLowerCase() !== fname.toLowerCase());
      if (prof.friends.length !== before) scheduleAccountsSave(acc);
      sendTo(client, { type: 'friend_result', ok: prof.friends.length !== before, message: prof.friends.length !== before ? 'Arkadaş silindi.' : 'Listede yok.' });
      return;
    }
    sendTo(client, { type: 'friend_list', friends: prof.friends.map((n) => ({ name: n, online: isOnline(n) })) });
    return;
  }

  if (msg.type === 'achievements') {
    if (!client.authed || !client.uid) return;
    const accA = findAccountByUid(client.uid);
    if (!accA) return;
    sendTo(client, { type: 'achievements', list: achLib.achievementView(ensureProfile(accA)) });
    return;
  }

  if (msg.type === 'top') {
    if (!client.authed) return;
    const nowT = Date.now();
    if (nowT - (client._lastTopAt || 0) < 2000) return;
    client._lastTopAt = nowT;
    const cat = ['break', 'harvest', 'plant'].includes(msg.category) ? msg.category : 'level';
    const rows = [];
    for (const a of Object.values(accounts)) {
      const pf = a && a.profile;
      if (!pf) continue;
      const v = cat === 'level' ? pf.xp : (pf.stats && pf.stats[cat]);
      if (Number.isFinite(v) && v > 0) rows.push({ name: a.username, value: v, level: xpLib.levelFor(pf.xp || 0), title: xpLib.titleFor(xpLib.levelFor(pf.xp || 0)) });
    }
    rows.sort((x, y) => y.value - x.value);
    sendTo(client, { type: 'top', category: cat, rows: rows.slice(0, 10) });
    return;
  }

  if (msg.type === 'daily') {
    if (!client.authed || !client.uid) return;
    const accD = findAccountByUid(client.uid);
    if (!accD) return;
    const profD = ensureProfile(accD);
    const r = streakLib.claimDaily(profD, now());
    if (r.ok) {
      scheduleAccountsSave(accD);
      sendTo(client, { type: 'xp', xp: profD.xp, level: r.level, gained: r.xp, leveledUp: r.leveledUp, bonus: false });
    }
    sendTo(client, { type: 'daily', ...r });
    return;
  }

  if (msg.type === 'stats') {
    if (!client.authed || !client.uid) return;
    const accS = findAccountByUid(client.uid);
    if (!accS) return;
    const pf = ensureProfile(accS);
    sendTo(client, { type: 'stats', stats: { xp: pf.xp || 0, level: xpLib.levelFor(pf.xp || 0), title: xpLib.titleFor(xpLib.levelFor(pf.xp || 0)), break: (pf.stats && pf.stats.break) || 0, harvest: (pf.stats && pf.stats.harvest) || 0, plant: (pf.stats && pf.stats.plant) || 0, quests: pf.questsCompleted || 0, friends: pf.friends.length, streak: pf.dailyStreak || 0, bestStreak: pf.bestStreak || 0 } });
    return;
  }

  if (msg.type === 'quests') {
    if (!client.authed || !client.uid) return;
    const accQ = findAccountByUid(client.uid);
    if (!accQ) return;
    sendTo(client, { type: 'quests', quests: questLib.questView(ensureProfile(accQ), now()), completed: ensureProfile(accQ).questsCompleted || 0 });
    return;
  }

  if (msg.type === 'worlds') {
    if (!client.authed) return;
    const nowV = Date.now();
    if (nowV - (client._lastWorldsAt || 0) < 2000) return;
    client._lastWorldsAt = nowV;
    const counts = new Map();
    for (const c of clients.values()) {
      if (c.authed && !c.closed && c.worldName) counts.set(c.worldName, (counts.get(c.worldName) || 0) + 1);
    }
    const rows = [...counts].map(([name, players]) => ({ name, players })).sort((x, y) => y.players - x.players).slice(0, 10);
    sendTo(client, { type: 'worlds', rows });
    return;
  }

  if (msg.type === 'who') {
    if (!client.authed) return;
    const inWorld = [];
    let online = 0;
    for (const c of clients.values()) {
      if (!c.authed || c.closed) continue;
      online++;
      if (client.worldName && c.worldName === client.worldName) inWorld.push(c.name);
    }
    sendTo(client, { type: 'who', online, world: client.worldName || null, players: inWorld.slice(0, 50) });
  }
}



const LEDGER_RETENTION_MS = 60 * 86400000; // admin paneli en fazla 60 gün gösterir
const RESTORE_RETRY_MS = Number(process.env.GROWVERSE_RESTORE_RETRY_MS) || 2000;
async function withRetry(fn, label, attempts = 3) {
  let lastErr = null;
  for (let i = 1; i <= attempts; i++) {
    try { return await fn(); } catch (err) {
      lastErr = err;
      console.error(`${label} başarısız (${i}/${attempts}):`, err.message);
      if (i < attempts) await new Promise((r) => setTimeout(r, RESTORE_RETRY_MS));
    }
  }
  throw lastErr;
}

async function startServer() {
  if (UPSTASH_URL && UPSTASH_TOKEN) {
    backup = makeBackup({ url: UPSTASH_URL, token: UPSTASH_TOKEN, dbPath: DB_PATH });
    // Okunamayan yedekle boş açılmak, 30 sn sonra yedeği boş veritabanıyla ezerdi: denenir, olmazsa çıkılır.
    const restored = await withRetry(() => backup.restoreIfMissing(), 'Yedekten geri yükleme');
    const hasLocalJson = [ACCOUNTS_FILE, ACCOUNTS_BACKUP_FILE, WORLDS_FILE].some((f) => fs.existsSync(f));
    if (restored === 'absent' && !hasLocalJson) {
      const legacy = await withRetry(() => backup.fetchLegacy(), 'Eski bulut kayıtlarını okuma');
      if (legacy.accounts) fs.writeFileSync(ACCOUNTS_FILE, legacy.accounts, 'utf8');
      if (legacy.worlds) fs.writeFileSync(WORLDS_FILE, legacy.worlds, 'utf8');
      if (legacy.accounts || legacy.worlds) console.log('☁️ Eski bulut kayıtları taşınmak üzere indirildi.');
    }
  }
  store = openStore(DB_PATH);
  if (!migrateJsonIfNeeded()) loadFromStore();
  getOrCreateWorld('START');
  runEconomyResetIfNeeded();
  setInterval(flushSnapshot, CATALOG.ECONOMY.SNAPSHOT_MS);
  const pruneOld = () => {
    try {
      const n = store.pruneOld(now() - LEDGER_RETENTION_MS, dayKey(now()) - 1);
      if (n > 0) { backupDirty = true; console.log('🧹 Eski ledger/IP kayıtları temizlendi:', n); }
    } catch (err) { console.error('Temizlik hatası:', err.message); }
  };
  pruneOld();
  setInterval(pruneOld, 6 * 3600 * 1000);
  if (backup) setInterval(pushBackup, CATALOG.ECONOMY.BACKUP_MS);
  server.listen(PORT, () => {
    if (process.env.GROWVERSE_TEST_FAIL_FLUSH_ONCE === '1') failFlushOnce = true;
    console.log(`🌍 GrowVerse Online sunucusu çalışıyor: http://localhost:${PORT} (Hesap: ${Object.keys(accounts).length})`);
  });
}

startServer().catch((err) => {
  console.error('Sunucu başlatılamadı:', err && err.stack ? err.stack : err);
  process.exit(1);
});
