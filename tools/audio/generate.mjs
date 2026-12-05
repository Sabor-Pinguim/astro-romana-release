// Renders the radiation soundscape from real Curiosity RAD dose-rate data
// (references/datasets/msl-rad/) into assets/audio/:
//
//   rad_prep_theme.wav         seamless loop: 4 quiet sols sonified as a D Lydian sidereal melody (menu/lobby/planner)
//   rad_flight_theme.wav       seamless loop: 20 May 2024 RAD curve sonified as a D Dorian spaceflight melody (launchpad/cockpit)
//   rad_void_theme.wav         seamless loop: sparse, breathing deep-space base + distant RAD melody notes
//   rad_surface_bed.wav        seamless loop: 4 quiet sols on the surface of Gale crater
//   rad_storm_2024_05_20.wav   one-shot: the 20 May 2024 solar particle event, 48 h in 32 s
//   geiger_click_<n>.wav       short clicks the game fires at a rate set by the dose
//   manifest.json              files, data windows, mappings and the storm's dose envelope
//
// Musical choices (key, scale, levels, time compression) are game-balance;
// every event and curve that drives them comes from the data.
//
//   npm run audio:build
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as D from './lib/dsp.mjs';
import { closeLoop, encodeWav } from './lib/wav.mjs';
import { SOL_SECONDS, gaussianSmooth, isoUtc, loadRadCsv, median, percentile, sampler, std } from './lib/rad-data.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DATA_DIR = path.join(ROOT, 'references/datasets/msl-rad');
const OUT_DIR = path.join(ROOT, 'assets/audio');
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');

const ROOT_MIDI = 38; // D2: every stem shares the key so they layer cleanly
const PENTATONIC = [0, 3, 5, 7, 10]; // minor pentatonic intervals
const LYDIAN = [0, 2, 4, 6, 7, 9, 11]; // D Lydian: cosmic discovery (pre-launch)
const DORIAN = [0, 2, 3, 5, 7, 9, 10]; // D Dorian: cinematic propulsion (spaceflight)
const AMBIENCE_RATE = 24000; // ambience is dark and low; keeps each file < 5 MB
const SFX_RATE = 44100;

/** `count` notes of `intervals` upwards from `fromMidi`. */
function scaleFromIntervals(fromMidi, intervals, count) {
  const n = intervals.length;
  return Array.from({ length: count }, (_, i) => fromMidi + 12 * Math.floor(i / n) + intervals[i % n]);
}

/** `count` notes of the minor pentatonic scale, upwards from `fromMidi`. */
function scaleNotes(fromMidi, count) {
  return scaleFromIntervals(fromMidi, PENTATONIC, count);
}

/** Samples f(seconds) every `step` frames and interpolates linearly in between. */
function controlCurve(frames, sampleRate, f, step = 64) {
  const n = Math.ceil(frames / step) + 2;
  const v = new Float32Array(n);
  for (let k = 0; k < n; k++) v[k] = f((k * step) / sampleRate);
  return (i) => {
    const x = i / step;
    const k = Math.floor(x);
    return v[k] + (v[k + 1] - v[k]) * (x - k);
  };
}

/**
 * Adds a harmonic tone to one channel. `amp` and `bright` hold one value per
 * frame; higher `bright` lets more upper harmonics through.
 */
function addTone(out, sampleRate, freq, phase, amp, bright, { harmonics = 6, maxHz = 5000 } = {}) {
  for (let k = 1; k <= harmonics && freq * k <= maxHz; k++) {
    const w = (D.TAU * freq * k) / sampleRate;
    const roll = 1 / k ** 1.4;
    const ph = phase * k;
    for (let i = 0; i < out.length; i++) {
      out[i] += amp[i] * roll * Math.exp(-(k - 1) / bright[i]) * Math.sin(ph + w * i);
    }
  }
}

/**
 * Stereo tone that stays solid in mono: the main voice is identical in both
 * channels, and a quieter pair detuned by ±`detune` Hz adds slow movement and
 * width (L/R-only detuning would cancel itself periodically when summed to mono).
 */
function addStereoTone(dst, sampleRate, freq, detune, random, amp, bright) {
  const center = new Float32Array(dst[0].length);
  addTone(center, sampleRate, freq, random() * D.TAU, amp, bright);
  const side = amp.map((a) => a * 0.35);
  addTone(dst[0], sampleRate, freq - detune, random() * D.TAU, side, bright);
  addTone(dst[1], sampleRate, freq + detune, random() * D.TAU, side, bright);
  for (let i = 0; i < center.length; i++) {
    dst[0][i] += center[i];
    dst[1][i] += center[i];
  }
}

/** Bell-like ping: fundamental plus two fast-decaying inharmonic partials. */
function addPing(dst, sampleRate, start, freq, amp, pan) {
  const tau = D.clamp(1.6 - (freq - 150) / 800, 0.5, 1.6);
  const len = Math.min(Math.round(tau * 5 * sampleRate), dst[0].length - start);
  const [gl, gr] = D.panGains(pan);
  for (let n = 0; n < len; n++) {
    const t = n / sampleRate;
    const env = (1 - Math.exp(-t / 0.004)) * Math.exp(-t / tau) * amp;
    const s = Math.sin(D.TAU * freq * t)
      + 0.25 * Math.sin(D.TAU * freq * 2.76 * t) * Math.exp(-t / (tau * 0.3))
      + 0.1 * Math.sin(D.TAU * freq * 5.4 * t) * Math.exp(-t / (tau * 0.15));
    dst[0][start + n] += s * env * gl;
    dst[1][start + n] += s * env * gr;
  }
}

/** Warm sidereal synth voice with gentle stereo detune and harmonic bloom. */
function addSynthPluck(dst, sampleRate, start, freq, dur, amp, pan, bright = 1.0) {
  const len = Math.min(Math.round(dur * sampleRate), dst[0].length - start);
  if (len <= 0) return;
  const [gl, gr] = D.panGains(pan);
  const tau = dur * 0.34;
  const h2 = 0.36 * D.clamp(bright, 0.3, 1.8);
  const h3 = 0.14 * D.clamp(bright, 0.3, 1.8);
  const det = 0.45;
  for (let n = 0; n < len; n++) {
    const t = n / sampleRate;
    const env = (1 - Math.exp(-t / 0.014)) * Math.exp(-t / tau) * amp;
    const f2Decay = Math.exp(-t / (tau * 0.55));
    const f3Decay = Math.exp(-t / (tau * 0.32));
    const core = Math.sin(D.TAU * freq * t)
      + h2 * Math.sin(D.TAU * freq * 2 * t) * f2Decay
      + h3 * Math.sin(D.TAU * freq * 3 * t) * f3Decay;
    const l = core + 0.22 * Math.sin(D.TAU * (freq - det) * t);
    const r = core + 0.22 * Math.sin(D.TAU * (freq + det) * t);
    dst[0][start + n] += l * env * gl;
    dst[1][start + n] += r * env * gr;
  }
}

