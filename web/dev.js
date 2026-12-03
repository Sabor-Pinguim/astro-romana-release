// Dev Mode launcher (hidden by default; hover Mars on the menu and type 13136767 to unlock):
// lets developers jump directly to any game phase/difficulty/landing site or play any of the 21 experiment minigames individually.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const t = (key, vars) => window.ASTRO_I18N?.t(key, vars) ?? key;

  const dlg = $('dev-dialog');
  const expDlg = $('dev-exp-dialog');
  const evaDlg = $('dev-eva-dialog');
  const devBtn = $('dev-button');
  if (!dlg || !expDlg) return;

  // Dev Mode never shows on main. Only the dev preview (GitHub Pages under /dev/) and a local copy (file://, localhost)
  // have it; every other place serves main (Pages at its root, the VM on whatever domain it has) and gets no button,
  // no dialogs, no secret code and no ?dev=1.
  const LOCAL = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(location.hostname);
  const DEV_PREVIEW = /\.github\.io$/i.test(location.hostname) && /\/dev(\/|$)/.test(location.pathname);
  if (!LOCAL && !DEV_PREVIEW) {
    for (const el of [devBtn, dlg, expDlg, evaDlg]) el?.remove();
    return;
  }

  const UNLOCK_KEY = 'astro-romana-dev-unlocked';
  const SECRET_CODE = '13136767';
  const EXP = window.ASTRO_EXPERIMENTS;
  const MG = window.ASTRO_MINIGAMES;
  const RUN = window.ASTRO_RUN;

  let memUnlocked = false;
  function isUnlocked() {
    try {
      return localStorage.getItem(UNLOCK_KEY) === '1';
    } catch {
      return memUnlocked;
    }
  }

  function setUnlocked(val) {
    memUnlocked = Boolean(val);
    try {
      if (val) localStorage.setItem(UNLOCK_KEY, '1');
      else localStorage.removeItem(UNLOCK_KEY);
    } catch {
      /* ignore storage errors */
    }
    if (devBtn) devBtn.hidden = !val;
  }

  setUnlocked(isUnlocked());

  const devState = {
    difficulty: window.ASTRO?.state?.difficulty || 'normal',
    site: window.ASTRO?.state?.site || 'jezero',
    seed: EXP ? EXP.random.newSeed() : 1234,
    crew: 'all',
    place: 'all',
    lastExp: null,
  };

  function syncControlsFromGame() {
    const ast = window.ASTRO;
    if (ast?.state) {
      devState.difficulty = ast.state.difficulty || devState.difficulty;
      devState.site = ast.state.site || devState.site;
    }
    const diffEl = $('dev-difficulty');
    const siteEl = $('dev-site');
    const seedEl = $('dev-seed');
    if (diffEl) diffEl.value = devState.difficulty;
    if (siteEl) siteEl.value = devState.site;
    if (seedEl) seedEl.value = String(devState.seed);
  }

  function applySettingsToGame() {
    const ast = window.ASTRO;
    if (!ast) return;
    if (typeof ast.setDifficulty === 'function') ast.setDifficulty(devState.difficulty);
    if (typeof ast.selectSite === 'function') ast.selectSite(devState.site, false);
  }

  function crewMeta(id) {
    return (window.ASTRO?.crew || []).find(c => c.id === id) || { id, name: id, color: 'var(--amethyst)' };
  }

  const COCKPIT_STATION_CARDS = [
    { id: 'C-L1', crew: 'lucas', place: 'cockpit', mechanic: 'route', station: 'lucas', titleKey: 'cockpit.stations.lucasTitle' },
    { id: 'C-O1', crew: 'oscar', place: 'cockpit', mechanic: 'aim', station: 'oscar', titleKey: 'cockpit.stations.oscarTitle' },
    { id: 'C-M1', crew: 'maya', place: 'cockpit', mechanic: 'aim', station: 'maya', titleKey: 'cockpit.stations.mayaTitle' },
  ];

  function renderExperiments() {
    const grid = $('dev-exp-grid');
    if (!grid || !EXP) return;
    const allItems = [...EXP.list, ...COCKPIT_STATION_CARDS];
    const items = allItems.filter(e => (devState.crew === 'all' || e.crew === devState.crew) && (devState.place === 'all' || e.place === devState.place));
    grid.innerHTML = items.map(e => {
      const member = crewMeta(e.crew);
      const isStation = Boolean(e.station);
      const built = isStation ? Boolean(window.ASTRO_COCKPIT_STATIONS) : MG?.has(e.id);
      const title = isStation ? t(e.titleKey) : t(`experiments.${e.id}.title`);
      const placeLabel = isStation ? t('dev.places.cockpit') : t(`experiments.places.${e.place}`);
      const mechLabel = t(`experiments.mechanics.${e.mechanic}`);
      const attr = isStation ? `data-dev-station="${e.station}"` : `data-dev-exp="${e.id}"`;
      return `<button type="button" class="dev-exp-card" ${attr} style="--crew:${member.color}" ${built ? '' : 'disabled'}>
        <span class="dev-exp-head"><strong>${e.id}</strong><span class="dev-exp-crew">${member.name}</span></span>
        <span class="dev-exp-title">${title}</span>
        <span class="dev-exp-meta"><span class="tag">${placeLabel}</span><span class="tag">${mechLabel}</span></span>
      </button>`;
    }).join('');
    grid.querySelectorAll('[data-dev-exp]').forEach(btn => {
      btn.addEventListener('click', () => playExperiment(btn.dataset.devExp));
    });
    grid.querySelectorAll('[data-dev-station]').forEach(btn => {
      btn.addEventListener('click', () => {
        applySettingsToGame();
        if (dlg.open) dlg.close();
        window.ASTRO_SIM?.previewCrewStation?.(btn.dataset.devStation);
      });
    });
  }

  function ensureCompletionCard() {
    const inner = expDlg.querySelector('.dialog-inner');
    if (!inner || !RUN) return;
    if (!inner.querySelector('.minigame-complete')) {
      const actions = inner.querySelector('.dev-exp-done-actions');
      inner.insertBefore(RUN.completionCard(), actions || null);
    }
  }

  function playExperiment(id) {
    if (!EXP || !RUN || !MG?.has(id)) return;
    applySettingsToGame();
    devState.lastExp = id;
    const e = EXP.byId(id);
    const member = crewMeta(e.crew);
    const run = RUN.create({ seed: devState.seed, difficulty: devState.difficulty });
    run.experiments = [id];
    ensureCompletionCard();
    const replayBtn = $('dev-exp-replay');
    if (replayBtn) replayBtn.hidden = false;
    if (dlg.open) dlg.close();
    RUN.play({
      dialog: expDlg,
      kicker: $('dev-exp-kicker'),
      title: $('dev-exp-title'),
      brief: $('dev-exp-brief'),
      summary: $('dev-exp-summary'),
      stage: $('dev-exp-stage'),
    }, {
      run,
      id,
      crewName: member.name,
      onFinish(result) {
        const runCap = RUN.maxStarsOf(run);
        const attemptCap = MG.starCap(result.attempt || 1);
        const maxPossible = runCap >= 4 && attemptCap >= 3 ? 4 : Math.min(runCap, attemptCap);
        if (replayBtn) replayBtn.hidden = result.stars >= maxPossible;
      },
    });
  }

  function jump(target) {
    const ast = window.ASTRO;
    if (!ast) return;
    applySettingsToGame();
    const legacyDlg = $('minigame-dialog');
    if (legacyDlg?.open) legacyDlg.close();
    if (expDlg.open) expDlg.close();
    if (dlg.open) dlg.close();

    if (target.startsWith('lobby-')) {
      const step = target.slice(6);
      ast.showScreen('lobby');
      ast.setLobbyStep?.(step);
      return;
    }
    if (target === 'planner') {
      ast.showScreen('planner');
      return;
    }
    if (target === 'launchpad') {
      const p = ast.launchPad?.();
      if (p && typeof p.then === 'function') p.then(() => ast.jumpCockpit?.(0));
      else ast.jumpCockpit?.(0);
      return;
    }
    if (target.startsWith('station-')) {
      window.ASTRO_SIM?.previewCrewStation?.(target.slice('station-'.length));
      return;
    }
    if (target.startsWith('orbital-')) {
      window.ASTRO_SIM?.previewOrbital(target.slice('orbital-'.length));
      return;
    }
    if (target === 'cockpit-orbit') {
      ast.jumpMarsOrbit?.(Number(devState.seed));
      return;
    }
    if (target.startsWith('cockpit-')) {
      const step = Number(target.slice(8)) || 0;
      ast.jumpCockpit?.(step);
      return;
    }
    if (target === 'surface') {
      openEvaDialog();
      return;
    }
    if (target === 'results') {
      ast.jumpResults?.();
    }
  }

  function updateSkyStatus() {
    const sky = window.ASTRO_MARS_SKY;
    if (!sky) return;
    const site = window.ASTRO?.sites?.[devState.site] || window.ASTRO?.sites?.jezero;
    const st = sky.now(site);
    const text = t('marsSky.dev.status', {
      time: sky.formatClock(st.ltst),
      sol: st.sol,
      el: st.sun.elDeg.toFixed(1),
      mode: sky.isLive() ? t('marsSky.dev.live') : `${sky.getRate()}x`,
    });
    const statusEl = $('dev-sky-status');
    const evaStatusEl = $('dev-eva-sky-status');
    if (statusEl) statusEl.textContent = text;
    if (evaStatusEl) evaStatusEl.textContent = text;
  }

  function bindSkyControls(root) {
    if (!root) return;
    root.querySelectorAll('[data-sky-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sky = window.ASTRO_MARS_SKY;
        if (!sky) return;
        const site = window.ASTRO?.sites?.[devState.site] || window.ASTRO?.sites?.jezero;
        const preset = btn.dataset.skyPreset;
        if (preset === 'live') { sky.setTime(null); sky.setRate(1); }
        else if (preset === 'dawn') sky.jumpToSolarHour(site, 6.1);
        else if (preset === 'noon') sky.jumpToSolarHour(site, 12);
        else if (preset === 'sunset') sky.jumpToSolarHour(site, 17.85);
        else if (preset === 'night') sky.jumpToSolarHour(site, 0.5);
        else if (preset === 'solar-phobos' || preset === 'lunar-phobos') {
          const hit = sky.jumpToNextEclipse(site, preset, 10);
          if (!hit) window.ASTRO?.toast?.(t('marsSky.dev.noEclipseFound'));
        }
        updateSkyStatus();
      });
    });
    root.querySelectorAll('[data-sky-rate]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.ASTRO_MARS_SKY?.setRate(Number(btn.dataset.skyRate) || 1);
        updateSkyStatus();
      });
    });
  }
  bindSkyControls(dlg);
  bindSkyControls(evaDlg);

  function openEvaDialog() {
    if (!evaDlg) {
      window.ASTRO?.land?.();
      return;
    }
    syncControlsFromGame();
    const siteEl = $('dev-eva-site');
    const diffEl = $('dev-eva-difficulty');
    const timerEl = $('dev-eva-timer');
    if (siteEl) siteEl.value = devState.site;
    if (diffEl) diffEl.value = devState.difficulty;
    if (timerEl) timerEl.value = String(window.ASTRO?.surfaceDuration?.() || 180);
    updateSkyStatus();
    if (!evaDlg.open) evaDlg.showModal();
  }

  $('dev-eva-close')?.addEventListener('click', () => { if (evaDlg?.open) evaDlg.close(); });
  $('dev-eva-cancel')?.addEventListener('click', () => { if (evaDlg?.open) evaDlg.close(); });
  evaDlg?.addEventListener('click', e => { if (e.target === evaDlg && evaDlg.open) evaDlg.close(); });
  $('dev-eva-site')?.addEventListener('change', e => {
    devState.site = e.target.value;
    applySettingsToGame();
    updateSkyStatus();
  });
  $('dev-eva-difficulty')?.addEventListener('change', e => {
    devState.difficulty = e.target.value;
    applySettingsToGame();
    const timerEl = $('dev-eva-timer');
    if (timerEl) timerEl.value = String(window.ASTRO?.surfaceDuration?.() || 180);
  });
  $('dev-eva-start')?.addEventListener('click', () => {
    const sec = Number($('dev-eva-timer')?.value);
    if (evaDlg?.open) evaDlg.close();
    applySettingsToGame();
    window.ASTRO?.land?.(Number.isFinite(sec) && sec > 0 ? { timerSec: sec } : undefined);
  });

  function open() {
    syncControlsFromGame();
    renderExperiments();
    updateSkyStatus();
    if (!dlg.open) dlg.showModal();
  }

  function close() {
    if (dlg.open) dlg.close();
  }

  $('dev-button')?.addEventListener('click', open);
  $('dev-close')?.addEventListener('click', close);
  $('dev-hide-btn')?.addEventListener('click', () => {
    setUnlocked(false);
    close();
  });
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });

  $('dev-difficulty')?.addEventListener('change', e => {
    devState.difficulty = e.target.value;
    applySettingsToGame();
  });
  $('dev-site')?.addEventListener('change', e => {
    devState.site = e.target.value;
    applySettingsToGame();
  });
  $('dev-seed')?.addEventListener('change', e => {
    devState.seed = Math.max(0, Math.floor(+e.target.value || 0));
    e.target.value = String(devState.seed);
  });
  $('dev-seed-random')?.addEventListener('click', () => {
    devState.seed = EXP ? EXP.random.newSeed() : Math.floor(Math.random() * 1e6);
    const seedEl = $('dev-seed');
    if (seedEl) seedEl.value = String(devState.seed);
  });

  $('dev-filter-crew')?.addEventListener('change', e => {
    devState.crew = e.target.value;
    renderExperiments();
  });
  $('dev-filter-place')?.addEventListener('change', e => {
    devState.place = e.target.value;
    renderExperiments();
  });

  dlg.querySelectorAll('[data-dev-jump]').forEach(btn => {
    btn.addEventListener('click', () => jump(btn.dataset.devJump));
  });

  expDlg.addEventListener('close', () => { RUN?.close(); });
  $('dev-exp-close')?.addEventListener('click', () => { if (expDlg.open) expDlg.close(); });
  $('dev-exp-back')?.addEventListener('click', () => {
    if (expDlg.open) expDlg.close();
    open();
  });
  $('dev-exp-replay')?.addEventListener('click', () => {
    if (!devState.lastExp) return;
    devState.seed = EXP ? EXP.random.newSeed() : Math.floor(Math.random() * 1e6);
    const seedEl = $('dev-seed');
    if (seedEl) seedEl.value = String(devState.seed);
    playExperiment(devState.lastExp);
  });

  let lastPointer = { x: -1, y: -1 };
  let codeBuf = '';
  let codeTimer = null;
  let eggPlaying = false;

  addEventListener('pointermove', e => {
    lastPointer.x = e.clientX;
    lastPointer.y = e.clientY;
  }, { passive: true });

  function isPointerOverMars() {
    if (window.ASTRO_MENU_MARS) return window.ASTRO_MENU_MARS.isHovered();
    const marsEl = document.querySelector('#menu .mars');
    if (!marsEl || lastPointer.x < 0) return false;
    const r = marsEl.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    return Math.hypot(lastPointer.x - cx, lastPointer.y - cy) <= Math.min(r.width, r.height) * .36;
  }

  function getTargetRect() {
    if (!devBtn) return { left: window.innerWidth * .18, top: window.innerHeight * .7, width: 180, height: 36 };
    const wasHidden = devBtn.hidden;
    const prevVis = devBtn.style.visibility;
    if (wasHidden) {
      devBtn.style.visibility = 'hidden';
      devBtn.hidden = false;
    }
    const rect = devBtn.getBoundingClientRect();
    if (wasHidden) {
      devBtn.hidden = true;
      devBtn.style.visibility = prevVis;
    }
    return rect;
  }

  function spawnImpactExplosion(rect) {
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const layer = document.createElement('div');
    layer.className = 'sabobor-impact-layer';
    layer.setAttribute('aria-hidden', 'true');

    const wave = document.createElement('div');
    wave.className = 'sabobor-shockwave';
    wave.style.left = `${cx}px`;
    wave.style.top = `${cy}px`;
    layer.appendChild(wave);

    const emojis = ['🔥', '💥', '🐧', '✨', '⚡', '🔥', '💥'];
    const total = 32;
    for (let i = 0; i < total; i++) {
      const angle = (i / total) * Math.PI * 2 + (Math.random() - .5) * .35;
      const dist = 65 + Math.random() * 190;
      const node = document.createElement('span');
      const isEmoji = i % 2 === 0;
      node.className = isEmoji ? 'sabobor-emoji' : 'sabobor-spark';
      if (isEmoji) node.textContent = emojis[i % emojis.length];
      node.style.left = `${cx}px`;
      node.style.top = `${cy}px`;
      node.style.setProperty('--tx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
      node.style.setProperty('--ty', `${(Math.sin(angle) * dist).toFixed(1)}px`);
      node.style.setProperty('--rot', `${Math.round((Math.random() - .5) * 540)}deg`);
      node.style.setProperty('--dur', `${(.55 + Math.random() * .45).toFixed(2)}s`);
      node.style.setProperty('--delay', `${(Math.random() * .07).toFixed(2)}s`);
      layer.appendChild(node);
    }

    document.body.appendChild(layer);
    const menu = $('menu');
    if (menu) {
      menu.classList.remove('is-shaking');
      void menu.offsetWidth;
      menu.classList.add('is-shaking');
      setTimeout(() => menu.classList.remove('is-shaking'), 300);
    }
    setTimeout(() => layer.remove(), 1200);
  }

  function runEasterEgg() {
    if (eggPlaying) return;
    eggPlaying = true;
    window.ASTRO_OVERDRIVE_MARS?.();
    try {
      const audio = new Audio('assets/audio/sabobor-pinguim.mp3');
      audio.volume = .85;
      audio.play().catch(() => {});
    } catch {
      /* ignore audio errors */
    }

    const onImpact = () => {
      setUnlocked(true);
      const rect = getTargetRect();
      spawnImpactExplosion(rect);
      if (devBtn) {
        devBtn.classList.remove('is-popping');
        void devBtn.offsetWidth;
        devBtn.classList.add('is-popping');
        setTimeout(() => devBtn.classList.remove('is-popping'), 520);
      }
    };
    const onDone = () => { eggPlaying = false; };

    if (window.ASTRO_MENU_MARS?.triggerPenguin) {
      window.ASTRO_MENU_MARS.triggerPenguin({ getTargetRect, onImpact, onDone });
    } else {
      setTimeout(() => { onImpact(); onDone(); }, 250);
    }
  }

  addEventListener('keydown', e => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return;

    if (!e.ctrlKey && !e.altKey && !e.metaKey && /^[0-9]$/.test(e.key)) {
      if ($('menu')?.classList.contains('active') && isPointerOverMars()) {
        codeBuf = (codeBuf + e.key).slice(-SECRET_CODE.length);
        clearTimeout(codeTimer);
        codeTimer = setTimeout(() => { codeBuf = ''; }, 3500);
        if (codeBuf === SECRET_CODE) {
          codeBuf = '';
          clearTimeout(codeTimer);
          runEasterEgg();
        }
        return;
      }
      codeBuf = '';
    }
  });

  for (const ev of ['astro:lang', 'astro:settings']) {
    addEventListener(ev, () => { if (dlg.open) renderExperiments(); });
  }

  window.ASTRO_DEV = Object.freeze({
    open,
    close,
    playExperiment,
    jump,
    isUnlocked,
    lock: () => setUnlocked(false),
    triggerEasterEgg: runEasterEgg,
    state: devState,
  });

  const params = new URLSearchParams(location.search);
  if (isUnlocked() && (params.get('dev') === '1' || location.hash === '#dev')) {
    setTimeout(open, 80);
  }
})();
