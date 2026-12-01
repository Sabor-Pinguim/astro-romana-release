import test from 'node:test';
import assert from 'node:assert/strict';
import { createMissionState, startExperiment, finishExperiment, computeMissionResult } from '../mission.mjs';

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
