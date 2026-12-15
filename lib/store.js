'use strict';
// SQLite kalıcılık katmanı. Tüm yazımlar tek işlemde (transaction) yapılır: ya hepsi ya hiçbiri.
const { DatabaseSync } = require('node:sqlite');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS accounts (
  uid TEXT PRIMARY KEY,
  username_lower TEXT NOT NULL UNIQUE,
  data TEXT NOT NULL,
  created_at INTEGER
);
CREATE TABLE IF NOT EXISTS worlds (
  name TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at INTEGER
);
CREATE TABLE IF NOT EXISTS gem_ledger (
  id INTEGER PRIMARY KEY,
  uid TEXT,
  delta INTEGER NOT NULL,
  source TEXT NOT NULL,
  ref TEXT,
  ts INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS gem_ledger_ts ON gem_ledger(ts);
CREATE INDEX IF NOT EXISTS gem_ledger_uid_ts ON gem_ledger(uid, ts);
CREATE TABLE IF NOT EXISTS item_ledger (
  id INTEGER PRIMARY KEY,
  uid TEXT,
  item_id TEXT NOT NULL,
  delta INTEGER NOT NULL,
  source TEXT NOT NULL,
  ref TEXT,
  ts INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS item_ledger_ts ON item_ledger(ts);
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT
);
`;

function openStore(dbPath) {
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;');
  db.exec(SCHEMA);

  const upsertAccount = db.prepare(`
    INSERT INTO accounts (uid, username_lower, data, created_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(uid) DO UPDATE SET username_lower = excluded.username_lower, data = excluded.data`);
  const upsertWorld = db.prepare(`
    INSERT INTO worlds (name, data, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(name) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`);
  const deleteWorld = db.prepare('DELETE FROM worlds WHERE name = ?');
  const insertGem = db.prepare('INSERT INTO gem_ledger (uid, delta, source, ref, ts) VALUES (?, ?, ?, ?, ?)');
  const insertItem = db.prepare('INSERT INTO item_ledger (uid, item_id, delta, source, ref, ts) VALUES (?, ?, ?, ?, ?, ?)');
  const getMetaStmt = db.prepare('SELECT value FROM meta WHERE key = ?');
  const setMetaStmt = db.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');

  return {
    db,
    loadAccounts() {
      const out = {};
      for (const row of db.prepare('SELECT data FROM accounts').all()) {
        const acc = JSON.parse(row.data);
        out[acc.usernameLower] = acc;
      }
      return out;
    },
    loadWorlds() {
      const out = {};
      for (const row of db.prepare('SELECT name, data FROM worlds').all()) out[row.name] = JSON.parse(row.data);
      return out;
    },
    saveSnapshot({ accounts = [], worlds = [], deletedWorlds = [], gemLedger = [], itemLedger = [] }) {
      const now = Date.now();
      db.exec('BEGIN IMMEDIATE');
      try {
        for (const acc of accounts) {
          upsertAccount.run(String(acc.uid), String(acc.usernameLower), JSON.stringify(acc), Number(acc.createdAt) || null);
        }
        for (const [name, data] of worlds) upsertWorld.run(String(name), JSON.stringify(data), now);
        // Artık saklanmaya değmeyen dünyanın eski satırı kalırsa (ör. alınmış eşyalar) yeniden başlatmada geri gelir.
        for (const name of deletedWorlds) deleteWorld.run(String(name));
        for (const r of gemLedger) insertGem.run(r.uid == null ? null : String(r.uid), r.delta | 0, String(r.source), r.ref == null ? null : String(r.ref), r.ts);
        for (const r of itemLedger) insertItem.run(r.uid == null ? null : String(r.uid), String(r.itemId), r.delta | 0, String(r.source), r.ref == null ? null : String(r.ref), r.ts);
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    },
    getMeta(key) {
      const row = getMetaStmt.get(String(key));
      return row ? row.value : null;
    },
    setMeta(key, value) {
      setMetaStmt.run(String(key), String(value));
    },
    query(sql, ...params) {
      return db.prepare(sql).all(...params);
    },
    // beforeTs'den eski ledger satırlarını ve minDay'den eski IP kayıt sayaçlarını siler; silinen satır sayısını döner.
    pruneOld(beforeTs, minDay) {
      let n = 0;
      db.exec('BEGIN IMMEDIATE');
      try {
        n += Number(db.prepare('DELETE FROM gem_ledger WHERE ts < ?').run(beforeTs).changes);
        n += Number(db.prepare('DELETE FROM item_ledger WHERE ts < ?').run(beforeTs).changes);
        n += Number(db.prepare(`DELETE FROM meta WHERE key LIKE 'ipreg:%' AND json_extract(value, '$.day') < ?`).run(minDay).changes);
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
      return n;
    },
    checkpoint() {
      db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    },
    close() {
      db.close();
    }
  };
}

module.exports = { openStore };
