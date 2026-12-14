'use strict';
// Uçtan uca test yardımcıları: sunucuyu alt süreç olarak başlatır, WebSocket ile konuşur.
const { spawn } = require('node:child_process');
const net = require('node:net');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function startServer({ env = {} } = {}) {
  const port = await freePort();
  const dataDir = env.DATA_DIR || fs.mkdtempSync(path.join(os.tmpdir(), 'gv-test-'));
  const childEnv = Object.assign({}, process.env, {
    PORT: String(port),
    DATA_DIR: dataDir,
    ADMIN_USERNAMES: 'testadmin',
    UPSTASH_REDIS_REST_URL: '',
    UPSTASH_REDIS_REST_TOKEN: '',
    GITHUB_TOKEN: '',
    GIST_ID: ''
  }, env);
  const child = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: childEnv, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  child.stdout.on('data', (d) => { output += d; });
  child.stderr.on('data', (d) => { output += d; });
  const exited = new Promise((resolve) => child.on('exit', resolve));

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Sunucu başlamadı:\n' + output)), 10000);
    const check = () => {
      if (output.includes('çalışıyor')) { clearTimeout(timer); resolve(); return; }
      if (child.exitCode !== null) { clearTimeout(timer); reject(new Error('Sunucu çıktı:\n' + output)); return; }
      setTimeout(check, 25);
    };
    check();
  });

  const stopWith = async (signal) => {
    if (child.exitCode === null && child.signalCode === null) child.kill(signal);
    await exited;
  };
  return {
    port,
    dataDir,
    url: `http://127.0.0.1:${port}`,
    output: () => output,
    stop: (signal = 'SIGTERM') => stopWith(signal),
    kill: () => stopWith('SIGKILL')
  };
}

const matches = (want, got) => (Array.isArray(want) ? want.includes(got) : want === got);

let ipCounter = 1;
function connect(port, { ip } = {}) {
  const fakeIp = ip || `10.0.${Math.floor(ipCounter / 250)}.${(ipCounter++ % 250) + 1}`;
  const ws = new WebSocket(`ws://127.0.0.1:${port}`, { headers: { 'x-forwarded-for': fakeIp } });
  const inbox = [];
  const waiters = [];
  ws.onmessage = (ev) => {
    let msg;
    try { msg = JSON.parse(ev.data); } catch (_) { return; }
    for (let i = 0; i < waiters.length; i++) {
      const w = waiters[i];
      if (matches(w.type, msg.type) && (!w.pred || w.pred(msg))) {
        waiters.splice(i, 1);
        clearTimeout(w.timer);
        w.resolve(msg);
        return;
      }
    }
    inbox.push(msg);
  };
  const client = {
    ip: fakeIp,
    ws,
    inbox,
    send(obj) { ws.send(JSON.stringify(obj)); },
    waitFor(type, pred, timeoutMs = 3000) {
      const idx = inbox.findIndex((m) => matches(type, m.type) && (!pred || pred(m)));
      if (idx >= 0) return Promise.resolve(inbox.splice(idx, 1)[0]);
      return new Promise((resolve, reject) => {
        const w = { type, pred, resolve };
        w.timer = setTimeout(() => {
          const i = waiters.indexOf(w);
          if (i >= 0) waiters.splice(i, 1);
          reject(new Error(`'${type}' mesajı gelmedi. Gelenler: ${inbox.map((m) => m.type).join(', ')}`));
        }, timeoutMs);
        waiters.push(w);
      });
    },
    async register(name, pw = 'test1234') {
      client.send({ type: 'register', username: name, password: pw });
      const m = await client.waitFor(['auth_ok', 'auth_error'], null, 5000);
      if (m.type === 'auth_error') throw new Error('auth_error: ' + m.message);
      return m;
    },
    async login(name, pw = 'test1234') {
      client.send({ type: 'login', username: name, password: pw });
      const m = await client.waitFor(['auth_ok', 'auth_error'], null, 5000);
      if (m.type === 'auth_error') throw new Error('auth_error: ' + m.message);
      return m;
    },
    async join(worldName) {
      client.send({ type: 'join_world', worldName });
      return client.waitFor('welcome', null, 5000);
    },
    close() { try { ws.close(); } catch (_) {} }
  };
  return new Promise((resolve, reject) => {
    ws.onopen = () => resolve(client);
    ws.onerror = (e) => reject(new Error('WebSocket bağlanamadı: ' + (e && e.message)));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Doğma noktasına yakın, kırılabilir bir ön plan bloğu bulur.
function findBreakableNearSpawn(world, CATALOG) {
  const sx = world.spawnX;
  const sy = world.spawnY;
  for (let r = 1; r <= 4; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tx = sx + dx;
        const ty = sy + dy;
        if (tx === sx && (ty === sy || ty === sy + 1)) continue;
        const row = world.fg[ty];
        if (!row) continue;
        const id = row[tx];
        const meta = CATALOG.TILE_TO_ITEM[id];
        if (id && id !== 4 && meta && meta.type === 'block' && ty < world.fg.length - 3) return { tx, ty, tileId: id, meta };
      }
    }
  }
  throw new Error('Doğma noktası yakınında kırılabilir blok yok');
}

// Bir bloğu 'hits' kez yumruklayıp kırmayı dener.
async function punchAndBreak(c, tx, ty, hits, { layer = 'fg', gapMs = 210 } = {}) {
  for (let i = 0; i < hits; i++) {
    c.send({ type: 'tile_hit', layer, tx, ty });
    await sleep(gapMs);
  }
  c.send({ type: 'tile_update', layer, tx, ty, tileId: 0 });
}

module.exports = { startServer, connect, freePort, sleep, findBreakableNearSpawn, punchAndBreak, ROOT };
