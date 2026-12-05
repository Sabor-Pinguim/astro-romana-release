// Astro Romana room server: HTTP (/health, the test page and the JSON API) and the WebSocket relay at /ws.
// Run: npm start (PORT, ALLOWED_ORIGINS, DB_PATH and the limits in config.mjs come from the environment).
// Abuse limits (config.mjs): message size, nesting and rate per socket; connections and rooms per client IP; a
// byte budget for what each room keeps; a slow reader is dropped. One bad message closes only its own socket.
//
// HTTP API (CORS follows ALLOWED_ORIGINS):
//   GET  /api/rooms             public rooms that are still open to new players
//   GET  /api/rooms/:code       one room by code (private ones too): exists, full, hasPassword…
//   GET  /api/leaderboard       ?tab=missions|players &difficulty=all|easy|normal|hard &site=all|jezero|gale &limit=1..50
//   POST /api/leaderboard       a finished mission (the host sends it); deduplicated by its id. Optional fields:
//                               experiments [{ id, stars, bot? }], runSeed, scoreMultiplier (0.75 | 1 | 1.5)
//   POST /api/admin/restart     Authorization: Bearer <ADMIN_TOKEN>. Closes every room ("the room server
//                               restarted") and exits; systemd (Restart=always) starts it again with the code on
//                               disk. Off without ADMIN_TOKEN. From your machine: npm run server:restart

