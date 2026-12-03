// Server-authoritative mission state, experiment validation, and leaderboard score calculation.
// Mirrors web/app.js & web/experiment-run.js scoring rules so clients cannot spoof scores.

import { randomBytes, randomInt } from 'node:crypto';
import { sanitizeText } from './rooms.mjs';

export const SITES = ['jezero', 'gale'];
export const DIFFICULTIES = ['easy', 'normal', 'hard'];
export const SEATS = ['helena', 'lucas', 'oscar', 'maya'];
export const STAR_POINTS = 25;
export const STRANDED_TEAM_PENALTY = 0.25; // game-balance: -25% to remaining crew/bonuses per stranded astronaut; 0 if all humans stranded
export const SCORE_MULTIPLIER = { easy: 0.75, normal: 1, hard: 1.5 };
export const EXPERIMENT_ID = /^[HLOM]-[OS][1-6]$/;
const CREW_BY_PREFIX = { H: 'helena', L: 'lucas', O: 'oscar', M: 'maya' };

export function crewOfExperiment(expId) {
  if (typeof expId !== 'string' || !EXPERIMENT_ID.test(expId)) return null;
  return CREW_BY_PREFIX[expId[0]] || null;
}

export function createMissionState({ site, difficulty, design = {}, experiments, runSeed, now = Date.now() }) {
  if (!SITES.includes(site) || !DIFFICULTIES.includes(difficulty)) return null;
  if (!Array.isArray(experiments) || experiments.length < 1 || experiments.length > 16) return null;
  const cleanExps = [];
  for (const id of experiments) {
    if (typeof id !== 'string' || !EXPERIMENT_ID.test(id)) return null;
    cleanExps.push(id);
  }
  if (new Set(cleanExps).size !== cleanExps.length) return null;

  const seed = Number.isInteger(runSeed) && runSeed >= 0 && runSeed <= 2 ** 31 ? runSeed : randomInt(1, 2 ** 31);
  const maxStarsRaw = Number(design?.maxStars);
  const maxStars = Number.isInteger(maxStarsRaw) ? Math.max(1, Math.min(3, maxStarsRaw)) : 3;

  return {
    id: `m-${now.toString(36)}-${randomBytes(4).toString('hex')}`,
    site,
    difficulty,
    runSeed: seed,
    experiments: cleanExps,
    design: {
      hasDrill: !!design?.hasDrill,
      hasSpec: !!design?.hasSpec,
      hasDna: !!design?.hasDna,
      hasDish: !!design?.hasDish,
      hasLoftid: !!design?.hasLoftid,
      hasTrn: !!design?.hasTrn,
      powerDeficit: !!design?.powerDeficit,
      maxStars,
    },
    startedAt: now,
    activeAttempts: new Map(), // expId -> { by, seat, bot, startedAt, attempts }
    results: new Map(), // expId -> { stars, by, seat, bot, durationMs }
    finished: false,
  };
}

function checkOwnership(expId, peer, room, bot) {
  const crew = crewOfExperiment(expId);
  if (!crew) return { ok: false, code: 'bad-experiment' };
  if (bot) {
    if (peer.id !== room.hostId) return { ok: false, code: 'not-host', anomaly: 'guest-bot-claim' };
    const humanHoldsSeat = [...room.peers.values()].some(p => p.seat === crew);
    if (humanHoldsSeat) return { ok: false, code: 'seat-has-player', anomaly: 'bot-on-human-seat' };
    return { ok: true, crew };
  }
  if (peer.seat !== crew) return { ok: false, code: 'not-owner', anomaly: `seat=${peer.seat},exp=${expId}` };
  return { ok: true, crew };
}

export function startExperiment(mission, { expId, peer, room, bot = false, now = Date.now() }) {
  if (!mission || mission.finished) return { ok: false, code: 'no-mission' };
  if (!mission.experiments.includes(expId)) return { ok: false, code: 'bad-experiment' };
  if (mission.results.has(expId)) return { ok: false, code: 'already-done' };

  const own = checkOwnership(expId, peer, room, bot);
  if (!own.ok) return own;

  const prev = mission.activeAttempts.get(expId);
  const attempts = (prev?.attempts ?? 0) + 1;
  mission.activeAttempts.set(expId, { by: peer.id, seat: own.crew, bot: !!bot, startedAt: now, attempts });
  return { ok: true, attempts };
}

