// Room logic, without networking. A connection is any object with send(message); the server wraps a WebSocket
// in one, the tests use plain arrays. Time comes from `now` so the tests can move the clock.
//
// The hub knows rooms, seats, presence and the room phase. It never reads game data: `state`, `event`, `act`,
// `pose` and `send` payloads are relayed as they are. It stamps the sender ({id, seat}) on what it relays, so a
// host can check who may do an action without trusting the client.
//
// Memory: what a room keeps (the last `state` of each key, the last pose of each peer) is kept as JSON text, which
// costs what the client sent; parsed objects can take 20× more. The server checks size and nesting before `handle`.
// A connection may carry `ip` (the server sets it) for the per-IP room limits, and `sendText(json)` so a broadcast
// is serialized once.

import { randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';
import { createMissionState, startExperiment, finishExperiment, computeMissionResult } from './mission.mjs';

const NAME = /^[A-Za-z0-9_-]{1,32}$/; // seats, phases and state keys
const isName = v => typeof v === 'string' && NAME.test(v);
const isNameList = (v, max) => Array.isArray(v) && v.length >= 1 && v.length <= max && v.every(isName) && new Set(v).size === v.length;
const isPlainObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const stamp = peer => ({ id: peer.id, seat: peer.seat });

// Free text typed by players (room titles): no control characters, one space between words, a length cap.
export const sanitizeText = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';
function hashPassword(pw) { const salt = randomBytes(16); return { salt, hash: scryptSync(pw, salt, 32) }; }
function verifyPassword(pw, rec) { return timingSafeEqual(scryptSync(pw, rec.salt, 32), rec.hash); }

const ENTRY = new Set(['create', 'join', 'resume']);

export class RoomHub {
  constructor(config, { now = Date.now, log = () => {}, moderator = null, db = null, onSecurityEvent = null } = {}) {
    this.config = config;
    this.now = now;
    this.log = log;
    this.moderator = moderator;
    this.db = db;
    this.onSecurityEvent = onSecurityEvent;
    this.maintenanceMode = false;
    this.rooms = new Map(); // code → room
    this.links = new Map(); // connection → { room, peer }
    this.roomsByIp = new Map(); // ip → rooms created from it that are still open
    this.createsByIp = new Map(); // ip → { count, resetAt }: rooms created in the current minute
  }

  setMaintenance(enabled) {
    this.maintenanceMode = !!enabled;
  }

  security(type, { ip = null, roomCode = null, peerId = null, detail = null } = {}) {
    const ev = { type, ip, roomCode, peerId, detail, createdAt: this.now() };
    this.db?.logSecurityEvent(ev);
    this.onSecurityEvent?.(ev);
  }

  stats() {
    let peers = 0, online = 0;
    for (const room of this.rooms.values()) for (const p of room.peers.values()) { peers++; if (p.conn) online++; }
    return { rooms: this.rooms.size, peers, online };
  }

  // One parsed message from a connection.
  handle(conn, msg) {
    if (!isPlainObject(msg) || typeof msg.t !== 'string') return fail(conn, 'bad-message');
    const { t } = msg, link = this.links.get(conn);
    if (ENTRY.has(t)) {
      if (msg.v !== this.config.PROTOCOL_VERSION) return fail(conn, 'bad-version', t);
      if (link) return fail(conn, 'already-in-room', t);
      return this[`on_${t}`](conn, msg);
    }
    // Own handlers only: `__proto__`, `constructor` or `toString` must not reach Object.prototype.
    const handler = Object.hasOwn(IN_ROOM, t) ? IN_ROOM[t] : null;
    if (!handler) return fail(conn, 'bad-message', t.slice(0, 32));
    if (!link) return fail(conn, 'not-in-room', t);
    return handler.call(this, link.room, link.peer, msg, conn);
  }

  // The connection closed: the peer stays in the room, offline, until it resumes or the grace period ends.
  disconnect(conn) {
    const link = this.links.get(conn);
    if (!link) return;
    this.links.delete(conn);
    link.peer.conn = null;
    link.peer.offlineSince = this.now();
    this.broadcastPeers(link.room);
  }

  // Called every second or so: drops peers whose grace ended and rooms past their lifetime.
  sweep() {
    const now = this.now(), { RESUME_GRACE_MS, ROOM_TTL_MS } = this.config;
    for (const room of [...this.rooms.values()]) {
      if (now - room.createdAt >= ROOM_TTL_MS) { this.closeRoom(room, 'expired'); continue; }
      for (const peer of [...room.peers.values()]) {
        if (!peer.conn && now - peer.offlineSince >= RESUME_GRACE_MS) {
          this.removePeer(room, peer);
          if (!this.rooms.has(room.code)) break; // the host left: room closed
        }
      }
    }
    for (const [ip, entry] of this.createsByIp) if (now >= entry.resetAt) this.createsByIp.delete(ip);
  }

  closeAll(reason) {
    for (const room of [...this.rooms.values()]) this.closeRoom(room, reason);
  }

  // ---- entry messages ---------------------------------------------------------------------------------------

  on_create(conn, msg) {
    const c = this.config;
    if (this.maintenanceMode) return fail(conn, 'maintenance', 'create');
    if (c.MIN_CLIENT_VERSION && !clientVersionOk(msg.clientVersion, c.MIN_CLIENT_VERSION)) return fail(conn, 'client-outdated', 'create');
    if (this.rooms.size >= c.MAX_ROOMS) return fail(conn, 'too-many-rooms', 'create');
    // Per IP: rooms still open and rooms created this minute. Same code as a full server, which the game shows.
    const ip = conn.ip ?? null, now = this.now();
    let creates = ip ? this.createsByIp.get(ip) : null;
    if (ip && (!creates || now >= creates.resetAt)) this.createsByIp.set(ip, creates = { count: 0, resetAt: now + 60_000 });
    const over = (n, max) => max > 0 && n >= max; // 0 = no limit
    if (ip && (over(this.roomsByIp.get(ip) ?? 0, c.MAX_ROOMS_PER_IP) || over(creates.count, c.ROOM_CREATES_PER_IP_PER_MIN))) return fail(conn, 'too-many-rooms', 'create');
    const seats = msg.seats ?? c.DEFAULT_SEATS, joinable = msg.joinable ?? c.DEFAULT_JOINABLE, phase = msg.phase ?? c.DEFAULT_PHASE;
    if (!isNameList(seats, c.MAX_PEERS)) return fail(conn, 'bad-seat', 'create');
    if (!isNameList(joinable, c.MAX_PHASES) || !isName(phase)) return fail(conn, 'bad-message', 'create');
    const seat = msg.seat ?? seats[0];
    if (!seats.includes(seat)) return fail(conn, 'bad-seat', 'create');
    const meta = this.checkMeta(msg.meta);
    if (meta === undefined) return fail(conn, 'bad-message', 'create');
    if (this.moderator && meta?.name != null) {
      const nc = this.moderator.checkName(meta.name, 20);
      if (!nc.ok) {
        this.security('name-blocked', { ip, detail: `${nc.reason}:${nc.matched}` });
        return fail(conn, 'name-not-allowed', 'create');
      }
      meta.name = nc.clean;
    }
    if (this.moderator && msg.name != null) {
      const rc = this.moderator.checkName(msg.name, c.MAX_ROOM_NAME_LEN, { allowReserved: true });
      if (!rc.ok) {
        this.security('room-name-blocked', { ip, detail: `${rc.reason}:${rc.matched}` });
        return fail(conn, 'room-name-not-allowed', 'create');
      }
    }
    if (msg.password != null && typeof msg.password !== 'string') return fail(conn, 'bad-message', 'create');
    const code = this.newCode(), hostName = sanitizeText(meta?.name, 20);
    const room = {
      code, createdAt: now, ip, seats: [...seats], joinable: [...joinable], phase,
      name: sanitizeText(msg.name, c.MAX_ROOM_NAME_LEN) || (hostName ? `${hostName}'s Crew` : `Mission ${code}`),
      isPrivate: msg.isPrivate === true,
      passwordHash: msg.password ? hashPassword(msg.password.slice(0, c.MAX_PASSWORD_LEN)) : null,
      hostId: null, peers: new Map(),
      state: new Map(), stateBytes: 0, // key → JSON text
      poses: new Map(), // peer id → JSON text
      chat: [], // recent chat messages
      mission: null, // authoritative mission state
      setup: null, // { site, difficulty } from the `setup` state, for the room browser
    };
    const host = this.addPeer(room, conn, seat, meta);
    room.hostId = host.id;
    this.rooms.set(room.code, room);
    if (ip) { creates.count++; this.roomsByIp.set(ip, (this.roomsByIp.get(ip) ?? 0) + 1); }
    this.log(`room ${room.code} created (${this.rooms.size} open)`);
    conn.send(this.welcome('created', room, host));
  }

  on_join(conn, msg) {
    const c = this.config;
    if (c.MIN_CLIENT_VERSION && !clientVersionOk(msg.clientVersion, c.MIN_CLIENT_VERSION)) return fail(conn, 'client-outdated', 'join');
    const room = this.rooms.get(normalizeCode(msg.code));
    if (!room) return fail(conn, 'room-not-found', 'join');
    if (!room.joinable.includes(room.phase)) return fail(conn, 'in-progress', 'join');
    const taken = new Set([...room.peers.values()].map(p => p.seat));
    if (taken.size >= room.seats.length) return fail(conn, 'room-full', 'join');
    if (room.passwordHash) {
      if (typeof msg.password !== 'string' || !msg.password) return fail(conn, 'password-required', 'join');
      if (!verifyPassword(msg.password.slice(0, this.config.MAX_PASSWORD_LEN), room.passwordHash)) return fail(conn, 'wrong-password', 'join');
    }
    let seat = msg.seat;
    if (seat == null) seat = room.seats.find(s => !taken.has(s));
    else if (!room.seats.includes(seat)) return fail(conn, 'bad-seat', 'join');
    else if (taken.has(seat)) return fail(conn, 'seat-taken', 'join');
    const meta = this.checkMeta(msg.meta);
    if (meta === undefined) return fail(conn, 'bad-message', 'join');
    if (this.moderator && meta?.name != null) {
      const nc = this.moderator.checkName(meta.name, 20);
      if (!nc.ok) {
        this.security('name-blocked', { ip: conn.ip ?? null, roomCode: room.code, detail: `${nc.reason}:${nc.matched}` });
        return fail(conn, 'name-not-allowed', 'join');
      }
      meta.name = nc.clean;
    }
    const peer = this.addPeer(room, conn, seat, meta);
    conn.send(this.welcome('joined', room, peer));
    this.broadcastPeers(room, peer);
  }

  on_resume(conn, msg) {
    const room = this.rooms.get(normalizeCode(msg.code));
    if (!room) return fail(conn, 'room-not-found', 'resume');
    const peer = typeof msg.id === 'string' ? room.peers.get(msg.id) : null;
    if (!peer || typeof msg.token !== 'string' || msg.token !== peer.token) return fail(conn, 'bad-token', 'resume');
    if (peer.conn && peer.conn !== conn) { // the old connection is still open (e.g. a second tab): it loses the seat
      this.links.delete(peer.conn);
      peer.conn.send({ t: 'closed', reason: 'replaced' });
    }
    peer.conn = conn;
    peer.offlineSince = null;
    this.links.set(conn, { room, peer });
    conn.send(this.welcome('resumed', room, peer));
    this.broadcastPeers(room, peer);
  }

  // ---- helpers ----------------------------------------------------------------------------------------------

  addPeer(room, conn, seat, meta) {
    let id;
    do id = randomBytes(4).toString('hex'); while (room.peers.has(id));
    const peer = { id, seat, meta, token: randomBytes(18).toString('base64url'), conn, offlineSince: null };
    room.peers.set(id, peer);
    this.links.set(conn, { room, peer });
    return peer;
  }

  removePeer(room, peer) {
    if (peer.conn) this.links.delete(peer.conn);
    room.peers.delete(peer.id);
    room.poses.delete(peer.id);
    if (room.peers.size === 0) {
      this.closeRoom(room, 'host-left');
      return;
    }
    if (peer.id === room.hostId) {
      const nextHost = [...room.peers.values()].find(p => p.conn) ?? room.peers.values().next().value;
      room.hostId = nextHost.id;
    }
    this.broadcastPeers(room);
  }

  closeRoom(room, reason) {
    for (const peer of room.peers.values()) {
      if (!peer.conn) continue;
      this.links.delete(peer.conn);
      peer.conn.send({ t: 'closed', reason });
    }
    this.rooms.delete(room.code);
    if (room.ip) {
      const left = (this.roomsByIp.get(room.ip) ?? 1) - 1;
      if (left > 0) this.roomsByIp.set(room.ip, left); else this.roomsByIp.delete(room.ip);
    }
    this.log(`room ${room.code} closed: ${reason} (${this.rooms.size} open)`);
  }

  newCode() {
    const { CODE_ALPHABET: abc, CODE_LENGTH: n } = this.config;
    for (;;) {
      let code = '';
      for (let i = 0; i < n; i++) code += abc[randomInt(abc.length)];
      if (!this.rooms.has(code)) return code;
    }
  }

  // undefined = invalid; null = no meta.
  checkMeta(meta) {
    if (meta == null) return null;
    if (!isPlainObject(meta)) return undefined;
    return JSON.stringify(meta).length <= this.config.MAX_META_BYTES ? meta : undefined;
  }

  peerList(room) {
    return [...room.peers.values()].map(p => ({ id: p.id, seat: p.seat, host: p.id === room.hostId, online: !!p.conn, meta: p.meta }));
  }

  summary(room) {
    const host = room.peers.get(room.hostId);
    return {
      code: room.code, name: room.name, hostName: sanitizeText(host?.meta?.name, 20),
      players: room.peers.size, maxPlayers: room.seats.length, phase: room.phase,
      site: room.setup?.site ?? null, difficulty: room.setup?.difficulty ?? null,
      hasPassword: !!room.passwordHash, createdAt: room.createdAt,
    };
  }

  // Rooms shown in the browser: public and still open to new players. Never includes the password.
  listPublicRooms() {
    return [...this.rooms.values()].filter(r => !r.isPrivate && r.joinable.includes(r.phase)).map(r => this.summary(r)).sort((a, b) => b.createdAt - a.createdAt);
  }

  // One room by code (private ones too, so the client knows whether to ask for a password).
  inspectRoom(code) {
    const room = this.rooms.get(normalizeCode(code));
    if (!room) return { exists: false };
    return { exists: true, ...this.summary(room), isPrivate: room.isPrivate, joinable: room.joinable.includes(room.phase), full: room.peers.size >= room.seats.length };
  }

  welcome(t, room, peer) {
    return {
      t, code: room.code, you: { id: peer.id, seat: peer.seat, token: peer.token },
      roomName: room.name, isPrivate: room.isPrivate, hasPassword: !!room.passwordHash,
      host: room.hostId, seats: room.seats, joinable: room.joinable, phase: room.phase,
      peers: this.peerList(room),
      // Parsed only for this message: the room keeps the text.
      state: Object.fromEntries([...room.state].map(([key, text]) => [key, JSON.parse(text)])),
      poses: [...room.poses].filter(([id]) => id !== peer.id).map(([id, text]) => ({ from: stamp(room.peers.get(id)), data: JSON.parse(text) })),
      chat: room.chat || [],
    };
  }

  listAllRooms() {
    return [...this.rooms.values()].map(r => ({
      ...this.summary(r),
      isPrivate: r.isPrivate,
      joinable: r.joinable.includes(r.phase),
      chatCount: r.chat.length,
      peers: [...r.peers.values()].map(p => ({
        id: p.id,
        seat: p.seat,
        host: p.id === r.hostId,
        online: !!p.conn,
        ip: p.conn?.ip || null,
        name: sanitizeText(p.meta?.name, 20),
      })),
      mission: r.mission ? {
        id: r.mission.id,
        site: r.mission.site,
        difficulty: r.mission.difficulty,
        done: r.mission.results.size,
        total: r.mission.experiments.length,
        finished: r.mission.finished,
      } : null,
    })).sort((a, b) => b.createdAt - a.createdAt);
  }

  adminCloseRoom(code, reason = 'admin') {
    const room = this.rooms.get(normalizeCode(code));
    if (!room) return false;
    this.closeRoom(room, reason);
    return true;
  }

  adminKickPeer(code, peerId, reason = 'kicked') {
    const room = this.rooms.get(normalizeCode(code));
    if (!room) return false;
    const target = room.peers.get(peerId);
    if (!target) return false;
    const targetConn = target.conn;
    this.removePeer(room, target);
    targetConn?.send({ t: 'closed', reason });
    return true;
  }

  adminGetRoomChat(code) {
    const room = this.rooms.get(normalizeCode(code));
    if (!room) return null;
    return {
      code: room.code,
      name: room.name,
      phase: room.phase,
      messages: room.chat.slice(),
    };
  }

  adminSendChat(code, rawText, rawName = 'GM') {
    const room = this.rooms.get(normalizeCode(code));
    if (!room) return { ok: false, error: 'room-not-found' };
    const maxLen = this.config.CHAT_MAX_LEN ?? 200;
    const text = sanitizeText(rawText, maxLen);
    if (!text) return { ok: false, error: 'empty-message' };
    const name = sanitizeText(rawName, 20) || 'GM';
    const now = this.now();
    const message = {
      id: `gm-${now}-${randomBytes(2).toString('hex')}`,
      from: { id: 'gm', seat: 'gm', host: false, meta: { name } },
      name,
      seat: 'gm',
      text,
      ts: now,
      censored: false,
      gm: true,
    };
    room.chat.push(message);
    const maxHist = this.config.CHAT_HISTORY ?? 30;
    if (room.chat.length > maxHist) room.chat.splice(0, room.chat.length - maxHist);
    this.sendTo(room, () => true, { t: 'chat', message });
    return { ok: true, message };
  }

  disconnectIp(ip, reason = 'banned') {
    if (!ip) return 0;
    let count = 0;
    for (const [conn, link] of [...this.links.entries()]) {
      if (conn.ip !== ip) continue;
      count++;
      this.removePeer(link.room, link.peer);
      conn.send({ t: 'closed', reason });
    }
    return count;
  }

  broadcastPeers(room, except = null) {
    this.sendTo(room, p => p !== except, { t: 'peers', host: room.hostId, seats: room.seats, peers: this.peerList(room) });
  }

  // Serialized once for every connection that takes text (the server's); the tests' connections take objects.
  sendTo(room, filter, message) {
    let text = null;
    for (const peer of room.peers.values()) {
      if (!peer.conn || !filter(peer)) continue;
      if (peer.conn.sendText) peer.conn.sendText(text ??= JSON.stringify(message));
      else peer.conn.send(message);
    }
  }
}

// In-room messages: (room, peer, msg, conn). `this` is the hub.
const IN_ROOM = {
  leave(room, peer, msg, conn) {
    this.removePeer(room, peer);
    conn.send({ t: 'left' });
  },

  // Host only: removes another player. Their seat frees (the host's game gives it to the AI), their session can no
  // longer resume, and their connection hears { t: 'closed', reason: 'kicked' }. They may join again with the code.
  kick(room, peer, msg, conn) {
    if (peer.id !== room.hostId) return fail(conn, 'not-host', 'kick');
    const target = typeof msg.id === 'string' ? room.peers.get(msg.id) : null;
    if (!target) return fail(conn, 'peer-not-found', 'kick');
    if (target === peer) return fail(conn, 'bad-message', 'kick');
    const targetConn = target.conn;
    this.removePeer(room, target);
    targetConn?.send({ t: 'closed', reason: 'kicked' });
    this.log(`room ${room.code}: ${target.id} kicked`);
  },

  seat(room, peer, msg, conn) {
    if (!room.joinable.includes(room.phase)) return fail(conn, 'in-progress', 'seat');
    if (!room.seats.includes(msg.seat)) return fail(conn, 'bad-seat', 'seat');
    if (msg.seat !== peer.seat && [...room.peers.values()].some(p => p.seat === msg.seat)) return fail(conn, 'seat-taken', 'seat');
    peer.seat = msg.seat;
    this.broadcastPeers(room);
  },

  meta(room, peer, msg, conn) {
    const meta = this.checkMeta(msg.meta);
    if (meta === undefined) return fail(conn, 'bad-message', 'meta');
    if (this.moderator && meta?.name != null) {
      const nc = this.moderator.checkName(meta.name, 20);
      if (!nc.ok) {
        this.security('name-blocked', { ip: conn.ip ?? null, roomCode: room.code, peerId: peer.id, detail: `${nc.reason}:${nc.matched}` });
        return fail(conn, 'name-not-allowed', 'meta');
      }
      meta.name = nc.clean;
    }
    peer.meta = meta;
    this.broadcastPeers(room);
  },

  phase(room, peer, msg, conn) {
    if (peer.id !== room.hostId) return fail(conn, 'not-host', 'phase');
    if (!isName(msg.phase)) return fail(conn, 'bad-message', 'phase');
    room.phase = msg.phase;
    this.sendTo(room, p => p !== peer, { t: 'phase', phase: room.phase });
  },

  // Host → guests. The last value of each key is kept and handed to whoever joins or resumes; null deletes it.
  state(room, peer, msg, conn) {
    if (peer.id !== room.hostId) return fail(conn, 'not-host', 'state');
    if (!isName(msg.key) || msg.data === undefined) return fail(conn, 'bad-message', 'state');
    const old = room.state.get(msg.key);
    if (msg.data === null) {
      room.state.delete(msg.key);
      room.stateBytes -= old?.length ?? 0;
    } else {
      if (old === undefined && room.state.size >= this.config.MAX_STATE_KEYS) return fail(conn, 'too-many-keys', 'state');
      const text = JSON.stringify(msg.data), bytes = room.stateBytes - (old?.length ?? 0) + text.length;
      if (bytes > this.config.MAX_ROOM_STATE_BYTES) return fail(conn, 'too-large', 'state');
      room.state.set(msg.key, text);
      room.stateBytes = bytes;
    }
    if (msg.key === 'setup') {
      const s = msg.data, str = v => (typeof v === 'string' ? v.slice(0, 32) : null);
      room.setup = isPlainObject(s) ? { site: str(s.site), difficulty: str(s.difficulty) } : null;
    }
    this.sendTo(room, p => p !== peer, { t: 'state', key: msg.key, data: msg.data });
  },

  // Host → guests, one-shot (toasts, sounds, results). Not kept.
  event(room, peer, msg, conn) {
    if (peer.id !== room.hostId) return fail(conn, 'not-host', 'event');
    this.sendTo(room, p => p !== peer, { t: 'event', data: msg.data });
  },

  // Guest → host: an intent the host validates and applies.
  act(room, peer, msg, conn) {
    if (peer.id === room.hostId) return fail(conn, 'not-guest', 'act');
    const host = room.peers.get(room.hostId);
    if (!host?.conn) return fail(conn, 'host-offline', 'act');
    host.conn.send({ t: 'act', from: stamp(peer), data: msg.data });
  },

  // Anyone → the others. The last pose of each peer is kept for whoever joins or resumes.
  pose(room, peer, msg, conn) {
    const data = msg.data ?? null;
    if (data && typeof data === 'object' && typeof data.x === 'number' && typeof data.z === 'number') {
      const maxC = this.config.MAX_POSE_COORD ?? 500;
      if (!Number.isFinite(data.x) || !Number.isFinite(data.z) || Math.abs(data.x) > maxC || Math.abs(data.z) > maxC) {
        this.security('pose-anomaly', { ip: conn?.ip ?? null, roomCode: room.code, peerId: peer.id, detail: `out-of-bounds:${data.x},${data.z}` });
        return;
      }
      const now = this.now();
      if (peer.lastPose && now - peer.lastPose.at > 50) {
        const dt = (now - peer.lastPose.at) / 1000;
        const dist = Math.hypot(data.x - peer.lastPose.x, data.z - peer.lastPose.z);
        const speed = dist / dt;
        if (speed > (this.config.MAX_POSE_SPEED_MPS ?? 45) && dist > 15) {
          if (!peer.lastPoseWarnAt || now - peer.lastPoseWarnAt > 5000) {
            peer.lastPoseWarnAt = now;
            this.security('pose-anomaly', { ip: conn?.ip ?? null, roomCode: room.code, peerId: peer.id, detail: `speed=${Math.round(speed)}m/s` });
          }
        }
      }
      peer.lastPose = { x: data.x, z: data.z, at: now };
    }
    room.poses.set(peer.id, JSON.stringify(data));
    this.sendTo(room, p => p !== peer, { t: 'pose', from: stamp(peer), data });
  },

  // Native moderated room chat: server censors offending words, enforces cooldown/flood, keeps history.
  chat(room, peer, msg, conn) {
    const now = this.now(), c = this.config;
    if (peer.lastChatAt && now - peer.lastChatAt < (c.CHAT_COOLDOWN_MS ?? 500)) {
      return fail(conn, 'chat-rate-limited', 'chat');
    }
    const win = c.CHAT_FLOOD_WINDOW_MS ?? 6000;
    peer.chatTimes = (peer.chatTimes || []).filter(ts => now - ts < win);
    if (peer.chatTimes.length >= (c.CHAT_FLOOD_MAX ?? 5)) {
      return fail(conn, 'chat-rate-limited', 'chat');
    }
    const maxLen = c.CHAT_MAX_LEN ?? 200;
    const mod = this.moderator ? this.moderator.censorChat(msg.text, maxLen) : { text: sanitizeText(msg.text, maxLen), censored: false, matched: [] };
    if (!mod.text) return;
    peer.lastChatAt = now;
    peer.chatTimes.push(now);
    if (mod.censored) {
      this.security('chat-censored', { ip: conn?.ip ?? null, roomCode: room.code, peerId: peer.id, detail: mod.matched.join(',') });
    }
    const message = {
      id: `${peer.id}-${now}-${randomBytes(2).toString('hex')}`,
      from: stamp(peer),
      name: sanitizeText(peer.meta?.name, 20) || peer.seat,
      seat: peer.seat,
      text: mod.text,
      ts: now,
      censored: mod.censored,
    };
    room.chat.push(message);
    const maxHist = c.CHAT_HISTORY ?? 30;
    if (room.chat.length > maxHist) room.chat.splice(0, room.chat.length - maxHist);
    this.sendTo(room, () => true, { t: 'chat', message });
  },

  // Authoritative mission lifecycle (anti-cheat)
  mission_start(room, peer, msg, conn) {
    if (peer.id !== room.hostId) return fail(conn, 'not-host', 'mission_start');
    const mission = createMissionState({
      site: msg.site,
      difficulty: msg.difficulty,
      design: msg.design,
      experiments: msg.experiments,
      runSeed: msg.runSeed,
      now: this.now(),
    });
    if (!mission) return fail(conn, 'bad-message', 'mission_start');
    room.mission = mission;
    this.sendTo(room, () => true, {
      t: 'mission_started',
      missionId: mission.id,
      site: mission.site,
      difficulty: mission.difficulty,
      runSeed: mission.runSeed,
      experiments: mission.experiments,
    });
  },

  exp_start(room, peer, msg, conn) {
    if (!room.mission) return;
    const res = startExperiment(room.mission, { expId: msg.expId, peer, room, bot: msg.bot === true, now: this.now() });
    if (!res.ok) {
      if (res.anomaly) this.security('exp-anomaly', { ip: conn?.ip ?? null, roomCode: room.code, peerId: peer.id, detail: `start:${res.code}:${res.anomaly}` });
      return fail(conn, res.code, 'exp_start');
    }
  },

  exp_finish(room, peer, msg, conn) {
    if (!room.mission) return;
    const res = finishExperiment(room.mission, {
      expId: msg.expId,
      stars: msg.stars,
      peer,
      room,
      bot: msg.bot === true,
      now: this.now(),
      minDurationMs: this.config.MIN_EXP_DURATION_MS ?? 2000,
    });
    if (!res.ok) {
      if (res.anomaly) this.security('exp-anomaly', { ip: conn?.ip ?? null, roomCode: room.code, peerId: peer.id, detail: `finish:${res.code}:${res.anomaly}` });
      return fail(conn, res.code, 'exp_finish');
    }
    this.sendTo(room, () => true, { t: 'exp_recorded', expId: msg.expId, result: res.result });
  },

  mission_finish(room, peer, msg, conn) {
    if (peer.id !== room.hostId) return fail(conn, 'not-host', 'mission_finish');
    if (!room.mission || room.mission.finished) return fail(conn, 'no-mission', 'mission_finish');
    room.mission.finished = true;
    const record = computeMissionResult(room.mission, {
      roomCode: room.code,
      flightStability: msg.flightStability,
      flightScore: msg.flightScore,
      timerSec: msg.timerSec,
      strandedIds: msg.strandedIds,
      peers: [...room.peers.values()],
      now: this.now(),
    });
    this.db?.recordMission(record);
    this.sendTo(room, () => true, { t: 'mission_recorded', id: record.id, teamScore: record.teamScore, grade: record.grade, verified: true });
  },

  // Free relay: to 'host', 'all' (including the sender), 'others' or one peer id.
  send(room, peer, msg, conn) {
    const out = { t: 'msg', from: stamp(peer), data: msg.data }, to = msg.to ?? 'all';
    if (to === 'all') return this.sendTo(room, () => true, out);
    if (to === 'others') return this.sendTo(room, p => p !== peer, out);
    const target = room.peers.get(to === 'host' ? room.hostId : to);
    if (!target) return fail(conn, 'peer-not-found', 'send');
    target.conn?.send(out);
  },
};

function fail(conn, code, ref) {
  conn.send(ref ? { t: 'error', code, ref } : { t: 'error', code });
}

function normalizeCode(code) {
  return typeof code === 'string' ? code.trim().toUpperCase() : '';
}

function clientVersionOk(clientVer, minVer) {
  if (!minVer) return true;
  if (typeof clientVer !== 'string' || !clientVer.trim()) return false;
  const parse = v => v.trim().replace(/^v/i, '').split('.').slice(0, 3).map(n => parseInt(n, 10) || 0);
  const a = parse(clientVer), b = parse(minVer);
  for (let i = 0; i < 3; i++) {
    if ((a[i] || 0) > (b[i] || 0)) return true;
    if ((a[i] || 0) < (b[i] || 0)) return false;
  }
  return true;
}