/** Soft low-end synth pulse for orbital/cruise momentum. */
function addBassPulse(dst, sampleRate, start, freq, dur, amp) {
  const len = Math.min(Math.round(dur * sampleRate), dst[0].length - start);
  if (len <= 0) return;
  const tau = dur * 0.38;
  for (let n = 0; n < len; n++) {
    const t = n / sampleRate;
    const env = (1 - Math.exp(-t / 0.018)) * Math.exp(-t / tau) * amp;
    const s = Math.sin(D.TAU * freq * t)
      + 0.32 * Math.sin(D.TAU * freq * 2 * t) * Math.exp(-t / (tau * 0.45));
    dst[0][start + n] += s * env;
    dst[1][start + n] += s * env;
  }
}

function scaleToRms(channels, db) {
  const g = D.dbToGain(db) / D.rms(channels);
  for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i] *= g;
  return channels;
}

function sum(frames, ...layers) {
  const out = D.stereo(frames);
  for (const [layer, gain] of layers) D.mixInto(out, layer, gain);
  return out;
}

const levels = (channels) => ({
  peakDb: +D.gainToDb(D.peak(channels)).toFixed(1),
  rmsDb: +D.gainToDb(D.rms(channels)).toFixed(1),
});

// ---------------------------------------------------------------------------
// Surface bed: 4 quiet sols, looped.

async function buildSurfaceBed() {
  const csv = path.join(DATA_DIR, 'quiet_2024-05-01.csv');
  const LOOP_S = 40;
  const FADE_S = 4; // extra render crossfaded into the start for a seamless loop
  const SOLS = 4;
  const SMOOTH_S = 1.5 * 3600; // Gaussian σ in real time: keeps the slow trend, drops counting noise
  const PING_Z = 1.25; // a measurement this many σ above the trend fires a ping
  const sr = AMBIENCE_RATE;

  const rows = await loadRadCsv(csv);
  const t0 = rows[0].t;
  const timeScale = (SOLS * SOL_SECONDS) / LOOP_S; // real seconds per audio second
  const tEnd = t0 + (LOOP_S + FADE_S) * timeScale;
  if (rows.at(-1).t < tEnd) throw new Error(`${rel(csv)} ends before ${isoUtc(tEnd)}: fetch a longer window`);
  const loopFrames = LOOP_S * sr;
  const fadeFrames = FADE_S * sr;
  const renderFrames = loopFrames + fadeFrames;
  const random = D.rng(0xbed);
  const inWindow = rows.flatMap((r, i) => (r.t <= tEnd ? [i] : []));

  // Control curve: smoothed detector-B dose rate, scaled to 0..1 over the window.
  const smoothB = gaussianSmooth(rows, 'b', SMOOTH_S);
  const lo = percentile(inWindow.map((i) => smoothB[i]), 5);
  const hi = percentile(inWindow.map((i) => smoothB[i]), 95);
  const smoothAt = sampler(rows, smoothB);
  const level = (s) => D.clamp((smoothAt(t0 + s * timeScale) - lo) / (hi - lo));
  // Same curve made periodic (end blends into start) for the drone, which loops sample-exactly.
  const levelLoop = (s) => {
    const u = s % LOOP_S;
    return u < FADE_S ? D.lerp(level(u + LOOP_S), level(u), u / FADE_S) : level(u);
  };

  // 1. Drone: an open chord whose upper tones and harmonics come in as the dose rises.
  //    Frequencies are rounded to multiples of 1/LOOP_S, so it repeats exactly every loop.
  const drone = D.stereo(loopFrames);
  const droneLevel = controlCurve(loopFrames, sr, levelLoop);
  const quant = (f) => Math.round(f * LOOP_S) / LOOP_S;
  const CHORD = [
    { semi: 0, gain: 1.0, opensAt: null },
    { semi: 7, gain: 0.55, opensAt: null },
    { semi: 12, gain: 0.4, opensAt: 0.15 },
    { semi: 15, gain: 0.3, opensAt: 0.4 },
    { semi: 19, gain: 0.22, opensAt: 0.6 },
    { semi: 22, gain: 0.16, opensAt: 0.8 },
  ];
  for (const tone of CHORD) {
    const amp = new Float32Array(loopFrames);
    const bright = new Float32Array(loopFrames);
    for (let i = 0; i < loopFrames; i++) {
      const lv = droneLevel(i);
      amp[i] = tone.gain * (tone.opensAt === null ? 1 : D.smoothstep(tone.opensAt - 0.25, tone.opensAt + 0.1, lv));
      bright[i] = 0.8 + 3 * lv;
    }
    addStereoTone(drone, sr, quant(D.midiToHz(ROOT_MIDI + tone.semi)), 2 / LOOP_S, random, amp, bright);
  }

  // 2. Hiss: filtered noise that opens up with the same curve.
  const hissLevel = controlCurve(renderFrames, sr, level);
  const hiss = [0, 1].map(() => {
    const filtered = D.biquad(D.whiteNoise(renderFrames, random), sr, 'lowpass', (i) => 220 + 1300 * hissLevel(i), 0.6);
    for (let i = 0; i < renderFrames; i++) filtered[i] *= 0.55 + 0.45 * hissLevel(i);
    return filtered;
  });

  // 3. Pings: every measurement well above the trend is one note. Detector B
  //    (silicon) plays high on the left; detector E (plastic) lower on the right.
  const pings = D.stereo(renderFrames);
  const voices = [
    { key: 'b', pan: -0.4, notes: scaleNotes(ROOT_MIDI + 24, 11) },
    { key: 'e', pan: 0.4, notes: scaleNotes(ROOT_MIDI + 12, 11) },
  ];
  const pingCounts = {};
  for (const voice of voices) {
    const smooth = voice.key === 'b' ? smoothB : gaussianSmooth(rows, voice.key, SMOOTH_S);
    const resid = rows.map((r, i) => r[voice.key] - smooth[i]);
    const sd = std(inWindow.map((i) => resid[i]));
    pingCounts[voice.key] = 0;
    for (const i of inWindow) {
      const z = resid[i] / sd;
      if (z < PING_Z) continue;
      const strength = D.clamp((z - PING_Z) / 2);
      const note = voice.notes[Math.round(strength * (voice.notes.length - 1))];
      const start = Math.round(((rows[i].t - t0) / timeScale) * sr);
      addPing(pings, sr, start, D.midiToHz(note), 0.35 + 0.65 * strength, voice.pan + (random() - 0.5) * 0.5);
      pingCounts[voice.key]++;
    }
  }

  scaleToRms(drone, -26);
  scaleToRms(hiss, -40);
  scaleToRms(pings, -33);
  const wet = scaleToRms(D.reverb(sum(renderFrames, [pings, 1], [hiss, 0.5]), sr, { roomSize: 0.9, damping: 0.3 }), -32);
  const looped = D.loopCrossfade(sum(renderFrames, [hiss, 1], [pings, 1], [wet, 1]), loopFrames, fadeFrames);
  const out = D.normalize(sum(loopFrames, [drone, 1], [looped, 1]), { rmsDb: -22, peakDb: -1 });
  const closed = closeLoop(out);

  return {
    file: 'rad_surface_bed.wav',
    wav: encodeWav(closed.channels, sr, { loop: closed.loop }),
    entry: {
      id: 'rad_surface_bed',
      file: 'rad_surface_bed.wav',
      kind: 'loop',
      role: 'Surface ambience: quiet-time radiation at Gale crater (Curiosity)',
      sampleRate: sr,
      channels: 2,
      frames: loopFrames + 1,
      loopFrames,
      durationS: LOOP_S,
      data: {
        csv: rel(csv),
        startUtc: isoUtc(t0),
        endUtc: isoUtc(t0 + LOOP_S * timeScale),
        sols: SOLS,
        realSecondsPerAudioSecond: +timeScale.toFixed(1),
        doseRateRangeUgyPerDay: [+lo.toFixed(1), +hi.toFixed(1)],
      },
      mapping: [
        `Detector B dose rate, smoothed (σ = ${SMOOTH_S / 3600} h), scaled 0–1 between its 5th and 95th percentiles → drone brightness and how many chord tones sound`,
        'Same curve → hiss low-pass cutoff and level',
        `Each measurement > ${PING_Z} σ above its smoothed trend → one ping; a bigger deviation plays a higher note (detector B: high, left; detector E: lower, right)`,
      ],
      pings: pingCounts,
      levels: levels(out),
    },
  };
}

