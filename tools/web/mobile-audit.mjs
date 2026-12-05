// Mobile & responsive layout audit using headless Edge/Chrome over CDP (no npm dependencies).
// Serves the repo locally, walks Menu, Lobby (steps 1-5), Planner, and #surface-jezero across
// desktop, portrait mobile, and short-height landscape mobile viewports, reporting horizontal overflow,
// clipped overflow:hidden containers, small touch targets (< 32 px), and console/page errors.

import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { connectCDP, delay, findBrowser, launchBrowser, startStaticServer } from './lib/browser.mjs';

const VIEWPORTS = [
  { name: '915x412', width: 915, height: 412, mobile: true, scale: 2 },
  { name: '844x390', width: 844, height: 390, mobile: true, scale: 3 },
  { name: '667x375', width: 667, height: 375, mobile: true, scale: 2 },
  { name: '412x915', width: 412, height: 915, mobile: true, scale: 2 },
  { name: '390x844', width: 390, height: 844, mobile: true, scale: 3 },
  { name: '1440x900', width: 1440, height: 900, mobile: false, scale: 1 },
];

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const failOnErrors = args.includes('--fail-on-errors');
// --smoke (npm run web:smoke, CI): one desktop viewport with reduced motion, plus a mission end to end through the
// test hooks: the launch pad cutscene, the surface with the player's experiments done, boarding and the results.
// Fails (exit 1) on any page exception, console.error or step that never happens; layout warnings only print.
// It exists because FLT-01, SURF-01 and GAME-01 broke every mission in one commit (AUDITORIA.md REPO-01).
const smoke = args.includes('--smoke');
const saveScreenshots = args.includes('--screenshots');
const profile = args.includes('--profile');
// --lang pt|es|en: audit in that language (Portuguese and Spanish run 20–30% longer than English); --pseudo: with
// pseudo-localization (web/i18n.js), every text about a third longer, to catch text that does not fit.
const langIdx = args.indexOf('--lang');
const auditLang = langIdx >= 0 ? args[langIdx + 1] : null;
const pseudoQuery = args.includes('--pseudo') ? 'pseudo&' : '';
const outIdx = args.indexOf('--out');
const screenshotDir = outIdx >= 0 && args[outIdx + 1]
  ? path.resolve(args[outIdx + 1])
  : path.join(os.tmpdir(), 'astro-mobile-audit');

const MEASURE_EXPR = `(function(isMobile){
  const vw = window.innerWidth, vh = window.innerHeight;
  const hOverflow = Math.ceil(document.documentElement.scrollWidth) - vw;
  const offRight = [];
  for (const el of document.querySelectorAll('.screen.active *')) {
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') continue;
    if (el.closest('[hidden]') || el.closest('[aria-hidden="true"]') || el.closest('dialog:not([open])')) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    // Ignore elements inside scrollable horizontal or hidden-overflow decorative stages
    if (r.right > vw + 3) {
      const idDesc = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\\s+/)[0] : '');
      let clippedByAncestor = false;
      for (let p = el.parentElement; p; p = p.parentElement) {
        const ps = getComputedStyle(p);
        if (ps.overflowX === 'hidden' || ps.overflowX === 'clip' || ps.overflowX === 'auto' || ps.overflowX === 'scroll') { clippedByAncestor = true; break; }
      }
      if (!clippedByAncestor) offRight.push({ el: idDesc, right: Math.round(r.right), vw });
    }
  }
  const clipped = [];
  const checkSelectors = ['#menu', '.menu-shell', '.menu-copy', '#lobby', '.lobby-main', '#lobby-stepper', '.lobby-step-tab', '.setup-card', '.mode-visual', '.site-card', '.site-card-body', '.crew-card', '.dossier', '.cockpit-deck', '.surface-goals'];
  const seen = new Set();
  for (const sel of checkSelectors) {
    for (const el of document.querySelectorAll('.screen.active ' + sel + ', .screen.active' + sel)) {
      if (seen.has(el)) continue;
      seen.add(el);
      if (el.closest('[hidden]') || el.closest('[aria-hidden="true"]') && !el.classList.contains('mode-visual')) continue;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if ((st.overflowY === 'hidden' || st.overflowY === 'clip') && el.scrollHeight > el.clientHeight + 4) {
        // Ignore intentionally hidden horizontal strip or zero-content decorative clip
        clipped.push({ el: sel, id: el.id || '', sh: el.scrollHeight, ch: el.clientHeight });
      }
      if ((st.overflowX === 'hidden' || st.overflowX === 'clip') && el.scrollWidth > el.clientWidth + 4) {
        clipped.push({ el: sel + ':x', id: el.id || '', sw: el.scrollWidth, cw: el.clientWidth });
      }
    }
  }
  const smallTouch = [];
  if (isMobile) {
    for (const el of document.querySelectorAll('.screen.active button, .screen.active a[href], .screen.active input:not([type="hidden"]), .screen.active select')) {
      if (el.disabled || el.closest('[hidden]') || el.closest('[aria-hidden="true"]') || el.closest('dialog:not([open])')) continue;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || st.pointerEvents === 'none') continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      if (r.width < 32 || r.height < 32) {
        const desc = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\\s+/)[0] : '');
        smallTouch.push({ el: desc, w: Math.round(r.width), h: Math.round(r.height) });
      }
    }
  }
  return { vw, vh, hOverflow: Math.max(0, hOverflow), offRight: offRight.slice(0, 6), clipped, smallTouch };
})`;