import { createHash, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';
import { loadConfig } from './config.mjs';
import { openDatabase } from './db.mjs';
import { createModerator } from './moderation.mjs';
import { RoomHub, sanitizeText } from './rooms.mjs';

// The server's own version (multiplayer/package.json), shown at /health. The VM's auto-update
// (deploy/auto-update.sh) restarts the server when the pulled version differs from the running one.
const SERVER_VERSION = JSON.parse(await readFile(new URL('./package.json', import.meta.url), 'utf8')).version;

// Files served over HTTP. The test page loads ../client/room-client.js, which resolves to /client/… here and
// to multiplayer/client/… when the page is opened from disk.
const STATIC = {
  '/': ['demo/index.html', 'text/html; charset=utf-8'],
  '/index.html': ['demo/index.html', 'text/html; charset=utf-8'],
  '/client/room-client.js': ['client/room-client.js', 'text/javascript; charset=utf-8'],
  '/admin': ['admin/index.html', 'text/html; charset=utf-8'],
  '/admin/': ['admin/index.html', 'text/html; charset=utf-8'],
  '/admin/index.html': ['admin/index.html', 'text/html; charset=utf-8'],
  '/admin/admin.css': ['admin/admin.css', 'text/css; charset=utf-8'],
  '/admin/admin.js': ['admin/admin.js', 'text/javascript; charset=utf-8'],
};
const OPEN = 1; // WebSocket.OPEN
const DIFFICULTIES = ['easy', 'normal', 'hard'];
const SITES = ['jezero', 'gale'];
const SEATS = ['helena', 'lucas', 'oscar', 'maya'];
const GRADES = ['S+', 'A', 'B', 'C', 'F'];
const MODES = ['solo', 'multiplayer'];
const EXPERIMENT_ID = /^[HLOM]-[OS][1-6]$/; // docs/minigames.md codes, e.g. H-S1, M-O3
const SCORE_MULTIPLIERS = [0.75, 1, 1.5]; // game-balance: easy, normal, hard (docs/experiments-implementation.md §4.6)
const MAX_SCORE = 100_000; // sanity cap on a submitted score (game scores are in the low thousands)

// onRestart: what POST /api/admin/restart does once it has answered (the entry point closes and exits). Without
// it, or without a long enough ADMIN_TOKEN, the endpoint does not exist.
export async function startServer(config = loadConfig(), { log = console.log, onRestart = null } = {}) {
  const db = openDatabase(config.DB_PATH);
  const moderator = createModerator({ db });
  const hub = new RoomHub(config, { log, moderator, db });
  const started = Date.now();
  const allowed = new Set(config.ALLOWED_ORIGINS);
  const posts = new Map(); // ip → { count, resetAt } for POST rate limiting
  const proxies = new Set(config.TRUSTED_PROXIES);
  const ipOf = req => clientIp(req, proxies);

  // The admin token, kept only as a hash and compared in constant time.
  const sha = text => createHash('sha256').update(String(text)).digest();
  const token = config.ADMIN_TOKEN || '';
  if (token && token.length < config.ADMIN_TOKEN_MIN_LEN) log(`admin: ADMIN_TOKEN is shorter than ${config.ADMIN_TOKEN_MIN_LEN} characters, so /api/admin/* stays off`);
  const adminHash = token.length >= config.ADMIN_TOKEN_MIN_LEN ? sha(token) : null;
  const adminFails = { count: 0, resetAt: 0 };
  const tokenMatches = header => { const m = /^Bearer\s+(\S+)$/.exec(header || ''); return !!m && !!adminHash && timingSafeEqual(sha(m[1]), adminHash); };

  // CORS: any origin when ALLOWED_ORIGINS is empty (local development), otherwise only the listed ones.
  // Admin & health endpoints also allow local admin panels (file:// or localhost) using Bearer token auth.
  const isLocalOrigin = o => o === 'null' || /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(o);
  function corsHeaders(req) {
    const origin = req.headers.origin;
    const headers = { Vary: 'Origin' };
    if (!origin) return headers;
    const isAdminOrHealth = req.url?.startsWith('/api/admin/') || req.url === '/health';
    if (!allowed.size || (isAdminOrHealth && isLocalOrigin(origin))) {
      headers['Access-Control-Allow-Origin'] = origin === 'null' ? '*' : origin;
    } else if (allowed.has(origin)) {
      headers['Access-Control-Allow-Origin'] = origin === 'null' ? '*' : origin;
    } else {
      return headers;
    }
    headers['Access-Control-Allow-Methods'] = 'GET, POST, PATCH, DELETE, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    headers['Access-Control-Max-Age'] = '600';
    return headers;
  }
  const originAllowed = req => !allowed.size || req.headers.origin === undefined || allowed.has(req.headers.origin);
  function rateLimited(req) {
    const ip = ipOf(req), now = Date.now();
    let entry = posts.get(ip);
    if (!entry || now >= entry.resetAt) { entry = { count: 0, resetAt: now + 60_000 }; posts.set(ip, entry); }
    return ++entry.count > config.API_RATE_PER_MIN;
  }
  const json = (req, res, status, body) => reply(res, status, 'application/json', JSON.stringify(body), corsHeaders(req));

  function readBody(req) {
    return new Promise((resolve, reject) => {
      let size = 0; const chunks = [];
      req.on('data', chunk => {
        size += chunk.length;
        if (size > config.MAX_API_BYTES) { reject(Object.assign(new Error('too large'), { status: 413 })); req.destroy(); return; }
        chunks.push(chunk);
      });
      req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(Object.assign(new Error('bad json'), { status: 400 })); } });
      req.on('error', reject);
    });
  }

  const SUPPORT_SCREENS = ['menu', 'lobby', 'planner', 'launchpad', 'cockpit', 'surface', 'minigame', 'results', 'other'];
  const SUPPORT_TYPES = ['visual', 'gameplay', 'multiplayer', 'audio', 'text', 'performance', 'other'];
  const SUPPORT_STATUSES = ['open', 'in_progress', 'resolved'];
  const supportRateByIp = new Map(); // ip → timestamps (ms)
  function supportAllowed(ip, now = Date.now()) {
    const key = ip || 'unknown';
    const arr = (supportRateByIp.get(key) || []).filter(ts => now - ts < 10 * 60 * 1000);
    if (arr.length >= 5) { supportRateByIp.set(key, arr); return false; }
    arr.push(now);
    supportRateByIp.set(key, arr);
    return true;
  }

  const http = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost'), path = url.pathname;
    if (req.method === 'OPTIONS') { res.writeHead(204, { ...corsHeaders(req), 'Content-Length': 0 }); return res.end(); }
    if (path.startsWith('/api/') || path === '/health') {
      try { return await handleApi(req, res, url, path); }
      catch (err) { return json(req, res, err.status || 500, { error: err.status ? err.message : 'server error' }); }
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return reply(res, 405, 'text/plain', 'method not allowed');
    const file = STATIC[path];
    if (!file) return reply(res, 404, 'text/plain', 'not found');
    try { reply(res, 200, file[1], await readFile(new URL(file[0], import.meta.url))); }
    catch { reply(res, 500, 'text/plain', 'file missing'); }
  });

  function requireAdmin(req, res) {
    if (!adminHash) { json(req, res, 404, { error: 'not found' }); return false; }
    const now = Date.now();
    if (now >= adminFails.resetAt) Object.assign(adminFails, { count: 0, resetAt: now + 60_000 });
    if (adminFails.count >= config.ADMIN_FAILS_PER_MIN) { json(req, res, 429, { error: 'rate limited' }); return false; }
    if (!tokenMatches(req.headers.authorization)) {
      adminFails.count++;
      log(`admin: auth refused (wrong or missing token)`);
      json(req, res, 401, { error: 'unauthorized' });
      return false;
    }
    return true;
  }

  async function handleApi(req, res, url, path) {
    const get = req.method === 'GET' || req.method === 'HEAD';
    if (path === '/health') {
      if (!get) return json(req, res, 405, { error: 'method not allowed' });
      return json(req, res, 200, { ok: true, version: SERVER_VERSION, protocol: config.PROTOCOL_VERSION, maintenance: hub.maintenanceMode, uptimeSec: Math.round((Date.now() - started) / 1000), ...hub.stats(), dbOk: true, ...db.stats() });
    }
    if (path.startsWith('/api/admin/')) {
      if (path === '/api/admin/restart' && !onRestart) return json(req, res, 404, { error: 'not found' });
      if (!requireAdmin(req, res)) return;
      const adminIp = ipOf(req);
      if (path === '/api/admin/overview' && get) {
        const mem = process.memoryUsage();
        return json(req, res, 200, {
          ok: true,
          version: SERVER_VERSION,
          protocol: config.PROTOCOL_VERSION,
          maintenance: hub.maintenanceMode,
          uptimeSec: Math.round((Date.now() - started) / 1000),
          memory: { rssMb: Math.round(mem.rss / 1048576), heapUsedMb: Math.round(mem.heapUsed / 1048576) },
          ...hub.stats(),
          ...db.stats(),
        });
      }
      if (path === '/api/admin/rooms' && get) {
        return json(req, res, 200, { rooms: hub.listAllRooms() });
      }
      const adminRoom = /^\/api\/admin\/rooms\/([^/]+)$/.exec(path);
      if (adminRoom && req.method === 'DELETE') {
        const code = decodeURIComponent(adminRoom[1]).toUpperCase();
        const closed = hub.adminCloseRoom(code, 'admin');
        if (closed) db.logAdminAudit({ action: 'close-room', target: code, ip: adminIp });
        return json(req, res, closed ? 200 : 404, closed ? { ok: true, code } : { error: 'room-not-found' });
      }
      const adminKick = /^\/api\/admin\/rooms\/([^/]+)\/kick$/.exec(path);
      if (adminKick && req.method === 'POST') {
        const code = decodeURIComponent(adminKick[1]).toUpperCase();
        const body = await readBody(req).catch(() => ({}));
        const peerId = typeof body?.peerId === 'string' ? body.peerId : '';
        const kicked = hub.adminKickPeer(code, peerId, 'kicked');
        if (kicked) db.logAdminAudit({ action: 'kick-peer', target: `${code}:${peerId}`, ip: adminIp, detail: body?.reason || null });
        return json(req, res, kicked ? 200 : 404, kicked ? { ok: true } : { error: 'peer-not-found' });
      }
      const adminChat = /^\/api\/admin\/rooms\/([^/]+)\/chat$/.exec(path);
      if (adminChat) {
        const code = decodeURIComponent(adminChat[1]).toUpperCase();
        if (get) {
          const data = hub.adminGetRoomChat(code);
          if (!data) return json(req, res, 404, { error: 'room-not-found' });
          db.logAdminAudit({ action: 'view-room-chat', target: code, ip: adminIp });
          return json(req, res, 200, { ok: true, ...data });
        }
        if (req.method === 'POST') {
          const body = await readBody(req).catch(() => ({}));
          const sent = hub.adminSendChat(code, body?.text, body?.name);
          if (!sent.ok) return json(req, res, sent.error === 'room-not-found' ? 404 : 400, { error: sent.error });
          db.logAdminAudit({ action: 'gm-chat', target: code, ip: adminIp, detail: `${sent.message.name}: ${sent.message.text}` });
          return json(req, res, 201, { ok: true, message: sent.message });
        }
      }
      if (path === '/api/admin/bans') {
        if (get) return json(req, res, 200, { bans: db.listBans() });
        if (req.method === 'POST') {
          const body = await readBody(req);
          const ip = typeof body?.ip === 'string' ? body.ip.trim().slice(0, 64) : '';
          if (!ip) return json(req, res, 400, { error: 'invalid-ip' });
          const mins = Number(body?.minutes);
          const expiresAt = Number.isFinite(mins) && mins > 0 ? Date.now() + mins * 60_000 : null;
          db.addBan({ ip, reason: body?.reason || '', expiresAt, createdBy: 'admin' });
          const dropped = hub.disconnectIp(ip, 'banned');
          db.logAdminAudit({ action: 'ban-ip', target: ip, ip: adminIp, detail: `${body?.reason || ''} (dropped=${dropped})` });
          return json(req, res, 201, { ok: true, ip, dropped });
        }
      }
      const adminBan = /^\/api\/admin\/bans\/([^/]+)$/.exec(path);
      if (adminBan && req.method === 'DELETE') {
        const ip = decodeURIComponent(adminBan[1]);
        const resDel = db.removeBan(ip);
        if (resDel.removed) db.logAdminAudit({ action: 'unban-ip', target: ip, ip: adminIp });
        return json(req, res, resDel.removed ? 200 : 404, resDel.removed ? { ok: true } : { error: 'not-found' });
      }
      if (path === '/api/admin/filters') {
        if (get) return json(req, res, 200, { words: db.listFilterWords() });
        if (req.method === 'POST') {
          const body = await readBody(req);
          const kind = body?.kind === 'allow' ? 'allow' : 'block';
          const ok = db.addFilterWord(body?.word, kind);
          if (!ok) return json(req, res, 400, { error: 'invalid-word' });
          moderator.reload();
          db.logAdminAudit({ action: `filter-add-${kind}`, target: String(body.word).trim().toLowerCase(), ip: adminIp });
          return json(req, res, 201, { ok: true });
        }
      }
      const adminFilter = /^\/api\/admin\/filters\/([^/]+)$/.exec(path);
      if (adminFilter && req.method === 'DELETE') {
        const word = decodeURIComponent(adminFilter[1]);
        const resDel = db.removeFilterWord(word);
        if (resDel.removed) {
          moderator.reload();
          db.logAdminAudit({ action: 'filter-remove', target: word, ip: adminIp });
        }
        return json(req, res, resDel.removed ? 200 : 404, resDel.removed ? { ok: true } : { error: 'not-found' });
      }
      if (path === '/api/admin/events' && get) {
        const limit = Math.min(200, Math.max(1, Math.trunc(Number(url.searchParams.get('limit'))) || 100));
        return json(req, res, 200, { security: db.listSecurityEvents(limit), audit: db.listAdminAudit(limit) });
      }
      if (path === '/api/admin/leaderboard' && get) {
        const q = url.searchParams;
        const difficulty = DIFFICULTIES.includes(q.get('difficulty')) ? q.get('difficulty') : 'all';
        const site = SITES.includes(q.get('site')) ? q.get('site') : 'all';
        const rawPlayers = q.get('players');
        const players = ['1', '2', '3', '4'].includes(rawPlayers) ? rawPlayers : 'all';
        const limit = Math.min(100, Math.max(1, Math.trunc(Number(q.get('limit'))) || 50));
        return json(req, res, 200, { entries: db.getMissionLeaderboard({ difficulty, site, players, limit }) });
      }
      const adminLb = /^\/api\/admin\/leaderboard\/([^/]+)$/.exec(path);
      if (adminLb && req.method === 'DELETE') {
        const id = decodeURIComponent(adminLb[1]);
        const resDel = db.deleteMission(id);
        if (resDel.deleted) db.logAdminAudit({ action: 'delete-mission', target: id, ip: adminIp });
        return json(req, res, resDel.deleted ? 200 : 404, resDel.deleted ? { ok: true } : { error: 'not-found' });
      }
      if (path === '/api/admin/support' && get) {
        const q = url.searchParams;
        const status = SUPPORT_STATUSES.includes(q.get('status')) ? q.get('status') : 'all';
        const screen = SUPPORT_SCREENS.includes(q.get('screen')) ? q.get('screen') : 'all';
        const bugType = SUPPORT_TYPES.includes(q.get('bugType')) ? q.get('bugType') : 'all';
        const limit = Math.min(200, Math.max(1, Math.trunc(Number(q.get('limit'))) || 100));
        return json(req, res, 200, { tickets: db.listSupportTickets({ status, screen, bugType, limit }) });
      }
      const adminSup = /^\/api\/admin\/support\/(\d+)$/.exec(path);
      if (adminSup) {
        const id = Number(adminSup[1]);
        if (req.method === 'PATCH') {
          const body = await readBody(req).catch(() => null);
          const status = String(body?.status || '').trim();
          if (!SUPPORT_STATUSES.includes(status)) return json(req, res, 400, { error: 'bad-status' });
          const resUpd = db.updateSupportTicketStatus(id, status);
          if (resUpd.updated) db.logAdminAudit({ action: 'support-status', target: `#${id}`, detail: status, ip: adminIp });
          return json(req, res, resUpd.updated ? 200 : 404, resUpd.updated ? { ok: true, id, status } : { error: 'not-found' });
        }
        if (req.method === 'DELETE') {
          const resDel = db.deleteSupportTicket(id);
          if (resDel.deleted) db.logAdminAudit({ action: 'support-delete', target: `#${id}`, ip: adminIp });
          return json(req, res, resDel.deleted ? 200 : 404, resDel.deleted ? { ok: true } : { error: 'not-found' });
        }
        return json(req, res, 405, { error: 'method not allowed' });
      }
      if (path === '/api/admin/maintenance' && req.method === 'POST') {
        const body = await readBody(req).catch(() => ({}));
        const enabled = body?.enabled === true;
        hub.setMaintenance(enabled);
        db.logAdminAudit({ action: 'maintenance', target: enabled ? 'on' : 'off', ip: adminIp });
        return json(req, res, 200, { ok: true, maintenance: hub.maintenanceMode });
      }
      if (path === '/api/admin/restart' && onRestart) {
        if (req.method !== 'POST') return json(req, res, 405, { error: 'method not allowed' });
        const stats = hub.stats();
        db.logAdminAudit({ action: 'restart', ip: adminIp, detail: `rooms=${stats.rooms},online=${stats.online}` });
        log(`admin: restart requested with ${stats.rooms} room(s) and ${stats.online} player(s) online`);
        json(req, res, 202, { ok: true, restarting: true, version: SERVER_VERSION, ...stats });
        setTimeout(onRestart, 50); // the reply goes out first
        return;
      }
      return json(req, res, 404, { error: 'not found' });
    }
    if (db.getBan(ipOf(req))) return json(req, res, 403, { error: 'banned' });
    if (path === '/api/rooms') {
      if (!get) return json(req, res, 405, { error: 'method not allowed' });
      return json(req, res, 200, { rooms: hub.listPublicRooms() });
    }
    const room = /^\/api\/rooms\/([^/]+)$/.exec(path);
    if (room) {
      if (!get) return json(req, res, 405, { error: 'method not allowed' });
      return json(req, res, 200, hub.inspectRoom(decodeURIComponent(room[1])));
    }
    if (path === '/api/leaderboard') {
      if (get) {
        if (url.searchParams.get('snapshot') === '1') {
          const snapshot = {};
          for (const tab of ['missions', 'players']) for (const difficulty of ['all', ...DIFFICULTIES]) for (const site of ['all', ...SITES]) {
            const filters = { difficulty, site, limit: 25 };
            snapshot[`${tab}:${difficulty}:${site}`] = tab === 'players' ? db.getPlayerLeaderboard(filters) : db.getMissionLeaderboard(filters);
          }
          return json(req, res, 200, { snapshot });
        }
        const q = url.searchParams, tab = q.get('tab') === 'players' ? 'players' : 'missions';
        const difficulty = DIFFICULTIES.includes(q.get('difficulty')) ? q.get('difficulty') : 'all';
        const site = SITES.includes(q.get('site')) ? q.get('site') : 'all';
        const rawPlayers = q.get('players');
        const players = ['1', '2', '3', '4'].includes(rawPlayers) ? rawPlayers : 'all';
        const limit = Math.min(50, Math.max(1, Math.trunc(Number(q.get('limit'))) || 25));
        const filters = { difficulty, site, players, limit };
        return json(req, res, 200, { tab, entries: tab === 'players' ? db.getPlayerLeaderboard(filters) : db.getMissionLeaderboard(filters) });
      }
      if (req.method !== 'POST') return json(req, res, 405, { error: 'method not allowed' });
      return json(req, res, 403, { error: 'server-managed' });
    }
    if (path === '/api/support') {
      if (req.method !== 'POST') return json(req, res, 405, { error: 'method not allowed' });
      const clientIp = ipOf(req);
      if (!supportAllowed(clientIp)) return json(req, res, 429, { error: 'rate-limited' });
      const body = await readBody(req).catch(() => null);
      if (!body || typeof body !== 'object') return json(req, res, 400, { error: 'bad-request' });
      const screen = SUPPORT_SCREENS.includes(body.screen) ? body.screen : null;
      const bugType = SUPPORT_TYPES.includes(body.bugType) ? body.bugType : null;
      const title = String(body.title || '').trim();
      const description = String(body.description || '').trim();
      if (!screen || !bugType || title.length < 3 || description.length < 5) {
        return json(req, res, 400, { error: 'invalid-fields' });
      }
      const created = db.createSupportTicket({
        screen,
        bugType,
        title,
        description,
        gameVersion: body.gameVersion,
        lang: body.lang,
        playerName: body.playerName,
        roomCode: body.roomCode,
        viewport: body.viewport,
        ip: clientIp,
      });
      return json(req, res, 201, { ok: true, id: created.id, createdAt: created.createdAt });
    }
    return json(req, res, 404, { error: 'not found' });
  }

  // maxPayload is a hard stop (the socket closes); messages above MAX_MESSAGE_BYTES but below it get a
  // polite `too-large` error instead.
  const wss = new WebSocketServer({ noServer: true, maxPayload: config.MAX_MESSAGE_BYTES * 4 });
  const connsByIp = new Map(); // ip → open sockets (counted from the upgrade until the socket closes)
  let sockets = 0;
  http.on('upgrade', (req, socket, head) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const origin = req.headers.origin; // browsers always send it ("null" from file://); other clients may not
    if (path !== '/ws' || (allowed.size && origin !== undefined && !allowed.has(origin))) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      return;
    }
    const ip = ipOf(req), fromIp = connsByIp.get(ip) ?? 0, perIp = config.MAX_CONNECTIONS_PER_IP;
    if (db.getBan(ip)) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      return;
    }
    if (sockets >= config.MAX_CONNECTIONS || (perIp > 0 && fromIp >= perIp)) {
      socket.end('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n');
      return;
    }
    sockets++;
    connsByIp.set(ip, fromIp + 1);
    socket.once('close', () => {
      sockets--;
      const left = (connsByIp.get(ip) ?? 1) - 1;
      if (left > 0) connsByIp.set(ip, left); else connsByIp.delete(ip);
    });
    wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req, ip));
  });

  wss.on('connection', (ws, req, ip) => {
    // Every send goes through here: a socket that cannot keep up (MAX_BUFFERED_BYTES queued) or fails is dropped
    // alone. Its peer goes offline and may resume, like any dropped connection.
    let dropped = false;
    const drop = why => {
      if (dropped) return;
      dropped = true;
      log(`ws ${ip}: dropped (${why})`);
      ws.terminate();
    };
    const sendText = text => {
      if (dropped || ws.readyState !== OPEN) return;
      if (ws.bufferedAmount > config.MAX_BUFFERED_BYTES) return drop('slow reader');
      try { ws.send(text); } catch (err) { drop(`send failed: ${err?.message}`); }
    };
    const conn = {
      ip,
      sendText,
      send: message => {
        let text;
        try { text = JSON.stringify(message); } catch (err) { log(`ws ${ip}: could not serialize a ${message?.t} message: ${err?.message}`); return; }
        sendText(text);
      },
    };
    const bucket = { tokens: config.RATE_BURST, at: Date.now(), warnedAt: 0 };
    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });
    ws.on('message', (raw, isBinary) => {
      const now = Date.now();
      bucket.tokens = Math.min(config.RATE_BURST, bucket.tokens + (now - bucket.at) / 1000 * config.RATE_PER_SEC);
      bucket.at = now;
      if (bucket.tokens < 1) { // drop; tell the client at most once a second
        if (now - bucket.warnedAt > 1000) { bucket.warnedAt = now; conn.send({ t: 'error', code: 'rate-limited' }); }
        return;
      }
      bucket.tokens -= 1;
      if (isBinary) return conn.send({ t: 'error', code: 'bad-message' });
      if (raw.length > config.MAX_MESSAGE_BYTES) return conn.send({ t: 'error', code: 'too-large' });
      let msg;
      try { msg = JSON.parse(raw); } catch { return conn.send({ t: 'error', code: 'bad-message' }); }
      if (tooDeep(msg, config.MAX_JSON_DEPTH)) return conn.send({ t: 'error', code: 'bad-message' });
      // One message that makes the hub throw closes that socket only; the other rooms and players carry on.
      try { hub.handle(conn, msg); }
      catch (err) {
        log(`ws ${ip}: a ${typeof msg?.t === 'string' ? msg.t.slice(0, 32) : '?'} message failed: ${err?.message}`);
        if (!dropped) { dropped = true; ws.close(1011, 'server error'); }
      }
    });
    ws.on('close', () => {
      try { hub.disconnect(conn); } catch (err) { log(`ws ${ip}: disconnect failed: ${err?.message}`); }
    });
    ws.on('error', () => {}); // 'close' follows
  });

  // Heartbeat: a socket that missed the last ping is gone (closing it frees the seat after the grace period).
  const ping = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) { ws.terminate(); continue; }
      ws.isAlive = false;
      ws.ping();
    }
  }, config.PING_INTERVAL_MS);
  const sweep = setInterval(() => {
    try { hub.sweep(); } catch (err) { log(`sweep failed: ${err?.message}`); }
    const now = Date.now();
    for (const [ip, entry] of posts) if (now >= entry.resetAt) posts.delete(ip);
  }, config.SWEEP_INTERVAL_MS);

  await new Promise(resolve => http.listen(config.PORT, config.HOST || undefined, resolve));
  const { port } = http.address();

  async function close(reason = 'server') {
    clearInterval(ping);
    clearInterval(sweep);
    hub.closeAll(reason);
    for (const ws of wss.clients) ws.close(1001, 'server closing'); // flushes the `closed` messages first
    await Promise.race([new Promise(resolve => wss.close(() => resolve())), new Promise(resolve => setTimeout(resolve, 2000))]);
    for (const ws of wss.clients) ws.terminate();
    http.closeAllConnections();
    await new Promise(resolve => http.close(() => resolve()));
    db.close();
  }

  return { port, url: `ws://localhost:${port}/ws`, http: `http://localhost:${port}`, hub, db, close };
}