// ---------------------------------------------------------------------------
// Storm: the 20 May 2024 solar particle event, one-shot.

async function buildStorm() {
  const csv = path.join(DATA_DIR, 'storm_2024-05-20.csv');
  const START = Date.parse('2024-05-20T00:00:00Z') / 1000;
  const REAL_S = 48 * 3600;
  const DUR_S = 32;
  const CLICKS_PER_S_AT_BASELINE = 0.4; // ~31 clicks/s at the peak (79× baseline)
  const CLICK_GAIN_DB = -5; // fixed per-click level, so fewer clicks never means louder clicks
  const ENVELOPE_STEP_S = 0.25;
  const sr = AMBIENCE_RATE;

  const rows = await loadRadCsv(csv);
  const timeScale = REAL_S / DUR_S;
  const frames = DUR_S * sr;
  const random = D.rng(0x5707);

  // Onset = the largest jump between consecutive measurements; baseline = median before it.
  let onset = 1;
  for (let i = 1; i < rows.length; i++) if (rows[i].b / rows[i - 1].b > rows[onset].b / rows[onset - 1].b) onset = i;
  const baseline = median(rows.filter((r) => r.t < rows[onset].t - 3600).map((r) => r.b));
  const peakRow = rows.reduce((a, r) => (r.b > a.b ? r : a));
  const maxRatio = peakRow.b / baseline;
  const doseAt = sampler(rows, rows.map((r) => r.b));
  const doseAtAudio = (s) => doseAt(START + s * timeScale);
  // Loudness follows the dose on a log scale: 0 at baseline, 1 at the peak.
  const intensity = (s) => D.clamp(Math.log(doseAtAudio(s) / baseline) / Math.log(maxRatio));
  const I = controlCurve(frames, sr, intensity);
  let onsetS = 0;
  while (onsetS < DUR_S && intensity(onsetS) < 0.5) onsetS += 0.005;

  // 1. Crackle: Poisson clicks at a rate proportional to the dose rate (a Geiger counter, baked in).
  const crackle = D.stereo(frames);
  const lambdaMax = CLICKS_PER_S_AT_BASELINE * maxRatio;
  let clicks = 0;
  for (let t = 0; ;) {
    t += -Math.log(1 - random()) / lambdaMax;
    if (t >= DUR_S) break;
    if (random() > doseAtAudio(t) / baseline / maxRatio) continue; // thinning
    const [gl, gr] = D.panGains((random() * 2 - 1) * 0.8);
    const amp = (0.3 + 0.7 * random()) * D.dbToGain(CLICK_GAIN_DB);
    const len = Math.round((0.002 + 0.003 * random()) * sr);
    const at = Math.round(t * sr);
    let prev = 0;
    for (let n = 0; n < len && at + n < frames; n++) {
      const w = random() * 2 - 1;
      const s = (w - prev) * Math.exp(-n / (0.0008 * sr)) * amp;
      prev = w;
      crackle[0][at + n] += s * gl;
      crackle[1][at + n] += s * gr;
    }
    clicks++;
  }

  // 2. Wash: band-passed noise that brightens and swells with intensity.
  const wash = [0, 1].map(() => {
    const filtered = D.biquad(D.whiteNoise(frames, random), sr, 'bandpass', (i) => 250 + 2600 * I(i), 0.9);
    for (let i = 0; i < frames; i++) filtered[i] *= I(i) ** 0.9;
    return filtered;
  });

  // 3. Drone in the bed's key; dissonant tones (minor 9th, tritone) and a flutter rise with intensity.
  const drone = D.stereo(frames);
  const STORM_CHORD = [
    { semi: 0, gain: 0.8, dissonant: false },
    { semi: 7, gain: 0.5, dissonant: false },
    { semi: 13, gain: 0.55, dissonant: true },
    { semi: 6, gain: 0.5, dissonant: true },
  ];
  const flutter = new Float32Array(frames);
  for (let i = 0, ph = 0; i < frames; i++) {
    ph += (D.TAU * (3 + 6 * I(i))) / sr;
    flutter[i] = 1 - 0.4 * I(i) * (0.5 + 0.5 * Math.sin(ph));
  }
  for (const tone of STORM_CHORD) {
    const amp = new Float32Array(frames);
    const bright = new Float32Array(frames);
    for (let i = 0; i < frames; i++) {
      amp[i] = tone.gain * (tone.dissonant ? I(i) : 0.35 + 0.65 * I(i)) * flutter[i];
      bright[i] = 0.8 + 3.5 * I(i);
    }
    addStereoTone(drone, sr, D.midiToHz(ROOT_MIDI + tone.semi), 0.15, random, amp, bright);
  }

  // 4. Impact where the dose jumps: falling sine plus a low noise thump.
  const boom = D.stereo(frames);
  const boomStart = Math.round(onsetS * sr);
  const boomLen = Math.min(Math.round(2.5 * sr), frames - boomStart);
  const thump = D.biquad(D.whiteNoise(boomLen, random), sr, 'lowpass', () => 500, 0.7);
  for (let n = 0, ph = 0; n < boomLen; n++) {
    const t = n / sr;
    ph += (D.TAU * (38 + 57 * Math.exp(-t / 0.35))) / sr;
    const s = Math.sin(ph) * (1 - Math.exp(-t / 0.003)) * Math.exp(-t / 0.9) + 0.6 * thump[n] * Math.exp(-t / 0.2);
    boom[0][boomStart + n] += s;
    boom[1][boomStart + n] += s;
  }

  scaleToRms(wash, -27);
  scaleToRms(drone, -25);
  D.normalize(boom, { peakDb: -9 });
  const send = sum(frames, [crackle, 0.3], [wash, 0.5], [drone, 0.25], [boom, 0.4]);
  const wet = scaleToRms(D.reverb(send, sr, { roomSize: 0.88, damping: 0.4 }), -28);
  const out = sum(frames, [crackle, 1], [wash, 1], [drone, 1], [boom, 1], [wet, 1]);
  D.fade(out, { inFrames: Math.round(0.75 * sr), outFrames: 5 * sr });
  // Dense clicks have a high crest factor: bring the body up, then round off the click peaks.
  D.normalize(out, { rmsDb: -24, peakDb: 6 });
  const limited = D.softLimit(out, { kneeDb: -6, ceilingDb: -1 });

  const envelope = [];
  for (let s = 0; s <= DUR_S + 1e-9; s += ENVELOPE_STEP_S) envelope.push(+doseAtAudio(s).toFixed(1));

  return {
    file: 'rad_storm_2024_05_20.wav',
    wav: encodeWav(out, sr),
    entry: {
      id: 'rad_storm_2024_05_20',
      file: 'rad_storm_2024_05_20.wav',
      kind: 'one-shot',
      role: 'Solar particle event of 20 May 2024 as measured by Curiosity RAD; plays over the bed',
      sampleRate: sr,
      channels: 2,
      frames,
      durationS: DUR_S,
      data: {
        csv: rel(csv),
        startUtc: isoUtc(START),
        endUtc: isoUtc(START + REAL_S),
        realSecondsPerAudioSecond: timeScale,
        baselineUgyPerDay: +baseline.toFixed(1),
        peakUgyPerDay: peakRow.b,
        peakUtc: isoUtc(peakRow.t),
        onsetS: +onsetS.toFixed(3),
        peakS: +((peakRow.t - START) / timeScale).toFixed(3),
      },
      mapping: [
        `Detector B dose rate (linear between measurements) → click rate: Poisson, ${CLICKS_PER_S_AT_BASELINE} clicks/s at the pre-event baseline, proportional above it`,
        'log(dose / baseline) / log(peak / baseline) → noise-band level and centre, drone dissonance and flutter',
        'Largest jump between consecutive measurements → impact sound at the moment the dose crosses half of that log scale',
      ],
      clicks,
      levels: { ...levels(out), limitedFraction: +limited.toFixed(5) },
      envelope: { stepS: ENVELOPE_STEP_S, doseRateUgyPerDay: envelope },
    },
  };
}

