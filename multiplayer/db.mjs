// SQLite storage for the server leaderboard (built-in node:sqlite, Node >= 22: no native npm dependency).
// Two tables: one row per finished mission and one per astronaut in it. All limits come from config.mjs.

import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS missions (
  id           TEXT PRIMARY KEY,
  room_code    TEXT,
  mode         TEXT NOT NULL,
  site         TEXT NOT NULL,
  difficulty   TEXT NOT NULL,
  grade        TEXT NOT NULL,
  team_score   INTEGER NOT NULL,
  tasks_done   INTEGER NOT NULL,
  tasks_total  INTEGER NOT NULL,
  stranded_cnt INTEGER NOT NULL DEFAULT 0,
  player_count INTEGER NOT NULL DEFAULT 1,
  created_at   INTEGER NOT NULL,
  experiments  TEXT,
  run_seed     INTEGER,
  score_mult   REAL,
  verified     INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS mission_players (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  mission_id  TEXT NOT NULL REFERENCES missions(id) ON DELETE CASCADE,
  player_name TEXT NOT NULL,
  seat        TEXT NOT NULL,
  score       INTEGER NOT NULL,
  grade       TEXT NOT NULL,
  stranded    INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS bans (
  ip          TEXT PRIMARY KEY,
  reason      TEXT NOT NULL DEFAULT '',
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER,
  created_by  TEXT NOT NULL DEFAULT 'admin'
);
CREATE TABLE IF NOT EXISTS filter_words (
  word        TEXT PRIMARY KEY,
  kind        TEXT NOT NULL CHECK(kind IN ('block','allow')),
  created_at  INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS security_events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  type        TEXT NOT NULL,
  ip          TEXT,
  room_code   TEXT,
  peer_id     TEXT,
  detail      TEXT,
  created_at  INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_audit (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  action      TEXT NOT NULL,
  target      TEXT,
  ip          TEXT,
  detail      TEXT,
  created_at  INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS support_tickets (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at   INTEGER NOT NULL,
  screen       TEXT NOT NULL,
  bug_type     TEXT NOT NULL,
  title        TEXT NOT NULL,
  description  TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'open',
  game_version TEXT,
  lang         TEXT,
  player_name  TEXT,
  room_code    TEXT,
  viewport     TEXT,
  ip           TEXT
);
CREATE INDEX IF NOT EXISTS idx_missions_rank ON missions(team_score DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_missions_filter ON missions(difficulty, site, team_score DESC);
CREATE INDEX IF NOT EXISTS idx_players_rank ON mission_players(score DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_players_name ON mission_players(player_name);
CREATE INDEX IF NOT EXISTS idx_sec_created ON security_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_created ON admin_audit(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_created ON support_tickets(status, created_at DESC);
`;

const where = ({ difficulty, site, players }) => {
  const clauses = [], params = [];
  if (difficulty && difficulty !== 'all') { clauses.push('m.difficulty = ?'); params.push(difficulty); }
  if (site && site !== 'all') { clauses.push('m.site = ?'); params.push(site); }
  const pc = Number(players);
  if (players && players !== 'all' && Number.isInteger(pc) && pc >= 1 && pc <= 4) {
    clauses.push('m.player_count = ?');
    params.push(pc);
  }
  return { sql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params };
};

export function openDatabase(dbPath = ':memory:') {
  if (dbPath !== ':memory:') mkdirSync(dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  // Databases created before the experiment draw (v1.5) lack the last three columns: add them in place.
  const columns = new Set(db.prepare('PRAGMA table_info(missions)').all().map(c => c.name));
  for (const [name, type] of [['experiments', 'TEXT'], ['run_seed', 'INTEGER'], ['score_mult', 'REAL'], ['verified', 'INTEGER NOT NULL DEFAULT 0']]) {
    if (!columns.has(name)) db.exec(`ALTER TABLE missions ADD COLUMN ${name} ${type}`);
  }

  // One-time data migration (user_version 0 → 1): apply the stranded team penalty (-25% per stranded astronaut,
  // or 0 / F when all human players were stranded) retroactively to missions recorded before room server 1.1.3.
  const userVersion = db.prepare('PRAGMA user_version').get().user_version;
  if (userVersion < 1) {
    const DIFF_MULT = { easy: 0.75, normal: 1, hard: 1.5 };
    const STRANDED_PENALTY = 0.25;
    const allMissions = db.prepare('SELECT id, difficulty, team_score, stranded_cnt, score_mult FROM missions').all();
    const selPlayers = db.prepare('SELECT id, score, stranded FROM mission_players WHERE mission_id = ?');
    const updMission = db.prepare('UPDATE missions SET team_score = ?, grade = ?, stranded_cnt = ? WHERE id = ?');
    const updPlayer = db.prepare('UPDATE mission_players SET score = ?, grade = ?, stranded = ? WHERE id = ?');
    db.exec('BEGIN');
    try {
      for (const m of allMissions) {
        const players = selPlayers.all(m.id);
        const strandedPlayers = players.filter(p => p.stranded || p.score === 0);
        const effectiveStranded = Math.max(m.stranded_cnt || 0, strandedPlayers.length);
        if (effectiveStranded <= 0) continue;
        const allHumansStranded = players.length > 0 && strandedPlayers.length === players.length;
        if (allHumansStranded) {
          updMission.run(0, 'F', effectiveStranded, m.id);
          for (const p of players) updPlayer.run(0, 'F', 1, p.id);
          continue;
        }
        const factor = Math.max(0, 1 - effectiveStranded * STRANDED_PENALTY);
        const mult = m.score_mult || DIFF_MULT[m.difficulty] || 1;
        const newTeamScore = Math.round(m.team_score * factor);
        const rawTotal = newTeamScore / mult;
        const newGrade = rawTotal >= 950 ? 'A' : rawTotal >= 740 ? 'B' : 'C';
        updMission.run(newTeamScore, newGrade, effectiveStranded, m.id);
        for (const p of players) {
          if (p.stranded || p.score === 0) {
            updPlayer.run(0, 'F', 1, p.id);
          } else {
            const newScore = Math.round(p.score * factor);
            const rawP = newScore / mult;
            const pGrade = rawP >= 360 ? 'S+' : rawP >= 310 ? 'A' : rawP >= 240 ? 'B' : 'C';
            updPlayer.run(newScore, pGrade, 0, p.id);
          }
        }
      }
      db.exec('PRAGMA user_version = 1');
      db.exec('COMMIT');
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch { /* no transaction left */ }
      throw err;
    }
  }

  const insertMission = db.prepare('INSERT OR IGNORE INTO missions (id, room_code, mode, site, difficulty, grade, team_score, tasks_done, tasks_total, stranded_cnt, player_count, created_at, experiments, run_seed, score_mult, verified) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const insertPlayer = db.prepare('INSERT INTO mission_players (mission_id, player_name, seat, score, grade, stranded) VALUES (?, ?, ?, ?, ?, ?)');
  const playersOf = db.prepare('SELECT player_name AS playerName, seat, score, grade, stranded FROM mission_players WHERE mission_id = ? ORDER BY score DESC, id ASC');
  const delMission = db.prepare('DELETE FROM missions WHERE id = ?');

  const selBan = db.prepare('SELECT ip, reason, created_at AS createdAt, expires_at AS expiresAt, created_by AS createdBy FROM bans WHERE ip = ?');
  const delBan = db.prepare('DELETE FROM bans WHERE ip = ?');
  const delExpiredBans = db.prepare('DELETE FROM bans WHERE expires_at IS NOT NULL AND expires_at <= ?');
  const selBans = db.prepare('SELECT ip, reason, created_at AS createdAt, expires_at AS expiresAt, created_by AS createdBy FROM bans ORDER BY created_at DESC');
  const upsertBan = db.prepare('INSERT OR REPLACE INTO bans (ip, reason, created_at, expires_at, created_by) VALUES (?, ?, ?, ?, ?)');

  const selWords = db.prepare('SELECT word, kind, created_at AS createdAt FROM filter_words ORDER BY kind ASC, word ASC');
  const upsertWord = db.prepare('INSERT OR REPLACE INTO filter_words (word, kind, created_at) VALUES (?, ?, ?)');
  const delWord = db.prepare('DELETE FROM filter_words WHERE word = ?');

  const insSupport = db.prepare('INSERT INTO support_tickets (created_at, screen, bug_type, title, description, status, game_version, lang, player_name, room_code, viewport, ip) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const updSupportStatus = db.prepare('UPDATE support_tickets SET status = ? WHERE id = ?');
  const delSupport = db.prepare('DELETE FROM support_tickets WHERE id = ?');

  const insSec = db.prepare('INSERT INTO security_events (type, ip, room_code, peer_id, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)');
  const pruneSec = db.prepare('DELETE FROM security_events WHERE id NOT IN (SELECT id FROM security_events ORDER BY id DESC LIMIT 2000)');
  const selSec = db.prepare('SELECT id, type, ip, room_code AS roomCode, peer_id AS peerId, detail, created_at AS createdAt FROM security_events ORDER BY id DESC LIMIT ?');

  const insAudit = db.prepare('INSERT INTO admin_audit (action, target, ip, detail, created_at) VALUES (?, ?, ?, ?, ?)');
  const pruneAudit = db.prepare('DELETE FROM admin_audit WHERE id NOT IN (SELECT id FROM admin_audit ORDER BY id DESC LIMIT 1000)');
  const selAudit = db.prepare('SELECT id, action, target, ip, detail, created_at AS createdAt FROM admin_audit ORDER BY id DESC LIMIT ?');

  return {
    // Returns { recorded } or { recorded: false, duplicate: true } when this mission id was already stored.
    recordMission(m) {
      db.exec('BEGIN');
      try {
        const res = insertMission.run(m.id, m.roomCode ?? null, m.mode, m.site, m.difficulty, m.grade, m.teamScore, m.tasksDone, m.tasksTotal, m.strandedCount, m.players.length, m.createdAt ?? Date.now(),
          m.experiments ? JSON.stringify(m.experiments) : null, m.runSeed ?? null, m.scoreMultiplier ?? null, m.verified ? 1 : 0);
        if (!res.changes) { db.exec('ROLLBACK'); return { recorded: false, duplicate: true }; }
        for (const p of m.players) insertPlayer.run(m.id, p.playerName, p.seat, p.score, p.grade, p.stranded ? 1 : 0);
        db.exec('COMMIT');
        return { recorded: true, duplicate: false };
      } catch (err) {
        try { db.exec('ROLLBACK'); } catch { /* no transaction left */ }
        throw err;
      }
    },
    deleteMission(id) {
      const res = delMission.run(String(id || ''));
      return { deleted: res.changes > 0 };
    },
    getMissionLeaderboard({ difficulty = 'all', site = 'all', players = 'all', limit = 25 } = {}) {
      const w = where({ difficulty, site, players });
      const rows = db.prepare(`SELECT m.id, m.room_code AS roomCode, m.mode, m.site, m.difficulty, m.grade, m.team_score AS teamScore, m.tasks_done AS tasksDone, m.tasks_total AS tasksTotal, m.stranded_cnt AS strandedCount, m.player_count AS playerCount, m.created_at AS createdAt, m.experiments, m.run_seed AS runSeed, m.score_mult AS scoreMultiplier, m.verified FROM missions m ${w.sql} ORDER BY m.team_score DESC, m.created_at DESC LIMIT ?`).all(...w.params, limit);
      const parse = text => { try { return text ? JSON.parse(text) : null; } catch { return null; } };
      return rows.map(r => ({ ...r, verified: !!r.verified, experiments: parse(r.experiments), players: playersOf.all(r.id).map(p => ({ ...p, stranded: !!p.stranded })) }));
    },
    getPlayerLeaderboard({ difficulty = 'all', site = 'all', players = 'all', limit = 25 } = {}) {
      const w = where({ difficulty, site, players });
      return db.prepare(`SELECT (SELECT p2.player_name FROM mission_players p2 JOIN missions m2 ON m2.id = p2.mission_id WHERE LOWER(p2.player_name) = LOWER(p.player_name) ORDER BY m2.created_at DESC, p2.id DESC LIMIT 1) AS playerName,
          MAX(p.score) AS bestScore, SUM(p.score) AS totalScore, COUNT(*) AS missions, MAX(m.created_at) AS lastPlayedAt,
          (SELECT p3.grade FROM mission_players p3 WHERE LOWER(p3.player_name) = LOWER(p.player_name) ORDER BY p3.score DESC, p3.id DESC LIMIT 1) AS bestGrade,
          (SELECT p4.seat FROM mission_players p4 JOIN missions m4 ON m4.id = p4.mission_id WHERE LOWER(p4.player_name) = LOWER(p.player_name) ORDER BY m4.created_at DESC, p4.id DESC LIMIT 1) AS lastSeat
        FROM mission_players p JOIN missions m ON m.id = p.mission_id ${w.sql}
        GROUP BY LOWER(p.player_name) ORDER BY bestScore DESC, missions DESC, lastPlayedAt DESC LIMIT ?`).all(...w.params, limit);
    },
    getBan(ip, now = Date.now()) {
      if (!ip) return null;
      const row = selBan.get(String(ip));
      if (!row) return null;
      if (row.expiresAt != null && row.expiresAt <= now) { delBan.run(row.ip); return null; }
      return row;
    },
    listBans(now = Date.now()) {
      delExpiredBans.run(now);
      return selBans.all();
    },
    addBan({ ip, reason = '', expiresAt = null, createdBy = 'admin', now = Date.now() }) {
      upsertBan.run(String(ip), String(reason).slice(0, 200), now, expiresAt ?? null, String(createdBy).slice(0, 32));
    },
    removeBan(ip) {
      return { removed: delBan.run(String(ip || '')).changes > 0 };
    },
    listFilterWords() {
      return selWords.all();
    },
    addFilterWord(word, kind = 'block', now = Date.now()) {
      const clean = String(word || '').trim().toLowerCase().slice(0, 48);
      if (!clean || (kind !== 'block' && kind !== 'allow')) return false;
      upsertWord.run(clean, kind, now);
      return true;
    },
    removeFilterWord(word) {
      return { removed: delWord.run(String(word || '').trim().toLowerCase()).changes > 0 };
    },
    logSecurityEvent({ type, ip = null, roomCode = null, peerId = null, detail = null, createdAt = Date.now() }) {
      insSec.run(String(type).slice(0, 48), ip ? String(ip).slice(0, 64) : null, roomCode ? String(roomCode).slice(0, 16) : null, peerId ? String(peerId).slice(0, 32) : null, detail ? String(detail).slice(0, 300) : null, createdAt);
      pruneSec.run();
    },
    listSecurityEvents(limit = 100) {
      return selSec.all(Math.min(500, Math.max(1, Math.trunc(Number(limit)) || 100)));
    },
    logAdminAudit({ action, target = null, ip = null, detail = null, createdAt = Date.now() }) {
      insAudit.run(String(action).slice(0, 48), target ? String(target).slice(0, 64) : null, ip ? String(ip).slice(0, 64) : null, detail ? String(detail).slice(0, 300) : null, createdAt);
      pruneAudit.run();
    },
    listAdminAudit(limit = 100) {
      return selAudit.all(Math.min(500, Math.max(1, Math.trunc(Number(limit)) || 100)));
    },
    createSupportTicket({ screen, bugType, title, description, gameVersion = null, lang = null, playerName = null, roomCode = null, viewport = null, ip = null, createdAt = Date.now() }) {
      const info = insSupport.run(
        createdAt,
        String(screen).slice(0, 32),
        String(bugType).slice(0, 32),
        String(title).trim().slice(0, 120),
        String(description).trim().slice(0, 2000),
        'open',
        gameVersion ? String(gameVersion).slice(0, 24) : null,
        lang ? String(lang).slice(0, 12) : null,
        playerName ? String(playerName).slice(0, 40) : null,
        roomCode ? String(roomCode).slice(0, 16) : null,
        viewport ? String(viewport).slice(0, 32) : null,
        ip ? String(ip).slice(0, 64) : null,
      );
      return { id: Number(info.lastInsertRowid), createdAt };
    },
    listSupportTickets({ status = 'all', screen = 'all', bugType = 'all', limit = 100 } = {}) {
      const clauses = [], params = [];
      if (status && status !== 'all') { clauses.push('status = ?'); params.push(status); }
      if (screen && screen !== 'all') { clauses.push('screen = ?'); params.push(screen); }
      if (bugType && bugType !== 'all') { clauses.push('bug_type = ?'); params.push(bugType); }
      const sqlWhere = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
      const lim = Math.min(300, Math.max(1, Math.trunc(Number(limit)) || 100));
      return db.prepare(`SELECT id, created_at AS createdAt, screen, bug_type AS bugType, title, description, status, game_version AS gameVersion, lang, player_name AS playerName, room_code AS roomCode, viewport, ip FROM support_tickets ${sqlWhere} ORDER BY created_at DESC, id DESC LIMIT ?`).all(...params, lim);
    },
    updateSupportTicketStatus(id, status) {
      if (!['open', 'in_progress', 'resolved'].includes(status)) return { updated: false };
      return { updated: updSupportStatus.run(status, Math.trunc(Number(id)) || 0).changes > 0 };
    },
    deleteSupportTicket(id) {
      return { deleted: delSupport.run(Math.trunc(Number(id)) || 0).changes > 0 };
    },
    stats() {
      return {
        missionsRecorded: db.prepare('SELECT COUNT(*) AS n FROM missions').get().n,
        activeBans: db.prepare('SELECT COUNT(*) AS n FROM bans').get().n,
        securityEvents: db.prepare('SELECT COUNT(*) AS n FROM security_events').get().n,
        openSupportTickets: db.prepare("SELECT COUNT(*) AS n FROM support_tickets WHERE status != 'resolved'").get().n,
      };
    },
    close() { db.close(); },
  };
}
