import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createMissionState, startExperiment, finishExperiment, computeMissionResult } from '../mission.mjs';
import { openDatabase } from '../db.mjs';

function mockRoom() {
  return {
    code: 'ABCD',
    hostId: 'p1',
    peers: new Map([
      ['p1', { id: 'p1', seat: 'helena', meta: { name: 'Helena' } }],
      ['p2', { id: 'p2', seat: 'lucas', meta: { name: 'Lucas' } }],
    ]),
  };
}

test('mission: enforces ownership, minimum duration, and computes verified score', () => {
  const room = mockRoom();
  const host = room.peers.get('p1');
  const guest = room.peers.get('p2');
  const mission = createMissionState({
    site: 'jezero',
    difficulty: 'normal',
    design: { hasDish: true, hasLoftid: true, hasTrn: true, maxStars: 3 },
    experiments: ['H-S1', 'L-S1', 'O-S1', 'M-S1'],
    runSeed: 12345,
    now: 1000,
  });

  // Guest cannot start Helena's experiment
  const wrongOwner = startExperiment(mission, { expId: 'H-S1', peer: guest, room, now: 2000 });
  assert.equal(wrongOwner.ok, false);
  assert.equal(wrongOwner.code, 'not-owner');

  // Host starts and finishes H-S1 too fast (< 2000ms)
  assert.equal(startExperiment(mission, { expId: 'H-S1', peer: host, room, now: 2000 }).ok, true);
  const tooFast = finishExperiment(mission, { expId: 'H-S1', stars: 3, peer: host, room, now: 2500, minDurationMs: 2000 });
  assert.equal(tooFast.ok, false);
  assert.equal(tooFast.code, 'exp-too-fast');

  // Host finishes H-S1 after 3000ms
  const okH = finishExperiment(mission, { expId: 'H-S1', stars: 3, peer: host, room, now: 5000, minDurationMs: 2000 });
  assert.equal(okH.ok, true);
  assert.equal(okH.result.stars, 3);

  // Bot finishes O-S1 (AI seat)
  const okBot = finishExperiment(mission, { expId: 'O-S1', stars: 3, peer: host, room, bot: true, now: 6000 });
  assert.equal(okBot.ok, true);
  assert.equal(okBot.result.stars, 2); // bots capped at 2 stars

  const record = computeMissionResult(mission, {
    roomCode: 'ABCD',
    flightStability: 90,
    flightScore: 80,
    timerSec: 100,
    strandedIds: [],
    peers: [...room.peers.values()],
    now: 10000,
  });
  assert.equal(record.verified, true);
  assert.equal(record.mode, 'multiplayer');
  assert.ok(record.teamScore > 0);
  assert.equal(record.players.length, 2);
});

test('mission: stranded astronaut zeroes own score and applies -25% team penalty; all humans stranded = 0/F', () => {
  const room = mockRoom();
  const mission = createMissionState({
    site: 'gale',
    difficulty: 'hard',
    design: { hasDish: true, hasLoftid: true, hasTrn: true, hasDrill: true, hasSpec: true, hasDna: true, maxStars: 3 },
    experiments: ['H-S1', 'L-S1', 'O-S1', 'M-S1'],
    runSeed: 99,
    now: 1000,
  });
  const baseArgs = { roomCode: 'ABCD', flightStability: 95, flightScore: 90, timerSec: 120, peers: [...room.peers.values()], now: 10000 };
  const clean = computeMissionResult(mission, { ...baseArgs, strandedIds: [] });
  const oneStranded = computeMissionResult(mission, { ...baseArgs, strandedIds: ['lucas'] });
  const lucas = oneStranded.players.find(p => p.seat === 'lucas');
  const helenaClean = clean.players.find(p => p.seat === 'helena');
  const helenaPen = oneStranded.players.find(p => p.seat === 'helena');

  assert.equal(lucas.score, 0);
  assert.equal(lucas.grade, 'F');
  assert.equal(lucas.stranded, true);
  assert.ok(helenaPen.score < helenaClean.score);
  assert.ok(oneStranded.teamScore < clean.teamScore * 0.75);
  assert.notEqual(oneStranded.grade, 'S+');

  // Single human stranded: bots cannot carry the mission to the podium
  const soloHost = [room.peers.get('p1')];
  const allLeft = computeMissionResult(mission, { ...baseArgs, peers: soloHost, strandedIds: ['helena'] });
  assert.equal(allLeft.teamScore, 0);
  assert.equal(allLeft.grade, 'F');
  assert.equal(allLeft.players[0].score, 0);
});