// ---------------------------------------------------------------------------
// Geiger clicks for the game to trigger.

function buildGeigerClicks() {
  const sr = SFX_RATE;
  const frames = Math.round(0.05 * sr);
  return [1, 2, 3, 4].map((k) => {
    const random = D.rng(0x6e16e0 + k);
    const ring = 2300 + 1200 * random();
    const phase = random() * D.TAU;
    const out = new Float32Array(frames);
    for (let n = 0, prev = 0; n < frames; n++) {
      const t = n / sr;
      const w = random() * 2 - 1;
      out[n] = (w - prev) * Math.exp(-t / 0.0006)
        + 0.3 * Math.sin(D.TAU * ring * t + phase) * Math.exp(-t / 0.002) * (1 - Math.exp(-t / 0.0002));
      prev = w;
    }
    const ch = [out];
    D.fade(ch, { inFrames: 4, outFrames: Math.round(0.005 * sr) });
    D.normalize(ch, { peakDb: -12 }); // subtle by default; the game can raise it
    const file = `geiger_click_${k}.wav`;
    return { file, wav: encodeWav(ch, sr) };
  });
}

// ---------------------------------------------------------------------------
// Pre-EVA theme 1: Preparation (Menu, Lobby, Planner) — D Lydian sidereal loop.