async function applyViewport(cdp, sessionId, vp, state) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: vp.width,
    height: vp.height,
    // CSS layout measurements are in CSS pixels; scale=1 avoids 4x–9x software WebGL (SwiftShader) pixel work on CI.
    deviceScaleFactor: saveScreenshots ? vp.scale : 1,
    mobile: vp.mobile,
  }, sessionId);
  if (state.mobile !== vp.mobile) {
    state.mobile = vp.mobile;
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: vp.mobile, maxTouchPoints: vp.mobile ? 5 : 1 }, sessionId);
    if (vp.mobile) {
      await cdp.send('Emulation.setEmitTouchEventsForMouse', { enabled: true, configuration: 'mobile' }, sessionId);
    }
  }
}

async function auditScreen(cdp, sessionId, vp, stageName, errors) {
  await delay(saveScreenshots ? 600 : 40);
  const res = await cdp.send('Runtime.evaluate', {
    expression: MEASURE_EXPR + `(${vp.mobile})`,
    returnByValue: true,
  }, sessionId);
  const data = res.result?.value || { vw: vp.width, vh: vp.height, hOverflow: -1, offRight: [], clipped: [], smallTouch: [] };
  if (saveScreenshots) {
    await fs.mkdir(screenshotDir, { recursive: true });
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' }, sessionId);
    await fs.writeFile(path.join(screenshotDir, `${vp.name}-${stageName}.png`), Buffer.from(shot.data, 'base64'));
  }
  return { viewport: vp.name, stage: stageName, ...data, errors: errors.splice(0) };
}