const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

// The client's address. Behind Caddy on the same machine every connection comes from loopback, so there the
// rightmost X-Forwarded-For entry (the address Caddy saw) is the client; from any other peer the header is ignored.
// `trusted`: the TRUSTED_PROXIES set ('*' = every peer).
export function clientIp(req, trusted) {
  const peer = req.socket?.remoteAddress || '?';
  if (!trusted.has('*') && !trusted.has(peer)) return peer;
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',').map(s => s.trim()).filter(Boolean);
  return forwarded.at(-1)?.slice(0, 64) || peer;
}

// True when a parsed JSON value nests objects/arrays deeper than `max`. Iterative: a 6000-level message must not
// overflow the stack here (nor later in JSON.stringify, which is why it is refused).
export function tooDeep(value, max) {
  const stack = [[value, 1]];
  while (stack.length) {
    const [v, depth] = stack.pop();
    if (v === null || typeof v !== 'object') continue;
    if (depth > max) return true;
    for (const child of Object.values(v)) if (child !== null && typeof child === 'object') stack.push([child, depth + 1]);
  }
  return false;
}

// A submitted mission, cleaned up; null when anything is out of range.
export function validateMission(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const id = typeof body.id === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(body.id) ? body.id : null;
  if (!id || !MODES.includes(body.mode) || !SITES.includes(body.site) || !DIFFICULTIES.includes(body.difficulty) || !GRADES.includes(body.grade)) return null;
  if (!isInt(body.teamScore, 0, MAX_SCORE) || !isInt(body.tasksDone, 0, 16) || !isInt(body.tasksTotal, 0, 16) || body.tasksDone > body.tasksTotal) return null;
  if (!isInt(body.strandedCount ?? 0, 0, 4)) return null;
  if (!Array.isArray(body.players) || body.players.length < 1 || body.players.length > 4) return null;
  const players = [];
  for (const p of body.players) {
    const playerName = sanitizeText(p?.playerName, 20);
    if (playerName.length < 2 || !SEATS.includes(p.seat) || !GRADES.includes(p.grade) || !isInt(p.score, 0, MAX_SCORE)) return null;
    players.push({ playerName, seat: p.seat, score: p.score, grade: p.grade, stranded: p.stranded === true });
  }
  if (new Set(players.map(p => p.seat)).size !== players.length) return null;
  const roomCode = typeof body.roomCode === 'string' && /^[A-Za-z0-9]{1,8}$/.test(body.roomCode) ? body.roomCode.toUpperCase() : null;
  // Optional since the experiment draw: the drawn experiments with their stars (bot: done by the AI), the run
  // seed and the difficulty score multiplier. Older clients send none of them.
  let experiments = null;
  if (body.experiments != null) {
    if (!Array.isArray(body.experiments) || body.experiments.length > 16) return null;
    experiments = [];
    for (const e of body.experiments) {
      if (!e || typeof e.id !== 'string' || !EXPERIMENT_ID.test(e.id) || !isInt(e.stars, 0, 3)) return null;
      experiments.push(e.bot === true ? { id: e.id, stars: e.stars, bot: true } : { id: e.id, stars: e.stars });
    }
    if (new Set(experiments.map(e => e.id)).size !== experiments.length) return null;
  }
  if (body.runSeed != null && !isInt(body.runSeed, 0, 2 ** 31)) return null;
  if (body.scoreMultiplier != null && !SCORE_MULTIPLIERS.includes(body.scoreMultiplier)) return null;
  return { id, roomCode, mode: body.mode, site: body.site, difficulty: body.difficulty, grade: body.grade, teamScore: body.teamScore, tasksDone: body.tasksDone, tasksTotal: body.tasksTotal, strandedCount: body.strandedCount ?? 0, players,
    experiments, runSeed: body.runSeed ?? null, scoreMultiplier: body.scoreMultiplier ?? null, createdAt: Date.now() };
}

function reply(res, status, type, body, extra = {}) {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', ...extra });
  res.end(body);
}

// Entry point (npm start).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const config = loadConfig();
  // An admin restart closes every room (players see "the room server restarted") and exits; under systemd
  // (Restart=always) the server is back in a couple of seconds, with whatever code the VM has pulled.
  const server = await startServer(config, {
    onRestart: async () => { await server.close('server'); console.log('admin restart: exiting'); process.exit(0); },
  });
  console.log(`room server on ${config.HOST || '*'}:${server.port} · test page ${server.http}/ · db ${config.DB_PATH} · origins ${config.ALLOWED_ORIGINS.join(', ') || 'any'}`);
  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.once(signal, async () => { await server.close('server'); process.exit(0); }); // Cloud Run sends SIGTERM
  }
}