async function buildPrepTheme() {
  const csv = path.join(DATA_DIR, 'quiet_2024-05-01.csv');
  const LOOP_S = 44;
  const FADE_S = 4;
  const SOLS = 4;
  const SMOOTH_S = 1.5 * 3600;
  const STEP_S = 1.0; // slower, floating tempo: 44 melodic steps across 44 s
  const sr = AMBIENCE_RATE;

  const rows = await loadRadCsv(csv);
  const t0 = rows[0].t;
  const timeScale = (SOLS * SOL_SECONDS) / LOOP_S;
  const tEnd = t0 + (LOOP_S + FADE_S) * timeScale;
  if (rows.at(-1).t < tEnd) throw new Error(`${rel(csv)} ends before ${isoUtc(tEnd)}`);
  const loopFrames = LOOP_S * sr;
  const fadeFrames = FADE_S * sr;
  const renderFrames = loopFrames + fadeFrames;
  const random = D.rng(0x9e9);
  const inWindow = rows.flatMap((r, i) => (r.t <= tEnd ? [i] : []));

  const smoothB = gaussianSmooth(rows, 'b', SMOOTH_S);
  const smoothE = gaussianSmooth(rows, 'e', SMOOTH_S);
  const bLo = percentile(inWindow.map((i) => rows[i].b), 5);
  const bHi = percentile(inWindow.map((i) => rows[i].b), 95);
  const eLo = percentile(inWindow.map((i) => rows[i].e), 5);
  const eHi = percentile(inWindow.map((i) => rows[i].e), 95);
  const sLo = percentile(inWindow.map((i) => smoothB[i]), 5);
  const sHi = percentile(inWindow.map((i) => smoothB[i]), 95);

  const rawBAt = sampler(rows, rows.map((r) => r.b));
  const rawEAt = sampler(rows, rows.map((r) => r.e));
  const smoothBAt = sampler(rows, smoothB);
  const smoothEAt = sampler(rows, smoothE);
  const level = (s) => D.clamp((smoothBAt(t0 + s * timeScale) - sLo) / (sHi - sLo));
  const levelLoop = (s) => {
    const u = s % LOOP_S;
    return u < FADE_S ? D.lerp(level(u + LOOP_S), level(u), u / FADE_S) : level(u);
  };

  // 1. Warm, deep D Lydian cosmic pad (loop-exact frequencies).
  const pad = D.stereo(loopFrames);
  const padLevel = controlCurve(loopFrames, sr, levelLoop);
  const quant = (f) => Math.round(f * LOOP_S) / LOOP_S;
  const CHORD = [
    { semi: -12, gain: 0.65, opensAt: null }, // D1 (deep sub)
    { semi: 0, gain: 1.0, opensAt: null },    // D2
    { semi: 7, gain: 0.58, opensAt: null },   // A2
    { semi: 12, gain: 0.38, opensAt: 0.1 },   // D3
    { semi: 14, gain: 0.28, opensAt: 0.25 },  // E3
    { semi: 18, gain: 0.22, opensAt: 0.45 },  // F#3 (Lydian glow)
  ];
  for (const tone of CHORD) {
    const amp = new Float32Array(loopFrames);
    const bright = new Float32Array(loopFrames);
    for (let i = 0; i < loopFrames; i++) {
      const lv = padLevel(i);
      amp[i] = tone.gain * (tone.opensAt === null ? 1 : D.smoothstep(tone.opensAt - 0.2, tone.opensAt + 0.15, lv));
      bright[i] = 0.4 + 1.4 * lv;
    }
    addStereoTone(pad, sr, quant(D.midiToHz(ROOT_MIDI + tone.semi)), 2 / LOOP_S, random, amp, bright);
  }

  // 2. Radiation melody: detector B dose rate quantized to deep D Lydian (one octave lower).
  const melody = D.stereo(renderFrames);
  const leadScale = scaleFromIntervals(ROOT_MIDI + 12, LYDIAN, 15); // D3..D5
  const counterScale = scaleFromIntervals(ROOT_MIDI + 19, LYDIAN, 10); // A3..C#5
  let noteCount = 0;
  let prevB = rawBAt(t0);
  const totalSteps = Math.floor((LOOP_S + FADE_S) / STEP_S);
  for (let step = 0; step < totalSteps; step++) {
    const s = step * STEP_S;
    const tReal = t0 + s * timeScale;
    const bVal = rawBAt(tReal);
    const normB = D.clamp((bVal - bLo) / (bHi - bLo));
    const delta = Math.abs(bVal - prevB) / Math.max(1, bHi - bLo);
    prevB = bVal;

    const noteMidi = leadScale[Math.round(normB * (leadScale.length - 1))];
    const start = Math.round(s * sr);
    const accent = step % 4 === 0 ? 1.0 : 0.72;
    const pan = -0.35 + 0.55 * Math.sin((D.TAU * s) / LOOP_S);
    addSynthPluck(melody, sr, start, D.midiToHz(noteMidi), 2.6, accent * (0.55 + 0.45 * normB), pan, 0.45 + delta * 0.9);
    noteCount++;

    // Counter-melody from detector E on odd steps when above its smoothed trend.
    if (step % 2 === 1) {
      const eVal = rawEAt(tReal);
      if (eVal > smoothEAt(tReal)) {
        const normE = D.clamp((eVal - eLo) / (eHi - eLo));
        const eMidi = counterScale[Math.round(normE * (counterScale.length - 1))];
        addSynthPluck(melody, sr, start, D.midiToHz(eMidi), 2.2, 0.25 + 0.3 * normE, 0.45, 0.4 + 0.4 * normE);
        noteCount++;
      }
    }
  }

  scaleToRms(pad, -24);
  scaleToRms(melody, -26);
  const wet = scaleToRms(D.reverb(melody, sr, { roomSize: 0.95, damping: 0.34 }), -27);
  const looped = D.loopCrossfade(sum(renderFrames, [melody, 1], [wet, 1]), loopFrames, fadeFrames);
  const out = D.normalize(sum(loopFrames, [pad, 1], [looped, 1]), { rmsDb: -20, peakDb: -1 });
  const closed = closeLoop(out);

  return {
    file: 'rad_prep_theme.wav',
    wav: encodeWav(closed.channels, sr, { loop: closed.loop }),
    entry: {
      id: 'rad_prep_theme',
      file: 'rad_prep_theme.wav',
      kind: 'loop',
      role: 'Pre-EVA preparation music (Menu, Lobby, Planner): D Lydian sidereal melody from quiet-sol RAD data',
      sampleRate: sr,
      channels: 2,
      frames: closed.channels[0].length,
      loopFrames,
      durationS: LOOP_S,
      data: {
        csv: rel(csv),
        startUtc: isoUtc(t0),
        endUtc: isoUtc(t0 + LOOP_S * timeScale),
        sols: SOLS,
        realSecondsPerAudioSecond: +timeScale.toFixed(1),
      },
      mapping: [
        `Detector B dose rate sampled every ${STEP_S} s → D Lydian synth melody (normalized 5th–95th percentile)`,
        'Detector E readings above the smoothed trend → crystalline counter-notes panned right',
        'Smoothed detector-B diurnal curve → D Lydian cosmic pad chord opening and brightness',
      ],
      notes: noteCount,
      levels: levels(out),
    },
  };
}

// ---------------------------------------------------------------------------
// Pre-EVA theme 2: Spaceflight (Launchpad, Cockpit) — D Dorian propulsive loop.