async function runAudit(cdp, baseUrl, viewports) {
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const errors = [];

  const vpState = { mobile: null };
  await cdp.send('Page.enable', {}, sessionId);
  await cdp.send('Runtime.enable', {}, sessionId);
  await applyViewport(cdp, sessionId, viewports[0], vpState);

  if (auditLang) {
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('astro-romana-settings', JSON.stringify({ language: '${auditLang}' })); } catch {}` }, sessionId);
  }

  if (smoke || !saveScreenshots) {
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, sessionId);
  }

  cdp.on('Runtime.exceptionThrown', p => {
    errors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'Runtime exception');
  }, sessionId);
  cdp.on('Runtime.consoleAPICalled', p => {
    if (p.type === 'error') errors.push(`console.error: ${p.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 300)}`);
  }, sessionId);

  const navigate = async url => {
    const loaded = new Promise(resolve => {
      const listener = () => { clearTimeout(timer); cdp.off('Page.loadEventFired', listener, sessionId); resolve(); };
      const timer = setTimeout(() => { cdp.off('Page.loadEventFired', listener, sessionId); resolve(); }, 10000);
      cdp.on('Page.loadEventFired', listener, sessionId);
    });
    await cdp.send('Page.navigate', { url }, sessionId);
    await loaded;
    if (saveScreenshots) await delay(350);
  };

  const click = async selector => {
    await cdp.send('Runtime.evaluate', {
      expression: `document.querySelector(${JSON.stringify(selector)})?.click()`,
    }, sessionId);
  };

  const waitFor = async (expr, label, timeoutMs = 8000) => {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const res = await cdp.send('Runtime.evaluate', { expression: `Boolean(${expr})`, returnByValue: true }, sessionId);
      if (res.result?.value) return true;
      await delay(60);
    }
    errors.push(`Timeout waiting for ${label}`);
    return false;
  };

  const results = [];
  const t0 = Date.now();
  let lastT = t0;
  const mark = label => {
    if (!profile) return;
    const now = Date.now();
    console.log(`  [profile] ${label}: +${now - lastT}ms (total ${now - t0}ms)`);
    lastT = now;
  };
  // Audit the current screen across every viewport in-place (reusing the already-loaded DOM & WebGL context).
  const auditAllViewports = async (stageName, afterVp = null) => {
    for (const vp of viewports) {
      await applyViewport(cdp, sessionId, vp, vpState);
      results.push(await auditScreen(cdp, sessionId, vp, stageName, errors));
      if (afterVp) await afterVp(vp);
    }
    mark(stageName);
  };

  await navigate(`${baseUrl}/index.html${pseudoQuery ? `?${pseudoQuery}` : ''}`);
  mark('navigate(index)');
  await waitFor(`document.querySelector('#menu.active')`, '#menu.active');
  if (smoke) await waitFor(`/^v\\d+\\.\\d+\\.\\d+$/.test(document.getElementById('menu-version')?.textContent) && document.getElementById('menu-version').textContent === 'v' + window.ASTRO_VERSION`, 'the menu version label (web/version.js)', 3000);
  await auditAllViewports('01-menu');

  await click('#play-button');
  await waitFor(`document.querySelector('#lobby.active') && !document.querySelector('#lobby-step-mode').hidden`, '#lobby-step-mode');
  await auditAllViewports('02-lobby-mode');

  await click('#mode-solo-btn');
  await waitFor(`!document.querySelector('#lobby-step-difficulty').hidden`, '#lobby-step-difficulty');
  await auditAllViewports('03-lobby-difficulty');

  await click('[data-difficulty="normal"]');
  await waitFor(`!document.querySelector('#lobby-step-difficulty').hidden`, 'difficulty selected before confirmation');
  await click('#lobby-next');
  await waitFor(`!document.querySelector('#lobby-step-destination').hidden`, '#lobby-step-destination');
  await auditAllViewports('04-lobby-destination');

  await click('[data-world="mars"]');
  await waitFor(`!document.querySelector('#lobby-step-destination').hidden`, 'destination selected before confirmation');
  await click('#lobby-next');
  await waitFor(`!document.querySelector('#lobby-step-site').hidden`, '#lobby-step-site');
  await auditAllViewports('05-lobby-site');

  await click('#site-cards [data-site]');
  await waitFor(`!document.querySelector('#lobby-step-site').hidden`, 'landing site selected before confirmation');
  await click('#lobby-next');
  await waitFor(`!document.querySelector('#lobby-step-crew').hidden`, '#lobby-step-crew');
  await auditAllViewports('06-lobby-crew');

  await click('#lobby-next');
  await waitFor(`document.querySelector('#planner.active')`, '#planner.active');
  await waitFor(`!document.querySelector('#rocket-wizard').hidden && document.querySelector('#wizard-prompt').hidden`, 'solo guide opens automatically');
  await click('#wizard-close');
  await auditAllViewports('07-planner', async vp => {
    if (vp.width <= 640) {
      await click('[data-planner-tab="catalog"]');
      results.push(await auditScreen(cdp, sessionId, vp, '07b-planner-parts', errors));
      await click('[data-planner-tab="telemetry"]');
      results.push(await auditScreen(cdp, sessionId, vp, '07c-planner-telemetry', errors));
      await click('[data-planner-tab="rocket"]');
    } else if (vp.height <= 500) {
      await click('[data-planner-tab="telemetry"]');
      results.push(await auditScreen(cdp, sessionId, vp, '07c-planner-telemetry', errors));
      await click('[data-planner-tab="rocket"]');
    }
  });

  if (smoke) {
    await waitFor(`document.querySelector('[data-engine="merlin-1d"][data-tank="falcon-9-stage-1-tank"]')`, 'compatible liftoff sets');
    await waitFor(`ASTRO.state.rocket.booster.engine === 'merlin-1d' && ASTRO.state.rocket.booster.tank === 'falcon-9-stage-1-tank'`, 'engine and tank installed together');
    await waitFor(`ASTRO.state.rocket.stages.length === 1 && ASTRO.state.rocket.stages[0].engine === 'rl10' && ASTRO.state.rocket.stages[0].tank === 'centaur-iii-tank'`, 'compatible upper stage installed');
    const rocketView = await cdp.send('Runtime.evaluate', {
      expression: `document.querySelector('.blueprint').classList.contains('is-3d')`,
      returnByValue: true,
    }, sessionId);
    if (rocketView.result.value) {
      await waitFor(`!document.querySelector('.add-stage[data-type="booster"]') &&
        !document.querySelector('[data-remove-module="stage-0"]') &&
        !document.querySelector('[data-propulsion-stage]')`, 'upper-stage customization hidden outside hard mode');
      await cdp.send('Runtime.evaluate', { expression: `ASTRO.setDifficulty('hard')`, returnByValue: true }, sessionId);
      await click('[data-select="booster"]');
      await waitFor(`document.querySelector('#rocket-overview').getAttribute('aria-pressed') === 'true' &&
        document.querySelector('.add-stage[data-insert="0"].placed')?.getBoundingClientRect().height > 0`, 'insertion point in the zoomed rocket view');
      await click('.add-stage[data-insert="0"]');
      await waitFor(`ASTRO.state.rocket.stages[0]?.engine === null && ASTRO.state.rocket.stages[1]?.engine === 'rl10' &&
        ASTRO.selectedKey() === 'stage-0'`, 'insertion below the existing upper stage');
      await click('[data-remove-module="stage-0"]');
      await waitFor(`ASTRO.state.rocket.stages.length === 1 && ASTRO.state.rocket.stages[0].engine === 'rl10'`,
        'removal of the inserted propulsion stage from the rocket view');
      await cdp.send('Runtime.evaluate', { expression: `ASTRO.setDifficulty('normal')`, returnByValue: true }, sessionId);
      await waitFor(`!document.querySelector('.add-stage[data-type="booster"]')`, 'upper-stage controls hidden again on normal');
    }
    await click('#assembly-next');
    await waitFor(`ASTRO.selectedKey() === 'habitat'`, 'mission modules assembly step');
    const assemblyChecks = await cdp.send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const click = selector => document.querySelector(selector)?.click();
        const r = ASTRO.state.rocket;
        const landingMass = () => document.querySelector('#landing-value').textContent;
        const before = landingMass();
        click('[data-part="power-rosa-solar"]');
        const cruiseMass = landingMass();
        click('[data-tab="minigame"]');
        click('[data-part="edl-trn-medli2"]');
        const descentMass = landingMass();
        click('[data-part="edl-aspire-loftid"]');
        click('[data-part="comm-dsoc-laser"]');
        click('[data-part="comm-electra-marco"]');
        const firstModuleFull = r.habitat.length === 4;
        const insertionColorsDiffer = !document.querySelector('.add-stage[data-type="booster"]') &&
          Boolean(document.querySelector('.add-stage[data-type="habitat"]'));
        click('.add-stage[data-type="habitat"]');
        const missionModuleFocused = ASTRO.selectedKey() === 'habitat-1';
        const removalSymbol = document.querySelector('[data-remove-module="habitat-1"]').textContent.codePointAt(0) === 215;
        click('[data-part="comm-electra-marco"]');
        click('[data-remove-module="habitat-1"]');
        const removalBlocked = r.missionModules === 2 && r.habitat.length === 5;
        click('[data-assembly-action="addMissionModule"]');
        const limitReached = r.missionModules === 3 && document.querySelector('[data-assembly-action="addMissionModule"]').disabled;
        const gapControls = [...document.querySelectorAll('#stack-overlay [data-insert]')];
        const gapControlsAtLimit = gapControls.length === 3 && gapControls.every(button => button.disabled);
        click('#stack-overlay [data-insert]');
        const insertionBlockedAtLimit = r.missionModules === 3 && r.stages.length === 1;
        click('[data-mission-module="habitat-1"]');
        click('[data-part="comm-electra-marco"]');
        click('[data-mission-module="habitat"]');
        click('[data-part="comm-dsoc-laser"]');
        click('[data-part="edl-aspire-loftid"]');
        click('[data-part="edl-trn-medli2"]');
        click('[data-mission-module="habitat-2"]');
        click('[data-part="comm-electra-marco"]');
        const placedInSelectedModule = ASTRO.selectedKey() === 'habitat-2'
          && r.habitatModules[0].length === 1
          && r.habitatModules[1].length === 0
          && r.habitatModules[2].includes('comm-electra-marco');
        click('[data-part="comm-electra-marco"]');
        click('[data-tab="engineering"]');
        click('[data-part="cabin-ared-exercise"]');
        const cabinCategoryInHabitat = r.habitatModules[2].includes('cabin-ared-exercise');
        click('[data-part="cabin-ared-exercise"]');
        click('[data-remove-module="habitat-1"]');
        click('[data-remove-module="habitat-1"]');
        return {
          insertionColorsDiffer,
          missionModuleFocused,
          removalSymbol,
          gapControlsAtLimit,
          insertionBlockedAtLimit,
          cruiseMassUnchanged: before === cruiseMass,
          descentIncluded: cruiseMass !== descentMass,
          firstModuleFull,
          removalBlocked,
          limitReached,
          placedInSelectedModule,
          cabinCategoryInHabitat,
          returnedToFirstModule: r.missionModules === 1,
        };
      })()`,
    }, sessionId);
    const failedAssemblyChecks = Object.entries(assemblyChecks.result?.value ?? { evaluated: false }).filter(([, passed]) => !passed);
    for (const [check] of failedAssemblyChecks) errors.push(`Rocket assembly failed: ${check}`);
    await click('#assembly-next');
    await waitFor(`ASTRO.selectedKey() === 'cabin' && !document.querySelector('#launch-button').hidden`, 'cabin and launch review');
    await waitFor(`[
      ['booster', 'done', 'rgb(232, 150, 120)'],
      ['habitat', 'done', 'rgb(126, 218, 194)'],
      ['cabin', 'active', 'rgb(182, 140, 240)'],
    ].every(([key, state, color]) => {
      const tab = document.querySelector('#assembly-stepper [data-assembly-step="' + key + '"].' + state);
      if (!tab) return false;
      const style = getComputedStyle(tab);
      return state === 'active' ? style.backgroundImage.includes(color) : style.backgroundColor === color;
    })`, 'salmon, green and lilac assembly step backgrounds');
    console.log('  Assembly stepper: all three backgrounds verified.');
    // The launch pad cutscene, jumped to its end (FLT-01 hung it forever).
    await cdp.send('Runtime.evaluate', { expression: `window.ASTRO_LAUNCH_JUMP = 1e6; window.ASTRO.launchPad().then(() => { window.__smokePad = true; })` }, sessionId);
    await waitFor(`window.__smokePad === true`, 'the launch pad to finish', 15000);
    // A preview with no emergency ('ascent' is none of manual/controls/spectator/arrival) flies the normal cutscenes:
    // Earth ascent → transposition and docking (the mandatory mini-habitat) → refuelling → Mars arrival. 'manual' opened
    // the step-2 docking emergency, which waits for the player.
    await cdp.send('Runtime.evaluate', { expression: "window.ASTRO.setDifficulty('normal'); window.ASTRO_SIM.previewOrbital('ascent')" }, sessionId);
    await waitFor("window.ASTRO_SIM.flight.cutscene?.kind === 'earthTransfer'", 'Earth ascent');
    await click('#cutscene-skip');
    await waitFor("window.ASTRO_SIM.flight.cutscene?.kind === 'cabinDock'", 'the cabin transposition and docking');
    await click('#cutscene-skip');
    await waitFor(`window.ASTRO_SIM.flight.cutscene?.kind === 'refuel' &&
      window.ASTRO_SIM.flight.vehicle.boosterDetached && window.ASTRO_SIM.flight.vehicle.transposed &&
      JSON.stringify(window.ASTRO_SIM.flight.vehicle.assembly) === JSON.stringify(window.ASTRO.state.rocket)`,
      'orbital refuelling with the player assembly and the booster detached');
    // Verify cutscene stepper timer actually ticks down (not frozen). Poll instead of a fixed delay because
    // software WebGL (SwiftShader) on CI clamps dt=0.05/frame and can take >1.25s wall-clock for 1s of sim time.
    const tBefore = (await cdp.send('Runtime.evaluate', { expression: "document.querySelector('#cutscene-stepper [data-fstep=\"2\"] [data-phase-time]')?.textContent || ''", returnByValue: true }, sessionId)).result?.value;
    if (!tBefore) {
      errors.push('Cutscene stepper timer readout missing on refuel cutscene');
    } else {
      await waitFor(
        `(document.querySelector('#cutscene-stepper [data-fstep="2"] [data-phase-time]')?.textContent || '') !== ${JSON.stringify(tBefore)}`,
        `cutscene stepper timer to advance from ${tBefore}`,
        10000
      );
    }
    await click('#cutscene-skip');
    await waitFor("window.ASTRO_SIM.flight.cutscene?.kind === 'mars' && window.ASTRO_SIM.flight.vehicle.boosterDetached",
      'Mars arrival with the booster still detached');
  }

  await cdp.send('Runtime.evaluate', { expression: `window.ASTRO?.jumpCockpit?.(0)` }, sessionId);
  await waitFor(`document.querySelector('#cockpit.active')`, '#cockpit.active');
  await auditAllViewports('08-cockpit-liftoff');

  await cdp.send('Runtime.evaluate', { expression: `window.ASTRO?.jumpCockpit?.(2)` }, sessionId);
  await auditAllViewports('09-cockpit-dock');

  await cdp.send('Runtime.evaluate', { expression: `window.ASTRO?.jumpResults?.()` }, sessionId);
  await waitFor(`document.querySelector('#results.active')`, '#results.active');
  await auditAllViewports('10-results');

  await navigate(`${baseUrl}/index.html?${pseudoQuery}audit=surface#surface-jezero`);
  mark('navigate(surface)');
  await waitFor(`document.querySelector('#surface.active')`, '#surface.active', 12000);
  await waitFor(`document.querySelectorAll('#surface-goals li').length > 0`, '#surface-goals items', 12000);
  mark('surface-ready');
  await click('#surface-start');
  if (saveScreenshots) await delay(250);
  await auditAllViewports('11-surface');

  if (smoke) {
    // Opening an EVA minigame must keep its modal visible after the E key is released.
    await click('[data-crew="lucas"]');
    await waitFor(`window.ASTRO_SURFACE.state.crew === 'lucas' && !!window.ASTRO_SURFACE.world()?.avatar`, 'Lucas on the surface');
    await delay(300);
    await cdp.send('Runtime.evaluate', {
      expression: `document.querySelector('#surface-view canvas')?.requestPointerLock()`, userGesture: true,
    }, sessionId);
    await waitFor(`!!document.pointerLockElement`, 'surface pointer lock', 3000);
    const lucasTasks = await cdp.send('Runtime.evaluate', {
      expression: `window.ASTRO_SIM.surf.tasks.filter(item => item.crew === 'lucas').map(item => item.id)`, returnByValue: true,
    }, sessionId);
    for (const id of lucasTasks.result?.value || []) {
      await cdp.send('Runtime.evaluate', { expression: `window.ASTRO_SURFACE.goTo(${JSON.stringify(id)})` }, sessionId);
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'e', code: 'KeyE', windowsVirtualKeyCode: 69 }, sessionId);
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'e', code: 'KeyE', windowsVirtualKeyCode: 69 }, sessionId);
      await delay(800);
      const eva = await cdp.send('Runtime.evaluate', {
        expression: `({ open: document.getElementById('minigame-dialog').open,
          playing: window.ASTRO_RUN.playing, stage: document.getElementById('minigame-stage')?.childElementCount })`, returnByValue: true,
      }, sessionId);
      if (!eva.result?.value?.open || eva.result.value.playing !== id || !eva.result.value.stage) {
        errors.push(`Lucas EVA modal closed or failed to mount: ${JSON.stringify({ task: id, state: eva.result?.value })}`);
      }
      await cdp.send('Runtime.evaluate', { expression: `document.getElementById('minigame-dialog').close()` }, sessionId);
      await delay(100);
    }
    // The player's experiments (GAME-01 threw on completion), then boarding and the results screen.
    await waitFor(`window.ASTRO_SURFACE?.running?.()`, 'the surface to run', 12000);
    const done = await cdp.send('Runtime.evaluate', {
      expression: `(() => { const sim = window.ASTRO_SIM, mine = sim.surf.tasks.filter(task => task.crew === sim.surf.activeCrew);
        for (const task of mine) { window.ASTRO_SURFACE.goTo(task.id); sim.completeSurfaceTask(task.id, undefined, 3); }
        return mine.length && mine.every(task => sim.surf.completed.has(task.id)) ? mine.length : 0; })()`,
      returnByValue: true,
    }, sessionId);
    if (!done.result?.value) errors.push(`Surface experiments did not complete: ${done.exceptionDetails?.exception?.description?.split('\n')[0] ?? JSON.stringify(done.result?.value)}`);
    await cdp.send('Runtime.evaluate', { expression: `window.ASTRO_SIM.board()` }, sessionId);
    await waitFor(`document.querySelector('#results.active')`, '#results.active after boarding', 20000);
    results.push(await auditScreen(cdp, sessionId, viewports[0], '12-results-after-mission', errors));
  }

  await cdp.send('Target.closeTarget', { targetId });
  return results;
}

