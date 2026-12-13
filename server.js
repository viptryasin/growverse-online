'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const WORLDS_FILE = path.join(DATA_DIR, 'worlds.json');
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');
const ACCOUNTS_BACKUP_FILE = path.join(DATA_DIR, 'accounts.backup.json');

const GITHUB_TOKEN = (process.env.GITHUB_TOKEN || '').trim();
const GIST_ID = (process.env.GIST_ID || '').trim();
const UPSTASH_URL = (process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/$/, '');
const UPSTASH_TOKEN = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();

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
let dirty = false;

function hashPassword(pw, salt) {
  return crypto.createHash('sha256').update(String(salt) + ':' + String(pw)).digest('hex');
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

let remoteSyncTimer = null;
let remoteSyncInFlight = false;
let remoteSyncQueued = false;

async function pushRemoteKey(filename, contentStr) {
  if (UPSTASH_URL && UPSTASH_TOKEN) {
    const key = filename === 'accounts.json' ? 'growverse_accounts' : 'growverse_worlds';
    const res = await fetch(`${UPSTASH_URL}/set/${key}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${UPSTASH_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: contentStr
    });
    if (!res.ok) throw new Error('Upstash HTTP ' + res.status);
  }
  if (GITHUB_TOKEN && GIST_ID) {
    const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'GrowVerse-Online',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ files: { [filename]: { content: contentStr } } })
    });
    if (!res.ok) throw new Error('Gist HTTP ' + res.status);
  }
}

async function syncAllRemoteNow() {
  if ((!GITHUB_TOKEN || !GIST_ID) && (!UPSTASH_URL || !UPSTASH_TOKEN)) return;
  if (remoteSyncInFlight) { remoteSyncQueued = true; return; }
  remoteSyncInFlight = true;
  try {
    const accStr = JSON.stringify(accounts, null, 2);
    const wStr = JSON.stringify(worlds);
    if (GITHUB_TOKEN && GIST_ID) {
      const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${GITHUB_TOKEN}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'GrowVerse-Online',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          files: {
            'accounts.json': { content: accStr },
            'worlds.json': { content: wStr }
          }
        })
      });
      if (!res.ok) throw new Error('Gist HTTP ' + res.status);
    }
    if (UPSTASH_URL && UPSTASH_TOKEN) {
      await pushRemoteKey('accounts.json', accStr);
      await pushRemoteKey('worlds.json', wStr);
    }
  } catch (err) {
    console.error('Uzak bulut senkronizasyon hatası:', err.message);
  } finally {
    remoteSyncInFlight = false;
    if (remoteSyncQueued) {
      remoteSyncQueued = false;
      syncAllRemoteNow();
    }
  }
}

function scheduleRemoteSync(immediate) {
  if ((!GITHUB_TOKEN || !GIST_ID) && (!UPSTASH_URL || !UPSTASH_TOKEN)) return;
  if (immediate) {
    clearTimeout(remoteSyncTimer);
    syncAllRemoteNow();
    return;
  }
  clearTimeout(remoteSyncTimer);
  remoteSyncTimer = setTimeout(() => { syncAllRemoteNow(); }, 2000);
}

function saveAccountsNow() {
  try {
    const payload = JSON.stringify(accounts, null, 2);
    const tmpFile = ACCOUNTS_FILE + '.tmp';
    fs.writeFileSync(tmpFile, payload, 'utf8');
    fs.renameSync(tmpFile, ACCOUNTS_FILE);
    fs.writeFileSync(ACCOUNTS_BACKUP_FILE, payload, 'utf8');
    scheduleRemoteSync(true);
  } catch (err) {
    console.error('Hesap kaydetme hatası:', err.message);
  }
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

function findAccountByUid(uid) {
  if (!uid) return null;
  return Object.values(accounts).find((a) => a && a.uid === uid) || null;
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
    dirty = true;
  }
  return worlds[clean];
}

function loadWorlds() {
  try {
    if (fs.existsSync(WORLDS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(WORLDS_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        for (const [k, w] of Object.entries(parsed)) {
          if (w && Array.isArray(w.fg) && w.fg.length === WORLD_H && Array.isArray(w.fg[0]) && w.fg[0].length === WORLD_W && Array.isArray(w.locks)) {
            worlds[k] = w;
          }
        }
      }
    }
  } catch (err) {
    console.error('Dünya dosyası okunamadı, sıfırdan oluşturuluyor:', err.message);
  }
  getOrCreateWorld('START');
}

function saveWorldsNow() {
  if (!dirty) return;
  dirty = false;
  try {
    const payload = JSON.stringify(worlds);
    const tmpW = WORLDS_FILE + '.tmp';
    fs.writeFileSync(tmpW, payload, 'utf8');
    fs.renameSync(tmpW, WORLDS_FILE);
    scheduleRemoteSync(false);
  } catch (err) {
    console.error('Dünya kaydetme hatası:', err.message);
  }
}

async function loadRemoteStore() {
  if (UPSTASH_URL && UPSTASH_TOKEN) {
    try {
      const rAcc = await fetch(`${UPSTASH_URL}/get/growverse_accounts`, {
        headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` }
      });
      if (rAcc.ok) {
        const j = await rAcc.json();
        if (j && j.result) {
          const parsed = typeof j.result === 'string' ? JSON.parse(j.result) : j.result;
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            accounts = parsed;
            fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(accounts, null, 2), 'utf8');
          }
        }
      }
      const rW = await fetch(`${UPSTASH_URL}/get/growverse_worlds`, {
        headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` }
      });
      if (rW.ok) {
        const j = await rW.json();
        if (j && j.result) {
          const parsed = typeof j.result === 'string' ? JSON.parse(j.result) : j.result;
          if (parsed && typeof parsed === 'object') {
            for (const [k, w] of Object.entries(parsed)) {
              if (w && Array.isArray(w.fg) && w.fg.length === WORLD_H && Array.isArray(w.fg[0]) && w.fg[0].length === WORLD_W && Array.isArray(w.locks)) {
                worlds[k] = w;
              }
            }
          }
        }
      }
      console.log('☁️ Upstash Redis bulut kayıtları yüklendi. Hesap:', Object.keys(accounts).length);
    } catch (err) {
      console.error('Upstash yükleme hatası:', err.message);
    }
  }
  if (GITHUB_TOKEN && GIST_ID) {
    try {
      const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
        headers: {
          Authorization: `Bearer ${GITHUB_TOKEN}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'GrowVerse-Online'
        }
      });
      if (res.ok) {
        const gist = await res.json();
        const files = (gist && gist.files) || {};
        if (files['accounts.json'] && files['accounts.json'].content) {
          const parsed = JSON.parse(files['accounts.json'].content);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            accounts = parsed;
            fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(accounts, null, 2), 'utf8');
          }
        }
        if (files['worlds.json'] && files['worlds.json'].content) {
          const parsed = JSON.parse(files['worlds.json'].content);
          if (parsed && typeof parsed === 'object') {
            for (const [k, w] of Object.entries(parsed)) {
              if (w && Array.isArray(w.fg) && w.fg.length === WORLD_H && Array.isArray(w.fg[0]) && w.fg[0].length === WORLD_W && Array.isArray(w.locks)) {
                worlds[k] = w;
              }
            }
          }
        }
        console.log('☁️ GitHub Gist bulut kayıtları yüklendi. Hesap:', Object.keys(accounts).length);
      } else {
        console.error('Gist yükleme HTTP hatası:', res.status);
      }
    } catch (err) {
      console.error('Gist yükleme hatası:', err.message);
    }
  }
}