async function buildFlightTheme() {
  const csv = path.join(DATA_DIR, 'storm_2024-05-20.csv');
  const LOOP_S = 44;
  const FADE_S = 4;
  const STEP_S = 0.25; // 176 propulsive steps across 44 s
  const sr = AMBIENCE_RATE;

  const rows = await loadRadCsv(csv);
  const t0 = rows[0].t;
  const realTotal = rows.at(-1).t - t0;
  const timeScale = realTotal / (LOOP_S + FADE_S);
  const loopFrames = LOOP_S * sr;
  const fadeFrames = FADE_S * sr;
  const renderFrames = loopFrames + fadeFrames;
  const random = D.rng(0xf116);

  const smoothB = gaussianSmooth(rows, 'b', 0.6 * 3600);
  const bVals = rows.map((r) => Math.max(1, r.b));
  const eVals = rows.map((r) => Math.max(1, r.e));
  const bLogMin = Math.log(percentile(bVals, 2));
  const bLogMax = Math.log(percentile(bVals, 98));
  const eLogMin = Math.log(percentile(eVals, 2));
  const eLogMax = Math.log(percentile(eVals, 98));

  const rawBAt = sampler(rows, bVals);
  const rawEAt = sampler(rows, eVals);
  const smoothBAt = sampler(rows, smoothB);
  const logNormB = (tReal) => D.clamp((Math.log(Math.max(1, rawBAt(tReal))) - bLogMin) / (bLogMax - bLogMin));
  const logNormE = (tReal) => D.clamp((Math.log(Math.max(1, rawEAt(tReal))) - eLogMin) / (eLogMax - eLogMin));
  const level = (s) => D.clamp((Math.log(Math.max(1, smoothBAt(t0 + s * timeScale))) - bLogMin) / (bLogMax - bLogMin));
  const levelLoop = (s) => {
    const u = s % LOOP_S;
    return u < FADE_S ? D.lerp(level(u + LOOP_S), level(u), u / FADE_S) : level(u);
  };

  // 1. D Dorian cinematic pad (loop-exact).
  const pad = D.stereo(loopFrames);
  const padLevel = controlCurve(loopFrames, sr, levelLoop);
  const quant = (f) => Math.round(f * LOOP_S) / LOOP_S;
  const CHORD = [
    { semi: 0, gain: 1.0, opensAt: null },  // D2
    { semi: 7, gain: 0.58, opensAt: null }, // A2
    { semi: 12, gain: 0.42, opensAt: 0.08 }, // D3
    { semi: 15, gain: 0.34, opensAt: 0.22 }, // F3
    { semi: 19, gain: 0.25, opensAt: 0.42 }, // A3
    { semi: 21, gain: 0.18, opensAt: 0.62 }, // B3 (Dorian color)
  ];
  for (const tone of CHORD) {
    const amp = new Float32Array(loopFrames);
    const bright = new Float32Array(loopFrames);
    for (let i = 0; i < loopFrames; i++) {
      const lv = padLevel(i);
      amp[i] = tone.gain * (tone.opensAt === null ? 1 : D.smoothstep(tone.opensAt - 0.18, tone.opensAt + 0.15, lv));
      bright[i] = 0.8 + 2.8 * lv;
    }
    addStereoTone(pad, sr, quant(D.midiToHz(ROOT_MIDI + tone.semi)), 2 / LOOP_S, random, amp, bright);
  }

  // 2. Propulsive radiation arpeggio + bass pulse from the 20 May 2024 RAD curve.
  const melody = D.stereo(renderFrames);
  const bass = D.stereo(renderFrames);
  const leadScale = scaleFromIntervals(ROOT_MIDI + 24, DORIAN, 15); // D4..D6
  const shimmerScale = scaleFromIntervals(ROOT_MIDI + 31, DORIAN, 10); // A4..C6
  let noteCount = 0;
  let prevNorm = logNormB(t0);
  const totalSteps = Math.floor((LOOP_S + FADE_S) / STEP_S);
  for (let step = 0; step < totalSteps; step++) {
    const s = step * STEP_S;
    const tReal = t0 + s * timeScale;
    const normB = logNormB(tReal);
    const jump = Math.abs(normB - prevNorm);
    prevNorm = normB;

    const start = Math.round(s * sr);
    const noteMidi = leadScale[Math.round(normB * (leadScale.length - 1))];
    const beatAccent = step % 4 === 0 ? 1.0 : step % 2 === 0 ? 0.78 : 0.56;
    const pan = -0.3 + 0.6 * ((step % 8) / 7);
    addSynthPluck(melody, sr, start, D.midiToHz(noteMidi), 0.95, beatAccent * (0.48 + 0.52 * normB), pan, 0.8 + jump * 2.2);
    noteCount++;

    // Steady spaceflight bass pulse every 0.5 s (alternating D2 / A2 when dose is elevated).
    if (step % 2 === 0) {
      const bassMidi = (step % 8 === 6 && normB > 0.35) ? ROOT_MIDI + 7 : ROOT_MIDI;
      addBassPulse(bass, sr, start, D.midiToHz(bassMidi), 0.48, 0.55 + 0.45 * level(s));
    }

    // High detector-E shimmer every 0.75 s.
    if (step % 3 === 0) {
      const normE = logNormE(tReal);
      const eMidi = shimmerScale[Math.round(normE * (shimmerScale.length - 1))];
      addPing(melody, sr, start, D.midiToHz(eMidi), 0.22 + 0.32 * normE, 0.42);
      noteCount++;
    }
  }

  scaleToRms(pad, -25);
  scaleToRms(melody, -24);
  scaleToRms(bass, -26);
  const wet = scaleToRms(D.reverb(melody, sr, { roomSize: 0.92, damping: 0.25 }), -27);
  const looped = D.loopCrossfade(sum(renderFrames, [melody, 1], [bass, 1], [wet, 1]), loopFrames, fadeFrames);
  const out = D.normalize(sum(loopFrames, [pad, 1], [looped, 1]), { rmsDb: -19, peakDb: -1 });
  const closed = closeLoop(out);

  return {
    file: 'rad_flight_theme.wav',
    wav: encodeWav(closed.channels, sr, { loop: closed.loop }),
    entry: {
      id: 'rad_flight_theme',
      file: 'rad_flight_theme.wav',
      kind: 'loop',
      role: 'Spaceflight music (Launchpad, Cockpit): D Dorian propulsive melody from the 20 May 2024 RAD curve',
      sampleRate: sr,
      channels: 2,
      frames: closed.channels[0].length,
      loopFrames,
      durationS: LOOP_S,
      data: {
        csv: rel(csv),
        startUtc: isoUtc(t0),
        endUtc: isoUtc(t0 + LOOP_S * timeScale),
        realSecondsPerAudioSecond: +timeScale.toFixed(1),
      },
      mapping: [
        `log(detector B dose rate) sampled every ${STEP_S} s → D Dorian propulsive synth arpeggio`,
        'log(detector E dose rate) sampled every 0.75 s → high shimmer counter-notes panned right',
        'Smoothed log dose curve → D Dorian cosmic pad opening and D2/A2 orbital bass pulse',
      ],
      notes: noteCount,
      levels: levels(out),
    },
  };
}

// ---------------------------------------------------------------------------
// Pre-EVA theme 3: Deep-space Void — sparse, breathing base + distant RAD notes.