async function main() {
  const browserBin = findBrowser();
  if (!browserBin) {
    console.error('No Chromium/Edge executable found. Set CHROME_BIN to run mobile-audit.');
    process.exit(1);
  }
  const userDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'astro-audit-profile-'));
  const { server, baseUrl } = await startStaticServer();
  let proc = null;
  let cdp = null;
  try {
    const launched = await launchBrowser(browserBin, userDataDir);
    proc = launched.proc;
    cdp = await connectCDP(launched.wsUrl);
    const viewports = smoke ? VIEWPORTS.filter(vp => vp.name === '1440x900') : VIEWPORTS;
    const all = await runAudit(cdp, baseUrl, viewports);
    if (smoke) {
      const errors = all.flatMap(r => r.errors.map(e => `[${r.stage}] ${e}`));
      const unique = [...new Set(errors)];
      if (unique.length) { console.error(`✘ smoke test: ${unique.length} error(s)\n${unique.map(e => `  ${e}`).join('\n')}`); process.exitCode = 1; }
      else console.log(`✔ smoke test: menu → lobby → planner → launch pad → cockpit → surface (experiments done) → boarding → results, no errors`);
      return;
    }

    let issueCount = 0;
    let hardFailures = 0;
    for (const r of all) {
      const problems = [];
      if (r.hOverflow > 0) { problems.push(`hOverflow=${r.hOverflow}px`); hardFailures++; }
      if (r.offRight.length) problems.push(`offRight=${JSON.stringify(r.offRight)}`);
      if (r.clipped.length) problems.push(`clipped=${JSON.stringify(r.clipped)}`);
      if (r.smallTouch.length) problems.push(`smallTouch(<32px)=${JSON.stringify(r.smallTouch)}`);
      if (r.errors.length) { problems.push(`errors=${JSON.stringify(r.errors)}`); hardFailures++; }
      if (problems.length) {
        issueCount += problems.length;
        console.log(`WARN [${r.viewport}] ${r.stage}: ${problems.join(' | ')}`);
      }
    }
    console.log(`Mobile audit complete: ${all.length} checks across ${VIEWPORTS.length} viewports, ${issueCount} issue group(s), ${hardFailures} hard failure(s).`);
    if (saveScreenshots) console.log(`Screenshots saved to ${screenshotDir}`);
    if ((strict && issueCount > 0) || (failOnErrors && hardFailures > 0)) process.exitCode = 1;
  } finally {
    cdp?.close();
    proc?.kill();
    server.close();
    await fs.rm(userDataDir, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
