// Interactive cockpit support minigames for Lucas (power circuit routing),
// Oscar (2D polar DSN antenna tracking radar), and Maya (360° Whipple shield MMOD orientation).
// Uses seeded RNG, 3 difficulty levels (easy / normal / hard), live 0–3 star gauge,
// completion screen, and live rendering into each crew member's 3D cockpit monitor.
(() => {
  'use strict';

  const tr = (key, opts) => (window.ASTRO_I18N ? window.ASTRO_I18N.t(key, opts) : key);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const starsHtml = n => Array.from({ length: 3 }, (_, i) => `<span class="star${i < n ? ' on' : ''}">★</span>`).join('');

  function makeRng(seed, key) {
    if (window.ASTRO_EXPERIMENTS?.random?.rngFor) return window.ASTRO_EXPERIMENTS.random.rngFor(seed, key);
    let s = ((Number(seed) || 1) ^ 0x9e3779b9) >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let v = Math.imul(s ^ (s >>> 15), s | 1);
      v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
      return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Game-balance tuning per difficulty (not real mission numbers).
  const TUNING = {
    easy: {
      circuitSize: 3, circuitTargets: 2, circuitSec: 30, scramble: 4,
      radarSec: 22, radarSpeed: 0.68, radarGust: 0, lockR: 0.29, txRate: 0.23,
      shieldWaves: 10, waveGap: 1.40, boltSpeed: 0.54, shieldArc: 1.38, doubleChance: 0,
    },
    normal: {
      circuitSize: 4, circuitTargets: 3, circuitSec: 28, scramble: 7,
      radarSec: 19, radarSpeed: 0.96, radarGust: 0.14, lockR: 0.22, txRate: 0.19,
      shieldWaves: 14, waveGap: 1.10, boltSpeed: 0.74, shieldArc: 1.08, doubleChance: 0.15,
    },
    hard: {
      circuitSize: 4, circuitTargets: 3, circuitSec: 24, scramble: 10,
      radarSec: 16, radarSpeed: 1.26, radarGust: 0.34, lockR: 0.17, txRate: 0.17,
      shieldWaves: 18, waveGap: 0.86, boltSpeed: 0.94, shieldArc: 0.84, doubleChance: 0.35,
    },
  };

  let active = null; // { box, seat, raf, cleanup, drawMonitor, busState }

  function unmount() {
    if (!active) return;
    if (active.raf) cancelAnimationFrame(active.raf);
    active.cleanup?.();
    active = null;
  }

  function isMounted(box, seat) {
    return Boolean(active && active.box === box && active.seat === seat && box.querySelector('.crew-station'));
  }

  function drawToMonitor(seat, ctx, W, H) {
    if (!active || active.seat !== seat || typeof active.drawMonitor !== 'function') return false;
    active.drawMonitor(ctx, W, H);
    return true;
  }

  function getLucasCircuitState() {
    if (!active || active.seat !== 'lucas' || !active.circuitState) return null;
    return active.circuitState();
  }

  function getStationState() {
    if (!active || !active.stationState) return null;
    return active.stationState();
  }

  function diffTagHtml(level) {
    const label = tr(`difficulty.${level}.label`);
    return `<span class="tag cs-diff-tag is-${esc(level)}">${esc(label)}</span>`;
  }

  function renderDoneOverlay(root, { seat, stars, summary, allowReplay, onReplay }) {
    const body = root.querySelector('.cs-stage');
    if (!body) return;
    const toneClass = stars >= 3 ? 'is-great' : stars >= 2 ? 'is-good' : stars >= 1 ? 'is-ok' : 'is-fail';
    const done = document.createElement('div');
    done.className = `cs-done ${toneClass}`;
    done.innerHTML = `
      <span class="eyebrow">${esc(tr(`cockpit.stations.${seat}Eyebrow`))}</span>
      <div class="cs-done-stars">${starsHtml(stars)}</div>
      <strong>${esc(tr(stars >= 2 ? 'cockpit.stations.doneGood' : stars === 1 ? 'cockpit.stations.doneOk' : 'cockpit.stations.doneFail'))}</strong>
      <p class="muted">${esc(summary)}</p>
      ${allowReplay ? `<button type="button" class="button primary cs-replay-btn">${esc(tr('cockpit.stations.replayBtn'))}</button>` : ''}`;
    body.append(done);
    done.querySelector('.cs-replay-btn')?.addEventListener('click', () => onReplay?.());
  }

  // ===========================================================================
  // 1. LUCAS: Power Bus Circuit Routing (3x3 easy, 4x4 normal/hard)
  // ===========================================================================
  const N = 1, E = 2, S = 4, W = 8;
  const OPP = { [N]: S, [E]: W, [S]: N, [W]: E };
  const DIRS = [
    { bit: N, dr: -1, dc: 0 },
    { bit: E, dr: 0, dc: 1 },
    { bit: S, dr: 1, dc: 0 },
    { bit: W, dr: 0, dc: -1 },
  ];
  function rotMask(mask, steps = 1) {
    let m = mask;
    for (let i = 0; i < (steps & 3); i++) {
      m = ((m & N) ? E : 0) | ((m & E) ? S : 0) | ((m & S) ? W : 0) | ((m & W) ? N : 0);
    }
    return m;
  }

  function buildCircuitPuzzle(cfg, rng) {
    const size = cfg.circuitSize;
    const source = { r: 1, c: 0 };
    const targets = size === 3
      ? [{ r: 0, c: 2, code: 'LIFE' }, { r: 2, c: 2, code: 'COMM' }]
      : [{ r: 0, c: 3, code: 'LIFE' }, { r: 1, c: 3, code: 'NAV' }, { r: 3, c: 3, code: 'COMM' }];

    const masks = Array.from({ length: size }, () => Array(size).fill(0));
    const visited = Array.from({ length: size }, () => Array(size).fill(false));
    const stack = [source];
    visited[source.r][source.c] = true;
    while (stack.length) {
      const cur = stack[stack.length - 1];
      const nbrs = DIRS
        .map(d => ({ ...d, nr: cur.r + d.dr, nc: cur.c + d.dc }))
        .filter(n => n.nr >= 0 && n.nr < size && n.nc >= 0 && n.nc < size && !visited[n.nr][n.nc]);
      if (!nbrs.length) { stack.pop(); continue; }
      const pick = nbrs[Math.floor(rng() * nbrs.length)];
      masks[cur.r][cur.c] |= pick.bit;
      masks[pick.nr][pick.nc] |= OPP[pick.bit];
      visited[pick.nr][pick.nc] = true;
      stack.push({ r: pick.nr, c: pick.nc });
    }

    const isFixed = (r, c) => (r === source.r && c === source.c) || targets.some(tg => tg.r === r && tg.c === c);
    const current = masks.map(row => row.slice());
    const candidates = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFixed(r, c) && current[r][c] !== 15 && current[r][c] !== 0) candidates.push({ r, c });
      }
    }
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    const toScramble = candidates.slice(0, Math.min(cfg.scramble, candidates.length));
    for (const cell of toScramble) {
      const m = current[cell.r][cell.c];
      const isLine = m === (N | S) || m === (E | W);
      const turns = isLine ? 1 : 1 + Math.floor(rng() * 3);
      current[cell.r][cell.c] = rotMask(m, turns);
    }
    return { rows: size, cols: size, source, targets, grid: current, solution: masks, isFixed };
  }

  function tracePowered(puzzle) {
    const powered = Array.from({ length: puzzle.rows }, () => Array(puzzle.cols).fill(false));
    const q = [puzzle.source];
    powered[puzzle.source.r][puzzle.source.c] = true;
    while (q.length) {
      const { r, c } = q.shift();
      const m = puzzle.grid[r][c];
      for (const d of DIRS) {
        if (!(m & d.bit)) continue;
        const nr = r + d.dr, nc = c + d.dc;
        if (nr < 0 || nr >= puzzle.rows || nc < 0 || nc >= puzzle.cols) continue;
        if (powered[nr][nc]) continue;
        if (puzzle.grid[nr][nc] & OPP[d.bit]) {
          powered[nr][nc] = true;
          q.push({ r: nr, c: nc });
        }
      }
    }
    return powered;
  }

  function pipeSvg(mask, isPowered, badge) {
    const segs = [];
    if (mask & N) segs.push('<line x1="24" y1="24" x2="24" y2="0"/>');
    if (mask & E) segs.push('<line x1="24" y1="24" x2="48" y2="24"/>');
    if (mask & S) segs.push('<line x1="24" y1="24" x2="24" y2="48"/>');
    if (mask & W) segs.push('<line x1="24" y1="24" x2="0" y2="24"/>');
    const col = isPowered ? '#7EDAC2' : '#6c5a8a';
    const nodeCol = badge === 'PWR' ? '#F59E0B' : badge ? (isPowered ? '#7EDAC2' : '#E04F26') : col;
    return `<svg viewBox="0 0 48 48" aria-hidden="true">
      <g stroke="${col}" stroke-width="8" stroke-linecap="butt">${segs.join('')}</g>
      <polygon points="24,15 33,24 24,33 15,24" fill="${nodeCol}" stroke="#11071F" stroke-width="2"/>
    </svg>${badge ? `<span class="cs-cell-tag">${badge}</span>` : ''}`;
  }

  function mountLucas(box, cfg, level, rng, opts) {
    const puzzle = buildCircuitPuzzle(cfg, rng);
    let powered = tracePowered(puzzle);
    if (puzzle.targets.every(tg => powered[tg.r][tg.c])) {
      // Rotate one non-fixed cell on the path so the puzzle never starts already solved.
      for (let r = 0; r < puzzle.rows; r++) {
        for (let c = 0; c < puzzle.cols; c++) {
          if (!puzzle.isFixed(r, c) && puzzle.grid[r][c] !== 15 && powered[r][c]) {
            puzzle.grid[r][c] = rotMask(puzzle.grid[r][c], 1);
            powered = tracePowered(puzzle);
            if (!puzzle.targets.every(tg => powered[tg.r][tg.c])) break;
          }
        }
        if (!puzzle.targets.every(tg => powered[tg.r][tg.c])) break;
      }
    }

    const totalTargets = puzzle.targets.length;
    let timeLeft = cfg.circuitSec;
    let finished = false;
    let finalStars = 3;
    let prevLit = 0;

    box.innerHTML = `
      <div class="crew-station" data-station="lucas">
        <div class="cs-head">
          <div>
            <span class="eyebrow">${esc(tr('cockpit.stations.lucasEyebrow'))}</span>
            <h4>${esc(tr('cockpit.stations.lucasTitle'))}</h4>
          </div>
          <div class="cs-meta">${diffTagHtml(level)}<div class="cs-stars" id="cs-stars">${starsHtml(3)}</div></div>
        </div>
        <div class="cs-stage">
          <div class="cs-bus-pills" id="cs-lucas-pills">
            ${puzzle.targets.map(tg => `<span class="cs-bus-pill" data-bus="${tg.code}">${tg.code}</span>`).join('')}
          </div>
          <div class="cs-circuit-grid" id="cs-circuit" style="grid-template-columns:repeat(${puzzle.cols},minmax(0,1fr))"></div>
        </div>
        <div class="kir-stats">
          <span id="cs-time">${cfg.circuitSec.toFixed(1)}s</span>
          <span class="muted">${esc(tr('cockpit.stations.lucasHint'))}</span>
        </div>
      </div>`;

    const gridEl = box.querySelector('#cs-circuit');
    const timeEl = box.querySelector('#cs-time');
    const starsEl = box.querySelector('#cs-stars');
    const pills = Object.fromEntries([...box.querySelectorAll('[data-bus]')].map(el => [el.dataset.bus, el]));

    const starsFor = (litCount, remFrac) => {
      if (litCount >= totalTargets) return remFrac >= 0.42 ? 3 : remFrac >= 0.16 ? 2 : 1;
      return litCount >= Math.max(1, totalTargets - 1) ? 2 : litCount >= 1 ? 1 : 0;
    };

    const finish = (litCount, won) => {
      if (finished) return;
      finished = true;
      const remFrac = Math.max(0, timeLeft / cfg.circuitSec);
      finalStars = won ? starsFor(totalTargets, remFrac) : starsFor(litCount, 0);
      if (starsEl) starsEl.innerHTML = starsHtml(finalStars);
      opts.tone?.(finalStars >= 2 ? 880 : 320, 0.14, 'triangle', 0.06);
      if (finalStars > 0) opts.onAssist?.({ seat: 'lucas', kind: 'breaker', detail: `${litCount}/${totalTargets} (${finalStars}★)` });
      opts.onComplete?.({ seat: 'lucas', stars: finalStars });
      const used = (cfg.circuitSec - Math.max(0, timeLeft)).toFixed(1);
      renderDoneOverlay(box, {
        seat: 'lucas',
        stars: finalStars,
        summary: tr('cockpit.stations.lucasSummary', { lit: litCount, total: totalTargets, sec: used }),
        allowReplay: opts.allowReplay,
        onReplay: () => mount(box, { ...opts, seat: 'lucas', seed: (Number(opts.seed) || 1) + 97, forceRemount: true }),
      });
    };

    const paint = () => {
      powered = tracePowered(puzzle);
      let litCount = 0;
      for (const tg of puzzle.targets) {
        const on = powered[tg.r][tg.c];
        if (on) litCount++;
        pills[tg.code]?.classList.toggle('is-on', on);
      }
      if (litCount > prevLit) {
        opts.tone?.(740 + litCount * 90, 0.08, 'triangle', 0.05);
        opts.onAssist?.({ seat: 'lucas', kind: 'breaker', detail: puzzle.targets.find(tg => powered[tg.r][tg.c])?.code || 'BUS' });
      }
      prevLit = litCount;

      gridEl.innerHTML = '';
      for (let r = 0; r < puzzle.rows; r++) {
        for (let c = 0; c < puzzle.cols; c++) {
          const isSrc = r === puzzle.source.r && c === puzzle.source.c;
          const tg = puzzle.targets.find(x => x.r === r && x.c === c);
          const badge = isSrc ? 'PWR' : tg ? tg.code : '';
          const fixed = puzzle.isFixed(r, c);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `cs-cell${powered[r][c] ? ' is-on' : ''}${isSrc ? ' is-src' : ''}${tg ? ' is-target' : ''}${fixed ? ' is-fixed' : ''}`;
          btn.innerHTML = pipeSvg(puzzle.grid[r][c], powered[r][c], badge);
          if (fixed) {
            btn.disabled = true;
          } else {
            btn.addEventListener('click', () => {
              if (finished) return;
              puzzle.grid[r][c] = rotMask(puzzle.grid[r][c], 1);
              opts.tone?.(460, 0.04, 'triangle', 0.03);
              paint();
            });
          }
          gridEl.append(btn);
        }
      }
      if (litCount >= totalTargets && !finished) finish(totalTargets, true);
    };

    // Expose live physical circuit grid + click handler for Lucas's 3D physical board in web/flight.js.
    const rotateAt = (r, c) => {
      if (finished || puzzle.isFixed(r, c)) return;
      puzzle.grid[r][c] = rotMask(puzzle.grid[r][c], 1);
      opts.tone?.(460, 0.04, 'triangle', 0.03);
      paint();
    };
    active.circuitState = () => ({
      active: true,
      rows: puzzle.rows,
      cols: puzzle.cols,
      grid: puzzle.grid,
      powered,
      source: puzzle.source,
      targets: puzzle.targets,
      isFixed: puzzle.isFixed,
      rotateAt,
    });
    active.stationState = () => ({
      seat: 'lucas',
      finished,
      rows: puzzle.rows,
      cols: puzzle.cols,
      grid: puzzle.grid,
      solution: puzzle.solution,
      fixed: Array.from({ length: puzzle.rows }, (_, r) =>
        Array.from({ length: puzzle.cols }, (_, c) => puzzle.isFixed(r, c))),
    });

    paint();

    let last = performance.now();
    const tick = now => {
      if (!active || active.box !== box || finished) return;
      active.raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      timeLeft = Math.max(0, timeLeft - dt);
      if (timeEl) timeEl.textContent = `${timeLeft.toFixed(1)}s`;
      const remFrac = timeLeft / cfg.circuitSec;
      if (starsEl) starsEl.innerHTML = starsHtml(starsFor(totalTargets, remFrac));
      if (timeLeft <= 0) {
        const lit = puzzle.targets.filter(tg => powered[tg.r][tg.c]).length;
        finish(lit, false);
      }
    };
    active.raf = requestAnimationFrame(tick);
  }

  // ===========================================================================
  // 2. OSCAR: 2D Polar DSN Antenna Tracking Radar (<canvas>)
  // ===========================================================================
  function mountOscar(box, cfg, level, rng, opts) {
    let timeLeft = cfg.radarSec;
    let progress = 0;
    let aimX = 0, aimY = 0;
    let curTx = 0, curTy = 0;
    let ptrX = 0, ptrY = 0, pointerActive = false;
    let phase = rng() * Math.PI * 2;
    const freqA = 1.05 + rng() * 0.25, freqB = 0.78 + rng() * 0.22;
    let finished = false;
    let assistMilestone = 0;
    const keys = new Set();

    box.innerHTML = `
      <div class="crew-station" data-station="oscar">
        <div class="cs-head">
          <div>
            <span class="eyebrow">${esc(tr('cockpit.stations.oscarEyebrow'))}</span>
            <h4>${esc(tr('cockpit.stations.oscarTitle'))}</h4>
          </div>
          <div class="cs-meta">${diffTagHtml(level)}<div class="cs-stars" id="cs-stars">${starsHtml(3)}</div></div>
        </div>
        <div class="cs-stage cs-canvas-stage">
          <canvas class="cs-canvas" id="cs-oscar-canvas" width="220" height="220"></canvas>
          <div class="meter" style="width:100%">
            <div class="meter-head"><span class="meter-label" id="cs-oscar-db">${esc(tr('cockpit.stations.oscarLockLabel'))}</span><strong id="cs-oscar-pct">0%</strong></div>
            <div class="meter-track"><div class="meter-fill" id="cs-oscar-fill" style="width:0%"></div></div>
          </div>
        </div>
        <div class="kir-stats">
          <span id="cs-time">${cfg.radarSec.toFixed(1)}s</span>
          <span class="muted">${esc(tr('cockpit.stations.oscarHint'))}</span>
        </div>
      </div>`;

    const canvas = box.querySelector('#cs-oscar-canvas');
    const ctx = canvas.getContext('2d');
    const pctEl = box.querySelector('#cs-oscar-pct');
    const fillEl = box.querySelector('#cs-oscar-fill');
    const dbEl = box.querySelector('#cs-oscar-db');
    const timeEl = box.querySelector('#cs-time');
    const starsEl = box.querySelector('#cs-stars');

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const SIZE = 220;
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    ctx.scale(dpr, dpr);

    const updatePointer = e => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
      const mag = Math.hypot(nx, ny);
      const cap = mag > 0.92 ? 0.92 / mag : 1;
      ptrX = nx * cap;
      ptrY = ny * cap;
      pointerActive = true;
    };
    canvas.addEventListener('pointerdown', e => { e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch {} updatePointer(e); });
    canvas.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'mouse') updatePointer(e); });
    canvas.addEventListener('pointerleave', () => { pointerActive = false; });

    const onKeyDown = e => {
      if (e.target?.closest?.('input, textarea, select, [contenteditable]')) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(e.code)) {
        e.preventDefault();
        keys.add(e.code);
        pointerActive = false;
      }
    };
    const onKeyUp = e => keys.delete(e.code);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const starsFor = (prog, remFrac) => {
      if (prog >= 1) return remFrac >= 0.34 ? 3 : remFrac >= 0.14 ? 2 : 1;
      return prog >= 0.72 ? 2 : prog >= 0.42 ? 1 : 0;
    };

    const finish = () => {
      if (finished) return;
      finished = true;
      const remFrac = Math.max(0, timeLeft / cfg.radarSec);
      const stars = starsFor(progress, remFrac);
      if (starsEl) starsEl.innerHTML = starsHtml(stars);
      opts.tone?.(stars >= 2 ? 920 : 300, 0.14, 'triangle', 0.06);
      if (stars > 0) opts.onAssist?.({ seat: 'oscar', kind: 'antenna' });
      opts.onComplete?.({ seat: 'oscar', stars });
      const used = (cfg.radarSec - Math.max(0, timeLeft)).toFixed(1);
      renderDoneOverlay(box, {
        seat: 'oscar',
        stars,
        summary: tr('cockpit.stations.oscarSummary', { pct: Math.round(progress * 100), sec: used }),
        allowReplay: opts.allowReplay,
        onReplay: () => mount(box, { ...opts, seat: 'oscar', seed: (Number(opts.seed) || 1) + 97, forceRemount: true }),
      });
    };

    // Mirror Oscar's radar canvas live onto his 3D seat monitor (lowerScreens).
    active.drawMonitor = (mctx, W, H) => {
      mctx.fillStyle = '#061220';
      mctx.fillRect(0, 0, W, H);
      mctx.fillStyle = '#9B5DE5';
      mctx.fillRect(0, 0, W, 6);
      mctx.fillStyle = '#FCE8A6';
      mctx.font = 'bold 18px sans-serif';
      mctx.fillText(tr('cockpit.stations.oscarEyebrow').toUpperCase(), 14, 30);
      mctx.fillStyle = '#7EDAC2';
      mctx.fillText(`${Math.round(progress * 100)}%`, W - 64, 30);
      const sz = Math.min(W - 32, H - 72);
      mctx.drawImage(canvas, (W - sz) / 2, 42, sz, sz);
      mctx.fillStyle = '#1d3346';
      mctx.fillRect(16, H - 20, W - 32, 10);
      mctx.fillStyle = '#7EDAC2';
      mctx.fillRect(16, H - 20, (W - 32) * progress, 10);
    };

    let last = performance.now();
    const tick = now => {
      if (!active || active.box !== box || finished) return;
      active.raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      timeLeft = Math.max(0, timeLeft - dt);
      phase += dt * cfg.radarSpeed;

      const tx = Math.sin(phase * freqA) * 0.62 + Math.cos(phase * 2.3) * 0.14;
      const ty = Math.cos(phase * freqB) * 0.58 + Math.sin(phase * 1.9) * 0.14;
      curTx = tx;
      curTy = ty;

      if (pointerActive) {
        const k = Math.min(1, dt * 11);
        aimX += (ptrX - aimX) * k;
        aimY += (ptrY - aimY) * k;
      } else {
        const kx = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
        const ky = (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0) - (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0);
        aimX = Math.max(-0.92, Math.min(0.92, aimX + kx * 1.45 * dt));
        aimY = Math.max(-0.92, Math.min(0.92, aimY + ky * 1.45 * dt));
      }
      if (cfg.radarGust > 0) {
        aimX = Math.max(-0.92, Math.min(0.92, aimX + Math.sin(phase * 3.7) * cfg.radarGust * dt));
        aimY = Math.max(-0.92, Math.min(0.92, aimY + Math.cos(phase * 4.1) * cfg.radarGust * dt));
      }

      const dist = Math.hypot(aimX - tx, aimY - ty);
      const locked = dist <= cfg.lockR;
      const quality = Math.max(0, 1 - dist / (cfg.lockR * 2.2));
      progress = Math.max(0, Math.min(1, progress + (locked ? cfg.txRate * (0.75 + 0.5 * (1 - dist / cfg.lockR)) : -0.025) * dt));

      if (progress >= 0.5 && assistMilestone < 1) {
        assistMilestone = 1;
        opts.tone?.(780, 0.08, 'triangle', 0.05);
        opts.onAssist?.({ seat: 'oscar', kind: 'antenna' });
      }

      const cx = SIZE / 2, cy = SIZE / 2, R = SIZE * 0.45;
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = '#0c0517';
      ctx.beginPath(); ctx.arc(cx, cy, R + 6, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = 'rgba(155, 93, 229, 0.28)';
      ctx.lineWidth = 1;
      for (const f of [0.33, 0.66, 1]) {
        ctx.beginPath(); ctx.arc(cx, cy, R * f, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy);
      ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R);
      ctx.stroke();

      const ex = cx + tx * R, ey = cy + ty * R;
      const pulse = 1 + 0.28 * Math.sin(now * 0.008);
      ctx.strokeStyle = locked ? 'rgba(126, 218, 194, 0.75)' : 'rgba(245, 158, 11, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ex, ey, 11 * pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = locked ? '#7EDAC2' : '#38bdf8';
      ctx.beginPath(); ctx.arc(ex, ey, 6, 0, Math.PI * 2); ctx.fill();

      const rx = cx + aimX * R, ry = cy + aimY * R;
      const lr = cfg.lockR * R;
      ctx.strokeStyle = locked ? '#7EDAC2' : '#F59E0B';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(rx, ry, lr, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = locked ? 'rgba(126, 218, 194, 0.14)' : 'rgba(245, 158, 11, 0.08)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(rx - 7, ry); ctx.lineTo(rx + 7, ry);
      ctx.moveTo(rx, ry - 7); ctx.lineTo(rx, ry + 7);
      ctx.stroke();

      const pct = Math.round(progress * 100);
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (fillEl) fillEl.style.width = `${pct}%`;
      if (dbEl) dbEl.textContent = `${tr('cockpit.stations.oscarLockLabel')} · ${locked ? 'LOCKED' : `${Math.round(-92 + quality * 48)} dBm`}`;
      if (timeEl) timeEl.textContent = `${timeLeft.toFixed(1)}s`;
      const remFrac = timeLeft / cfg.radarSec;
      if (starsEl) starsEl.innerHTML = starsHtml(starsFor(1, remFrac));

      if (progress >= 1 || timeLeft <= 0) finish();
    };
    active.stationState = () => ({
      seat: 'oscar',
      finished,
      tx: curTx,
      ty: curTy,
      aimX,
      aimY,
      progress,
    });
    active.raf = requestAnimationFrame(tick);
    active.cleanup = () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }

  // ===========================================================================
  // 3. MAYA: 360° Whipple Shield MMOD Orientation (<canvas>)
  // ===========================================================================
  function mountMaya(box, cfg, level, rng, opts) {
    let shieldAngle = -Math.PI / 2;
    let targetAngle = shieldAngle;
    let pointerAim = false;
    let spawned = 0, resolved = 0, blocked = 0, hits = 0;
    let nextSpawnIn = 0.6;
    let flashRed = 0;
    let finished = false;
    const bolts = [];
    const sparks = [];
    const keys = new Set();

    box.innerHTML = `
      <div class="crew-station" data-station="maya">
        <div class="cs-head">
          <div>
            <span class="eyebrow">${esc(tr('cockpit.stations.mayaEyebrow'))}</span>
            <h4>${esc(tr('cockpit.stations.mayaTitle'))}</h4>
          </div>
          <div class="cs-meta">${diffTagHtml(level)}<div class="cs-stars" id="cs-stars">${starsHtml(3)}</div></div>
        </div>
        <div class="cs-stage cs-canvas-stage">
          <canvas class="cs-canvas" id="cs-maya-canvas" width="220" height="220"></canvas>
        </div>
        <div class="kir-stats">
          <span id="cs-maya-count">${esc(tr('cockpit.stations.mayaCount', { blocked: 0, total: cfg.shieldWaves }))}</span>
          <span class="muted">${esc(tr('cockpit.stations.mayaHint'))}</span>
        </div>
      </div>`;

    const canvas = box.querySelector('#cs-maya-canvas');
    const ctx = canvas.getContext('2d');
    const countEl = box.querySelector('#cs-maya-count');
    const starsEl = box.querySelector('#cs-stars');

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const SIZE = 220, cx = SIZE / 2, cy = SIZE / 2, R = SIZE * 0.45, SHIELD_R = 36, CORE_R = 18;
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    ctx.scale(dpr, dpr);

    const aimFromEvent = e => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dx = (e.clientX - r.left) - r.width / 2;
      const dy = (e.clientY - r.top) - r.height / 2;
      if (Math.hypot(dx, dy) > 6) {
        targetAngle = Math.atan2(dy, dx);
        pointerAim = true;
      }
    };
    canvas.addEventListener('pointerdown', e => { e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch {} aimFromEvent(e); });
    canvas.addEventListener('pointermove', aimFromEvent);

    const onKeyDown = e => {
      if (e.target?.closest?.('input, textarea, select, [contenteditable]')) return;
      if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) {
        e.preventDefault();
        keys.add(e.code);
        pointerAim = false;
      }
    };
    const onKeyUp = e => keys.delete(e.code);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const starsForHits = h => (h <= 0 ? 3 : h <= 2 ? 2 : h <= 4 ? 1 : 0);
    const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

    const finish = () => {
      if (finished) return;
      finished = true;
      const stars = starsForHits(hits);
      if (starsEl) starsEl.innerHTML = starsHtml(stars);
      opts.tone?.(stars >= 2 ? 920 : 280, 0.14, 'triangle', 0.06);
      if (stars > 0) opts.onAssist?.({ seat: 'maya', kind: 'shield' });
      opts.onComplete?.({ seat: 'maya', stars });
      renderDoneOverlay(box, {
        seat: 'maya',
        stars,
        summary: tr('cockpit.stations.mayaSummary', { blocked, total: cfg.shieldWaves }),
        allowReplay: opts.allowReplay,
        onReplay: () => mount(box, { ...opts, seat: 'maya', seed: (Number(opts.seed) || 1) + 97, forceRemount: true }),
      });
    };

    // Mirror Maya's Whipple shield canvas live onto her 3D seat monitor (lowerScreens).
    active.drawMonitor = (mctx, W, H) => {
      mctx.fillStyle = '#061220';
      mctx.fillRect(0, 0, W, H);
      mctx.fillStyle = '#7EDAC2';
      mctx.fillRect(0, 0, W, 6);
      mctx.fillStyle = '#FCE8A6';
      mctx.font = 'bold 18px sans-serif';
      mctx.fillText(tr('cockpit.stations.mayaEyebrow').toUpperCase(), 14, 30);
      mctx.fillStyle = '#7EDAC2';
      mctx.fillText(`${blocked}/${cfg.shieldWaves}`, W - 72, 30);
      const sz = Math.min(W - 32, H - 56);
      mctx.drawImage(canvas, (W - sz) / 2, 42, sz, sz);
    };

    let last = performance.now();
    const tick = now => {
      if (!active || active.box !== box || finished) return;
      active.raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (pointerAim) {
        shieldAngle += angleDiff(targetAngle, shieldAngle) * Math.min(1, dt * 16);
      } else {
        const dir = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
        shieldAngle += dir * 4.2 * dt;
      }
      if (flashRed > 0) flashRed = Math.max(0, flashRed - dt * 2.5);

      if (spawned < cfg.shieldWaves) {
        nextSpawnIn -= dt;
        if (nextSpawnIn <= 0) {
          const baseAng = rng() * Math.PI * 2;
          spawned += 1;
          bolts.push({ angle: baseAng, dist: 1.0, warn: 0.45, done: false });
          if (spawned < cfg.shieldWaves && rng() < cfg.doubleChance) {
            spawned += 1;
            bolts.push({ angle: baseAng + (rng() < 0.5 ? 1 : -1) * (0.45 + rng() * 0.4), dist: 1.0, warn: 0.72, done: false });
          }
          nextSpawnIn = cfg.waveGap * (0.8 + rng() * 0.4);
        }
      }

      for (const b of bolts) {
        if (b.done) continue;
        if (b.warn > 0) { b.warn -= dt; continue; }
        b.dist -= cfg.boltSpeed * dt;
        const pxDist = b.dist * R;
        if (pxDist <= SHIELD_R + 4 && pxDist >= SHIELD_R - 8) {
          if (Math.abs(angleDiff(b.angle, shieldAngle)) <= cfg.shieldArc / 2) {
            b.done = true;
            resolved += 1;
            blocked += 1;
            opts.tone?.(860, 0.06, 'triangle', 0.045);
            if (blocked % 4 === 0) opts.onAssist?.({ seat: 'maya', kind: 'shield' });
            const sx = cx + Math.cos(b.angle) * SHIELD_R, sy = cy + Math.sin(b.angle) * SHIELD_R;
            for (let i = 0; i < 6; i++) {
              const a = b.angle + (rng() - 0.5) * 1.4;
              sparks.push({ x: sx, y: sy, vx: Math.cos(a) * (45 + rng() * 55), vy: Math.sin(a) * (45 + rng() * 55), life: 0.35, col: '#7EDAC2' });
            }
          }
        } else if (pxDist <= CORE_R) {
          b.done = true;
          resolved += 1;
          hits += 1;
          flashRed = 1;
          opts.tone?.(190, 0.11, 'sawtooth', 0.05);
          for (let i = 0; i < 6; i++) {
            const a = rng() * Math.PI * 2;
            sparks.push({ x: cx, y: cy, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, life: 0.38, col: '#E04F26' });
          }
        }
      }

      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = '#0c0517';
      ctx.beginPath(); ctx.arc(cx, cy, R + 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(155, 93, 229, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, SHIELD_R, 0, Math.PI * 2); ctx.stroke();

      ctx.fillStyle = flashRed > 0 ? `rgba(224, 79, 38, ${0.4 + flashRed * 0.6})` : '#281147';
      ctx.strokeStyle = flashRed > 0 ? '#E04F26' : '#FCE8A6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        const x = cx + Math.cos(a) * CORE_R, y = cy + Math.sin(a) * CORE_R;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();

      ctx.strokeStyle = '#7EDAC2';
      ctx.lineWidth = 6;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.arc(cx, cy, SHIELD_R, shieldAngle - cfg.shieldArc / 2, shieldAngle + cfg.shieldArc / 2);
      ctx.stroke();

      for (const b of bolts) {
        if (b.done) continue;
        const bx = cx + Math.cos(b.angle) * (b.dist * R);
        const by = cy + Math.sin(b.angle) * (b.dist * R);
        if (b.warn > 0) {
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(cx, cy); ctx.stroke();
          ctx.restore();
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(b.angle) * 12, by + Math.sin(b.angle) * 12);
          ctx.stroke();
          ctx.fillStyle = '#FCE8A6';
          ctx.beginPath(); ctx.arc(bx, by, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= dt;
        if (sp.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.fillStyle = sp.col;
        ctx.globalAlpha = Math.max(0, sp.life / 0.38);
        ctx.fillRect(sp.x - 2, sp.y - 2, 4, 4);
      }
      ctx.globalAlpha = 1;

      if (countEl) countEl.textContent = tr('cockpit.stations.mayaCount', { blocked, total: cfg.shieldWaves });
      if (starsEl) starsEl.innerHTML = starsHtml(starsForHits(hits));
      if (resolved >= cfg.shieldWaves) finish();
    };
    active.stationState = () => ({
      seat: 'maya',
      finished,
      shieldAngle,
      resolved,
      total: cfg.shieldWaves,
      bolts: bolts.filter(b => !b.done).map(b => ({ angle: b.angle, dist: b.dist, warn: b.warn })),
    });
    active.raf = requestAnimationFrame(tick);
    active.cleanup = () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }

  function mount(box, opts = {}) {
    const { seat, difficulty = 'normal', seed = Date.now(), forceRemount = false } = opts;
    if (!box || !['lucas', 'oscar', 'maya'].includes(seat)) return false;
    if (!forceRemount && isMounted(box, seat)) return true;
    unmount();
    const level = TUNING[difficulty] ? difficulty : 'normal';
    const cfg = TUNING[level];
    const rng = makeRng(seed, `cockpit-station:${seat}:${level}`);
    active = { box, seat, raf: 0, cleanup: null, drawMonitor: null };
    if (seat === 'lucas') mountLucas(box, cfg, level, rng, { ...opts, seed });
    else if (seat === 'oscar') mountOscar(box, cfg, level, rng, { ...opts, seed });
    else mountMaya(box, cfg, level, rng, { ...opts, seed });
    return true;
  }

  function verifyCircuit(seed, difficulty = 'normal') {
    const level = TUNING[difficulty] ? difficulty : 'normal';
    const cfg = TUNING[level];
    const rng = makeRng(seed, `cockpit-station:lucas:${level}`);
    const p = buildCircuitPuzzle(cfg, rng);
    const solved = tracePowered({ ...p, grid: p.solution });
    return p.targets.every(tg => solved[tg.r][tg.c]);
  }

  window.ASTRO_COCKPIT_STATIONS = Object.freeze({ mount, unmount, isMounted, drawToMonitor, getLucasCircuitState, getStationState, verifyCircuit });
})();