async function buildVoidTheme() {
  const csv = path.join(DATA_DIR, 'quiet_2024-05-01.csv');
  const LOOP_S = 44;
  const FADE_S = 4;
  const SOLS = 4;
  const SMOOTH_S = 1.8 * 3600;
  const STEP_S = 2.0; // very sparse: one candidate note every 2 seconds
  const sr = AMBIENCE_RATE;

  const rows = await loadRadCsv(csv);
  const t0 = rows[0].t;
  const timeScale = (SOLS * SOL_SECONDS) / LOOP_S;
  const tEnd = t0 + (LOOP_S + FADE_S) * timeScale;
  if (rows.at(-1).t < tEnd) throw new Error(`${rel(csv)} ends before ${isoUtc(tEnd)}`);
  const loopFrames = LOOP_S * sr;
  const fadeFrames = FADE_S * sr;
  const renderFrames = loopFrames + fadeFrames;
  const random = D.rng(0x701d);
  const inWindow = rows.flatMap((r, i) => (r.t <= tEnd ? [i] : []));

  const smoothB = gaussianSmooth(rows, 'b', SMOOTH_S);
  const bLo = percentile(inWindow.map((i) => rows[i].b), 5);
  const bHi = percentile(inWindow.map((i) => rows[i].b), 95);
  const sLo = percentile(inWindow.map((i) => smoothB[i]), 5);
  const sHi = percentile(inWindow.map((i) => smoothB[i]), 95);

  const rawBAt = sampler(rows, rows.map((r) => r.b));
  const smoothBAt = sampler(rows, smoothB);
  const level = (s) => D.clamp((smoothBAt(t0 + s * timeScale) - sLo) / (sHi - sLo));
  const levelLoop = (s) => {
    const u = s % LOOP_S;
    return u < FADE_S ? D.lerp(level(u + LOOP_S), level(u), u / FADE_S) : level(u);
  };
  // Slow breathing swell (3 gentle waves across 44 s, loop-exact) combined with the RAD curve.
  const swell = (s) => {
    const breath = 0.5 - 0.5 * Math.cos((D.TAU * 3 * (s % LOOP_S)) / LOOP_S);
    return 0.22 + 0.78 * breath * (0.45 + 0.55 * levelLoop(s));
  };

  // 1. Minimalist deep breathing base: D1 sub, D2, A2 and a warm D3 swelling in and out.
  const base = D.stereo(loopFrames);
  const baseSwell = controlCurve(loopFrames, sr, swell);
  const baseRad = controlCurve(loopFrames, sr, levelLoop);
  const quant = (f) => Math.round(f * LOOP_S) / LOOP_S;
  const BASE_TONES = [
    { semi: -12, gain: 0.72, minAmp: 0.2 }, // D1 (deep sub)
    { semi: 0, gain: 1.0, minAmp: 0.25 },   // D2
    { semi: 7, gain: 0.42, minAmp: 0.08 },  // A2
    { semi: 12, gain: 0.16, minAmp: 0.0 },  // D3 (soft swell only)
  ];
  for (const tone of BASE_TONES) {
    const amp = new Float32Array(loopFrames);
    const bright = new Float32Array(loopFrames);
    for (let i = 0; i < loopFrames; i++) {
      const sw = baseSwell(i);
      const lv = baseRad(i);
      amp[i] = tone.gain * (tone.minAmp + (1 - tone.minAmp) * sw);
      bright[i] = 0.28 + 0.85 * sw * (0.5 + 0.5 * lv);
    }
    addStereoTone(base, sr, quant(D.midiToHz(ROOT_MIDI + tone.semi)), 1 / LOOP_S, random, amp, bright);
  }

  // 2. Soft dark cosmic air/wind swell that breathes with the same curve.
  const airSwell = controlCurve(renderFrames, sr, swell);
  const air = [0, 1].map(() => {
    const filtered = D.biquad(D.whiteNoise(renderFrames, random), sr, 'lowpass', (i) => 90 + 260 * airSwell(i), 0.7);
    for (let i = 0; i < renderFrames; i++) filtered[i] *= 0.2 + 0.8 * airSwell(i);
    return filtered;
  });

  // 3. Very sparse, deep radiation notes (one octave lower: D3..A4).
  const notes = D.stereo(renderFrames);
  const sparseScale = scaleNotes(ROOT_MIDI + 12, 10); // D3..A4 minor pentatonic
  let noteCount = 0;
  let lastMidi = -1;
  const totalSteps = Math.floor((LOOP_S + FADE_S) / STEP_S);
  for (let step = 0; step < totalSteps; step++) {
    const s = step * STEP_S;
    const tReal = t0 + s * timeScale;
    const bVal = rawBAt(tReal);
    const normB = D.clamp((bVal - bLo) / (bHi - bLo));
    const midi = sparseScale[Math.round(normB * (sparseScale.length - 1))];
    // Leave empty space: skip repeated notes on odd steps so silence breathes.
    if (midi === lastMidi && step % 2 === 1) continue;
    lastMidi = midi;
    const start = Math.round(s * sr);
    const pan = -0.45 + 0.9 * normB;
    addSynthPluck(notes, sr, start, D.midiToHz(midi), 3.6, 0.35 + 0.45 * normB, pan, 0.3 + 0.35 * normB);
    noteCount++;
  }

  scaleToRms(base, -23);
  scaleToRms(air, -38);
  scaleToRms(notes, -31);
  const wet = scaleToRms(D.reverb(sum(renderFrames, [notes, 1], [air, 0.4]), sr, { roomSize: 0.96, damping: 0.38 }), -28);
  const looped = D.loopCrossfade(sum(renderFrames, [air, 1], [notes, 0.85], [wet, 1]), loopFrames, fadeFrames);
  const out = D.normalize(sum(loopFrames, [base, 1], [looped, 1]), { rmsDb: -22, peakDb: -1 });
  const closed = closeLoop(out);

  return {
    file: 'rad_void_theme.wav',
    wav: encodeWav(closed.channels, sr, { loop: closed.loop }),
    entry: {
      id: 'rad_void_theme',
      file: 'rad_void_theme.wav',
      kind: 'loop',
      role: 'Sparse deep-space base: breathing D2/A2/D3 swell and distant minor-pentatonic notes from quiet-sol RAD data',
      sampleRate: sr,
      channels: 2,
      frames: closed.channels[0].length,
      loopFrames,
      durationS: LOOP_S,
      data: {
        csv: rel(csv),
        startUtc: isoUtc(t0),
        endUtc: isoUtc(t0 + LOOP_S * timeScale),
        sols: SOLS,
        realSecondsPerAudioSecond: +timeScale.toFixed(1),
      },
      mapping: [
        'Smoothed detector-B diurnal curve × 3-cycle breathing wave → D2/A2/D3 base swell and filtered cosmic air',
        `Detector B dose rate sampled sparsely every ${STEP_S} s (skipping repeats) → distant D minor pentatonic synth notes`,
      ],
      notes: noteCount,
      levels: levels(out),
    },
  };
}

// ---------------------------------------------------------------------------

// Fictional cockpit effects. Frequencies, timing, and mix are game balance.
function cockpitLoop(file, role, durationS, sample) {
  const sr = AMBIENCE_RATE;
  const loopFrames = sr * durationS;
  const channels = [0, 1].map(side => Float32Array.from(
    { length: loopFrames }, (_, index) => sample(index / sr, side),
  ));
  const closed = closeLoop(channels);
  return {
    file,
    wav: encodeWav(closed.channels, sr, { loop: closed.loop }),
    entry: { file, role, kind: 'loop', sampleRate: sr, channels: 2, frames: loopFrames + 1, loopFrames, durationS },
  };
}