test('leaderboard: filters missions and players by player count (All | 1 | 2 | 3 | 4)', () => {
  const db = openDatabase(':memory:');
  try {
    db.recordMission({
      id: 'm-1p', mode: 'multiplayer', site: 'gale', difficulty: 'hard', grade: 'S+', teamScore: 1800,
      tasksDone: 4, tasksTotal: 4, strandedCount: 0,
      players: [{ playerName: 'Solo', seat: 'helena', score: 500, grade: 'S+', stranded: false }],
    });
    db.recordMission({
      id: 'm-2p', mode: 'multiplayer', site: 'gale', difficulty: 'hard', grade: 'S+', teamScore: 2200,
      tasksDone: 4, tasksTotal: 4, strandedCount: 0,
      players: [
        { playerName: 'DuoA', seat: 'helena', score: 520, grade: 'S+', stranded: false },
        { playerName: 'DuoB', seat: 'lucas', score: 480, grade: 'S+', stranded: false },
      ],
    });
    assert.equal(db.getMissionLeaderboard({ difficulty: 'hard', players: 'all' }).length, 2);
    assert.equal(db.getMissionLeaderboard({ difficulty: 'hard', players: '1' }).map(m => m.id).join(','), 'm-1p');
    assert.equal(db.getMissionLeaderboard({ difficulty: 'hard', players: '2' }).map(m => m.id).join(','), 'm-2p');
    assert.equal(db.getMissionLeaderboard({ difficulty: 'hard', players: '3' }).length, 0);
    assert.equal(db.getPlayerLeaderboard({ difficulty: 'hard', players: '2' }).length, 2);
  } finally {
    db.close();
  }
});

test('db migration v1: retroactively recalculates legacy stranded missions once', () => {
  const dir = mkdtempSync(join(tmpdir(), 'astro-db-mig-'));
  const dbPath = join(dir, 'test.sqlite');
  try {
    // Seed a legacy DB (user_version = 0) with 3 missions: clean, 1-human-stranded, and 1-of-2-stranded.
    const seed = openDatabase(dbPath);
    seed.recordMission({
      id: 'm-clean', mode: 'multiplayer', site: 'gale', difficulty: 'hard', grade: 'S+', teamScore: 2400,
      tasksDone: 4, tasksTotal: 4, strandedCount: 0,
      players: [{ playerName: 'Clean', seat: 'helena', score: 600, grade: 'S+', stranded: false }],
    });
    seed.recordMission({
      id: 'm-solo-stranded', mode: 'multiplayer', site: 'gale', difficulty: 'hard', grade: 'S+', teamScore: 1907,
      tasksDone: 3, tasksTotal: 4, strandedCount: 1,
      players: [{ playerName: 'Luisao', seat: 'helena', score: 0, grade: 'F', stranded: true }],
    });
    seed.recordMission({
      id: 'm-duo-stranded', mode: 'multiplayer', site: 'gale', difficulty: 'hard', grade: 'S+', teamScore: 2000,
      tasksDone: 3, tasksTotal: 4, strandedCount: 1,
      players: [
        { playerName: 'Saved', seat: 'helena', score: 600, grade: 'S+', stranded: false },
        { playerName: 'Left', seat: 'lucas', score: 0, grade: 'F', stranded: true },
      ],
    });
    seed.close();

    // Reset user_version to 0 to simulate pre-1.1.3 database before reopening.
    const raw = new DatabaseSync(dbPath);
    raw.exec('PRAGMA user_version = 0');
    raw.close();

    const migrated = openDatabase(dbPath);
    const list1 = migrated.getMissionLeaderboard({ limit: 10 });
    const byId = id => list1.find(m => m.id === id);

    assert.equal(byId('m-clean').teamScore, 2400);
    assert.equal(byId('m-clean').grade, 'S+');

    assert.equal(byId('m-solo-stranded').teamScore, 0);
    assert.equal(byId('m-solo-stranded').grade, 'F');
    assert.equal(byId('m-solo-stranded').players[0].score, 0);

    assert.equal(byId('m-duo-stranded').teamScore, 1500); // 2000 * 0.75
    assert.equal(byId('m-duo-stranded').grade, 'A');      // capped below S+
    assert.equal(byId('m-duo-stranded').players.find(p => p.playerName === 'Saved').score, 450); // 600 * 0.75
    migrated.close();

    // Reopening a second time must NOT re-apply the -25% penalty.
    const reopened = openDatabase(dbPath);
    const list2 = reopened.getMissionLeaderboard({ limit: 10 });
    assert.equal(list2.find(m => m.id === 'm-duo-stranded').teamScore, 1500);
    reopened.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('support tickets: creates, filters, updates status, and deletes tickets in SQLite', () => {
  const db = openDatabase(':memory:');
  try {
    const a = db.createSupportTicket({
      screen: 'surface', bugType: 'visual', title: 'Compass overlaps', description: 'Rocket badge clips on narrow phone.',
      gameVersion: '1.17.4', lang: 'pt', playerName: 'Bru', roomCode: 'DW9A', viewport: '844x390', ip: '127.0.0.1',
    });
    const b = db.createSupportTicket({
      screen: 'minigame', bugType: 'gameplay', title: 'O-S1 scroll', description: 'List only shows one packet row.',
      gameVersion: '1.17.4', lang: 'en',
    });
    assert.ok(a.id > 0 && b.id > a.id);
    assert.equal(db.listSupportTickets().length, 2);
    assert.equal(db.listSupportTickets({ screen: 'surface' }).length, 1);
    assert.equal(db.listSupportTickets({ bugType: 'gameplay' }).length, 1);
    assert.equal(db.stats().openSupportTickets, 2);

    assert.equal(db.updateSupportTicketStatus(a.id, 'resolved').updated, true);
    assert.equal(db.stats().openSupportTickets, 1);
    assert.equal(db.listSupportTickets({ status: 'resolved' })[0].id, a.id);

    assert.equal(db.deleteSupportTicket(b.id).deleted, true);
    assert.equal(db.listSupportTickets().length, 1);
  } finally {
    db.close();
  }
});