export function finishExperiment(mission, { expId, stars, peer, room, bot = false, now = Date.now(), minDurationMs = 2000 }) {
  if (!mission || mission.finished) return { ok: false, code: 'no-mission' };
  if (!mission.experiments.includes(expId)) return { ok: false, code: 'bad-experiment' };
  if (mission.results.has(expId)) return { ok: false, code: 'already-done' };

  const own = checkOwnership(expId, peer, room, bot);
  if (!own.ok) return own;

  const active = mission.activeAttempts.get(expId);
  const durationMs = active ? Math.max(0, now - active.startedAt) : 0;
  if (!bot && minDurationMs > 0) {
    if (!active) return { ok: false, code: 'exp-not-started', anomaly: `exp=${expId}` };
    if (durationMs < minDurationMs) return { ok: false, code: 'exp-too-fast', anomaly: `exp=${expId},ms=${durationMs}` };
  }

  const rawStars = Number.isFinite(Number(stars)) ? Math.trunc(Number(stars)) : 0;
  const attempts = active?.attempts ?? 1;
  const restartCap = bot ? 2 : Math.max(1, 3 - Math.max(0, attempts - 1));
  const cappedStars = Math.max(0, Math.min(mission.design.maxStars, restartCap, rawStars));

  mission.results.set(expId, {
    stars: cappedStars,
    by: bot ? 'bot' : peer.id,
    seat: own.crew,
    bot: !!bot,
    durationMs,
  });
  mission.activeAttempts.delete(expId);
  return { ok: true, result: mission.results.get(expId) };
}

function clampNum(v, min, max, fallback = 0) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function capFirst(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}

export function computeMissionResult(mission, { roomCode, flightStability, flightScore, timerSec, strandedIds = [], peers = [], now = Date.now() }) {
  const stability = clampNum(flightStability, 0, 100, 0);
  const fScore = clampNum(flightScore, 0, 100, 0);
  const tSec = clampNum(timerSec, 0, 600, 0);

  const strandedSet = new Set(
    (Array.isArray(strandedIds) ? strandedIds : []).filter(s => SEATS.includes(s)),
  );
  const strandedCount = strandedSet.size;

  const d = mission.design;
  const mult = SCORE_MULTIPLIER[mission.difficulty] ?? 1;
  const scienceBonus = (d.hasDrill ? 6 : 0) + (d.hasSpec ? 6 : 0) + (d.hasDna ? 6 : 0) + (d.hasDish ? 5 : 0);
  const edlBonus = (d.hasLoftid && d.hasTrn) ? 14 : (d.hasLoftid || d.hasTrn) ? 9 : 4;
  const timeBonus = Math.round(tSec * 0.08);

  const expPts = crewId => mission.experiments
    .filter(id => crewOfExperiment(id) === crewId)
    .reduce((sum, id) => sum + (mission.results.get(id)?.stars || 0) * STAR_POINTS, 0);

  const rawScores = {
    helena: Math.round(210 + stability * 1.1 + edlBonus * 4 + expPts('helena')),
    lucas: Math.round(200 + (d.powerDeficit ? 10 : 45) + expPts('lucas')),
    oscar: Math.round(195 + (d.hasDish ? 45 : 15) + expPts('oscar')),
    maya: Math.round(200 + scienceBonus * 4 + expPts('maya')),
  };

  const humanSeats = peers.map(p => p.seat).filter(s => SEATS.includes(s));
  const allHumansStranded = humanSeats.length > 0 && humanSeats.every(s => strandedSet.has(s));
  const strandedFactor = allHumansStranded ? 0 : Math.max(0, 1 - strandedCount * STRANDED_TEAM_PENALTY);

  const seatPts = {};
  for (const s of SEATS) seatPts[s] = strandedSet.has(s) ? 0 : Math.round(rawScores[s] * strandedFactor);

  const crewSum = seatPts.helena + seatPts.lucas + seatPts.oscar + seatPts.maya;
  const sharedBonus = Math.round((fScore * 2.5 + timeBonus) * strandedFactor);
  const total = allHumansStranded ? 0 : Math.max(0, crewSum + sharedBonus);
  const grade = allHumansStranded ? 'F' : (total >= 1150 && !strandedCount ? 'S+' : total >= 950 ? 'A' : total >= 740 ? 'B' : 'C');
  const teamScore = Math.round(total * mult);

  const tasksDone = mission.experiments.filter(id => (mission.results.get(id)?.stars || 0) > 0).length;
  const tasksTotal = mission.experiments.length;

  const players = peers.map(p => {
    const rawPts = seatPts[p.seat] ?? 0;
    const isStranded = strandedSet.has(p.seat);
    const pGrade = isStranded ? 'F' : rawPts >= 360 ? 'S+' : rawPts >= 310 ? 'A' : rawPts >= 240 ? 'B' : 'C';
    const cleanName = sanitizeText(p.meta?.name, 20);
    return {
      playerName: cleanName.length >= 2 ? cleanName : capFirst(p.seat),
      seat: p.seat,
      score: Math.round(rawPts * mult),
      grade: pGrade,
      stranded: isStranded,
    };
  });

  const experiments = mission.experiments.map(id => {
    const r = mission.results.get(id);
    if (!r) return { id, stars: 0 };
    return r.bot ? { id, stars: r.stars, bot: true } : { id, stars: r.stars };
  });

  return {
    id: mission.id,
    roomCode: roomCode || null,
    mode: 'multiplayer',
    site: mission.site,
    difficulty: mission.difficulty,
    grade,
    teamScore,
    tasksDone,
    tasksTotal,
    strandedCount,
    players,
    experiments,
    runSeed: mission.runSeed,
    scoreMultiplier: mult,
    verified: true,
    createdAt: now,
  };
}