const cockpitBed = cockpitLoop('cockpit_airflow.wav', 'Fictional cabin fans and equipment hum', 8, (time, side) => {
  const wave = hz => Math.sin(D.TAU * hz * time);
  const fan = wave(73 + side * 2) + 0.31 * wave(146 + side * 4) + 0.12 * wave(219);
  const airflow = 0.24 * wave(119.125) * wave(231.75 + side) + 0.13 * wave(357) * wave(503.375);
  return (0.075 + 0.013 * wave(0.25)) * (fan + airflow);
});
const cockpitAlarm = cockpitLoop('cockpit_breaker_alert.wav', 'Fictional electrical fault alarm', 4, (time, side) => {
  let signal = 0;
  for (const [start, hz] of [[0.06, 880], [0.29, 880], [0.59, 660]]) {
    const progress = (time - start) / 0.15;
    if (progress > 0 && progress < 1) {
      const envelope = Math.sin(Math.PI * progress) ** 2;
      const phase = D.TAU * hz * (time - start);
      signal += envelope * (0.24 * Math.sin(phase) + 0.055 * Math.sin(phase * 2 + side * 0.18));
    }
  }
  return signal;
});

// Game-balance: longer than the 15 s manual landing so it normally never wraps during descent.
const windDurationS = 24;
const windFrames = AMBIENCE_RATE * windDurationS;
const windFade = AMBIENCE_RATE * 2;
const windTakes = [0xeda1, 0xeda2].map(seed => {
  const noise = D.whiteNoise(windFrames + windFade, D.rng(seed));
  const rush = D.biquad(noise, AMBIENCE_RATE, 'bandpass', i => 560 + 100 * Math.sin(D.TAU * i / windFrames), 0.55);
  return Float32Array.from(rush, (sample, i) => {
    const time = i / AMBIENCE_RATE;
    const surge = 0.9 + 0.07 * Math.sin(D.TAU * time * 0.625);
    return surge * sample;
  });
});
const wind = D.normalize(D.loopCrossfade(windTakes, windFrames, windFade), { rmsDb: -20, peakDb: -5 });
const descent = cockpitLoop('cockpit_descent.wav', 'Fictional aerodynamic rush', windDurationS,
  (time, side) => wind[side][Math.round(time * AMBIENCE_RATE)]);

const engineTakes = [0xeda3, 0xeda4].map(seed => {
  const noise = D.whiteNoise(windFrames + windFade, D.rng(seed));
  const rumble = D.biquad(noise, AMBIENCE_RATE, 'lowpass', () => 155, 0.7);
  const flame = D.biquad(noise, AMBIENCE_RATE, 'bandpass', () => 680, 0.65);
  return Float32Array.from(rumble, (sample, i) => {
    const flutter = 0.8 + 0.12 * Math.sin(D.TAU * 27 * i / AMBIENCE_RATE);
    return sample * 1.6 + flame[i] * flutter;
  });
});
const engine = D.normalize(D.loopCrossfade(engineTakes, windFrames, windFade), { rmsDb: -19, peakDb: -4 });
const retrofire = cockpitLoop('cockpit_retrofire.wav', 'Fictional retro-engine combustion', windDurationS,
  (time, side) => engine[side][Math.round(time * AMBIENCE_RATE)]);

const touchdownFile = 'cockpit_touchdown.wav';
const touchdownS = 1.2;
const touchdownFrames = Math.round(touchdownS * SFX_RATE);
const ground = D.biquad(D.whiteNoise(touchdownFrames, D.rng(0xed13)), SFX_RATE, 'lowpass', () => 540, 0.7);
const impact = Float32Array.from(ground, (sample, i) => {
  const time = i / SFX_RATE;
  const envelope = Math.min(1, time / 0.012) * Math.exp(-time * 8) * (1 - i / (touchdownFrames - 1));
  const boom = Math.sin(D.TAU * (49 * time + 3 * (1 - Math.exp(-time * 13))));
  return envelope * (0.65 * boom + 0.55 * sample);
});
const touchdown = {
  file: touchdownFile,
  wav: encodeWav(D.normalize([impact], { peakDb: -3, rmsDb: -19 }), SFX_RATE),
  entry: { file: touchdownFile, role: 'Fictional landing gear contact', kind: 'one-shot',
    sampleRate: SFX_RATE, channels: 1, frames: touchdownFrames, durationS: touchdownS },
};

await mkdir(OUT_DIR, { recursive: true });
const prep = await buildPrepTheme();
const flight = await buildFlightTheme();
const voidTheme = await buildVoidTheme();
const bed = await buildSurfaceBed();
const storm = await buildStorm();
const clicks = buildGeigerClicks();
const bedRef = median((await loadRadCsv(path.join(DATA_DIR, 'quiet_2024-05-01.csv'))).map((r) => r.b));

const manifest = {
  generator: 'tools/audio/generate.mjs',
  dataset: {
    name: 'MSL RAD Level 2 dose rate (CDAWeb MSL_RAD_OBS-L2, DOSIMETRY_TOTAL_f)',
    reference: 'references/datasets/msl-rad/README.md',
    units: 'µGy/day (absorbed dose rate; detector B = silicon, MMRTG contribution removed; detector E = tissue-equivalent plastic)',
  },
  stems: [prep.entry, flight.entry, voidTheme.entry, bed.entry, storm.entry],
  cockpit: [cockpitBed.entry, cockpitAlarm.entry, descent.entry, retrofire.entry, touchdown.entry],
  geiger: {
    files: clicks.map((c) => c.file),
    sampleRate: SFX_RATE,
    real: {
      quietDoseRateUgyPerDay: +bedRef.toFixed(1),
      note: 'Median detector-B dose rate in the quiet window (see reference README)',
    },
    gameBalance: {
      clicksPerSecondAtQuiet: 0.5,
      maxClicksPerSecond: 30,
      note: 'Rate = clicksPerSecondAtQuiet × doseRate / quietDoseRateUgyPerDay, capped; random (Poisson) intervals',
    },
  },
};

for (const { file, wav } of [prep, flight, voidTheme, bed, storm, cockpitBed, cockpitAlarm, descent, retrofire, touchdown, ...clicks]) {
  await writeFile(path.join(OUT_DIR, file), wav);
  console.log(`✔ ${file} (${(wav.length / 1024).toFixed(0)} KB)`);
}
await writeFile(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`✔ manifest.json`);
console.log(`  prep: ${prep.entry.notes} notes, levels ${JSON.stringify(prep.entry.levels)}`);
console.log(`  flight: ${flight.entry.notes} notes, levels ${JSON.stringify(flight.entry.levels)}`);
console.log(`  void: ${voidTheme.entry.notes} notes, levels ${JSON.stringify(voidTheme.entry.levels)}`);
console.log(`  bed: ${bed.entry.pings.b + bed.entry.pings.e} pings, levels ${JSON.stringify(bed.entry.levels)}`);
console.log(`  storm: ${storm.entry.clicks} clicks, onset at ${storm.entry.data.onsetS} s, peak ${storm.entry.data.peakUgyPerDay} µGy/day at ${storm.entry.data.peakS} s, levels ${JSON.stringify(storm.entry.levels)}`);
