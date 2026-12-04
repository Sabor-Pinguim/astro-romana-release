// Glue between the game and the experiment minigames (plan: docs/experiments-implementation.md §3–4).
// A run holds the seed, the level, the 8 drawn experiments and their results. This file builds the run, opens a
// minigame inside #minigame-dialog, schedules the bots and turns stars into points. The rules (who may play,
// when a phase ends, syncing a room) stay in web/app.js; this file only offers the pieces.
(() => {
  'use strict';
  const EXP = window.ASTRO_EXPERIMENTS, MG = window.ASTRO_MINIGAMES;
  if (!EXP || !MG) return;
  const t = (key, vars) => window.ASTRO_I18N?.t(key, vars) ?? key;
  // '★ 2/3' for logs and toasts; HTML (dimmed full stars) for the UI: the hollow ☆ looks filled in bold Chakra Petch.
  const stars = (n, of = 3) => `★ ${n}/${of}`;
  const starsHtml = (n, of = 3) => `<span class="mg-stars" role="img" aria-label="${n}/${of}">${'<b>★</b>'.repeat(n)}${'<i>★</i>'.repeat(Math.max(0, of - n))}</span>`;

  // game-balance (plan §4.6): points per star (2 experiments per crew member → up to 6 stars, 150 points, close to
  // the 130–145 a single experiment was worth before the draw) and the score multiplier of each difficulty.
  // Cooperative surface buffs (game-balance): Oscar's 4th bonus star adds +15 pts (not a full 25) and Lucas's
  // extra field experiment pays 60% per star to keep S+ and leaderboard scores balanced.
  const STAR_POINTS = 25;
  const BONUS_STAR_POINTS = 15;
  const LUCAS_BONUS_FACTOR = 0.6;
  const SCORE_MULTIPLIER = { easy: 0.75, normal: 1, hard: 1.5 };
  const LOWER_LEVEL = { hard: 'normal', normal: 'easy', easy: 'easy' };

  function ensureBuffs(run) {
    if (!run) return null;
    if (!run.crewBuffs) {
      const initRad = run.consequences?.irradiated ? [run.consequences.irradiated] : [];
      run.crewBuffs = { irradiated: initRad, helena: [], oscar: null, lucas: null, lucasBonusId: null };
    } else {
      run.crewBuffs.irradiated ||= [];
      run.crewBuffs.helena ||= [];
    }
    return run.crewBuffs;
  }
  const isIrradiated = (run, crew) => Boolean(crew && ensureBuffs(run)?.irradiated.includes(crew));
  const hasHelenaBuff = (run, crew) => Boolean(crew && ensureBuffs(run)?.helena.includes(crew));
  const hasOscarBuff = (run, crew) => Boolean(crew && ensureBuffs(run)?.oscar === crew);
  function effectiveLevel(run, crew) {
    const base = EXP.levelOf(run?.level);
    return hasOscarBuff(run, crew) ? (LOWER_LEVEL[base] || base) : base;
  }
  function effectiveMaxStars(run, crew) {
    const base = maxStarsOf(run);
    if (isIrradiated(run, crew)) return Math.min(2, base);
    if (hasOscarBuff(run, crew)) return 4;
    return base;
  }
  function addBonusExperiment(run, targetCrew) {
    const buffs = ensureBuffs(run);
    if (!buffs || !targetCrew || buffs.lucas) return null;
    const used = new Set(run.experiments || []);
    let pool = EXP.list.filter(e => e.crew === targetCrew && e.place === 'surface' && !used.has(e.id));
    if (!pool.length) pool = EXP.list.filter(e => e.crew === targetCrew && !used.has(e.id));
    if (!pool.length) return null;
    const rng = EXP.random.rngFor(run.seed, `lucas-bonus:${targetCrew}`);
    const pick = pool[Math.floor(rng() * pool.length)];
    run.experiments.push(pick.id);
    buffs.lucas = targetCrew;
    buffs.lucasBonusId = pick.id;
    return pick.id;
  }

  // A new run: decided by the host (or solo) when the mission starts; guests receive it as plain data.
  // Consequences of the rocket design (docs/rocket-consequences.md), kept in the run so a room shares them:
  // maxStars caps every result (no antenna: the data comes home in part); cut drops that many ground experiments,
  // picked by the seed (over budget: the program review). The solar storm adds irradiated later (web/app.js).
  function create({ seed = EXP.random.newSeed(), difficulty = 'normal', maxStars = 3, cut = 0 } = {}) {
    let experiments = EXP.draw(seed);
    // A descent activity never replaces a crew member's surface activity.
    for (const crew of EXP.CREW) {
      if (experiments.some(id => EXP.byId(id)?.crew === crew && EXP.byId(id)?.place === 'surface')) continue;
      const options = EXP.list.filter(e => e.crew === crew && e.place === 'surface');
      const rng = EXP.random.rngFor(seed, `surface-guarantee:${crew}`);
      if (options.length) experiments.push(options[Math.floor(rng() * options.length)].id);
    }
    const dropped = [];
    if (cut > 0) {
      const rng = EXP.random.rngFor(seed, 'budget-cut');
      for (let i = 0; i < cut; i++) {
        const ground = experiments.filter(id => {
          const e = EXP.byId(id);
          return e?.place === 'surface' && experiments.some(other => other !== id && EXP.byId(other)?.crew === e.crew && EXP.byId(other)?.place === 'surface');
        });
        if (!ground.length) break;
        const id = ground[Math.floor(rng() * ground.length)];
        dropped.push(id);
        experiments = experiments.filter(x => x !== id);
      }
    }
    return { seed, level: EXP.levelOf(difficulty), experiments, results: {}, attempts: {},
      crewBuffs: { irradiated: [], helena: [], oscar: null, lucas: null, lucasBonusId: null },
      consequences: { maxStars: Math.max(1, Math.min(4, maxStars)), dropped, irradiated: null } };
  }
  const maxStarsOf = run => run?.consequences?.maxStars ?? 3;
  const ofPlace = (run, place) => (run?.experiments || []).map(EXP.byId).filter(e => e && (place === 'ground' ? e.place !== 'orbit' : e.place === place));
  const ownedBy = (run, crew, place) => ofPlace(run, place).find(e => e.crew === crew) || null;

  // Task objects in the shape the surface code already uses (id, crew and localized getters).
  function task(id) {
    const e = EXP.byId(id);
    return {
      id, crew: e.crew, place: e.place,
      get title() { return t(`experiments.${id}.title`); },
      get minigame() { return t(`experiments.${id}.minigame`); },
      get mechanic() { return t(`experiments.mechanics.${e.mechanic}`); },
      get basis() { return t(`experiments.${id}.basis`); },
      get desc() { return t(`experiments.${id}.desc`); },
      get fact() { return MG.fact(id); },
    };
  }
  const tasks = (run, place) => ofPlace(run, place).map(e => task(e.id));

  function record(run, id, result) {
    if (!run || run.results[id]) return false;
    const crew = EXP.byId(id)?.crew;
    const cap = crew ? effectiveMaxStars(run, crew) : maxStarsOf(run);
    run.results[id] = { stars: Math.max(0, Math.min(cap, result.stars | 0)), by: result.by ?? null, bot: !!result.bot };
    return true;
  }

  // Bots (decided 2026-11-23): an AI crew member does its experiment on average, never brilliantly (1–2 stars),
  // after the typical time of that minigame. take() cancels the bot when a human takes over.
  function bots(run, onDone) {
    const timers = new Map();
    let paused = false;
    return {
      start(id, delayS = 0) {
        if (!run || run.results[id] || timers.has(id) || !MG.has(id)) return;
        const plan = MG.botResult(id, run.seed, run.level);
        timers.set(id, { left: plan.seconds + delayS, total: plan.seconds + delayS, stars: plan.stars });
      },
      take(id) { timers.delete(id); },
      has: id => timers.has(id),
      progress: id => { const b = timers.get(id); return b ? 1 - b.left / b.total : null; },
      pause(v) { paused = v; },
      tick(dt) {
        if (paused) return;
        for (const [id, b] of timers) {
          b.left -= dt;
          if (b.left > 0) continue;
          timers.delete(id);
          if (record(run, id, { stars: b.stars, by: 'bot', bot: true })) onDone?.(id, run.results[id]);
        }
      },
      clear() { timers.clear(); },
    };
  }

  // Scoring: stars of each crew member's experiments → points; the multiplier applies to the mission total.
  // Lucas's bonus experiment acts as a team-wide score-recovery slot: if its points beat the lowest base experiment
  // across the entire crew, it replaces that lowest result so the team recovers a bad run without inflating max score.
  function expPoints(run, id) {
    const st = run?.results?.[id]?.stars || 0;
    return Math.min(3, st) * STAR_POINTS + (st > 3 ? BONUS_STAR_POINTS : 0);
  }
  function droppedExperimentId(run) {
    const bonusId = run?.crewBuffs?.lucasBonusId || null;
    if (!bonusId || !run?.experiments?.includes(bonusId)) return null;
    const baseIds = run.experiments.filter(id => id !== bonusId);
    if (!baseIds.length) return null;
    const bonusPts = expPoints(run, bonusId);
    let worstId = baseIds[0], worstPts = expPoints(run, baseIds[0]);
    for (let i = 1; i < baseIds.length; i++) {
      const pts = expPoints(run, baseIds[i]);
      if (pts < worstPts) { worstPts = pts; worstId = baseIds[i]; }
    }
    return bonusPts > worstPts ? worstId : bonusId;
  }
  function crewPoints(run, crew) {
    const dropId = droppedExperimentId(run);
    return (run?.experiments || [])
      .filter(id => id !== dropId && EXP.byId(id)?.crew === crew)
      .reduce((s, id) => s + expPoints(run, id), 0);
  }
  const multiplier = difficulty => SCORE_MULTIPLIER[EXP.levelOf(difficulty)];
  const summary = run => (run?.experiments || []).map(id => ({ id, stars: run.results[id]?.stars ?? 0, bot: !!run.results[id]?.bot, done: !!run.results[id] }));

  // ---------------------------------------------------------------------------
  // Playing one experiment inside #minigame-dialog. Re-opening an experiment that was left unfinished counts as
  // a restart (the star cap goes down), so closing the dialog is never a free retry.
  // els: { dialog, kicker, title, brief, summary, stage } · opts: { run, id, crewName, onFinish(result), onClose }
  // ---------------------------------------------------------------------------
  let current = null;
  function dismissCompletedOnBackdrop(event) {
    const dialog = event.currentTarget;
    if (event.target !== dialog || !dialog.classList.contains('is-complete')) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX >= bounds.right
      || event.clientY < bounds.top || event.clientY >= bounds.bottom) dialog.close();
  }
  function play(els, { run, id, crewName, onFinish, onClose }) {
    close();
    els.dialog.addEventListener('click', dismissCompletedOnBackdrop);
    const e = EXP.byId(id), info = task(id);
    run.attempts[id] = (run.attempts[id] || 0) + 1;
    els.kicker.textContent = t('minigames.kicker', { id, name: crewName });
    els.title.textContent = info.title;
    els.brief.textContent = info.desc;
    const infoToggle = els.dialog.querySelector('.minigame-info-toggle');
    const infoContent = els.dialog.querySelector('.minigame-info-content');
    if (infoToggle && infoContent) {
      infoToggle.setAttribute('aria-expanded', 'false');
      infoContent.hidden = true;
      infoToggle.onclick = () => {
        infoContent.hidden = !infoContent.hidden;
        infoToggle.setAttribute('aria-expanded', String(!infoContent.hidden));
      };
    }
    els.summary.innerHTML = [[t('minigames.summaryMinigame'), info.minigame], [t('minigames.summaryMechanic'), info.mechanic], [t('minigames.summaryBasis'), info.basis]]
      .map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join('');
    if (infoContent) infoContent.insertBefore(els.summary, infoContent.querySelector('.minigame-info-hints'));
    els.dialog.dataset.exp = id;
    els.dialog.classList.remove('is-complete', 'is-failed', 'is-irradiated', 'is-amplified');
    const irradiated = isIrradiated(run, e.crew);
    const amplified = hasOscarBuff(run, e.crew);
    if (irradiated) els.dialog.classList.add('is-irradiated');
    if (amplified) els.dialog.classList.add('is-amplified');
    const cap = effectiveMaxStars(run, e.crew);
    const playLevel = effectiveLevel(run, e.crew);
    const done = els.dialog.querySelector('.minigame-complete');
    const controller = MG.open(id, {
      root: els.stage, seed: run.seed, level: playLevel, attempt: run.attempts[id], maxStars: Math.max(3, cap),
      onRestart: attempt => { run.attempts[id] = attempt; window.ASTRO_SFX?.restart?.(); },
      onFinish(raw) {
        current = { ...current, finished: true };
        window.ASTRO_SFX?.result?.(raw?.stars ?? 0);
        window.ASTRO_MINIGAME_GUIDE?.close('dialog');
        // High-gain antenna or Oscar's equipment amplifier (cap === 4): a 3-star result earns a 4th bonus star!
        // Irradiated crew are capped at 2★ until Maya treats them.
        const earned = cap >= 4 && raw.stars >= 3 ? 4 : Math.min(cap, raw.stars);
        const result = earned !== raw.stars ? { ...raw, stars: earned } : raw;
        if (done) {
          const set = (sel, text) => { const node = done.querySelector(sel); if (node) node.textContent = text; };
          const starsNode = done.querySelector('[data-stars]');
          if (starsNode) starsNode.innerHTML = starsHtml(result.stars, Math.max(3, cap));
          const capNote = raw.stars > cap
            ? t(irradiated ? 'experiments.common.irradiatedCap' : 'experiments.common.partialData', { from: stars(raw.stars), to: stars(cap) })
            : '';
          set('[data-line]', capNote ? `${raw.summary} · ${capNote}` : raw.summary);
          showFactPreview(done, info.fact);
        }
        els.dialog.classList.add('is-complete');
        onFinish?.(result);
      },
    });
    current = { els, controller, finished: false, onClose, id, mechanic: e.mechanic };
    if (!els.dialog.open) els.dialog.showModal();
    window.ASTRO_MINIGAME_GUIDE?.onEnter(id, {
      slot: 'dialog',
      container: els.dialog,
      button: els.dialog.querySelector('.minigame-guide-toggle'),
    });
    return controller;
  }
  function close() {
    window.ASTRO_MINIGAME_GUIDE?.close('dialog');
    if (!current) return;
    const c = current;
    current = null;
    c.controller.stop();
    c.els.stage.replaceChildren();
    c.onClose?.(c.finished);
  }

  // The completion card inside the dialog (stars, the result line and the "Real fact").
  const FACT_PREVIEW_LENGTH = 110;
  function showFactPreview(card, fact) {
    const preview = card.querySelector('[data-fact-preview]');
    const full = card.querySelector('[data-fact]');
    const toggle = card.querySelector('.minigame-fact-toggle');
    const shortened = fact.length > FACT_PREVIEW_LENGTH;
    const start = fact.slice(0, FACT_PREVIEW_LENGTH);
    const boundary = start.lastIndexOf(' ');
    preview.textContent = shortened ? `${boundary > 0 ? start.slice(0, boundary) : start}…` : fact;
    full.textContent = fact;
    preview.hidden = false;
    full.hidden = true;
    toggle.hidden = !shortened;
    toggle.textContent = t('minigames.factMore');
    toggle.setAttribute('aria-expanded', 'false');
    full.id = `${card.closest('dialog').id}-full-fact`;
    toggle.setAttribute('aria-controls', full.id);
  }

  function completionCard() {
    const card = document.createElement('div');
    card.className = 'minigame-complete';
    card.setAttribute('role', 'status');
    card.innerHTML = '<span class="minigame-check" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M8 24 L19 34 L40 12"/></svg></span>'
      + `<strong>${t('minigames.completeBanner')}</strong><span class="minigame-stars" data-stars></span><p class="minigame-line" data-line></p>
        <p class="minigame-fact"><span data-fact-preview></span><span data-fact hidden></span>
        <button type="button" class="minigame-fact-toggle" hidden></button></p>`;
    const factToggle = card.querySelector('.minigame-fact-toggle');
    factToggle.addEventListener('click', () => {
      const expanded = factToggle.getAttribute('aria-expanded') !== 'true';
      card.querySelector('[data-fact-preview]').hidden = expanded;
      card.querySelector('[data-fact]').hidden = !expanded;
      factToggle.setAttribute('aria-expanded', String(expanded));
      factToggle.textContent = t(expanded ? 'minigames.factLess' : 'minigames.factMore');
    });
    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'button primary';
    closeButton.dataset.i18n = 'dev.closeBtn';
    closeButton.textContent = t('dev.closeBtn');
    const dismiss = () => card.closest('dialog')?.close();
    closeButton.addEventListener('click', dismiss);
    const cornerClose = document.createElement('button');
    cornerClose.type = 'button';
    cornerClose.className = 'mg-guide-close minigame-complete-close';
    cornerClose.textContent = '×';
    cornerClose.dataset.i18nAria = 'dev.closeBtn';
    cornerClose.setAttribute('aria-label', t('dev.closeBtn'));
    cornerClose.addEventListener('click', dismiss);
    card.append(cornerClose, closeButton);
    return card;
  }

  // The game's own #minigame-dialog (surface, Mars orbit, descent). Adds the stage and the completion card the
  // first time and stops the minigame when the dialog closes.
  let dialogWired = false;
  function playInDialog({ run, id, crewName, onFinish, onClose }) {
    const $ = name => document.getElementById(name);
    const dialog = $('minigame-dialog');
    if (!dialog || !run || !MG.has(id)) return null;
    const inner = dialog.querySelector('.dialog-inner'), actions = inner.querySelector('.dialog-actions');
    let stage = $('minigame-stage');
    if (!stage) { stage = document.createElement('div'); stage.id = 'minigame-stage'; inner.insertBefore(stage, actions); }
    if (!inner.querySelector('.minigame-complete')) inner.insertBefore(completionCard(), actions);
    if (!dialogWired) {
      dialogWired = true;
      // The close event arrives a moment after dialog.close(). If another experiment opened the dialog in the
      // meantime (orbit window closing straight into the H-S2 descent), it is not the one to stop: play() already
      // closed the previous minigame.
      dialog.addEventListener('close', () => {
        if (dialog.open) return;
        close(); dialog.classList.remove('is-complete', 'is-irradiated', 'is-amplified');
      });
    }
    return play({ dialog, kicker: $('minigame-kicker'), title: $('minigame-title'), brief: $('minigame-brief'), summary: $('minigame-summary'), stage }, {
      run, id, crewName, onClose,
      onFinish(result) {
        onFinish?.(result);
      },
    });
  }

  window.ASTRO_RUN = Object.freeze({
    STAR_POINTS, BONUS_STAR_POINTS, LUCAS_BONUS_FACTOR, SCORE_MULTIPLIER,
    create, ensureBuffs, isIrradiated, hasHelenaBuff, hasOscarBuff, effectiveLevel, effectiveMaxStars, addBonusExperiment,
    maxStarsOf, ofPlace, ownedBy, task, tasks, record, bots, crewPoints, multiplier, summary,
    play, playInDialog, close, completionCard, stars, starsHtml,
    get playing() { return current?.id ?? null; },
  });
})();