setInterval(saveWorldsNow, 5000);
process.on('SIGINT', async () => { saveWorldsNow(); await syncAllRemoteNow(); process.exit(0); });
process.on('SIGTERM', async () => { saveWorldsNow(); await syncAllRemoteNow(); process.exit(0); });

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

function decodeWsFrames(buffer, onMessage, onPing, onClose, onPong) {
  let offset = 0;
  while (offset + 2 <= buffer.length) {
    const b0 = buffer[offset];
    const b1 = buffer[offset + 1];
    const opcode = b0 & 0x0f;
    const masked = (b1 & 0x80) !== 0;
    let payloadLen = b1 & 0x7f;
    let cursor = offset + 2;

    if (payloadLen === 126) {
      if (cursor + 2 > buffer.length) break;
      payloadLen = buffer.readUInt16BE(cursor);
      cursor += 2;
    } else if (payloadLen === 127) {
      if (cursor + 8 > buffer.length) break;
      payloadLen = Number(buffer.readBigUInt64BE(cursor));
      cursor += 8;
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
      onMessage(payload.toString('utf8'));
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
  '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, players: clients.size, worlds: Object.keys(worlds).length }));
    return;
  }

  let filePath = path.join(PUBLIC_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(PUBLIC_DIR, 'index.html');
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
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
  return Object.keys(worlds).map((wName) => ({
    name: wName,
    players: counts[wName] || 0
  }));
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

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) { socket.destroy(); return; }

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

  const id = 'p' + (nextPlayerId++);
  const client = {
    id,
    socket,
    closed: false,
    lastActivityAt: Date.now(),
    hiddenSince: null,
    afkWarned: false,
    activeTradeId: null,
    worldName: 'START',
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

  client.lastSeen = Date.now();
  const cleanup = () => {
    if (client.closed) return;
    client.closed = true;
    cancelActiveTradeFor(client, 'Oyuncu bağlantısı kapandığı için açık takas güvenle iptal edildi.');
    clients.delete(id);
    if (client.worldName) {
      broadcastToWorld(client.worldName, { type: 'player_left', playerId: id }, id);
    }
  };
  client.cleanup = cleanup;

  socket.on('data', (chunk) => {
    client.lastSeen = Date.now();
    rxBuf = Buffer.concat([rxBuf, chunk]);
    rxBuf = decodeWsFrames(
      rxBuf,
      (text) => {
        client.lastSeen = Date.now();
        let msg;
        try { msg = JSON.parse(text); } catch (_) { return; }
        if (msg && msg.type === 'ping') {
          sendTo(client, { type: 'pong' });
          return;
        }
        handleMessage(client, msg);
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
  });

  socket.on('close', cleanup);
  socket.on('error', cleanup);
});

// Session Idle / Background Tolerance & Safe Trade Cancel
const BG_TIMEOUT_MS = 75 * 1000;        // 75 saniye arka plan toleransı (60-90 sn orta yol)
const AFK_TIMEOUT_MS = 5 * 60 * 1000;   // 5 dakika genel AFK süresi
const AFK_WARN_MS = 270 * 1000;         // 4 dk 30 sn (30 sn kala uyarı)
const activeTrades = new Map();

function cancelActiveTradeFor(client, reason) {
  if (!client || !client.activeTradeId) return;
  const tid = client.activeTradeId;
  const tr = activeTrades.get(tid);
  client.activeTradeId = null;
  if (!tr) return;
  activeTrades.delete(tid);
  const msg = { type: 'trade_cancelled', tradeId: tid, reason: reason || 'Takas güvenle iptal edildi.' };
  for (const pid of [tr.aId, tr.bId]) {
    if (!pid) continue;
    const peer = clients.get(pid);
    if (peer) {
      if (peer.activeTradeId === tid) peer.activeTradeId = null;
      if (!peer.closed) sendTo(peer, msg);
    }
  }
}

function gracefulKickClient(client, reason, code) {
  if (!client || client.closed) return;
  cancelActiveTradeFor(client, 'Otomatik oturum kapatma nedeniyle açık takas güvenle iptal edildi.');
  try { saveAccountsNow(); } catch (_) {}
  try { saveWorldsNow(); } catch (_) {}
  sendTo(client, {
    type: 'session_kicked',
    code: code || 'afk_timeout',
    saveFirst: true,
    reason
  });
  setTimeout(() => {
    if (typeof client.cleanup === 'function') client.cleanup();
    try { if (client.socket && !client.socket.destroyed) client.socket.end(); } catch (_) {}
  }, 150);
}

// Heartbeat + Background (75s) + AFK (5m) Guard
setInterval(() => {
  const now = Date.now();
  for (const c of Array.from(clients.values())) {
    if (!c || c.closed) continue;
    if (!c.socket || c.socket.destroyed || (now - (c.lastSeen || now)) > 7500) {
      if (typeof c.cleanup === 'function') c.cleanup();
      try { if (c.socket) c.socket.destroy(); } catch (_) {}
      continue;
    }
    if (c.hiddenSince && (now - c.hiddenSince) >= BG_TIMEOUT_MS) {
      gracefulKickClient(c, 'Sekme 75 saniyeden uzun süre arka planda kaldığı için verilerin kaydedilip oturumun güvenle kapatıldı.', 'bg_timeout');
      continue;
    }
    const idleMs = now - (c.lastActivityAt || now);
    if (idleMs >= AFK_TIMEOUT_MS) {
      gracefulKickClient(c, '5 dakika hareketsiz (AFK) kaldığın için verilerin kaydedilip oturumun güvenle kapatıldı.', 'afk_timeout');
      continue;
    }
    if (!c.afkWarned && idleMs >= AFK_WARN_MS) {
      c.afkWarned = true;
      sendTo(c, {
        type: 'afk_warning',
        remainingSec: Math.max(5, Math.ceil((AFK_TIMEOUT_MS - idleMs) / 1000)),
        message: '⏱️ 30 saniye içinde hareket etmezsen verilerin kaydedilip AFK nedeniyle oturumun güvenle kapatılacak.'
      });
    }
    try { c.socket.write(encodePingFrame()); } catch (_) {
      if (typeof c.cleanup === 'function') c.cleanup();
      try { if (c.socket) c.socket.destroy(); } catch (__) {}
    }
  }
}, 3000);

const LOCK_TILE_IDS = new Set([40, 41, 42, 43, 44, 45, 46]);

function isAdminInList(admins, client) {
  if (!Array.isArray(admins)) return false;
  return admins.some((a) => a && ((a.uid && client.uid && a.uid === client.uid) || (a.name && a.name === client.name)));
}

function isLockOwnerServer(w, tx, ty, client) {
  if (w.lockOwnerId) return w.lockOwnerId === client.uid;
  if (w.lockOwner) return w.lockOwner === client.name;
  if (Array.isArray(w.locks)) {
    for (const lk of w.locks) {
      if (lk && (lk.ownerId || lk.owner)) {
        const r = Number(lk.radius || 0);
        if (Math.abs(tx - lk.x) <= r && Math.abs(ty - lk.y) <= r) {
          return lk.ownerId ? (lk.ownerId === client.uid) : (lk.owner === client.name);
        }
      }
    }
  }
  return true;
}

function canEditTileServer(w, tx, ty, client, isLockTileTarget) {
  if (w.lockOwnerId || w.lockOwner) {
    const isOwner = w.lockOwnerId ? (w.lockOwnerId === client.uid) : (w.lockOwner === client.name);
    if (isOwner) return true;
    if (isLockTileTarget) return false;
    return isAdminInList(w.lockAdmins, client);
  }
  if (Array.isArray(w.locks)) {
    for (const lk of w.locks) {
      if (lk && (lk.ownerId || lk.owner)) {
        const r = Number(lk.radius || 0);
        if (Math.abs(tx - lk.x) <= r && Math.abs(ty - lk.y) <= r) {
          const isOwner = lk.ownerId ? (lk.ownerId === client.uid) : (lk.owner === client.name);
          if (isOwner) return true;
          if (isLockTileTarget) return false;
          return isAdminInList(lk.admins, client);
        }
      }
    }
  }
  return true;
}

function handleMessage(client, msg) {
  if (!msg || typeof msg.type !== 'string') return;

  if (msg.type === 'tab_visibility') {
    if (msg.hidden) {
      if (!client.hiddenSince) client.hiddenSince = Date.now();
    } else {
      client.hiddenSince = null;
      client.lastActivityAt = Date.now();
      client.afkWarned = false;
    }
    return;
  }

  if (msg.type === 'activity') {
    client.lastActivityAt = Date.now();
    client.afkWarned = false;
    return;
  }

  if (msg.type === 'save_profile') {
    if (client.uid) {
      const acc = findAccountByUid(client.uid);
      if (acc) {
        acc.profile = {
          gems: typeof msg.gems === 'number' ? msg.gems : (acc.profile ? acc.profile.gems : 0),
          inventory: (msg.inventory && typeof msg.inventory === 'object') ? msg.inventory : (acc.profile ? acc.profile.inventory : {}),
          equipped: (msg.equipped && typeof msg.equipped === 'object') ? msg.equipped : (acc.profile ? acc.profile.equipped : {}),
          skinTone: msg.skinTone ? String(msg.skinTone) : (acc.profile ? acc.profile.skinTone : 'classic'),
          updatedAt: Date.now()
        };
        saveAccountsNow();
      }
    }
    return;
  }

  if (msg.type === 'trade_cancel') {
    cancelActiveTradeFor(client, msg.reason || 'Takas iptal edildi.');
    return;
  }

  // Real gameplay actions reset the 5-minute AFK timer
  if (msg.type !== 'move') {
    client.lastActivityAt = Date.now();
    client.afkWarned = false;
  } else {
    const moved = (typeof msg.x === 'number' && Math.abs(msg.x - client.x) > 0.5)
      || (typeof msg.y === 'number' && Math.abs(msg.y - client.y) > 0.5)
      || (typeof msg.punchAnim === 'number' && msg.punchAnim > 0);
    if (moved) {
      client.lastActivityAt = Date.now();
      client.afkWarned = false;
    }
  }

  if (msg.type === 'register') {
    const uname = normalizeUsername(msg.username);
    const pw = String(msg.password || '');
    if (!isValidUsername(uname)) {
      sendTo(client, { type: 'auth_error', message: 'Kullanıcı adı 3-16 karakter (harf, rakam, _, .) olmalıdır.' });
      return;
    }
    if (pw.length < 4) {
      sendTo(client, { type: 'auth_error', message: 'Parola en az 4 karakter olmalıdır.' });
      return;
    }
    const key = toUsernameKey(uname);
    if (findAccountByUsername(uname)) {
      sendTo(client, { type: 'auth_error', message: 'Bu kullanıcı adı zaten alınmış! Başka bir ad seç.' });
      return;
    }
    const salt = crypto.randomBytes(8).toString('hex');
    const uid = 'u_' + crypto.randomBytes(8).toString('hex');
    accounts[key] = {
      username: uname,
      usernameLower: key,
      salt,
      passwordHash: hashPassword(pw, salt),
      uid,
      createdAt: Date.now()
    };
    saveAccountsNow();
    client.name = uname;
    client.uid = uid;
    client.authed = true;
    sendTo(client, { type: 'auth_ok', username: uname, uid, lobby: buildWorldLobbyPayload(client) });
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
    if (client.worldName) {
      broadcastToWorld(client.worldName, { type: 'player_left', playerId: client.id }, client.id);
    }
    client.worldName = null;
    client.authed = false;
    client.uid = null;
    client.name = '';
    return;
  }

  if (msg.type === 'login') {
    const uname = normalizeUsername(msg.username);
    const pw = String(msg.password || '');
    const acc = findAccountByUsername(uname);
    if (!acc || hashPassword(pw, acc.salt) !== acc.passwordHash) {
      sendTo(client, { type: 'auth_error', message: 'Kullanıcı adı veya parola hatalı!' });
      return;
    }
    const activeClient = findActiveClientForAccount(acc.uid, acc.username, client.id);
    if (activeClient) {
      sendTo(client, {
        type: 'auth_error',
        code: 'already_online',
        message: 'Bu hesap şu anda başka bir cihazda oyunda! Aynı anda birden fazla kişi giremez.'
      });
      return;
    }
    client.name = acc.username;
    client.uid = acc.uid;
    client.authed = true;
    sendTo(client, { type: 'auth_ok', username: acc.username, uid: acc.uid, lobby: buildWorldLobbyPayload(client) });
    return;
  }

  if (msg.type === 'rename') {
    const newName = normalizeUsername(msg.newUsername);
    if (!isValidUsername(newName)) {
      sendTo(client, { type: 'rename_error', message: 'Yeni ad 3-16 karakter (harf, rakam, _, .) olmalıdır.' });
      return;
    }
    const uid = client.uid || (msg.uid ? String(msg.uid).slice(0, 48) : '');
    const newKey = toUsernameKey(newName);
    const existingAcc = findAccountByUsername(newName);
    if (existingAcc && existingAcc.uid !== uid) {
      sendTo(client, { type: 'rename_error', message: 'Bu kullanıcı adı başka bir oyuncuya ait veya zaten kullanılıyor!' });
      return;
    }
    let acc = findAccountByUid(uid) || findAccountByUsername(client.name);
    if (acc) {
      if (acc.usernameLower && accounts[acc.usernameLower] === acc) {
        delete accounts[acc.usernameLower];
      }
      acc.username = newName;
      acc.usernameLower = newKey;
      accounts[newKey] = acc;
      saveAccountsNow();
    } else {
      const salt = crypto.randomBytes(8).toString('hex');
      const finalUid = uid || ('u_' + crypto.randomBytes(6).toString('hex'));
      accounts[newKey] = {
        username: newName,
        usernameLower: newKey,
        salt,
        passwordHash: hashPassword(crypto.randomBytes(8).toString('hex'), salt),
        uid: finalUid,
        createdAt: Date.now()
      };
      saveAccountsNow();
    }
    client.name = newName;
    if (uid) {
      for (const w of Object.values(worlds)) {
        if (w.lockOwnerId === uid) { w.lockOwner = newName; dirty = true; }
        if (Array.isArray(w.locks)) {
          for (const lk of w.locks) {
            if (lk && lk.ownerId === uid) { lk.owner = newName; dirty = true; }
          }
        }
      }
    }
    broadcastToWorld(client.worldName, {
      type: 'player_cosmetics',
      playerId: client.id,
      name: client.name,
      equipped: client.equipped,
      skinTone: client.skinTone
    }, client.id);
    sendTo(client, { type: 'rename_ok', username: newName });
    return;
  }

  if (msg.type === 'get_worlds_lobby') {
    sendTo(client, Object.assign({ type: 'worlds_lobby' }, buildWorldLobbyPayload(client)));
    return;
  }

  if (msg.type === 'leave_world') {
    if (client.worldName) {
      broadcastToWorld(client.worldName, { type: 'player_left', playerId: client.id }, client.id);
      client.worldName = null;
    }
    sendTo(client, Object.assign({ type: 'worlds_lobby' }, buildWorldLobbyPayload(client)));
    return;
  }

  if (msg.type === 'join_world') {
    const prevWorld = client.worldName;
    const targetWorld = String(msg.worldName || 'START').toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 14) || 'START';
    const nextUid = msg.uid ? String(msg.uid).slice(0, 48) : (client.uid || client.id);
    const regAcc = findAccountByUid(nextUid);
    const nextName = regAcc ? regAcc.username : (msg.name ? String(msg.name).slice(0, 18) : client.name);
    if (!regAcc && msg.name) {
      const takenAcc = findAccountByUsername(msg.name);
      if (takenAcc && takenAcc.uid !== nextUid) {
        sendTo(client, { type: 'auth_error', message: 'Bu kullanıcı adı kayıtlı bir hesaba ait! Lütfen giriş yap veya başka bir ad seç.' });
        return;
      }
    }
    if (regAcc || client.authed) {
      const activeDup = findActiveClientForAccount(regAcc ? regAcc.uid : nextUid, nextName, client.id);
      if (activeDup) {
        sendTo(client, {
          type: 'session_kicked',
          reason: 'Bu hesap şu anda başka bir cihazda oyunda! Aynı anda birden fazla kişi giremez.'
        });
        setTimeout(() => { try { client.socket.end(); } catch (_) {} }, 120);
        return;
      }
    }
    client.uid = nextUid;
    if (regAcc) {
      client.name = regAcc.username;
      client.authed = true;
    } else if (msg.name) {
      client.name = nextName;
    }
    if (msg.equipped && typeof msg.equipped === 'object') client.equipped = msg.equipped;
    if (msg.skinTone) client.skinTone = String(msg.skinTone);

    if (prevWorld && prevWorld !== targetWorld) {
      broadcastToWorld(prevWorld, { type: 'player_left', playerId: client.id }, client.id);
    }
    client.worldName = targetWorld;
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
    if (typeof msg.x === 'number') client.x = msg.x;
    if (typeof msg.y === 'number') client.y = msg.y;
    if (msg.facing === 1 || msg.facing === -1) client.facing = msg.facing;
    if (typeof msg.onGround === 'boolean') client.onGround = msg.onGround;
    if (typeof msg.punchAnim === 'number') client.punchAnim = msg.punchAnim;
    if (typeof msg.punchAngle === 'number') client.punchAngle = msg.punchAngle;
    if (typeof msg.punchDist === 'number') client.punchDist = msg.punchDist;
    if (typeof msg.walkPhase === 'number') client.walkPhase = msg.walkPhase;
    if (typeof msg.vx === 'number') client.vx = msg.vx;
    if (typeof msg.hp === 'number') client.hp = msg.hp;
    if (typeof msg.maxHp === 'number') client.maxHp = msg.maxHp;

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
    if (msg.equipped && typeof msg.equipped === 'object') client.equipped = msg.equipped;
    if (msg.skinTone) client.skinTone = String(msg.skinTone);
    if (msg.name) client.name = String(msg.name).slice(0, 18);
    broadcastToWorld(client.worldName, {
      type: 'player_cosmetics',
      playerId: client.id,
      name: client.name,
      equipped: client.equipped,
      skinTone: client.skinTone
    }, client.id);
    return;
  }

  if (msg.type === 'tile_update') {
    const w = getOrCreateWorld(client.worldName);
    const tx = msg.tx | 0;
    const ty = msg.ty | 0;
    if (tx < 0 || tx >= WORLD_W || ty < 0 || ty >= WORLD_H) return;

    const curFg = (w.fg[ty] && w.fg[ty][tx]) || 0;
    const isLockTarget = LOCK_TILE_IDS.has(curFg) || LOCK_TILE_IDS.has(msg.tileId | 0) || ('lockOwner' in msg) || ('lockOwnerId' in msg) || Array.isArray(msg.locks);

    // Enforce World Lock / Small / Big / Huge Lock permissions (admins cannot break/modify locks)
    if (!canEditTileServer(w, tx, ty, client, isLockTarget)) return;

    // Protect entrance door & bedrock underneath
    if (tx === w.spawnX && ty === w.spawnY) return;
    if (tx === w.spawnX && ty === w.spawnY + 1) return;

    if (msg.layer === 'bg') {
      w.bg[ty][tx] = msg.tileId | 0;
    } else {
      w.fg[ty][tx] = msg.tileId | 0;
    }

    if (typeof msg.signText === 'string') {
      w.signs[`${tx},${ty}`] = msg.signText.slice(0, 120);
    } else if ((msg.tileId | 0) === 0 && msg.layer !== 'bg') {
      delete w.signs[`${tx},${ty}`];
      if (w.gates) delete w.gates[`${tx},${ty}`];
    }

    if (msg.weather) w.weather = String(msg.weather);
    if ('lockOwner' in msg) w.lockOwner = msg.lockOwner;
    if ('lockOwnerId' in msg) {
      w.lockOwnerId = msg.lockOwnerId;
      if (!w.lockOwnerId) w.lockAdmins = [];
    }
    if ('lockType' in msg) w.lockType = msg.lockType;
    if (Array.isArray(msg.locks)) {
      w.locks = msg.locks;
    }

    dirty = true;
    broadcastToWorld(client.worldName, {
      type: 'tile_updated',
      worldName: client.worldName,
      layer: msg.layer === 'bg' ? 'bg' : 'fg',
      tx, ty,
      tileId: msg.tileId | 0,
      signText: msg.signText,
      weather: msg.weather,
      lockOwner: msg.lockOwner,
      lockOwnerId: msg.lockOwnerId,
      lockType: msg.lockType,
      locks: Array.isArray(msg.locks) ? msg.locks : undefined,
      lockKey: msg.lockKey,
      lockVal: msg.lockVal,
      by: client.id
    }, client.id);
    return;
  }

  if (msg.type === 'knockback' && msg.targetId) {
    const target = clients.get(String(msg.targetId));
    if (target && target.worldName === client.worldName && target.id !== client.id) {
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
    const w = getOrCreateWorld(client.worldName);
    const tx = msg.tx | 0;
    const ty = msg.ty | 0;
    if (tx < 0 || tx >= WORLD_W || ty < 0 || ty >= WORLD_H) return;
    if (!w.fg[ty] || w.fg[ty][tx] !== 48) return;
    if (!canEditTileServer(w, tx, ty, client, false)) return;
    if (!w.gates || typeof w.gates !== 'object') w.gates = {};
    const ownerOnly = !!msg.ownerOnly;
    w.gates[`${tx},${ty}`] = { ownerOnly };
    dirty = true;
    broadcastToWorld(client.worldName, {
      type: 'gate_updated',
      worldName: client.worldName,
      tx, ty,
      ownerOnly
    });
    return;
  }

  if (msg.type === 'lock_admin_toggle') {
    const w = getOrCreateWorld(client.worldName);
    const tx = msg.tx | 0;
    const ty = msg.ty | 0;
    const targetUid = String(msg.targetUid || '').slice(0, 48);
    const targetName = String(msg.targetName || '').slice(0, 18);
    const action = msg.action === 'remove' ? 'remove' : 'add';
    if (!targetUid && !targetName) return;

    const fgTile = (w.fg[ty] && w.fg[ty][tx]) || 0;
    const isWorldLockTile = (fgTile === 43 || fgTile === 44 || fgTile === 45 || fgTile === 46);
    if (isWorldLockTile) {
      const isOwner = w.lockOwnerId ? (w.lockOwnerId === client.uid) : (w.lockOwner === client.name);
      if (!isOwner) return;
      if (!Array.isArray(w.lockAdmins)) w.lockAdmins = [];
      const idx = w.lockAdmins.findIndex((a) => a && ((targetUid && a.uid === targetUid) || (targetName && a.name === targetName)));
      if (action === 'remove') {
        if (idx >= 0) w.lockAdmins.splice(idx, 1);
      } else if (idx < 0 && targetUid !== client.uid) {
        w.lockAdmins.push({ uid: targetUid, name: targetName || 'Oyuncu' });
      }
      dirty = true;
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
      const idx = lk.admins.findIndex((a) => a && ((targetUid && a.uid === targetUid) || (targetName && a.name === targetName)));
      if (action === 'remove') {
        if (idx >= 0) lk.admins.splice(idx, 1);
      } else if (idx < 0 && targetUid !== client.uid) {
        lk.admins.push({ uid: targetUid, name: targetName || 'Oyuncu' });
      }
      dirty = true;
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

  if (msg.type === 'drop_spawn') {
    const itemId = String(msg.itemId || '').slice(0, 40);
    const amount = Math.max(1, Math.min(9999, msg.amount | 0));
    if (!itemId || itemId === 'fist' || itemId === 'wrench') return;
    const dropId = 'd' + (nextDropId++);
    const drop = {
      netDropId: dropId,
      x: Number(msg.x) || client.x,
      y: Number(msg.y) || client.y,
      vx: Number(msg.vx) || 0,
      vy: Number(msg.vy) || -90,
      kind: 'item',
      itemId,
      amount,
      noVacuum: true
    };
    if (!worldDrops.has(client.worldName)) worldDrops.set(client.worldName, new Map());
    worldDrops.get(client.worldName).set(dropId, drop);
    broadcastToWorld(client.worldName, { type: 'drop_spawned', drop });
    return;
  }

  if (msg.type === 'drop_pickup' && msg.netDropId) {
    const map = worldDrops.get(client.worldName);
    if (!map) return;
    const dropId = String(msg.netDropId);
    const drop = map.get(dropId);
    if (!drop) return;

    // Check Korumali Seffaf Arka Plan (BG_SAFE = 105): only world owner can pick up drops on it
    const w = getOrCreateWorld(client.worldName);
    const dtx = Math.max(0, Math.min(WORLD_W - 1, Math.floor((drop.x || 0) / 32)));
    const dty = Math.max(0, Math.min(WORLD_H - 1, Math.floor((drop.y || 0) / 32)));
    if (w.bg && w.bg[dty] && w.bg[dty][dtx] === 105 && (w.lockOwnerId || w.lockOwner)) {
      const isWorldOwner = w.lockOwnerId ? (w.lockOwnerId === client.uid) : (w.lockOwner === client.name);
      if (!isWorldOwner) return;
    }

    const maxTake = (typeof msg.maxTake === 'number' && msg.maxTake > 0) ? Math.min(300, msg.maxTake | 0) : drop.amount;
    const take = Math.min(drop.amount, maxTake);
    if (take <= 0) return;

    if (take < drop.amount) {
      drop.amount -= take;
      sendTo(client, { type: 'drop_grant', netDropId: dropId, itemId: drop.itemId, amount: take, partial: true, x: drop.x, y: drop.y });
      broadcastToWorld(client.worldName, { type: 'drop_updated', netDropId: dropId, amount: drop.amount });
    } else {
      map.delete(dropId);
      sendTo(client, { type: 'drop_grant', netDropId: dropId, itemId: drop.itemId, amount: take, x: drop.x, y: drop.y });
      broadcastToWorld(client.worldName, { type: 'drop_removed', netDropId: dropId }, client.id);
    }
    return;
  }

  if (msg.type === 'chat') {
    const text = String(msg.text || '').trim().slice(0, 100);
    if (!text) return;
    broadcastToWorld(client.worldName, {
      type: 'chat',
      playerId: client.id,
      name: client.name,
      text
    });
  }
}

setInterval(() => {
  const ping = Buffer.from([0x89, 0x00]);
  for (const c of clients.values()) {
    if (!c.closed && !c.socket.destroyed) {
      try { c.socket.write(ping); } catch (_) {}
    }
  }
}, 25000);

async function startServer() {
  loadWorlds();
  loadAccounts();
  await loadRemoteStore();
  getOrCreateWorld('START');
  server.listen(PORT, () => {
    console.log(`🌍 GrowVerse Online sunucusu çalışıyor: http://localhost:${PORT} (Hesap: ${Object.keys(accounts).length})`);
  });
}

startServer();
