(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const i18n = window.ASTRO_I18N || { t: k => k, applyDOM() {}, locale: 'en-US' };
  const t = (key, opts) => i18n.t(key, opts);
  const U = window.ASTRO_UNITS || {
    number: (n, o) => (n == null ? 'n/f' : o ? Number(n).toLocaleString('en-US', o) : Math.round(n).toLocaleString('en-US')),
    decimal: (n, d = 1) => (n == null ? 'n/f' : Number(n).toFixed(d)),
    money: n => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: Math.abs(n) < 10 ? 1 : 0 }) + 'M',
    massKg: kg => `${Math.round(kg).toLocaleString('en-US')} kg`,
    massTonnes: kg => `${(kg / 1000).toLocaleString('en-US', { maximumFractionDigits: kg < 10000 ? 2 : 1 })} t`,
    massGrams: (g, d = 1) => `${Number(g).toFixed(d)} g`,
    thrustKn: kn => `${Math.round(kn).toLocaleString('en-US')} kN`,
    velocityMs: (ms, d = 0) => `${d ? Number(ms).toFixed(d) : Math.round(ms)} m/s`,
    speedKmh: kmh => `${Math.round(kmh).toLocaleString('en-US')} km/h`,
    altitudeKm: km => km < 1 ? `${Math.round(km * 1000)} m` : `${(Math.round(km * 10) / 10)} km`,
    distanceM: m => `${Math.round(m)} m`,
    distanceKm: (km, d = 1) => `${Number(km).toFixed(d)} km`,
    tempC: c => `${Math.round(c)} °C`,
    tempRangeC: (a, b) => `${a}–${b} °C`,
  };
  const capFirst = s => (s ? s[0].toUpperCase() + s.slice(1) : '');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const crew = [
    // Keep HUD, labels, and lobby accents in sync with each avatar's 3D Accent material.
    {id:'helena',name:'Helena',color:'#D7263D',get role(){return t('crew.helena.role');},get quote(){return t('crew.helena.quote');},get tags(){return t('crew.helena.tags');},get perk(){return t('crew.helena.perk');},get perkText(){return t('crew.helena.perkText');}},
    {id:'lucas',name:'Lucas',color:'#F2A900',get role(){return t('crew.lucas.role');},get quote(){return t('crew.lucas.quote');},get tags(){return t('crew.lucas.tags');},get perk(){return t('crew.lucas.perk');},get perkText(){return t('crew.lucas.perkText');}},
    {id:'oscar',name:'Oscar',color:'#1FA2FF',get role(){return t('crew.oscar.role');},get quote(){return t('crew.oscar.quote');},get tags(){return t('crew.oscar.tags');},get perk(){return t('crew.oscar.perk');},get perkText(){return t('crew.oscar.perkText');}},
    {id:'maya',name:'Maya',color:'#2BB673',get role(){return t('crew.maya.role');},get quote(){return t('crew.maya.quote');},get tags(){return t('crew.maya.tags');},get perk(){return t('crew.maya.perk');},get perkText(){return t('crew.maya.perkText');}}
  ];
  const specialtyMarks = {
    helena: ['M12 2 8 8v7l4-2 4 2V8z M8 15 5 19h3z M16 15l3 4h-3z M11 17h2l-1 5z', 'M12 3a4 4 0 0 0-4 4v3h8V7a4 4 0 0 0-4-4z M10 12h4v6h4v3H6v-3h4z', 'M3 18l5-5 4 2 6-8-2-2 5-1-1 5-2-2-7 10-4-2-3 4z'],
    lucas: ['M13 2 5 13h6l-1 9 9-12h-6z', 'M3 4h18v3H3z M4 9h4v11H4z M10 9h4v11h-4z M16 9h4v11h-4z M2 21h20v2H2z', 'M19 3a5 5 0 0 0-5 6l-9 9a2 2 0 0 0 3 3l9-9a5 5 0 0 0 5-6l-3 3-3-1-1-3z'],
    oscar: ['M4 3h16v4H4z M4 10h16v4H4z M4 17h16v4H4z M6 5h2v1H6z M6 12h2v1H6z M6 19h2v1H6z', 'M11 12h2v10h-2z M6 12l6-9 6 9-6-3z M3 15a11 11 0 0 0 4 7l2-2a8 8 0 0 1-3-5z M21 15a11 11 0 0 1-4 7l-2-2a8 8 0 0 0 3-5z', 'M3 17l5-5 4 3 7-8-2-2 5-1-1 5-2-2-7 11-4-3-3 4z'],
    maya: ['M2 17 8 5l6 12z M9 17l5-10 8 10z M2 19h20v3H2z', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10z M11 10h2v4h-2z', 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'],
  };
  const specialtyIcon = (p, label, i) => {
    const icon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${specialtyMarks[p.id]?.[i] ?? 'M12 2 22 12 12 22 2 12z'}"/></svg>`;
    return `<span class="detail-specialty"><span class="specialty-icon" aria-hidden="true">${icon}</span><span class="detail-specialty-name">${esc(label)}</span></span>`;
  };
  const SITES_INFO = {
    jezero:{get name(){return t('sites.jezero.name');},get mission(){return t('sites.jezero.mission');},get tag(){return t('sites.jezero.tag');},lat:18.4447,lon:77.4508,coords:'18.4° N, 77.5° E',get desc(){return t('sites.jezero.desc');}},
    gale:{get name(){return t('sites.gale.name');},get mission(){return t('sites.gale.mission');},get tag(){return t('sites.gale.tag');},lat:-4.5895,lon:137.4417,coords:'4.6° S, 137.4° E',get desc(){return t('sites.gale.desc');}}
  };
  // Per difficulty (game-balance): budget multiplier (the base budget comes from missionRules), surface window in
  // seconds and the engineering rules. fuelTypes: engine and tank must burn the same propellants. failures: the
  // telemetry can end the mission (no liftoff, Δv abort); without it every problem is a warning. penalties: low TWR,
  // a power deficit and overspending cost points and add trouble in flight. dvTolerance: share of the orbit and
  // Mars-transfer Δv the rocket may lack and still make it. The badge and the button tooltips show all of it.
  const difficulty = {
    easy:{get label(){return t('difficulty.easy.label');},get tagline(){return t('difficulty.easy.tagline');},accent:'var(--safe)',factor:1.2,surfaceS:210,fuelTypes:false,failures:false,penalties:false,dvTolerance:0,get rules(){return t('difficulty.easy.rules');},
      get about(){return t('difficulty.easy.about');}},
    normal:{get label(){return t('difficulty.normal.label');},get tagline(){return t('difficulty.normal.tagline');},accent:'var(--solar-amber)',factor:1,surfaceS:180,fuelTypes:false,failures:true,penalties:true,dvTolerance:.2,get rules(){return t('difficulty.normal.rules');},
      get about(){return t('difficulty.normal.about');}},
    hard:{get label(){return t('difficulty.hard.label');},get tagline(){return t('difficulty.hard.tagline');},accent:'#D7263D',factor:.8,surfaceS:140,fuelTypes:true,failures:true,penalties:true,dvTolerance:0,get rules(){return t('difficulty.hard.rules');},
      get about(){return t('difficulty.hard.about');}},
  };
  const LV = () => difficulty[state.difficulty];
  // Consequences of a badly built rocket (docs/rocket-consequences.md): the mission goes on, harder. All game-balance;
  // on Easy (no penalties) they stay warnings.
  const CONSEQUENCE = {
    noDishMaxStars: 3, // without antenna: normal max 3★; with Oscar's telecom dish: unlocks 4★ bonus star
    budgetCut: 1, // over budget: surface experiments the program review cancels
    lowTwrRefuelExtra: 15, // low TWR: extra share (%) of the tank to refuel in orbit (gravity losses of the slow climb)
    pogo: { amp: 1.6, rate: 5.2, from: 0.5 }, // low TWR: pogo in the liftoff (degrees, rad/s, share of the climb it starts at)
    brownoutS: { normal: [30, 48], hard: [20, 32] }, // power deficit: seconds between brownouts (a breaker trips)
  };
  const DISH_PARTS = ['comm-dsoc-laser', 'comm-electra-marco', 'comm-rise-xband', 'cabin-scan-console']; // a way to send the data home
  const SHELTER_PARTS = ['cabin-storm-shelter', 'hab-veggie-rad-astrorad']; // shelter from a solar storm
  // Active gameplay bonuses for collective & cabin equipment (game-balance).
  const PART_BONUS = {
    isruSurfaceBonusS: 15, // isru-moxie-rodwell: extra Mars surface window
    aredSurfaceBonusS: 10, // cabin-ared-exercise: crew conditioning extends Mars surface window
    ssrScoreMult: 1.1, // data-rad750-ssr: +10% final science score
    pcduPowerFactor: 0.9, // cabin-pcdu-thermal: -10% cruise power draw
    attitudePogoFactor: 0.6, // attitude-reaction-wheels: dampens ascent pogo/drift
    seatsPogoFactor: 0.75, // cabin-launch-seats: cushions ascent G/pogo
  };
  const HABITAT_PARTS = [
    'power-rosa-solar', 'power-mmrtg-kilopower',
    'comm-dsoc-laser', 'comm-electra-marco', 'comm-rise-xband',
    'cabin-storm-shelter', 'hab-veggie-rad-astrorad',
    'edl-trn-medli2', 'edl-aspire-loftid',
    'attitude-reaction-wheels', 'data-rad750-ssr', 'isru-moxie-rodwell', 'cabin-ared-exercise',
  ];
  const installedParts = () => { const r = state.rocket; return new Set([r.booster.engine, r.booster.tank, ...r.stages.map(s => s.item), ...r.cabin, ...(r.habitat || [])].filter(Boolean)); };
  const easyNote = () => LV().failures ? '' : t('planner.easyNote');
  // Δv target text: the real target (⚠) and, on Normal, the one the game accepts.
  const tolNote = (target,key) => LV().dvTolerance
    ? t('planner.tolNormal',{target:U.velocityMs(target),full:U.velocityMs(rule(key,0)),pct:Math.round(LV().dvTolerance*100)})
    : t('planner.tolFull',{target:U.velocityMs(target)});
  const MISSION_PHASE = id => {
    if (id.startsWith('edl-') || id === 'cabin-orion-cockpit' || id === 'cabin-launch-seats') return 'descent';
    if (id === 'power-mmrtg-kilopower' || id === 'comm-rise-xband' || id === 'hab-veggie-rad-astrorad'
      || id === 'cabin-eva-airlock' || id === 'cabin-eclss-wrs' || id === 'cabin-msg-minion'
      || (/^(drill|sci|truss|isru)-/.test(id) && id !== 'sci-hirise-sharad')) return 'surface';
    return 'cruise';
  };
  const landingEquipment = rocket => [...rocket.cabin, ...rocket.habitat].filter(id => MISSION_PHASE(id) !== 'cruise');
  const missionFilter = id => /^(edl|sci|drill|truss|comm)-/.test(id) || id === 'hab-veggie-rad-astrorad' || id === 'cabin-storm-shelter' ? 'minigame' : 'engineering';
  const CABIN_GROUPS = [
    ['helena', 'Helena', ['truss-ingenuity', 'cabin-orion-cockpit', 'cabin-idss-docking', 'cabin-launch-seats']],
    ['lucas', 'Lucas', ['drill-corer-cryo', 'cabin-pcdu-thermal', 'cabin-eva-airlock', 'cabin-eclss-wrs']],
    ['oscar', 'Oscar', ['cabin-scan-console', 'cabin-autonav-conjunction', 'cabin-hera-dosimetry']],
    ['maya', 'Maya', ['sci-hirise-sharad', 'sci-pixl-sherloc-supercam', 'sci-seis-caching', 'cabin-msg-minion']],
  ];
  const CREW_MODELS = { helena: 'characters/helena.glb', lucas: 'characters/lucas.glb', oscar: 'characters/oscar.glb', maya: 'characters/maya.glb' };
  const COCKPIT_MODEL = 'rocket/cockpit_pilot.glb';
  const THUMB_CACHE = new Map();
  window.ASTRO_THUMBS = THUMB_CACHE;
  // Specs of every part and the mission rules (tools/modeling/parts/specs.mjs → parts/manifest.json).
  let DATA = null;
  const useData = manifest => { DATA = {rules:manifest.missionRules,parts:Object.fromEntries(manifest.parts.map(p=>[p.id,p]))}; };
  if (window.ASTRO_FILES?.['parts/manifest.json']) useData(window.ASTRO_FILES['parts/manifest.json']);
  const rule = (key,fallback) => DATA?.rules?.[key] ?? fallback;
  // Mission modules reuse the service habitat hull. Their equipment is assigned to mission phases above.
  const HABITAT_ID = 'service-habitat-mars', HABITAT_SLOTS = (rocket = state.rocket) => rocket.missionModules * ITEMS_PER_MISSION_MODULE, LANDING_MAX = () => rule('maxLandingMassKg',3800);
  const MAX_ROCKET_MODULES = 6; // game-balance
  const ITEMS_PER_MISSION_MODULE = 4; // game-balance
  const moduleCount = rocket => 2 + rocket.stages.length + rocket.missionModules;
  const CABIN_SLOTS = () => rule('cabinModuleSlots',4), TWR_MIN = () => rule('minSafeLiftoffTwr',1.2), TWR_BARE = () => rule('minBareLiftoffTwr',1), UPPER_TWR = () => rule('minUpperStageTwr',.3);
  const stageName = key => key==='booster'?t('planner.stage1Name'):t('planner.stageNName',{n:+key.slice(6)+2});
  // Ascent (game-balance): at a constant net acceleration (TWR − 1)·g the time to climb a fixed height goes as
  // 1/√(TWR − 1). The liftoff minigame lasts refS at refTwr, follows that law and stays within minS–maxS.
  const ASCENT = { refTwr: 1.5, refS: 15, minS: 9, maxS: 30 };
  const ascentSeconds = twr => Math.round(Math.min(ASCENT.maxS, Math.max(ASCENT.minS, ASCENT.refS*Math.sqrt((ASCENT.refTwr-1)/Math.max(1e-3,twr-1)))));
  // Liftoff (rule): stage 1 needs an engine that can fire (with a tank of its propellants) and thrust above the
  // weight (TWR_BARE). Otherwise the rocket stays on the pad and the mission ends there.
  // accel: net climb acceleration relative to the reference design (the launch pad animation uses it).
  function liftoffOf(m){
    if(!LV().failures){const fly=m.ready&&m.twr>=TWR_BARE();return {ok:true,twr:m.twr,seconds:fly?ascentSeconds(m.twr):ASCENT.refS,accel:fly?(m.twr-1)/(ASCENT.refTwr-1):1};} // Easy: it always flies
    const b=state.rocket.booster,fail=(reason,pad,status,title,detail)=>({ok:false,reason,pad,status,title,detail,twr:m.twr});
    if(!b.engine)return fail('no-engine',t('launch.liftoff.noEnginePad'),t('launch.liftoff.noEngineStatus'),t('launch.liftoff.noEngineTitle'),t('launch.liftoff.noEngineDetail'));
    if(!b.tank)return fail('no-tank',t('launch.liftoff.noEnginePad'),t('launch.liftoff.noTankStatus'),t('launch.liftoff.noEngineTitle'),t('launch.liftoff.noTankDetail'));
    if(m.issue==='propellant')return fail('propellant',t('launch.liftoff.noEnginePad'),t('launch.liftoff.propStatus'),t('launch.liftoff.noEngineTitle'),t('launch.liftoff.propDetail',{engineFuel:fuelOf(b.engine),tankFuel:fuelOf(b.tank)}));
    if(m.twr<TWR_BARE())return fail('low-twr',t('launch.liftoff.lowTwrPad'),t('launch.liftoff.lowTwrStatus'),t('launch.liftoff.lowTwrTitle'),t('launch.liftoff.lowTwrDetail',{twr:U.decimal(m.twr,2),bare:U.decimal(TWR_BARE(),1)}));
    return {ok:true,twr:m.twr,seconds:ascentSeconds(m.twr),accel:(m.twr-1)/(ASCENT.refTwr-1)};
  }
  const ORBIT = { altKm: 400, velMs: 7670 }; // game: ISS-like orbit; 7,670 m/s ≈ √(GM/r) at 400 km (derived)
  const MIN_MARS_PROPULSION_STAGES = 2; // game-balance
  // Check both Δv limits after ascent, before opening any orbital activities.
  // warn: the launch review (future); detail: the debrief (past).
  function abortOf(m){
    if(state.world==='mars' && m.stack && m.stack.length<MIN_MARS_PROPULSION_STAGES){
      const vars={min:MIN_MARS_PROPULSION_STAGES};
      return {ok:false,sea:true,pad:t('launch.pad.splashdown'),reason:'too-few-stages',
        status:t('launch.abort.stageCountTitle'),title:t('launch.abort.stageCountTitle'),
        warn:t('launch.abort.stageCountWarn',vars),detail:t('launch.abort.stageCountDetail',vars)};
    }
    if(!m.ready||!LV().failures)return null;
    const vNum=Math.round(m.dv/m.leo*ORBIT.velMs),v=U.velocityMs(vNum),orbVel=U.velocityMs(ORBIT.velMs),base={ok:false,sea:true,pad:t('launch.pad.splashdown')};
    if(!m.orbit)return {...base,reason:'no-orbit',status:t('launch.abort.noOrbitStatus'),title:t('launch.abort.noOrbitTitle'),
      warn:t('launch.abort.noOrbitWarn',{vel:v,orbVel}),
      detail:t('launch.abort.noOrbitDetail',{vel:v,orbVel,dv:U.velocityMs(m.dv),leo:U.velocityMs(m.leo)})};
    if(!m.marsOk)return {...base,reason:'no-mars',status:t('launch.abort.noMarsStatus'),title:t('launch.abort.noMarsTitle'),
      warn:t('launch.abort.noMarsWarn',{marsDv:U.velocityMs(m.marsDv),transfer:U.velocityMs(m.transfer)}),
      detail:t('launch.abort.noMarsDetail',{marsDv:U.velocityMs(m.marsDv),transfer:U.velocityMs(m.transfer)})};
    return null;
  }
  const BASE_ASSEMBLY_BUDGET_M = 300; // game-balance
  const budgetOf = level => BASE_ASSEMBLY_BUDGET_M*difficulty[level].factor;
  const ROCKET_BUILT_KEY = 'astro-romana-rocket-built';
  const hasBuiltRocket = () => { try { return localStorage.getItem(ROCKET_BUILT_KEY) === '1'; } catch { return false; } };
  const markRocketBuilt = () => { try { localStorage.setItem(ROCKET_BUILT_KEY, '1'); } catch {} };
  const starterRocket = () => ({
    booster: { engine: 'merlin-1d', fins: 'fins-small', tank: 'falcon-9-stage-1-tank' },
    stages: [{ type: 'booster', engine: 'rl10', tank: 'centaur-iii-tank' }],
    habitatId: HABITAT_ID, missionModules: 1, habitat: [], habitatModules: [[]], cabin: [],
  });
  const readyStarterRocket = () => ({
    ...starterRocket(),
    habitat: ['power-rosa-solar', 'cabin-storm-shelter'],
    habitatModules: [['power-rosa-solar', 'cabin-storm-shelter']],
    cabin: ['cabin-orion-cockpit'],
  });
  function normalizeHabitatModules(rocket, count, fallbackItems) {
    const seen = new Set();
    const modules = Array.from({ length: count }, (_, index) => {
      const source = Array.isArray(rocket.habitatModules?.[index]) ? rocket.habitatModules[index] : null;
      const list = [];
      if (source) {
        for (const id of source) {
          if (typeof id === 'string' && !seen.has(id) && list.length < ITEMS_PER_MISSION_MODULE) {
            seen.add(id);
            list.push(id);
          }
        }
      }
      return list;
    });
    if (!Array.isArray(rocket.habitatModules)) {
      const unique = [...new Set(fallbackItems.filter(id => typeof id === 'string'))];
      const unplaced = [];
      for (const id of unique) {
        const index = rocket.habitatPlacement?.[id];
        const slots = Number.isInteger(index) ? modules[index] : null;
        if (slots && slots.length < ITEMS_PER_MISSION_MODULE) slots.push(id);
        else unplaced.push(id);
      }
      for (const id of unplaced) {
        const slots = modules.find(list => list.length < ITEMS_PER_MISSION_MODULE) || modules[count - 1];
        slots.push(id);
      }
    }
    return modules;
  }
  function ensureHabitatModules(rocket = state.rocket) {
    const count = Math.max(1, rocket.missionModules || 1);
    if (!Array.isArray(rocket.habitatModules) || rocket.habitatModules.length !== count) {
      rocket.habitatModules = normalizeHabitatModules(rocket, count, Array.isArray(rocket.habitat) ? rocket.habitat : []);
    }
    return rocket.habitatModules;
  }
  function syncHabitat(rocket = state.rocket) {
    const modules = Array.isArray(rocket.habitatModules) && rocket.habitatModules.length
      ? rocket.habitatModules
      : ensureHabitatModules(rocket);
    rocket.habitatModules = modules;
    rocket.missionModules = modules.length;
    rocket.habitat = modules.flat();
    return modules;
  }
  const habitatIndexOf = sel => (sel?.kind === 'habitat' && Number.isInteger(sel.index) ? sel.index : 0);
  const habitatModuleItems = (rocket, index) => ensureHabitatModules(rocket)[index] || [];
  function normalizeRocket(rocket) {
    const habitatItems = Array.isArray(rocket.habitat) ? rocket.habitat.filter(id => typeof id === 'string') : [];
    const cabin = rocket.cabin.filter(id => typeof id === 'string');
    if (Number.isInteger(rocket.missionModules) && rocket.missionModules >= 1) {
      const missionModules = Math.min(rocket.missionModules, MAX_ROCKET_MODULES - 2);
      const habitatModules = normalizeHabitatModules(rocket, missionModules, habitatItems);
      return { ...rocket, habitatId: HABITAT_ID, missionModules, habitatModules, habitat: habitatModules.flat(), cabin };
    }
    const items = [...habitatItems, ...rocket.stages.map(stage => stage?.item).filter(id => typeof id === 'string')];
    const cabinIds = new Set(CABIN_GROUPS.flatMap(group => group[2]));
    const stages = rocket.stages.filter(stage => stage?.type === 'booster');
    const habitat = [...new Set(items.filter(id => !cabinIds.has(id)))];
    const missionModules = Math.max(1, Math.min(MAX_ROCKET_MODULES - 2 - stages.length, Math.ceil(habitat.length / ITEMS_PER_MISSION_MODULE)));
    const habitatModules = normalizeHabitatModules({ habitat }, missionModules, habitat);
    return {
      ...rocket, habitatId: HABITAT_ID,
      stages: stages.map(({ type, engine, tank }) => ({ type, engine, tank })),
      habitat: habitatModules.flat(),
      habitatModules,
      cabin: [...new Set([...cabin, ...items.filter(id => cabinIds.has(id))])],
      missionModules,
    };
  }
  const rocketNeedsReview = rocket => moduleCount(rocket) > MAX_ROCKET_MODULES
    || rocket.habitat.length > HABITAT_SLOTS(rocket) || rocket.cabin.length > CABIN_SLOTS()
    || rocket.habitat.some(id => DATA && !HABITAT_PARTS.includes(id))
    || rocket.cabin.some(id => !CABIN_GROUPS.some(group => group[2].includes(id)));
  const defaultRocket = () => (hasBuiltRocket() ? readyStarterRocket() : starterRocket());
  const state={screen:'menu',lobbyStep:'mode',difficulty:'normal',site:'jezero',detail:{kind:'crew',id:'helena'},rocket:defaultRocket(),sel:{kind:'booster'},tab:'engine'};
  const money = n => U.money(n);
  const number = (n, opts) => U.number(n, opts);
  const tonnes = kg => U.massTonnes(kg);
  const part = id => DATA?.parts[id];
  const spec = id => {
    const base = part(id)?.specs || {};
    const balance = globalThis.ASTRO_PROPULSION_BALANCE?.[id];
    return balance ? { ...base, ...balance } : base;
  };
  const warn = (id,key) => String(spec(id).sources?.[key]||'').includes('⚠')?` <span class="warn" title="${t('planner.metrics.sourcesDisagree')}">⚠</span>`:'';
  const partName = id => { const p = part(id); return p ? t(`parts.${id}.name`, { defaultValue: p.name }) : id; };
  const partRole = id => { const p = part(id); return p ? t(`parts.${id}.role`, { defaultValue: p.role || '' }) : ''; };
  const shortName = id => partName(id).replace(/\s*\(.*\)\s*$/,'');
  // Low-poly astronaut: flat polygons; s* = suit tones, c* = crew colour, v* = visor, d1 = dark gear.
  // When isGhost = true (left behind on Mars), backpack/chest equipment and legs/boots are removed and replaced by a translucent legless wavy ghost tail (👻).
  const astronaut = (person, isGhost = false) => `<svg class="astronaut${isGhost ? ' is-ghost' : ''}" style="--crew:${person.color}" viewBox="0 0 150 215" aria-hidden="true">${[
    ...(!isGhost ? [['d1','40,62 110,62 114,120 36,120']] : []),
    ...(isGhost ? [
      ['s1','50,138 75,138 75,196 61,180 46,194'],
      ['s2','75,138 100,138 104,194 89,180 75,196'],
      ['c2','49,128 101,128 100,142 50,142'],
    ] : [
      ['s1','52,138 74,138 72,170 54,170'],['s2','54,170 72,170 70,196 55,196'],['c2','55,165 71,165 70,176 56,176'],
      ['s2','98,138 76,138 78,170 96,170'],['s3','96,170 78,170 80,196 95,196'],['c2','95,165 79,165 80,176 94,176'],
      ['d1','50,196 72,196 73,206 46,206'],['d1','100,196 78,196 77,206 104,206'],
    ]),
    ['s1','52,64 75,64 75,140 50,140 44,108'],['s2','75,64 98,64 106,108 100,140 75,140'],['s3','98,64 106,108 86,92'],
    ['c2','49,128 101,128 100,138 50,138'],
    ...(!isGhost ? [['d1','62,84 88,84 90,108 60,108'],['c1','64,96 86,96 86,100 64,100'],['c1','75,87 78,90 75,93 72,90']] : []),
    ['c1','44,66 58,62 56,78 40,82'],['c2','92,62 106,66 110,82 94,78'],
    ['s2','40,68 54,70 50,104 36,102'],['s1','36,102 50,104 46,128 32,126'],['d1','31,126 47,128 46,140 33,140'],['c1','32,123 47,125 47,130 32,128'],
    ['s3','110,68 96,70 100,104 114,102'],['s2','114,102 100,104 104,128 118,126'],['d1','119,126 103,128 104,140 117,140'],['c1','118,123 103,125 103,130 118,128'],
    ['c1','58,69 92,69 96,80 54,80'],
    ['s2','106.4,29 88,10.6 62,10.6 43.6,29 43.6,55 62,73.4 88,73.4 106.4,55'],
    ['s1','75,42 62,10.6 43.6,29'],['s1','75,42 88,10.6 62,10.6'],['s1','75,42 43.6,29 43.6,55'],
    ['s3','75,42 106.4,29 106.4,55'],['s3','75,42 106.4,55 88,73.4'],
    ['v1','50,30 62,22 88,22 100,30 98,52 75,60 52,52'],['v2','50,30 62,22 88,22 52,52'],['v3','55,31 63,26 77,26 59,37']
  ].map(([c,p])=>`<polygon class="${c}" points="${p}"/>`).join('')}</svg>`;
  // Multiplayer (web/net.js, docs/multiplayer.md). Solo when the script or the server is missing.
  const net = window.ASTRO_NET || {enabled:false,mode:'solo',isHost:false,isGuest:false,peers:[],cached:{},available:()=>false,owns:()=>true,peerOf:()=>null,on:()=>()=>{},setPhase(){},setState(){},emit(){},act(){},start(){},getPlayerName:()=>'',setPlayerName:n=>n,isPlayerNameLocked:()=>false,sanitizePlayerName:n=>String(n||''),listRooms:async()=>({rooms:[]}),checkRoom:async()=>({exists:false}),getLeaderboard:async()=>({tab:'missions',entries:[]}),submitScore:async()=>({}),recordSoloScore:()=>false,getSoloLeaderboard:()=>({tab:'missions',entries:[]})};
  // The host tells the room which screen it is on; a guest follows (guestScreen) and never changes it alone.
  let lastCockpitGuideId = null;
  let syncAudioForScreen = () => {};
  const showScreen = (id, { localOnly = false } = {}) => {if(id==='menu'&&net.mode!=='solo'){void leaveRoomToMenu();return;}state.screen=id;$$('.screen').forEach(screen=>screen.classList.toggle('active',screen.id===id));window.scrollTo(0,0);if(id!=='cockpit'){lastCockpitGuideId=null;window.ASTRO_MINIGAME_GUIDE?.close('cockpit');window.ASTRO_COCKPIT_STATIONS?.unmount();}if(id!=='lobby'&&id!=='settings'&&(mpExpanded||editingPlayerName)){mpExpanded=false;editingPlayerName=false;syncMpExpansionUI();renderModeStep();renderLobbyStepper();}if(id==='planner'){renderPlanner();maybeAutoOpenWizard();}if(id==='lobby'&&state.lobbyStep==='mode'&&mpExpanded)refreshRoomBrowser();if(!localOnly)net.setPhase(id);lockGuest();syncAudioForScreen(id);};
  let settingsReturnScreen = 'menu';
  const openSettings = () => {
    if (document.pointerLockElement) document.exitPointerLock?.();
    settingsReturnScreen = state.screen;
    window.ASTRO_SETTINGS?.syncUI();
    showScreen('settings', { localOnly: true });
  };
  const settingsGear = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M10 1h4l.5 2.3 1.8.8 2-1.3 2.8 2.8-1.3 2 .8 1.8L23 10v4l-2.4.5-.8 1.8 1.3 2-2.8 2.8-2-1.3-1.8.8L14 23h-4l-.5-2.4-1.8-.8-2 1.3-2.8-2.8 1.3-2-.8-1.8L1 14v-4l2.4-.5.8-1.8-1.3-2 2.8-2.8 2 1.3 1.8-.8L10 1Zm2 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/></svg>';
  const makeSettingsShortcut = (id) => {
    const button = document.createElement('button');
    if (id) button.id = id;
    button.className = 'header-settings-shortcut';
    button.type = 'button';
    button.dataset.i18nAria = 'menu.settings';
    button.dataset.i18nTitle = 'menu.settings';
    button.setAttribute('aria-label', t('menu.settings'));
    button.title = t('menu.settings');
    button.innerHTML = settingsGear;
    button.addEventListener('click', openSettings);
    return button;
  };
  $$('.screen:not(#settings) .app-header').forEach(header => {
    const controls = header.querySelector('.header-side,.lobby-header-controls') || header;
    const guide = controls.querySelector('.wizard-toggle-btn');
    if (guide) controls.append(guide);
    controls.append(makeSettingsShortcut());
  });
  $('#surface .surface-site')?.append(makeSettingsShortcut('surface-settings-btn'));
  let toastTimer;
  const toast = (message, ms = 3500) => {const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),ms);};
  const contactEmail = 'sabor.pinguim@proton.me';
  async function copyContactEmail(){
    try{
      if(!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
      await navigator.clipboard.writeText(contactEmail);
    }catch{
      const field = document.createElement('textarea');
      field.value = contactEmail;
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.append(field);
      field.select();
      let copied = false;
      try{ copied = document.execCommand?.('copy') || false; }
      finally{ field.remove(); }
      if(!copied) return;
    }
    window.ASTRO_SFX?.emailCopied?.();
    toast(t('menu.emailCopied',{email:contactEmail}));
  }

  // Lobby: 5-step setup (01 Play mode → 02 Difficulty → 03 Destination → 04 Landing site → 05 Crew).
  // Guests skip steps 1–4 (host controls) and land straight on step 5 to pick a crew seat.
  const LOBBY_STEPS = ['mode', 'difficulty', 'destination', 'site', 'crew'];
  const crewNextMedia = window.matchMedia('(max-width:1100px)');
  const lobbyStepMeta = step => ({
    eyebrow: t(`lobby.setup.steps.${step}.eyebrow`),
    title: t(`lobby.setup.steps.${step}.title`),
    back: t(`lobby.setup.steps.${step}.back`),
    next: step === 'mode' ? null : t(`lobby.setup.steps.${step}.next`),
    hint: t(`lobby.setup.steps.${step}.hint`),
  });
  const formatSurfaceClock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  function setLobbyStep(step){
    const next = net.isGuest ? 'crew' : (LOBBY_STEPS.includes(step) ? step : 'mode');
    if (next !== 'mode') {
      mpExpanded = false;
      editingPlayerName = false;
    }
    state.lobbyStep = next;
    syncMpExpansionUI();
    renderModeStep();
    renderLobbyStepper();
    if(next==='mode'&&mpExpanded)refreshRoomBrowser();
    if(next==='site')window.dispatchEvent(new CustomEvent('astro:site',{detail:{id:state.site,focus:true,arrive:true}}));
    if(next==='crew')renderDetail();
  }
  function renderLobbyStepper(){
    const step = net.isGuest ? 'crew' : state.lobbyStep;
    const idx = LOBBY_STEPS.indexOf(step);
    const meta = lobbyStepMeta(step);
    $('#lobby-eyebrow').textContent = meta.eyebrow;
    $('#lobby-title').textContent = meta.title;
    $('#lobby-hint').textContent = net.isGuest ? t('lobby.setup.guestHint') : meta.hint;
    const back = $('#lobby-back');
    if(back && !net.isGuest){ back.textContent = (step === 'mode' && mpExpanded) ? t('lobby.setup.steps.difficulty.back') : meta.back; }
    LOBBY_STEPS.forEach(id => {
      const panel = $(`#lobby-step-${id}`);
      if(panel) panel.hidden = id !== step;
    });
    $$('#lobby-stepper [data-lobby-step]').forEach(tab => {
      const tStep = tab.dataset.lobbyStep, tIdx = LOBBY_STEPS.indexOf(tStep);
      const isActive = tStep === step, isDone = tIdx < idx;
      tab.classList.toggle('active', isActive);
      tab.classList.toggle('done', isDone);
      tab.toggleAttribute('aria-current', isActive);
      if(isActive) tab.setAttribute('aria-current', 'step');
      tab.disabled = net.isGuest && tStep !== 'crew';
    });
    $('#step-summary-mode').textContent = net.mode !== 'solo'
      ? `${t('lobby.room.coop')} · ${net.code}`
      : (mpExpanded ? t('lobby.setup.mpTitle') : t('lobby.setup.soloTitle'));
    $('#step-summary-difficulty').textContent = difficulty[state.difficulty].label;
    $('#step-summary-destination').textContent = worldName(state.world || 'mars');
    $('#step-summary-site').textContent = SITES_INFO[state.site].name;
    $('#step-summary-crew').textContent = t('lobby.setup.crewSummary', { count: playerCount() });
    const nextBtn = $('#lobby-next');
    if(nextBtn){
      const inlineCrewNext = step === 'crew' && crewNextMedia.matches;
      const nextContainer = inlineCrewNext ? $('#crew-next-slot') : $('#lobby-foot-actions');
      if(nextBtn.parentElement !== nextContainer) nextContainer.append(nextBtn);
      $('#lobby').classList.toggle('crew-next-inline', inlineCrewNext);
      const showNext = !!meta.next;
      nextBtn.hidden = !showNext;
      if(showNext){
        if(net.isGuest){
          nextBtn.disabled = true;
          nextBtn.textContent = t('common.waitingForHost');
        }else if(step === 'destination' && state.world !== 'mars'){
          nextBtn.disabled = true;
          nextBtn.textContent = t('common.unavailable');
        }else{
          nextBtn.disabled = false;
          nextBtn.textContent = meta.next;
        }
      }
    }
  }
  crewNextMedia.addEventListener('change', renderLobbyStepper);
  function selectSite(id, focus = true){
    if(!SITES_INFO[id]) return;
    if(!net.isGuest){
      state.site = id;
      if(focus) window.ASTRO_SFX?.moduleStep?.(1);
    }
    renderSiteStep();
    renderLobby();
    window.dispatchEvent(new CustomEvent('astro:site', { detail: { id: state.site, focus } }));
  }
  function renderSiteStep(){
    const cards = $('#site-cards'), site = SITES_INFO[state.site];
    if(cards){
      cards.innerHTML = Object.entries(SITES_INFO).map(([id, s]) => {
        const selected = state.site === id;
        return `<button type="button" class="site-card" data-site="${id}" role="radio" aria-checked="${selected}" aria-pressed="${selected}" ${net.isGuest?'aria-disabled="true"':''}>
          <span class="site-card-media">
            <img class="site-photo" src="assets/sites/${id}.png" alt="${esc(t('lobby.sitePhotoAlt', { name: s.name }))}">
            <span class="site-card-badges">
              <span class="tag">HiRISE · ${esc(U.distanceKm(1.5))}</span>
              <span class="tag">${s.coords}</span>
            </span>
            <span class="site-walk" aria-hidden="true"><small>${esc(t('lobby.walkArea', { dist: U.distanceM(512, 0) }))}</small></span>
          </span>
          <span class="site-card-body">
            <span class="site-card-head"><h4>${s.name}</h4></span>
            <span class="site-card-meta">${s.mission} · ${s.tag}</span>
            <p>${s.desc}</p>
          </span>
        </button>`;
      }).join('');
      $$('#site-cards [data-site]').forEach(btn => btn.addEventListener('click', () => {
        if(net.isGuest) return;
        selectSite(btn.dataset.site, true);
        $(`#site-cards [data-site="${state.site}"]`)?.focus({preventScroll:true});
      }));
    }
    const coords = $('#mars-globe-coords'); if(coords) coords.textContent = `${site.name.toUpperCase()} · ${site.coords}`;
    const readout = $('#crew-site-readout'); if(readout) readout.textContent = `${worldName('mars')} · ${site.name}`;
    $$('#mars-pins [data-mars-pin]').forEach(pin => {
      const on = pin.dataset.marsPin === state.site;
      pin.classList.toggle('selected', on);
      pin.setAttribute('aria-pressed', String(on));
    });
  }
  const ROBOT_ICON = `<svg viewBox="0 0 44 38" aria-hidden="true"><polygon points="20,4 24,4 23,11 21,11" fill="#B9B0CE"/><polygon points="22,0 26,3 22,6 18,3" fill="#F59E0B"/><polygon points="22,0 22,6 18,3" fill="#FCE8A6"/><polygon points="1,18 6,16 6,28 1,26" fill="#F59E0B"/><polygon points="43,18 38,16 38,28 43,26" fill="#E04F26"/><polygon points="9,10 35,10 38,14 38,31 34,35 10,35 6,31 6,14" fill="#9D95B8"/><polygon points="9,10 22,10 22,35 10,35 6,31 6,14" fill="#DCD6EC"/><polygon points="10,14 34,14 34,25 10,25" fill="#17183B"/><polygon points="13,17 19,17 19,22 13,22" fill="#7EDAC2"/><polygon points="25,17 31,17 31,22 25,22" fill="#7EDAC2"/><polygon points="13,28 31,28 31,32 13,32" fill="#17183B"/><polygon points="16,28 18,28 18,32 16,32" fill="#B9B0CE"/><polygon points="21,28 23,28 23,32 21,32" fill="#B9B0CE"/><polygon points="26,28 28,28 28,32 26,32" fill="#B9B0CE"/></svg>`;
  const COOP_ICON = `<svg viewBox="0 0 44 34" aria-hidden="true"><polygon points="22,2 30,10 22,18 14,10" fill="#F59E0B"/><polygon points="22,2 26,10 22,18 14,10" fill="#FCE8A6"/><polygon points="8,16 16,24 8,32 0,24" fill="#7EDAC2"/><polygon points="36,16 44,24 36,32 28,24" fill="#1FA2FF"/><polygon points="14,13 18,16 12,22 9,19" fill="#9B5DE5"/><polygon points="30,13 35,19 32,22 26,16" fill="#9B5DE5"/></svg>`;
  const PENCIL_ICON = '<svg class="pencil-icon" viewBox="0 0 16 16" aria-hidden="true"><polygon points="11.5,1.5 14.5,4.5 5.5,13.5 2,14 2.5,10.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter"/><line x1="9.5" y1="3.5" x2="12.5" y2="6.5" stroke="currentColor" stroke-width="1.5"/></svg>';
  const browserState = { status: 'idle', rooms: [], fetchedAt: 0 };
  let draftRoomName = '', draftRoomPassword = '', draftRoomPrivate = false, draftJoinCode = '', draftPlayerName = '';
  const EYE_OPEN_ICON = '<svg class="mp-eye-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12 7 6h10l5 6-5 6H7Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter"/><polygon points="12,9 15,12 12,15 9,12" fill="currentColor"/></svg>';
  const EYE_CLOSED_ICON = '<svg class="mp-eye-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12 7 6h10l5 6-5 6H7Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter"/><path d="M4 4 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"/></svg>';
  function syncPasswordToggle(input, btn) {
    if (!input || !btn) return;
    const shown = input.type === 'text';
    const label = t(shown ? 'lobby.roomBrowser.hidePassword' : 'lobby.roomBrowser.showPassword');
    btn.setAttribute('aria-pressed', String(shown));
    btn.setAttribute('aria-label', label);
    btn.title = label;
    btn.innerHTML = shown ? EYE_CLOSED_ICON : EYE_OPEN_ICON;
  }
  function bindPasswordToggle(input, btn) {
    if (!input || !btn) return;
    syncPasswordToggle(input, btn);
    if (btn.dataset.pwBound) return;
    btn.dataset.pwBound = '1';
    btn.addEventListener('click', () => {
      input.type = input.type === 'password' ? 'text' : 'password';
      syncPasswordToggle(input, btn);
      input.focus();
    });
  }
  let editingPlayerName = false;
  let mpTab = 'browse'; // 'browse' | 'create'
  let mpExpanded = false;
  let soloSelected = false;
  const formatRoomName = raw => {
    const s = String(raw || '').trim();
    const m = s.match(/^(.+)'s Crew$/i);
    return m ? t('lobby.room.defaultName', { name: m[1].trim() }) : s;
  };

  function syncMpExpansionUI() {
    const netReady = net.enabled && net.available();
    const expanded = Boolean(mpExpanded && state.lobbyStep === 'mode' && netReady && net.mode === 'solo');
    $('#mode-grid')?.classList.toggle('mp-expanded', expanded);
    $('#lobby-step-mode')?.classList.toggle('mp-expanded', expanded);
    const soloCard = $('[data-mode-card="solo"]'), mpCard = $('[data-mode-card="multiplayer"]');
    if (soloCard) {
      if (expanded) soloCard.setAttribute('aria-hidden', 'true');
      else soloCard.removeAttribute('aria-hidden');
      soloCard.inert = expanded;
      soloCard.classList.toggle('selected', soloSelected && net.mode === 'solo' && !expanded);
    }
    mpCard?.classList.toggle('selected', expanded || net.mode !== 'solo');
    const modeTitle = $('#lobby-step-mode .dossier-title');
    if (modeTitle) {
      modeTitle.textContent = expanded ? t('lobby.setup.mpTitle') : t('lobby.setup.modeHeading');
    }
    return expanded;
  }

  function setMpExpanded(open, { focus = false } = {}) {
    const netReady = net.enabled && net.available();
    const next = Boolean(open && netReady && net.mode === 'solo');
    if (!next) editingPlayerName = false;
    mpExpanded = next;
    syncMpExpansionUI();
    renderLobbyStepper();
    renderModeStep();
    if (next) {
      refreshRoomBrowser();
      if (focus) ($('#mp-player-name') || $('#mp-name-edit') || $('#lobby-back'))?.focus();
    } else if (focus) {
      $('#mode-mp-btn')?.focus();
    }
  }

  function syncMpTab() {
    const mpVis = $('#mode-mp-visual');
    if (!mpVis) return;
    $$('[data-mp-tab]', mpVis).forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.mpTab === mpTab));
    });
    $('.mp-col-browse', mpVis)?.classList.toggle('is-active-pane', mpTab === 'browse');
    $('.mp-col-create', mpVis)?.classList.toggle('is-active-pane', mpTab === 'create');
  }

  function ensurePlayerName() {
    if (net.isPlayerNameLocked?.() && !editingPlayerName) return net.getPlayerName();
    const input = $('#mp-player-name');
    const raw = input ? input.value : draftPlayerName;
    const clean = net.sanitizePlayerName ? net.sanitizePlayerName(raw) : String(raw || '').trim();
    if (clean.length < 2) {
      toast(t('lobby.roomBrowser.nameRequired'));
      input?.focus();
      return null;
    }
    const saved = net.setPlayerName?.(clean, editingPlayerName) || clean;
    editingPlayerName = false;
    draftPlayerName = saved;
    renderModeStep();
    return saved;
  }

  function promptRoomPassword(code) {
    const dlg = $('#room-password-dialog'), input = $('#room-pw-input'), form = $('#room-pw-form'), cancel = $('#room-pw-cancel'), desc = $('#room-pw-desc');
    if (!dlg || !input || !form) return Promise.resolve(null);
    desc.textContent = t('lobby.roomBrowser.passwordDesc', { code: String(code || '').toUpperCase() });
    input.value = '';
    input.type = 'password';
    bindPasswordToggle(input, $('#room-pw-toggle'));
    return new Promise(resolve => {
      let settled = false;
      const done = val => {
        if (settled) return;
        settled = true;
        form.removeEventListener('submit', onSubmit);
        cancel?.removeEventListener('click', onCancel);
        dlg.removeEventListener('cancel', onCancel);
        dlg.removeEventListener('click', onBackdrop);
        if (dlg.open) dlg.close();
        resolve(val);
      };
      const onSubmit = e => { e.preventDefault(); done(input.value); };
      const onCancel = e => { e.preventDefault(); done(null); };
      const onBackdrop = e => { if (e.target === dlg) done(null); };
      form.addEventListener('submit', onSubmit);
      cancel?.addEventListener('click', onCancel);
      dlg.addEventListener('cancel', onCancel);
      dlg.addEventListener('click', onBackdrop);
      if (!dlg.open) dlg.showModal();
      input.focus();
    });
  }

  function promptLeaveRoom() {
    const dlg = $('#room-leave-dialog'), cancel = $('#room-leave-cancel'), confirm = $('#room-leave-confirm'), desc = $('#room-leave-desc');
    if (!dlg || !confirm) return Promise.resolve(true);
    const code = String(net.code || '').toUpperCase();
    if (desc) desc.textContent = t(net.isHost ? 'lobby.room.leaveHostDesc' : 'lobby.room.leaveGuestDesc', { code });
    return new Promise(resolve => {
      let settled = false;
      const done = ok => {
        if (settled) return;
        settled = true;
        confirm.removeEventListener('click', onConfirm);
        cancel?.removeEventListener('click', onCancel);
        dlg.removeEventListener('cancel', onCancel);
        dlg.removeEventListener('click', onBackdrop);
        if (dlg.open) dlg.close();
        resolve(ok);
      };
      const onConfirm = () => done(true);
      const onCancel = e => { e.preventDefault(); done(false); };
      const onBackdrop = e => { if (e.target === dlg) done(false); };
      confirm.addEventListener('click', onConfirm);
      cancel?.addEventListener('click', onCancel);
      dlg.addEventListener('cancel', onCancel);
      dlg.addEventListener('click', onBackdrop);
      if (!dlg.open) dlg.showModal();
      confirm.focus();
    });
  }

  let leavingRoomToMenu = false;
  async function leaveRoomToMenu() {
    if (leavingRoomToMenu) return;
    if (!net.enabled || net.mode === 'solo') { showScreen('menu'); return; }
    leavingRoomToMenu = true;
    let confirmed;
    try { confirmed = await promptLeaveRoom(); } finally { leavingRoomToMenu = false; }
    if (!confirmed) return;
    SIM?.leaveMission?.();
    net.leave();
    draftRoomPassword = '';
    state.lobbyStep = 'mode';
    forgetRoomLink();
    showScreen('menu');
  }
  // Drops ?room= from the address, so a reload does not join that room again.
  function forgetRoomLink() {
    try {
      const u = new URL(location.href);
      if (u.searchParams.has('room')) {
        u.searchParams.delete('room');
        history.replaceState(null, '', u.pathname + u.search + u.hash);
      }
    } catch {}
  }

  async function joinRoomWithPrompt(rawCode, needsPassword = false, skipNameCheck = false) {
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) return;
    if (!skipNameCheck && !ensurePlayerName()) return;
    let password;
    if (needsPassword) {
      password = await promptRoomPassword(code);
      if (password === null) return;
    }
    try {
      await enterRoom(() => net.join(code, password ? { password } : {}), undefined, true);
    } catch (err) {
      if (err?.code === 'password-required') {
        const pw = await promptRoomPassword(code);
        if (pw !== null) await enterRoom(() => net.join(code, { password: pw }));
      } else {
        toast(net.message(err));
      }
    }
  }

  function paintRoomBrowser() {
    const list = $('#room-browser-list');
    if (!list) return;
    if (browserState.status === 'loading') {
      list.innerHTML = `<div class="room-browser-empty">${t('lobby.roomBrowser.loading')}</div>`;
      return;
    }
    if (browserState.status === 'offline') {
      list.innerHTML = `<div class="room-browser-empty">${t('lobby.roomBrowser.offline')}</div>`;
      return;
    }
    if (!browserState.rooms.length) {
      list.innerHTML = `<div class="room-browser-empty">${t('lobby.roomBrowser.empty')}</div>`;
      return;
    }
    list.innerHTML = browserState.rooms.map(rm => {
      const siteTag = rm.site && SITES_INFO[rm.site] ? SITES_INFO[rm.site].name : '';
      const diffTag = rm.difficulty && difficulty[rm.difficulty] ? difficulty[rm.difficulty].label : '';
      const host = rm.hostName ? esc(t('lobby.roomBrowser.hostLabel', { name: rm.hostName })) : esc(rm.code);
      return `<div class="room-browser-item">
        <div class="room-browser-info">
          <strong>${esc(rm.name || rm.code)}</strong>
          <div class="room-browser-meta">
            <span>${esc(rm.code)}</span><span>· ${host}</span>
            <span class="tag">${esc(t('lobby.roomBrowser.slots', { players: rm.players, max: rm.maxPlayers }))}</span>
            ${siteTag ? `<span class="tag">${esc(siteTag)}</span>` : ''}
            ${diffTag ? `<span class="tag">${esc(diffTag)}</span>` : ''}
            ${rm.hasPassword ? `<span class="tag">${t('lobby.roomBrowser.lockedBadge')}</span>` : ''}
          </div>
        </div>
        <button class="button secondary" type="button" data-join-room="${esc(rm.code)}" data-join-locked="${rm.hasPassword ? '1' : ''}" ${rm.players >= rm.maxPlayers ? 'disabled' : ''}>${t('lobby.roomBrowser.joinBtn')}</button>
      </div>`;
    }).join('');
    $$('[data-join-room]', list).forEach(btn => btn.addEventListener('click', () => {
      joinRoomWithPrompt(btn.dataset.joinRoom, btn.dataset.joinLocked === '1');
    }));
  }

  async function refreshRoomBrowser(force = false) {
    if (!net.enabled || !net.available?.() || net.mode !== 'solo') return;
    if (!force && browserState.status === 'ok' && Date.now() - browserState.fetchedAt < 2500) {
      paintRoomBrowser();
      return;
    }
    browserState.status = 'loading';
    paintRoomBrowser();
    try {
      const data = await net.listRooms();
      browserState.rooms = Array.isArray(data?.rooms) ? data.rooms : [];
      browserState.status = 'ok';
      browserState.fetchedAt = Date.now();
    } catch {
      browserState.status = 'offline';
    }
    paintRoomBrowser();
  }

  function renderModeStep(){
    const soloVis = $('#mode-solo-visual'), mpVis = $('#mode-mp-visual'), mpCta = $('#mode-mp-cta'), mpFoot = $('#mode-mp-foot');
    if(!mpCta || !mpFoot || !mpVis) return;
    const langCode = window.ASTRO_I18N?.language || 'en';
    if(soloVis && soloVis.dataset.lang !== langCode){
      soloVis.dataset.lang = langCode;
      soloVis.innerHTML = `<div class="mode-figure-group"><span class="mode-badge-top is-player">${esc(t('lobby.setup.helenaYou'))}</span><div class="mode-avatar is-hero" style="--crew:${crew[0].color}">${astronaut(crew[0])}</div></div><span class="mode-plus">+</span><div class="mode-figure-group"><span class="mode-badge-top is-ai">${ROBOT_ICON} ${esc(t('lobby.setup.aiCrewBadge'))}</span><div class="mode-trio">${crew.slice(1).map(p=>`<div class="mode-avatar" style="--crew:${p.color}">${astronaut(p)}</div>`).join('')}</div></div>`;
    }
    const soloBtn = $('#mode-solo-btn');
    if(soloBtn) soloBtn.textContent = net.isHost ? t('lobby.roomBrowser.switchSoloBtn') : t('lobby.roomBrowser.playSoloBtn');

    const netReady = net.enabled && net.available();
    if (!netReady || net.mode !== 'solo') {
      mpExpanded = false;
      editingPlayerName = false;
    }
    const expanded = syncMpExpansionUI();
    if (state.lobbyStep === 'mode' && !net.isGuest) {
      const back = $('#lobby-back');
      if (back) back.textContent = expanded ? t('lobby.setup.steps.difficulty.back') : lobbyStepMeta('mode').back;
    }
    const lockedName = net.isPlayerNameLocked?.() ? net.getPlayerName() : '';
    const viewKey = `${netReady}|${net.mode}|${net.code || ''}|${langCode}|${expanded}|${lockedName}|${editingPlayerName}`;

    if(!netReady){
      mpVis.classList.remove('is-expanded');
      mpVis.setAttribute('aria-hidden', 'true');
      if(mpCta.dataset.viewKey !== viewKey){
        mpCta.dataset.viewKey = viewKey;
        mpVis.innerHTML = `<div class="mode-figure-group"><span class="mode-badge-top">${COOP_ICON} ${esc(t('lobby.setup.coopSquadBadge'))}</span><div class="mode-squad">${crew.map(p=>`<div class="mode-avatar" style="--crew:${p.color}">${astronaut(p)}</div>`).join('')}</div></div>`;
        mpCta.innerHTML = `<button class="button amber" type="button" disabled>${esc(t('lobby.roomBrowser.createBtn'))}</button>`;
        mpFoot.innerHTML = `<span class="mode-foot-note">${esc(t('lobby.room.noServer'))}</span>`;
      }
      return;
    }

    if(net.mode === 'solo' && !expanded){
      mpVis.classList.remove('is-expanded');
      mpVis.setAttribute('aria-hidden', 'true');
      if(mpCta.dataset.viewKey !== viewKey){
        mpCta.dataset.viewKey = viewKey;
        mpVis.innerHTML = `<div class="mode-figure-group"><span class="mode-badge-top">${COOP_ICON} ${esc(t('lobby.setup.coopSquadBadge'))}</span><div class="mode-squad">${crew.map(p=>`<div class="mode-avatar" style="--crew:${p.color}">${astronaut(p)}</div>`).join('')}</div></div>`;
        mpCta.innerHTML = `<button class="button amber" type="button" id="mode-mp-btn">${esc(t('lobby.roomBrowser.playMpBtn'))}</button>`;
        mpFoot.innerHTML = '';
        $('#mode-mp-btn').addEventListener('click', () => setMpExpanded(true, { focus: true }));
      }
      return;
    }

    if(net.mode === 'solo' && expanded){
      mpVis.classList.add('is-expanded');
      mpVis.setAttribute('aria-hidden', 'false');
      if(mpCta.dataset.viewKey !== viewKey){
        mpCta.dataset.viewKey = viewKey;
        const nameLocked = !!net.isPlayerNameLocked?.();
        const savedName = nameLocked ? net.getPlayerName() : draftPlayerName;
        mpVis.innerHTML = `
          <div class="mp-expanded-top">
            <span class="mp-compact-heading"><strong>${esc(t('lobby.setup.mpTag'))}</strong><span>${esc(t('lobby.setup.mpEyebrow'))}</span></span>
            <div class="mp-name-bar">
              ${nameLocked && !editingPlayerName
                ? `<span class="micro">${esc(t('lobby.roomBrowser.playerNameLabel'))}</span><strong class="mp-name-locked" id="mp-name-locked-display" title="${esc(t('lobby.roomBrowser.editName'))}">${esc(savedName)}</strong><button class="button mp-name-edit-btn" type="button" id="mp-name-edit" aria-label="${esc(t('lobby.roomBrowser.editName'))}" title="${esc(t('lobby.roomBrowser.editName'))}">${PENCIL_ICON}<span class="mp-name-edit-label">${esc(t('lobby.roomBrowser.editNameBtn'))}</span></button>`
                : `<label for="mp-player-name">${esc(t('lobby.roomBrowser.playerNameLabel'))}</label><input class="mp-input" id="mp-player-name" maxlength="20" autocomplete="nickname" value="${esc(editingPlayerName ? draftPlayerName : savedName)}" placeholder="${esc(t('lobby.roomBrowser.playerNamePlaceholder'))}">${editingPlayerName ? `<button class="button amber mp-name-save-btn" type="button" id="mp-name-save">${esc(t('lobby.roomBrowser.confirmNameBtn'))}</button>` : ''}`}
            </div>
          </div>
          <div class="segmented mp-tabs mp-mobile-only" role="group" aria-label="${esc(t('lobby.roomBrowser.tabsAria'))}">
            <button type="button" data-mp-tab="browse" aria-pressed="${mpTab === 'browse'}">${esc(t('lobby.roomBrowser.tabBrowse'))}</button>
            <button type="button" data-mp-tab="create" aria-pressed="${mpTab === 'create'}">${esc(t('lobby.roomBrowser.tabCreate'))}</button>
          </div>
          <div class="mp-expanded-grid">
            <section class="mp-col mp-col-browse" aria-label="${esc(t('lobby.roomBrowser.tabBrowse'))}">
              <div class="mp-col-head mp-browser-head">
                <span class="micro mp-col-title"><svg class="mp-section-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#367DB7"/><path d="M4 9 7 5l3 1 1 3-3 2-1 4-3-1Zm9-7 4 2 1 3-3 2-3-2Zm5 9 4 1-1 5-4 4-3-2 1-4-2-2Z" fill="#7EDAC2"/><path d="M3 12h18M12 2c-3 3-4 7-4 10s1 7 4 10m0-20c3 3 4 7 4 10s-1 7-4 10" fill="none" stroke="#D7ECF7" stroke-width=".8" opacity=".65"/><circle cx="12" cy="12" r="10" fill="none" stroke="#FCE8A6" stroke-width="1.3"/></svg><span>${esc(t('lobby.roomBrowser.openRooms'))}</span></span>
                <button class="button quiet" type="button" id="room-browser-refresh"><span aria-hidden="true">↻</span> ${esc(t('lobby.roomBrowser.refresh'))}</button>
              </div>
              <div class="room-browser-list" id="room-browser-list" aria-live="polite"></div>
              <div class="mp-col-foot">
                <label class="micro" for="mode-room-code">${esc(t('lobby.roomBrowser.joinByCodeLabel'))}</label>
                <div class="mode-join-row">
                  <input id="mode-room-code" maxlength="4" value="${esc(draftJoinCode)}" placeholder="${esc(t('lobby.room.codePlaceholder'))}" aria-label="${esc(t('lobby.room.codeAria'))}" autocomplete="off">
                  <button class="button" type="button" id="mode-join-btn">${esc(t('lobby.roomBrowser.joinBtn'))}</button>
                </div>
              </div>
            </section>
            <section class="mp-col mp-col-create" aria-label="${esc(t('lobby.roomBrowser.createSection'))}">
              <div class="mp-col-head">
                <span class="micro mp-col-title"><svg class="mp-section-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1 22 6.5v11L12 23 2 17.5v-11Z" fill="#F59E0B"/><path d="M12 1 22 6.5 12 12 2 6.5Z" fill="#FCE8A6"/><path d="M12 6v12M6 12h12" fill="none" stroke="#11071F" stroke-width="3" stroke-linecap="square"/></svg><span>${esc(t('lobby.roomBrowser.createSection'))}</span></span>
              </div>
              <div class="mp-create-panel">
                <input class="mp-input" id="mp-room-name" maxlength="32" autocomplete="off" value="${esc(draftRoomName)}" aria-label="${esc(t('lobby.roomBrowser.roomNameAria'))}" placeholder="${esc(t('lobby.roomBrowser.roomNamePlaceholder'))}">
                <div class="mp-pass-wrap">
                  <input class="mp-input" id="mp-room-password" type="password" maxlength="32" autocomplete="new-password" value="${esc(draftRoomPassword)}" aria-label="${esc(t('lobby.roomBrowser.passwordAria'))}" placeholder="${esc(t('lobby.roomBrowser.passwordPlaceholder'))}">
                  <button class="mp-pass-toggle" id="mp-room-password-toggle" type="button" aria-pressed="false" aria-label="${esc(t('lobby.roomBrowser.showPassword'))}"></button>
                </div>
                <label class="mp-check"><input type="checkbox" id="mp-room-private" ${draftRoomPrivate ? 'checked' : ''}><span>${esc(t('lobby.roomBrowser.privateToggle'))}</span></label>
                <span class="mode-foot-note">${esc(t('lobby.roomBrowser.createHint'))}</span>
                <button class="button amber" type="button" id="mode-create-btn">${esc(t('lobby.roomBrowser.createBtn'))}</button>
              </div>
            </section>
          </div>`;
        mpCta.innerHTML = '';
        mpFoot.innerHTML = '';

        if (nameLocked && !editingPlayerName) {
          const startEditName = () => {
            editingPlayerName = true;
            draftPlayerName = net.getPlayerName();
            renderModeStep();
            const inp = $('#mp-player-name');
            inp?.focus();
            inp?.select();
          };
          $('#mp-name-edit').addEventListener('click', startEditName);
          $('#mp-name-locked-display')?.addEventListener('click', startEditName);
        } else {
          const nameInput = $('#mp-player-name');
          nameInput.addEventListener('input', e => { draftPlayerName = e.target.value; });
          if (editingPlayerName) {
            $('#mp-name-save').addEventListener('click', () => { ensurePlayerName(); });
            nameInput.addEventListener('keydown', e => {
              if (e.key === 'Enter') { e.preventDefault(); ensurePlayerName(); }
              else if (e.key === 'Escape') {
                editingPlayerName = false;
                draftPlayerName = net.getPlayerName();
                renderModeStep();
              }
            });
          }
        }
        $$('[data-mp-tab]', mpVis).forEach(btn => btn.addEventListener('click', () => {
          if(mpTab === btn.dataset.mpTab) return;
          mpTab = btn.dataset.mpTab;
          syncMpTab();
        }));
        $('#mode-room-code').addEventListener('input', e => { draftJoinCode = e.target.value; });
        $('#room-browser-refresh').addEventListener('click', () => refreshRoomBrowser(true));
        $('#mode-join-btn').addEventListener('click', () => joinRoomWithPrompt($('#mode-room-code').value));
        $('#mode-room-code').addEventListener('keydown', e => { if(e.key === 'Enter') $('#mode-join-btn').click(); });
        $('#mp-room-name').addEventListener('input', e => { draftRoomName = e.target.value; });
        $('#mp-room-password').addEventListener('input', e => { draftRoomPassword = e.target.value; });
        bindPasswordToggle($('#mp-room-password'), $('#mp-room-password-toggle'));
        $('#mp-room-private').addEventListener('change', e => { draftRoomPrivate = e.target.checked; });
        $('#mode-create-btn').addEventListener('click', () => {
          if (!ensurePlayerName()) return;
          const typedName = $('#mp-room-name').value.trim();
          const pName = net.getPlayerName?.() || '';
          enterRoom(() => net.create('lobby', {
            name: typedName || (pName ? t('lobby.room.defaultName', { name: pName }) : ''),
            password: $('#mp-room-password').value,
            isPrivate: $('#mp-room-private').checked,
          }), () => { draftRoomPassword = ''; setLobbyStep('difficulty'); });
        });
      }
      syncMpTab();
      paintRoomBrowser();
      if(browserState.status === 'idle') refreshRoomBrowser();
      return;
    }

    mpVis.classList.remove('is-expanded');
    mpVis.setAttribute('aria-hidden', 'true');
    if(mpCta.dataset.viewKey !== viewKey){
      mpCta.dataset.viewKey = viewKey;
      mpVis.innerHTML = `<div class="mode-figure-group"><span class="mode-badge-top">${COOP_ICON} ${esc(t('lobby.setup.coopSquadBadge'))}</span><div class="mode-squad">${crew.map(p=>`<div class="mode-avatar" style="--crew:${p.color}">${astronaut(p)}</div>`).join('')}</div></div>`;
      mpCta.innerHTML = `<button class="button amber" type="button" id="mode-continue-room">${t('lobby.roomBrowser.continueHostBtn')}</button>`;
      const roomLabel = formatRoomName(net.roomName);
      mpFoot.innerHTML = `<div class="mode-room-active">
        <span class="micro">${t('lobby.room.label')}</span>
        <strong class="room-code">${esc(net.code)}</strong>
        ${roomLabel ? `<span class="tag">${esc(roomLabel)}</span>` : ''}
        ${net.hasPassword ? `<span class="tag">${t('lobby.roomBrowser.lockedBadge')}</span>` : ''}
        ${net.isPrivate ? `<span class="tag">${t('lobby.roomBrowser.privateBadge')}</span>` : ''}
        <button class="button quiet" type="button" id="mode-copy-btn">${t('lobby.roomBrowser.copyLinkShort')}</button>
        <button class="button primary mode-leave-btn" type="button" id="mode-leave-btn">${t('lobby.room.leave')}</button>
      </div>`;
      $('#mode-copy-btn').addEventListener('click', async () => { try{ await navigator.clipboard.writeText(net.link); toast(t('lobby.room.linkCopied')); } catch { prompt(t('lobby.room.copyPrompt'), net.link); } });
      $('#mode-continue-room').addEventListener('click', () => setLobbyStep('difficulty'));
      $('#mode-leave-btn').addEventListener('click', () => { leaveRoomToMenu(); });
    }
  }
  function renderDifficultyStep(){
    const grid = $('#difficulty-buttons');
    if(!grid) return;
    grid.innerHTML = ['easy', 'normal', 'hard'].map(id => {
      const lv = difficulty[id], selected = state.difficulty === id;
      const rulesLabel = t(`difficulty.${id}.rulesLong`);
      return `<button type="button" class="difficulty-card" data-difficulty="${id}" role="radio" aria-checked="${selected}" aria-pressed="${selected}" title="${esc(lv.about)}" style="--diff-accent:${lv.accent}" ${net.isGuest?'aria-disabled="true"':''}>
        <div class="difficulty-portrait" aria-hidden="true"><img src="assets/models/portraits/nancy-${id}.png" alt=""></div>
        <div class="difficulty-card-copy">
          <div class="difficulty-card-head"><span class="tag">${lv.tagline}</span><span class="diff-check">${selected?t('lobby.setup.selected'):t('lobby.setup.choose')}</span></div>
          <h4>${lv.label}</h4>
          <ul class="setup-specs">
            <li><span>${t('lobby.setup.specBudget')}</span><strong>${money(budgetOf(id))}</strong></li>
            <li><span>${t('lobby.setup.specEvaWindow')}</span><strong>${formatSurfaceClock(lv.surfaceS)}</strong></li>
            <li><span>${t('lobby.setup.specRules')}</span><strong>${rulesLabel}</strong></li>
          </ul>
        </div>
      </button>`;
    }).join('');
    $$('#difficulty-buttons [data-difficulty]').forEach(button => button.addEventListener('click', () => {
      if(net.isGuest) return;
      setDifficulty(button.dataset.difficulty);
      window.ASTRO_SFX?.moduleStep?.(1);
      syncSetup();
      $(`#difficulty-buttons [data-difficulty="${state.difficulty}"]`)?.focus({preventScroll:true});
    }));
  }
  function renderLobby(){
    const site=SITES_INFO[state.site];
    $('#planner-mission').textContent=t('common.missionPrefix',{name:site.mission});
    $$('[data-site]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.site===state.site)));
    $('#crew-count').textContent=t('lobby.crewCount',{count:playerCount()});
    $('#crew-grid').innerHTML=crew.map(p=>{const seat=seatStatus(p.id),picked=state.detail.kind==='crew'&&state.detail.id===p.id;
      const statusHtml=seat.roleText?`<span class="status ${seat.player?'player':''}"><span class="dot"></span>${esc(seat.roleText)}</span>`:'';
      const actionHtml=seat.player&&seat.playerName?`<div class="crew-actions"><span class="crew-player-tag">${esc(seat.playerName)}</span></div>`:'';
      return `<article class="crew-card ${picked?'selected':''}" data-pick="${p.id}" tabindex="0" role="button" aria-label="${esc(p.name)}" aria-pressed="${picked}" style="--crew:${p.color}"><div class="crew-stage">${astronaut(p)}</div><div class="crew-info"><h4 class="crew-name">${p.name}</h4><span class="crew-role">${p.role}</span>${statusHtml}</div>${actionHtml}</article>`;}).join('');
    $$('#crew-grid [data-pick]').forEach(card=>{
      const select=()=>{state.detail={kind:'crew',id:card.dataset.pick};renderLobby();$(`#crew-grid [data-pick="${card.dataset.pick}"]`)?.focus();};
      card.addEventListener('click',e=>{if(!e.target.closest('button'))select();});
      card.addEventListener('keydown',e=>{if(e.target===card&&(e.key==='Enter'||e.key===' ')){e.preventDefault();select();}});
    });
    renderModeStep();renderDifficultyStep();renderSiteStep();renderRoom();renderLobbyStepper();renderDetail();syncSetup();
  }
  // Who plays each crew member: in multiplayer, the room's peers (or NPC for free seats); in solo, all 4 crew members are controlled by the player so no player/NPC assignment is shown on cards.
  function seatStatus(id){
    if(net.mode==='solo'){
      return {player:false,playerName:'',roleText:'',text:''};
    }
    const peer=net.peerOf(id);
    if(!peer){const npc=t('lobby.aiNpc');return {player:false,playerName:'',roleText:npc,text:npc};}
    const pName=net.sanitizePlayerName?.(peer.meta?.name)||'';
    const roleText=(peer.host?t('lobby.seatHost'):t('lobby.seatPlayer'))+(peer.online?'':t('lobby.seatOffline'))+(peer.id===net.you.id?t('lobby.seatYou'):'');
    const displayPlayer=pName||(peer.host?t('lobby.seatHost'):t('lobby.seatPlayer'));
    return {player:true,playerName:displayPlayer,roleText,text:pName?`${pName} · ${roleText}`:roleText};
  }
  // A solo player with no name is saved as the default name of that day's language ("Comandante"); show it in
  // today's language instead.
  const shownPlayerName = name => (Object.values(window.ASTRO_LOCALES || {}).some(p => p.translation?.leaderboard?.soloDefaultName === name) ? t('leaderboard.soloDefaultName') : name);
  const playerCount = () => net.mode==='solo'?1:net.peers.filter(p=>p.online).length;
  // Room panel in Step 5: only shown in Multiplayer (code, room name/privacy tags, invite link, leave, plus one-time name entry if joined via invite link).
  const KICK_ARM_MS = 4000; // the time a second tap has to confirm removing a player
  let kickTimer = 0, kickArmed = null; // kickArmed: the id of the player whose × waits for the confirming tap
  function renderRoom(){
    const panel=$('#room-panel');if(!panel)return;
    if(!net.enabled||net.mode==='solo'){panel.hidden=true;panel.innerHTML='';kickArmed=null;return;}
    // Someone typing their name keeps the panel as it is. A focused button does not: after the × the list must
    // still drop the removed player.
    if(document.activeElement?.matches?.('input,textarea')&&panel.contains(document.activeElement)) return;
    panel.hidden=false;
    const lost=net.status!=='open';
    const nameLocked=!!net.isPlayerNameLocked?.();
    const onlinePeers=(net.peers||[]).filter(p=>p.online);
    const playersHtml=onlinePeers.map(p=>{
      const pName=net.sanitizePlayerName?.(p.meta?.name)||(p.host?t('lobby.seatHost'):t('lobby.seatPlayer'));
      const isYou=p.id===net.you?.id;
      // The host can remove any other player: one tap arms the button, a second one within KICK_ARM_MS confirms.
      const armed=kickArmed===p.id;
      const kick=net.isHost&&!isYou?`<button class="room-kick${armed?' is-armed':''}" type="button" data-kick="${esc(p.id)}" data-name="${esc(pName)}" aria-label="${esc(t('lobby.room.kick',{name:pName}))}" title="${esc(t('lobby.room.kick',{name:pName}))}">${armed?esc(t('lobby.room.kickConfirm')):'×'}</button>`:'';
      return `<span class="tag room-player${isYou?' is-you':''}">${esc(pName)}${kick}</span>`;
    }).join('');
    const roomLabel=formatRoomName(net.roomName);
    panel.innerHTML=`<div class="room-head"><span class="micro">${t('lobby.room.label')}</span><strong class="room-code">${esc(net.code)}</strong>${roomLabel?`<span class="tag">${esc(roomLabel)}</span>`:''}${net.hasPassword?`<span class="tag">${t('lobby.roomBrowser.lockedBadge')}</span>`:''}${net.isPrivate?`<span class="tag">${t('lobby.roomBrowser.privateBadge')}</span>`:''}<button class="button" type="button" id="room-copy">${t('lobby.room.copyLink')}</button></div>${lost?`<span class="room-note">${t('lobby.room.reconnecting')}</span>`:!net.isHost?`<span class="room-note">${t('lobby.room.guestNote')}</span>`:''}${!nameLocked?`<div class="room-name-edit"><span class="micro">${t('lobby.roomBrowser.playerNameLabel')}</span><input class="mp-input" id="room-player-name" maxlength="20" autocomplete="nickname" placeholder="${esc(t('lobby.roomBrowser.playerNamePlaceholder'))}"><button class="button secondary" type="button" id="room-name-confirm">${t('lobby.roomBrowser.confirmNameBtn')}</button></div>`:''}<div class="room-players"><span class="micro">${t('lobby.room.playersLabel')}</span><div class="room-player-list">${playersHtml}</div></div><button class="button primary room-leave-btn" type="button" id="room-leave">${t('lobby.room.leave')}</button>`;
    $('#room-copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(net.link);toast(t('lobby.room.linkCopied'));}catch{prompt(t('lobby.room.copyPrompt'),net.link);}});
    $('#room-leave').addEventListener('click',()=>{leaveRoomToMenu();});
    // The armed player lives in kickArmed, so a redraw in between (a peers update) keeps the confirmation.
    panel.querySelectorAll('[data-kick]').forEach(btn=>btn.addEventListener('click',()=>{
      const id=btn.dataset.kick;
      clearTimeout(kickTimer);
      if(kickArmed===id){kickArmed=null;net.kick(id);toast(t('lobby.room.kickDone',{name:btn.dataset.name}));renderRoom();return;}
      kickArmed=id;renderRoom();
      panel.querySelector(`[data-kick="${CSS.escape(id)}"]`)?.focus(); // the redraw replaced the button: keep the keyboard on it
      kickTimer=setTimeout(()=>{kickArmed=null;renderRoom();},KICK_ARM_MS);
    }));
    if(!nameLocked){
      const saveOnce=()=>{
        const input=$('#room-player-name');
        const clean=net.sanitizePlayerName?.(input?.value)||'';
        if(clean.length<2){toast(t('lobby.roomBrowser.nameRequired'));input?.focus();return;}
        net.setPlayerName?.(clean);
        renderLobby();
      };
      $('#room-name-confirm')?.addEventListener('click',saveOnce);
      $('#room-player-name')?.addEventListener('keydown',e=>{if(e.key==='Enter')saveOnce();});
    }
  }
  async function enterRoom(go, onSuccess, rethrow = false){
    const btns = $$('#mode-mp-cta button, #mode-mp-foot button, #mode-mp-visual button, #room-panel button, [data-join-room]').filter(b => !b.disabled);
    btns.forEach(b => { b.disabled = true; });
    try{
      await go();
      if(onSuccess) onSuccess();
    }catch(err){
      btns.forEach(b => { if(b.isConnected) b.disabled = false; });
      if(rethrow){ renderLobby(); throw err; }
      toast(net.message(err));
    }
    btns.forEach(b => { if(b.isConnected) b.disabled = false; });
    renderLobby();
  }
  function renderDetail(){
    const d=state.detail,view=$('#detail-view'),seatAction=$('#detail-seat-action');
    if(d.kind==='crew'){
      const p=crew.find(c=>c.id===d.id);
      $('#detail-kind').textContent=t('lobby.kindCrew');$('#detail-name').textContent=p.name;$('#detail-role').textContent=p.role;$('#detail-desc').textContent='“'+p.quote+'”';
      $('#detail-status').textContent=seatStatus(p.id).text;
      $('#detail-specialties').innerHTML=p.tags.map((label,i)=>specialtyIcon(p,label,i)).join('');
      $('#detail-extra').innerHTML=`<div class="perk"><strong>${p.perk}</strong><p>${p.perkText}</p></div>`;
      const canTake=net.mode!=='solo'&&net.joinable&&!seatStatus(p.id).player;
      seatAction.innerHTML=canTake?`<button class="invite" type="button" aria-label="${t('lobby.takeSeatBtn')}: ${esc(p.name)}">${t('lobby.takeSeatBtn')}</button>`:'';
      seatAction.querySelector('button')?.addEventListener('click',()=>net.setSeat(p.id));
      view.classList.remove('site');view.style.setProperty('--crew',p.color);$('#crew-details').style.setProperty('--crew',p.color);
    }else{
      const s=SITES_INFO[d.id];
      $('#detail-kind').textContent=t('lobby.kindSite');$('#detail-name').textContent=s.name;$('#detail-role').textContent=s.tag;$('#detail-desc').textContent=s.desc;
      $('#detail-status').textContent=state.site===d.id?t('lobby.siteSelected'):t('lobby.siteAvailable');
      $('#detail-extra').innerHTML='';$('#detail-specialties').innerHTML='';$('#detail-site').innerHTML=sitePhoto(d.id,true);seatAction.innerHTML='';view.classList.add('site');
    }
    window.dispatchEvent(new CustomEvent('astro:detail',{detail:d}));
  }

  // Planner: Main Booster (engine cluster + tank) → 0 to 7 middle stages (1 module each) → cabin (4 modules).
  const moduleKey = sel => sel.kind==='stage' || (sel.kind==='habitat' && sel.index)
    ? `${sel.kind}-${sel.index}` : sel.kind;
  function parseKey(key) {
    const [kind,index]=key.split('-');
    return index===undefined?{kind}:{kind,index:Number(index)};
  }
  // [title, contents, status]; the status line (Δv of a propulsive stage or why it cannot fire) needs metrics().
  function moduleLabel(key,m){
    const r=state.rocket,st=m?.stack.find(s=>s.key===key);
    const engineSub=s=>s.engine&&s.tank?`${shortName(s.engine)} + ${shortName(s.tank)}`:s.engine?t('planner.tankMissing'):s.tank?t('planner.engineMissing'):t('planner.engineTankEmpty');
    const status=!st?'':st.issue==='propellant'?t('planner.propellantMismatch'):st.issue==='thrust'?t('planner.tooWeakTwr',{twr:U.decimal(st.twr,2)})
      :st.dv?`Δv ${U.velocityMs(st.dv)} · TWR ${U.decimal(key==='booster'?m.twr:st.twr,2)}`:st.issue&&key!=='booster'?t('planner.deadWeight'):'';
    if(key==='booster')return [t('planner.stage1Title'),engineSub(r.booster)+(r.booster.fins?t('planner.plusFins'):''),status];
    if(key==='cabin')return [t('planner.cabinTitle'),t('planner.cabinSlotsCount',{used:r.cabin.length,total:CABIN_SLOTS()}),''];
    if(key.startsWith('habitat')){
      const modIndex=habitatIndexOf(parseKey(key));
      return [t('planner.assembly.step.habitat'),t('planner.assembly.missionCapacity',{used:habitatModuleItems(r,modIndex).length,total:ITEMS_PER_MISSION_MODULE}),''];
    }
    const i=+key.slice(6),stage=r.stages[i],item=stage?.item;if(stage?.type==='booster')return [t('planner.stageNTitle',{n:i+2}),engineSub(stage),status];return [t('planner.stageBayTitle',{n:i+2}),item?shortName(item):t('planner.emptyBay'),''];
  }
  // An engine and a tank work together only when they hold the same propellants (specs: `propellants`).
  const fuelOf = id => (spec(id).propellants||[]).join('/');
  const sameFuel = (engine,tank) => [...(spec(engine).propellants||[])].sort().join('/')===[...(spec(tank).propellants||[])].sort().join('/');
  // Totals: cost, mass and cruise power of every module, plus the staged Δv (references/parts/parts.md: Tsiolkovsky
  // per stage, m0 = the stage and everything above it, fuelled).
  // - Propulsive stages are the Main Booster and every middle stage set to "booster". They fire bottom-up; each
  //   one drops its engines, tank, thrust section (and the fins, on stage 1) when its tank runs dry.
  // - Stage 1 uses the Isp averaged between sea level and vacuum; upper stages use the vacuum Isp.
  // - A stage with a missing part or mismatched propellants cannot fire: it rides along as dead weight.
  // - Equipment bays and the cabin ride all the way to Mars.
  // - Orbit: the stage burning when the running Δv reaches low Earth orbit refuels in orbit. Refilled, it and the
  //   stages above must give the Mars transfer Δv; the refuel is the propellant it is missing for that.
  // Engine pumps draw power only during the ascent, so engines stay out of the cruise power balance.
  function metrics(r=state.rocket){
    const g0=rule('g0Ms2',9.80665),tol=1-LV().dvTolerance,leo=rule('earthOrbitDeltaVMs',9400)*tol,transfer=rule('marsTransferDeltaVMs',4300)*tol;
    let cost=0,draw=0,gen=0,payload=0;
    const take=s=>{if(!s)return 0;cost+=s.costM||0;if(s.powerW<0)draw-=s.powerW;else gen+=s.powerW||0;return s.massDryKg||0;};
    const engineStage=(key,m,first)=>{
      const e=m.engine?spec(m.engine):null,tank=m.tank?spec(m.tank):null,n=e?(e.defaultClusterCount||1):0;
      let hw=take(spec('booster-thrust-section'));
      if(e){cost+=n*(e.costM||0);hw+=n*(e.massDryKg||0);}
      if(tank){cost+=tank.costM||0;hw+=tank.massDryKg||0;}
      if(first&&m.fins)hw+=take(spec(m.fins));
      const issue=!e||!tank?'incomplete':!LV().fuelTypes||sameFuel(m.engine,m.tank)?null:'propellant';
      const ispFactor=e?.gameIspFactor??1;
      const ispVac=(e?.ispVacS||0)*ispFactor,isp=first&&e?.ispSlS?(e.ispSlS*ispFactor+ispVac)/2:ispVac;
      return {key,hw,prop:tank?.propellantMassKg||0,isp,ispVac,thrustSl:n*(e?.thrustSlKn||0)*1000,thrustVac:n*(e?.thrustVacKn||0)*1000,issue,ready:!issue,dv:0};
    };
    const stack=[engineStage('booster',r.booster,true)];
    r.stages.forEach((s,i)=>{if(s.type==='booster')stack.push(engineStage(`stage-${i}`,s,false));else payload+=take(spec('stage-module'))+take(s.item?spec(s.item):null);});
    if(r.habitatId){for(let index=0;index<r.missionModules;index++)payload+=take(spec(r.habitatId));r.habitat.forEach(id=>{payload+=take(spec(id));});}
    payload+=take(spec('crew-cabin'));r.cabin.forEach(id=>{payload+=take(spec(id));});
    if(r.cabin.includes('cabin-pcdu-thermal'))draw=Math.round(draw*PART_BONUS.pcduPowerFactor);
    // The cabin descends with its own equipment and the mission cargo assigned to descent or surface operations.
    const landingKg=(spec('crew-cabin').massDryKg||0)+landingEquipment(r).reduce((a,id)=>a+(spec(id).massDryKg||0),0),landingMax=LANDING_MAX();
    // Upper stages that cannot fire ride along as dead weight. Besides an incomplete stage or a propellant mismatch, that
    // includes a stage too weak to climb: vacuum thrust-to-weight at its ignition below minUpperStageTwr. Dead weight
    // makes the stages above heavier, so the check runs again from the bottom up until nothing changes.
    const ready=stack[0].ready,upperTwr=UPPER_TWR(),mass=payload+stack.reduce((a,s)=>a+s.hw+s.prop,0);
    let firing=[];
    for(let pass=0;pass<stack.length;pass++){
      firing=ready?stack.filter(s=>s.ready):[];
      let m=mass;
      stack.forEach(s=>{s.dv=0;});
      for(const s of firing){s.m0=m;s.mf=m-s.prop;s.dv=s.prop&&s.mf>0?s.isp*g0*Math.log(s.m0/s.mf):0;s.twr=s.thrustVac/(m*g0);m=s.mf-s.hw;}
      const weak=firing.slice(1).find(s=>s.twr<upperTwr);
      if(!weak)break;
      weak.issue='thrust';weak.ready=false;
    }
    const dv=firing.reduce((a,s)=>a+s.dv,0),orbit=ready&&dv>=leo;
    let marsDv=0,refuelKg=0,refuelStage=null,orbitLeftKg=0,ascentStage=null,ascentLeftKg=0;
    if(orbit){
      let k=0,run=0;while(k<firing.length-1&&run+firing[k].dv<leo)run+=firing[k++].dv;
      ascentStage=firing[k];
      ascentLeftKg=Math.max(0,ascentStage.m0*Math.exp(-(leo-run)/(ascentStage.isp*g0))-ascentStage.mf);
      if(LV().failures && k===0 && firing.length>1)k++;
      const s=firing[k],left=s===ascentStage?ascentLeftKg:s.prop;
      const above=firing.slice(k+1).reduce((a,x)=>a+x.dv,0),owed=Math.max(0,transfer-above);
      marsDv=LV().failures&&s.key==='booster'?0:s.ispVac*g0*Math.log(s.m0/s.mf)+above;
      refuelKg=Math.max(0,Math.min(s.prop,owed?s.mf*(Math.exp(owed/(s.ispVac*g0))-1):0)-left);
      refuelStage=s;orbitLeftKg=Math.max(0,left);
    }
    const thrust=ready?stack[0].thrustSl:0;
    return {cost,mass,draw,gen,thrust,ready,issue:stack[0].issue,stack,twr:ready&&mass?thrust/(mass*g0):0,dv,orbit,
      marsDv,marsOk:orbit&&marsDv>=transfer&&(!LV().failures||refuelStage?.key!=='booster'),
      refuelKg,refuelPct:refuelStage?refuelKg/refuelStage.prop*100:0,refuelStage,orbitLeftKg,ascentStage,ascentLeftKg,
      budget:budgetOf(state.difficulty),leo,transfer,landingKg,landingMax,landingOk:landingKg<=landingMax};
  }
  function setBar(id,frac,mode){const el=$(id);el.style.width=Math.min(100,Math.max(0,frac*100))+'%';el.classList.toggle('danger',mode==='danger');el.classList.toggle('short',mode==='short');}
  let activeHintAction = null;
  function openHintDialog(message, hint, action) {
    const dlg = $('#hint-dialog');
    if (!dlg) return;
    $('#hint-dialog-alert').textContent = message;
    $('#hint-dialog-text').textContent = hint;
    const actBtn = $('#hint-dialog-action');
    activeHintAction = action?.key ? action : null;
    if (actBtn) {
      actBtn.hidden = !activeHintAction;
      if (activeHintAction) actBtn.textContent = `${activeHintAction.label} →`;
    }
    if (!dlg.open) dlg.showModal();
  }
  $('#hint-dialog-close')?.addEventListener('click', () => $('#hint-dialog')?.close());
  $('#hint-dialog-action')?.addEventListener('click', () => {
    const act = activeHintAction;
    $('#hint-dialog')?.close();
    if (act?.key) openPlannerParts(act.key, act.tab, act.focusSelector, act.highlightSelector);
  });
  $('#hint-dialog')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) e.currentTarget.close();
  });
  $$('[data-meter-info]').forEach(btn => btn.addEventListener('click', () => {
    const target = $(`#${btn.dataset.meterInfo}`);
    if (!target) return;
    const open = target.hidden;
    target.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
  }));
  function setAlert(id, show, message, hint, action) {
    const el = $(id);
    if (!el) return;
    const direct = Boolean(action?.direct && action?.key);
    const hintsOn = direct || ((window.ASTRO_SETTINGS?.get?.().hints ?? true) && !!hint);
    el.classList.toggle('show', !!show);
    el.classList.toggle('has-hint', !!show && hintsOn);
    el.onclick = null;
    if (!show) { el.replaceChildren(); return; }
    const msg = document.createElement('div');
    msg.className = 'alert-msg';
    msg.textContent = message;
    const nodes = [msg];
    if (hintsOn) {
      const trigger = () => (direct
        ? openPlannerParts(action.key, action.tab, action.focusSelector, action.highlightSelector)
        : openHintDialog(message, hint, action));
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'alert-hint-go';
      btn.textContent = direct ? `${action.label} ↗` : `${t('planner.hints.label')} ↗`;
      btn.addEventListener('click', e => { e.stopPropagation(); trigger(); });
      el.onclick = trigger;
      nodes.push(btn);
    }
    el.replaceChildren(...nodes);
  }
  function renderTelemetry(){
    if(!DATA)return null;
    const m=metrics();
    const showAlerts=!!(LV().failures||LV().penalties);
    $('#cost-value').textContent=`${money(m.cost)} / ${money(m.budget)}`;setBar('#cost-fill',m.cost/m.budget,m.cost>m.budget?'danger':'');
    $('#twr-value').textContent=m.ready?U.number(m.twr,{maximumFractionDigits:2}):'—';setBar('#twr-fill',m.ready?m.twr/2:0,showAlerts&&m.ready&&m.twr<TWR_MIN()?'danger':'');
    $('#twr-hint').textContent=m.ready&&m.twr>=TWR_BARE()?t('planner.twrHintReady',{sec:ascentSeconds(m.twr),min:U.decimal(TWR_MIN(),1),bare:U.decimal(TWR_BARE(),1),easy:easyNote()}):t('planner.twrHintLow',{bare:U.decimal(TWR_BARE(),1),easy:easyNote()});
    $('#power-value').textContent=`${number(m.gen)} W / ${number(m.draw)} W`;setBar('#power-fill',m.draw?m.gen/(m.draw*1.5):0,showAlerts&&m.gen<m.draw?'danger':'');
    $('#dv-value').textContent=m.ready?`${U.velocityMs(m.dv)} / ${U.velocityMs(m.leo)}`:'—';setBar('#dv-fill',m.dv/m.leo,showAlerts&&m.ready&&!m.orbit?'short':'');
    $('#mars-value').textContent=m.orbit?`${U.velocityMs(m.marsDv)} / ${U.velocityMs(m.transfer)}`:'—';setBar('#mars-fill',m.marsDv/m.transfer,showAlerts&&m.orbit&&!m.marsOk?'short':'');
    $('#mars-hint').textContent=(!m.orbit?t('planner.marsHintWait')
      :!m.marsOk?t('planner.marsHintShort',{stage:stageName(m.refuelStage.key)})
      :m.refuelKg>0?t('planner.marsHintRefuel',{pct:Math.ceil(m.refuelPct),stage:stageName(m.refuelStage.key),mass:tonnes(m.refuelKg)}):t('planner.marsHintEnough'))+` ${tolNote(m.transfer,'marsTransferDeltaVMs')}`;
    $('#dv-hint').textContent=t('planner.dvHint',{tol:tolNote(m.leo,'earthOrbitDeltaVMs')});
    $('#mass-value').textContent=tonnes(m.mass);
    $('#landing-value').textContent=`${tonnes(m.landingKg)} / ${tonnes(m.landingMax)}`;setBar('#landing-fill',m.landingKg/m.landingMax,showAlerts&&!m.landingOk?'danger':'');
    $('#landing-hint').textContent=t('planner.landingHint',{max:tonnes(m.landingMax)});
    setAlert('#landing-alert',showAlerts&&!m.landingOk,
      t('planner.alerts.landingHeavy',{mass:tonnes(m.landingKg),max:tonnes(m.landingMax)}),
      t('planner.hints.landingHeavyMove'),
      {key:'cabin',tab:'helena',label:t('planner.hints.goCabin')}
    );
    const b=state.rocket.booster,dead=m.stack.slice(1).find(s=>s.issue);
    const hasUpperBooster=state.rocket.stages.some(s=>s.type==='booster');
        setAlert('#booster-alert',showAlerts&&!m.ready,
      !b.engine?t('planner.alerts.noEngine',{easy:easyNote()}):!b.tank?t('planner.alerts.noTank',{easy:easyNote()}):t('planner.alerts.propellantMismatch',{engineFuel:fuelOf(b.engine),tankFuel:fuelOf(b.tank),easy:easyNote()}),
      !b.engine?t('planner.hints.noEngine'):!b.tank?t('planner.hints.noTank',{fuel:fuelOf(b.engine)}):t('planner.hints.propellantMismatch',{engineFuel:fuelOf(b.engine)}),
      {key:'booster',tab:!b.engine?'engine':'tank',label:!b.engine?t('planner.hints.goStage1Engines'):t('planner.hints.goStage1Tanks')}
    );
    setAlert('#stage-alert',showAlerts&&!!dead,
      !dead?'':dead.issue==='thrust'?t('planner.alerts.stageTooWeak',{stage:stageName(dead.key).toUpperCase(),twr:U.decimal(dead.twr,2),min:U.decimal(UPPER_TWR(),1),easy:easyNote()})
        :t('planner.alerts.stageDead',{stage:stageName(dead.key).toUpperCase(),reason:dead.issue==='propellant'?t('planner.alerts.reasonPropellant'):t('planner.alerts.reasonIncomplete')}),
      !dead?'':dead.issue==='thrust'?t('planner.hints.stageTooWeak',{stage:stageName(dead.key)}):dead.issue==='propellant'?t('planner.hints.stagePropellant',{stage:stageName(dead.key)}):t('planner.hints.stageIncomplete',{stage:stageName(dead.key)}),
      dead?{key:dead.key,tab:dead.issue==='propellant'?'tank':'engine',label:t('planner.hints.goStage',{stage:stageName(dead.key)})}:null
    );
    setAlert('#twr-alert',showAlerts&&m.ready&&m.twr<TWR_MIN(),
      m.twr<TWR_BARE()?t('planner.alerts.noLiftoff',{bare:U.decimal(TWR_BARE(),1),easy:easyNote()}):t('planner.alerts.lowTwr',{min:U.decimal(TWR_MIN(),1)}),
      t('planner.hints.lowTwr',{min:U.decimal(TWR_MIN(),1)}),
      {key:'booster',tab:'engine',label:t('planner.hints.goStage1Engines')}
    );
    setAlert('#dv-alert',showAlerts&&m.ready&&!m.marsOk,
      !m.orbit?t('planner.alerts.noOrbit',{easy:easyNote()}):t('planner.alerts.noMars',{marsDv:U.velocityMs(m.marsDv),transfer:U.velocityMs(m.transfer),easy:easyNote()}),
      !m.orbit?(hasUpperBooster?t('planner.hints.noOrbitTank'):t('planner.hints.noOrbitStage')):t('planner.hints.noMars',{stage:m.refuelStage?stageName(m.refuelStage.key):stageName('booster')}),
      {key:!m.orbit?'booster':(m.refuelStage?.key||'booster'),tab:'tank',label:t('planner.hints.goTanks')}
    );
    setAlert('#budget-alert',m.cost>m.budget,
      t('planner.alerts.overBudget'),
      t('planner.hints.overBudget',{over:money(m.cost-m.budget)}),
      {key:'booster',tab:'engine',label:t('planner.hints.goStage1Engines')}
    );
    setAlert('#power-alert',showAlerts&&m.gen<m.draw,
      t('planner.alerts.powerDeficit'),
      t('planner.hints.powerDeficit',{watts:number(m.draw-m.gen)}),
      {
        key:'habitat',
        tab:'engineering',
        label:t('planner.hints.goPower'),
        direct:true,
        focusSelector:'[data-part="power-rosa-solar"]',
        highlightSelector:'[data-part="power-rosa-solar"], [data-part="power-mmrtg-kilopower"]',
      }
    );
    $('#budget-remaining').textContent=money(m.budget-m.cost);$('#budget-readout').classList.toggle('negative',m.cost>m.budget);
    const alertCount=$$('#planner .telemetry-alerts .alert.show').length;
    const telTab=$('#planner-mobile-tabs [data-planner-tab="telemetry"]'),telBadge=$('#telemetry-tab-badge');
    if(telTab)telTab.classList.toggle('has-alert',alertCount>0);
    if(telBadge){telBadge.hidden=alertCount===0;telBadge.textContent=alertCount>0?String(alertCount):'';}
    return m;
  }
  let moduleViewers = [];
  let moduleViewOrder = 0;
  function paintModuleViewers() {
    $$('#stack-overlay [data-select]').forEach(button => {
      const viewers = net.mode === 'solo' ? [] : moduleViewers.filter(v => v.module === button.dataset.select);
      button.style.boxShadow = viewers.slice().reverse().map((v, i) => `inset 0 0 0 ${(i + 1) * 3}px ${v.seat === 'lucas' ? '#A87912' : crew.find(c => c.id === v.seat)?.color || '#9B5DE5'}`).join(',');
    });
  }
  function updateModuleViewer(id, module) {
    if (!net.isHost) return;
    const peer = net.peers.find(p => p.id === id);
    if (!peer) return;
    const valid = rocketKeys().includes(module);
    const previous = moduleViewers.find(v => v.id === id);
    if ((previous?.module || null) === (valid ? module : null) && previous?.seat === peer.seat) return;
    moduleViewers = moduleViewers.filter(v => v.id !== id);
    if (valid && peer.seat) moduleViewers.push({ id, module, seat: peer.seat, order: ++moduleViewOrder });
    moduleViewers.sort((a,b) => a.order - b.order);
    net.setState('moduleViewers', moduleViewers);
    paintModuleViewers();
  }
  // The host orders presence updates, so all clients stack the same borders.
  setInterval(() => {
    if (net.mode === 'solo') { if (moduleViewers.length) { moduleViewers = []; paintModuleViewers(); } return; }
    const module = state.screen === 'planner' ? moduleKey(state.sel) : null;
    if (net.isHost) {
      const peers = new Set(net.peers.filter(p => p.online !== false).map(p => p.id));
      const kept = moduleViewers.filter(v => peers.has(v.id));
      if (kept.length !== moduleViewers.length) { moduleViewers = kept; net.setState('moduleViewers', moduleViewers); paintModuleViewers(); }
      updateModuleViewer(net.you.id, module);
    } else net.send({ k: 'moduleView', module }, 'host');
  }, 400);
  function renderRocket(){
    const r=state.rocket,keys=rocketKeys(),cur=moduleKey(state.sel),m=DATA?metrics():null;
    const miniMap=$('#rocket-mini-map');
    miniMap.setAttribute('aria-label',t('planner.assembly.rocketMiniMap',{module:moduleLabel(cur)[0]}));
    miniMap.innerHTML=keys.slice().reverse().map(key=>{
      const type=sectionForModule(key);
      return `<span class="rocket-mini-module" data-type="${type}" data-mini-module="${key}" aria-hidden="true"${key===cur?' data-current':''}></span>`;
    }).join('');
    const overlay=$('#stack-overlay');
    const used=moduleCount(r),room=used<MAX_ROCKET_MODULES,hardStages=state.difficulty==='hard';
    const capacity=esc(t('planner.assembly.moduleCount',{used,max:MAX_ROCKET_MODULES}));
    overlay.innerHTML=keys.map((key,index)=>{
      const [title,sub]=moduleLabel(key,m);
      const type=sectionForModule(key);
      const stageLocked=key.startsWith('stage-')&&!hardStages;
      const accessible=visitedAssembly.has(type)&&!stageLocked;
      const selected=key===cur;
      const removable=key.startsWith('habitat-') || (key.startsWith('stage-')&&hardStages);
      const showAdd=index<keys.length-1 && (type!=='booster' || hardStages);
      const removeLabel=esc(t('planner.removeTitle',{title}));
      const addLabel=esc(type==='booster'?t('planner.addStageAria',{pos:index+2}):t('planner.assembly.addModule'));
      return `<div class="stage-node ${index%2?'right':'left'}" data-module="${key}" data-type="${type}">
        <button class="rocket-stage ${selected?'selected':''}${accessible?'':' is-locked'}" type="button" data-select="${key}" ${accessible?'':'aria-disabled="true"'} aria-pressed="${selected}"><strong>${title}</strong><small>${sub}</small></button>
        ${removable?`<button class="remove-stage" type="button" data-remove-module="${key}" title="${removeLabel}" aria-label="${removeLabel}">&#215;</button>`:''}
      </div>
      ${showAdd?`<button type="button" class="add-stage" data-insert="${index}" data-type="${type}" title="${room?addLabel:capacity}" aria-label="${addLabel}" ${room?'':'disabled'}>+</button>`:''}`;
    }).join('');
    $$('#stack-overlay [data-insert]').forEach(button=>button.addEventListener('click',()=>{
      const index=Number(button.dataset.insert);
      if(button.dataset.type==='booster')addStage(index);
      else addMissionModule(index-state.rocket.stages.length);
    }));
    $$('#stack-overlay [data-remove-module]').forEach(button=>button.addEventListener('click',()=>{
      const {kind,index}=parseKey(button.dataset.removeModule);
      if(kind==='stage')removeStage(index);
      else removeMissionModule(index);
    }));
    $$('#stack-overlay [data-select]').forEach(button=>button.addEventListener('click',()=>{
      inspectModule(button.dataset.select);
    }));
    $('#rocket-tags .tag').textContent=t('planner.assembly.moduleCount',{used,max:MAX_ROCKET_MODULES});
    paintModuleViewers();
    window.dispatchEvent(new Event('astro:rocket'));
  }
  const isBooster = sel => sel.kind==='booster'||(sel.kind==='stage'&&state.rocket.stages[sel.index]?.type==='booster');
  function rocketKeys(){
    const rocket=state.rocket;
    return ['booster',...rocket.stages.map((_,index)=>`stage-${index}`),
      ...Array.from({length:rocket.missionModules},(_,index)=>index===0?'habitat':`habitat-${index}`),'cabin'];
  }
  const engineRole = sel => sel.kind==='booster'?'booster':'upper-stage';
  const boosterFor = sel => sel.kind==='booster'?state.rocket.booster:state.rocket.stages[sel.index];
  const tankIds = () => Object.keys(DATA.parts).filter(id=>spec(id).tankRole==='stage');
  function partsFor(sel,tab){
    if(isBooster(sel))return Object.keys(DATA.parts).filter(id=>part(id).category==='fins');
    if(sel.kind==='habitat'){
      return [...new Set([...state.rocket.habitat,...HABITAT_PARTS])].filter(id=>partImpactCategories(id).includes(tab));
    }
    const group=CABIN_GROUPS.find(g=>g[0]===tab);
    return group?group[2]:CABIN_GROUPS.flatMap(g=>g[2]);
  }
  const installedIn = sel => isBooster(sel)?[boosterFor(sel).fins]:sel.kind==='habitat'
    ? habitatModuleItems(state.rocket,habitatIndexOf(sel))
    : state.rocket.cabin;
  // Flags a catalog engine or tank whose propellants differ from the partner already installed in the selected stage.
  function fuelClash(id){
    const sel=state.sel;if(!isBooster(sel)||!LV().fuelTypes)return '';
    const m=sel.kind==='booster'?state.rocket.booster:state.rocket.stages[sel.index],partner=part(id)?.category==='engines'?'tank':'engine',other=m[partner];
    return other&&!sameFuel(id,other)?` <span class="warn" title="${t('planner.metrics.differentFuel',{partner})}">≠ ${partner}</span>`:'';
  }
  // Upper stage catalog: the thrust-to-weight the stage would have at ignition with this part (minUpperStageTwr).
  function stageTwr(id){
    const sel=state.sel;if(sel.kind!=='stage'||!isBooster(sel))return [];
    const st=state.rocket.stages[sel.index],slot=part(id)?.category==='engines'?'engine':'tank',was=st[slot];
    st[slot]=id;const s=metrics().stack.find(x=>x.key===`stage-${sel.index}`);st[slot]=was;
    if(!s||s.twr==null||!(s.ready||s.issue==='thrust'))return [];
    return [s.twr<UPPER_TWR()?`<span class="warn" title="${t('planner.metrics.weakTitle',{min:U.decimal(UPPER_TWR(),1)})}">TWR ${U.decimal(s.twr,2)}</span>`:`TWR ${U.decimal(s.twr,2)}`];
  }
  function partMetrics(id){
    const s=spec(id),p=part(id);
    if(p.category==='engines'){const n=s.defaultClusterCount||1,sl=s.thrustSlKn>0;return [`${n}×`,sl?`${U.thrustKn(s.thrustSlKn)}${warn(id,'thrustSlKn')}`:`${U.thrustKn(s.thrustVacKn)} ${t('common.vac')}${warn(id,'thrustVacKn')}`,sl?`Isp ${number(s.ispSlS)}${s.ispVacS&&s.ispVacS!==s.ispSlS?'–'+number(s.ispVacS):''} s${warn(id,'ispSlS')}`:`Isp ${number(s.ispVacS)} s ${t('common.vac')}${warn(id,'ispVacS')}`,`${U.massKg(s.massDryKg)} ${t('common.each')}${warn(id,'massDryKg')}`,fuelOf(id)+fuelClash(id),...stageTwr(id),money(n*s.costM)];}
    if(p.category==='fins')return [U.massKg(s.massDryKg),t('planner.metrics.gusts',{pct:Math.round((1-(s.aeroDriftFactor??1))*100)}),money(s.costM)];
    if(p.category==='tanks')return [`${t('common.propellant')} ${tonnes(s.propellantMassKg)}${warn(id,'propellantMassKg')}`,`${t('common.dry')} ${tonnes(s.massDryKg)}${warn(id,'massDryKg')}`,fuelOf(id)+fuelClash(id),...stageTwr(id),money(s.costM)];
    return [`${U.massKg(s.massDryKg)}${warn(id,'massDryKg')}`,s.powerW>0?`+${number(s.powerW)} W`:`${number(Math.abs(s.powerW||0))} W`,money(s.costM)];
  }
  function partThumbFallback(id, p) {
    const cached = THUMB_CACHE.get(id);
    if (cached) return `<img src="${cached}" alt="">`;
    let polys = '';
    if (p?.category === 'engines') {
      polys = '<polygon points="22,8 42,8 42,18 22,18" fill="#B9B0CE"/><polygon points="20,18 44,18 39,26 25,26" fill="#F59E0B"/><polygon points="25,26 39,26 48,54 16,54" fill="#3a2f52"/><polygon points="25,26 32,26 24,54 16,54" fill="#8f86ab"/>';
    } else if (p?.category === 'tanks') {
      polys = '<polygon points="22,12 32,6 42,12 42,52 32,58 22,52" fill="#e9dccb"/><polygon points="22,12 32,6 32,58 22,52" fill="#FFFFFF"/><polygon points="22,22 42,22 42,27 22,27" fill="#E04F26"/>';
    } else if (id.startsWith('power-')) {
      polys = '<polygon points="6,24 24,18 24,46 6,40" fill="#1d5f9a"/><polygon points="40,18 58,24 58,40 40,46" fill="#2c86ba"/><polygon points="25,16 39,16 39,48 25,48" fill="#F59E0B"/><polygon points="28,22 36,22 36,42 28,42" fill="#FCE8A6"/>';
    } else if (/^(comm|data)-/.test(id)) {
      polys = '<polygon points="14,22 32,10 50,22 42,38 22,38" fill="#FCE8A6"/><polygon points="14,22 32,10 32,38 22,38" fill="#FFFFFF"/><polygon points="30,22 34,12 34,26" fill="#E04F26"/><polygon points="26,38 38,38 42,54 22,54" fill="#3a2f52"/>';
    } else if (/^(sci|drill|truss)-/.test(id)) {
      polys = '<polygon points="16,14 48,14 48,36 16,36" fill="#7EDAC2"/><polygon points="20,18 44,18 44,32 20,32" fill="#17183B"/><polygon points="29,36 35,36 32,56" fill="#F59E0B"/>';
    } else if (id.startsWith('edl-')) {
      polys = '<polygon points="12,34 32,14 52,34" fill="#E04F26"/><polygon points="12,34 32,14 32,34" fill="#EE7B57"/><polygon points="18,34 46,34 38,50 26,50" fill="#F59E0B"/>';
    } else {
      polys = '<polygon points="14,14 50,14 54,24 54,50 10,50 10,24" fill="#9B5DE5"/><polygon points="16,18 48,18 48,32 16,32" fill="#17183B"/><polygon points="18,36 46,36 46,44 18,44" fill="#7EDAC2"/>';
    }
    return `<svg viewBox="0 0 64 64" aria-hidden="true">${polys}</svg>`;
  }
  const PART_IMPACT_SVG = {
    minigame: '<polygon points="9.2,1 3,9 7.8,9 6.8,15 13,7 8.2,7"/>',
    score: '<polygon points="8,1.2 10.1,5.6 15,6.2 11.4,9.6 12.3,14.5 8,12.1 3.7,14.5 4.6,9.6 1,6.2 5.9,5.6"/>',
    engineering: '<path d="M6.8,1 9.2,1 9.7,2.9 11,3.4 12.6,2.2 14.3,3.9 13.1,5.5 13.6,6.8 15.5,7.3 15.5,9.7 13.6,10.2 13.1,11.5 14.3,13.1 12.6,14.8 11,13.6 9.7,14.1 9.2,16 6.8,16 6.3,14.1 5,13.6 3.4,14.8 1.7,13.1 2.9,11.5 2.4,10.2 0.5,9.7 0.5,7.3 2.4,6.8 2.9,5.5 1.7,3.9 3.4,2.2 5,3.4 6.3,2.9Z M8,5.8 A2.7,2.7 0 1,0 8,11.2 A2.7,2.7 0 1,0 8,5.8Z" fill-rule="evenodd"/>',
  };
  function partImpactCategories(id) {
    const cats = [];
    const isComm = id.startsWith('comm-') || id === 'cabin-scan-console';
    const isEdl = id.startsWith('edl-');
    const isHabitat = HABITAT_PARTS.includes(id);
    const equipmentFilter = isHabitat ? missionFilter(id) : null;
    const isMinigame = id.startsWith('fins-') || id.startsWith('power-') || isComm || isEdl
      || id === 'cabin-orion-cockpit' || id === 'cabin-autonav-conjunction'
      || id === 'cabin-storm-shelter' || id === 'hab-veggie-rad-astrorad'
      || id === 'isru-moxie-rodwell';
    const isScore = isComm || isEdl || id.startsWith('sci-')
      || id === 'truss-ingenuity' || id === 'drill-corer-cryo'
      || id === 'cabin-msg-minion' || id === 'data-rad750-ssr';
    if (isMinigame) cats.push('minigame');
    if (isScore) cats.push('score');
    if (!cats.length || equipmentFilter === 'engineering') cats.push('engineering');
    return cats;
  }
  function partImpactIcons(id) {
    const icons = partImpactCategories(id).map(cat => {
      const label = t(`planner.impact.${cat}Title`);
      return `<span class="is-${cat}" title="${esc(label)}" aria-label="${esc(label)}"><svg class="part-impact-ico" viewBox="0 0 16 16" aria-hidden="true">${PART_IMPACT_SVG[cat]}</svg></span>`;
    }).join('');
    return `<span class="part-impacts">${icons}</span>`;
  }
  function propulsionPairs(role){
    return Object.keys(DATA.parts).filter(id=>spec(id).engineRole===role)
      .flatMap(engine=>tankIds().filter(tank=>sameFuel(engine,tank)).map(tank=>({engine,tank})));
  }
  // Power is supplied in the next assembly step and does not distinguish propulsion pairs.
  const marsLaunchReady = m => m.marsOk && m.twr>=TWR_MIN() && m.stack.every(stage=>stage.ready)
    && m.cost<=m.budget && m.landingOk;
  function previewBooster(rocket,engine,tank){
    const stages=rocket.stages;
    if(!LV().failures || marsLaunchReady(metrics(rocket)))return null;
    if(!stages.length && moduleCount(rocket)>=MAX_ROCKET_MODULES)return null;
    let best=null;
    for(const pair of propulsionPairs('upper-stage')){
      const upper={type:'booster',...pair};
      const options=[upper,...stages.slice(1)];
      const m=metrics({...rocket,booster:{...rocket.booster,engine,tank},stages:options});
      if(marsLaunchReady(m) && (!best || m.cost<best.cost))best={upper,cost:m.cost};
    }
    return best;
  }
  function renderPropulsionSets(sel){
    const target=boosterFor(sel);
    return propulsionPairs(engineRole(sel)).map(({engine,tank})=>{
      const rocket=structuredClone(state.rocket);
      const stage=sel.kind==='booster'?rocket.booster:rocket.stages[sel.index];
      Object.assign(stage,{engine,tank});
      const automatic=sel.kind==='booster'?previewBooster(rocket,engine,tank):null;
      if(automatic)rocket.stages[0]=automatic.upper;
      const flight=metrics(rocket);
      const candidate=flight.stack.find(entry=>entry.key===moduleKey(sel));
      const status=flight.stack.some(entry=>entry.issue==='incomplete')?'incomplete'
        : flight.stack.some(entry=>entry.issue==='propellant')?'fuel'
        : flight.twr<TWR_MIN() || flight.stack.some(entry=>entry.issue==='thrust')?'thrust'
        : flight.cost>flight.budget?'budget'
        : !flight.orbit?'short'
        : flight.gen<flight.draw?'power'
        : !flight.landingOk?'landing'
        : flight.marsOk?'mars'
        : LV().failures&&flight.refuelStage?.key==='booster'?'needsUpper':'orbit';
      const rank=status==='mars'?0:status==='orbit'?1:2;
      if(sel.kind==='booster'&&LV().failures){
        const reference=readyStarterRocket();
        reference.booster={...reference.booster,engine,tank};
        if(!marsLaunchReady(metrics(reference))&&!previewBooster(reference,engine,tank)
          && !(engine===target.engine&&tank===target.tank))return null;
      }
      const equipped=engine===target.engine && tank===target.tank && !automatic;
      const cost=(spec(engine).defaultClusterCount||1)*spec(engine).costM+spec(tank).costM;
      return {rank,cost,html:`<article class="part ${equipped?'equipped':''} ${sel.kind==='stage'&&rank>0?'propulsion-unviable':''}">
        <div class="part-head"><div class="part-thumb" data-part-thumb="${engine}">${partThumbFallback(engine,part(engine))}</div>
        <div class="part-body"><div class="part-name">${esc(partName(engine))} + ${esc(partName(tank))}</div><p>${esc(partRole(engine))}</p></div></div>
        <div class="part-metrics"><span>${money(cost)}</span><span>TWR ${U.decimal(candidate.twr||0,2)}</span><span>Δv ${U.velocityMs(candidate.dv||0)}</span></div>
        <p class="catalog-summary">${esc(status==='needsUpper'?t('planner.assembly.previewNeedsUpper'):t(`planner.assembly.preview.${status}`))}</p>
        ${automatic?`<p class="catalog-summary">${esc(t('planner.assembly.autoUpper',{stage:partName(automatic.upper.engine)+' + '+partName(automatic.upper.tank),cost:money(automatic.cost)}))}</p>`:''}
        <button type="button" data-engine="${engine}" data-tank="${tank}" ${equipped?'disabled':''}>${t(equipped?'planner.assembly.installed':'planner.assembly.installSet')}</button>
      </article>`};
    }).filter(Boolean).sort((a,b)=>a.rank-b.rank||a.cost-b.cost).map(entry=>entry.html).join('');
  }
  function renderCatalog(){
    if(!DATA){$('#parts-list').innerHTML=`<div class="empty-state">${t('planner.loadingParts')}</div>`;return;}
    const sel=state.sel,rocket=state.rocket;
    const propulsion=isBooster(sel);
    const tabs=propulsion?(sel.kind==='booster'?[['sets',t('planner.assembly.setsTab')],['fins',t('planner.tabs.fins')]]:[])
      :sel.kind==='habitat'?[['engineering',t('planner.impact.engineering')],['minigame',t('planner.impact.minigame')],['score',t('planner.impact.score')]]
      :CABIN_GROUPS.map(([id,name])=>[id,name]);
    if(propulsion){
      if(sel.kind!=='booster'||state.tab!=='fins')state.tab='sets';
    }else if(!tabs.some(tab=>tab[0]===state.tab))state.tab=tabs[0][0];
    const categoryTabs=$('#category-tabs');
    categoryTabs.hidden=tabs.length===0;
    categoryTabs.classList.toggle('is-crew-tabs',sel.kind==='cabin');
    categoryTabs.innerHTML=tabs.map(([key,label])=>{
      const person=sel.kind==='cabin'?crew.find(c=>c.id===key):null;
      const ico=PART_IMPACT_SVG[key]?`<svg class="part-impact-ico is-${key}" viewBox="0 0 16 16" aria-hidden="true">${PART_IMPACT_SVG[key]}</svg>`
        :person?`<svg class="part-impact-ico is-crew-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${specialtyMarks[key]?.[0]||'M12 2 22 12 12 22 2 12z'}"/></svg>`:'';
      const style=person?` style="--crew:${person.color}"`:'';
      return `<button type="button" role="tab" data-tab="${key}"${person?` data-crew="${key}"`:''}${style} aria-selected="${key===state.tab}">${ico}<span>${label}</span></button>`;
    }).join('');
    $$('#category-tabs [data-tab]').forEach(button=>button.addEventListener('click',()=>{state.tab=button.dataset.tab;renderCatalog();$(`#category-tabs [data-tab="${state.tab}"]`).focus();}));
    const heading=$('#catalog-heading');
    heading.dataset.i18n=propulsion?'planner.assembly.sets':sel.kind==='habitat'?'planner.assembly.step.habitat':'planner.cabinTitle';
    heading.textContent=t(heading.dataset.i18n);
    const stageTag=$('#selected-stage-tag');
    stageTag.hidden=true;
    $('#part-legend').hidden=true;
    const room=moduleCount(rocket)<MAX_ROCKET_MODULES;
    const renderModuleSelector=({label,items,activeKey,attr,addAction,addLabel,canAdd,extraHtml=''})=>{
      const buttons=items.map(({key,title},index)=>
        `<button type="button" class="button assembly-stage" data-${attr}="${key}" aria-label="${esc(title)}" title="${esc(title)}" aria-pressed="${key===activeKey}">${index+1}</button>`
      ).join('');
      return `<div class="assembly-stages" role="group" aria-labelledby="assembly-stages-label">
        <span class="assembly-stages-label" id="assembly-stages-label">${label}</span>
        <div class="assembly-stage-buttons">${buttons}
          <button type="button" class="button amber assembly-add-stage" data-assembly-action="${addAction}" title="${esc(addLabel)}" aria-label="${esc(addLabel)}" ${canAdd?'':'disabled'}>+</button>
        </div>
      </div>${extraHtml}`;
    };
    const controls=$('#assembly-module-controls');
    if(propulsion){
      if(state.difficulty==='hard'){
        const items=['booster',...rocket.stages.map((_,index)=>`stage-${index}`)].map(key=>({key,title:stageName(key)}));
        controls.innerHTML=renderModuleSelector({
          label:t('planner.assembly.propulsionStages'),items,activeKey:moduleKey(sel),attr:'propulsion-stage',
          addAction:'addStage',addLabel:t('planner.assembly.addStage'),canAdd:room,
        });
      }else controls.innerHTML='';
    }else if(sel.kind==='habitat'){
      const items=Array.from({length:rocket.missionModules},(_,index)=>({
        key:index===0?'habitat':`habitat-${index}`,
        title:`${t('planner.assembly.step.habitat')} ${index+1}`,
      }));
      controls.innerHTML=renderModuleSelector({
        label:t('planner.assembly.step.habitat'),items,activeKey:moduleKey(sel),attr:'mission-module',
        addAction:'addMissionModule',addLabel:t('planner.assembly.addModule'),canAdd:room,
      });
    }else controls.innerHTML='';
    $$('[data-propulsion-stage]').forEach(button=>button.addEventListener('click',()=>{
      selectModule(button.dataset.propulsionStage);
      $('[data-propulsion-stage][aria-pressed="true"]')?.focus();
    }));
    $$('[data-mission-module]').forEach(button=>button.addEventListener('click',()=>{
      selectModule(button.dataset.missionModule,state.tab);
      $('[data-mission-module][aria-pressed="true"]')?.focus();
    }));
    $$('[data-assembly-action]').forEach(button=>button.addEventListener('click',()=>{
      const action=button.dataset.assemblyAction;
      if(action==='addStage')addStage(rocket.stages.length);
      else if(action==='removeStage')removeStage(sel.index);
      else if(action==='addMissionModule')addMissionModule(state.rocket.missionModules);
      else removeMissionModule(sel.index??0);
    }));
    const [,stageSub,stageStatus]=propulsion?moduleLabel(moduleKey(sel),DATA?metrics():null):['','',''];
    const summaryText=propulsion?(stageStatus?`${stageSub} · ${stageStatus}`:stageSub)
      :sel.kind==='habitat'?t('planner.assembly.missionCapacity',{used:installedIn(sel).length,total:ITEMS_PER_MISSION_MODULE})
      :t('planner.summaryCabin',{used:rocket.cabin.length,total:CABIN_SLOTS()});
    $('#catalog-summary').hidden=!summaryText;
    $('#catalog-summary').textContent=summaryText;
    const installed=installedIn(sel);
    const ids=partsFor(sel,state.tab);
    $('#parts-list').innerHTML=state.tab==='sets'?renderPropulsionSets(sel):ids.map(id=>{
      const p=part(id),on=installed.includes(id);
      const phase=sel.kind==='habitat'?`<span>${t(`planner.assembly.phase.${MISSION_PHASE(id)}`)}</span>`:'';
      return `<article class="part ${on?'equipped':''}"><div class="part-head"><div class="part-thumb" data-part-thumb="${esc(id)}">${partThumbFallback(id,p)}</div><div class="part-body"><div class="part-top"><span class="part-name">${esc(partName(id))}</span><span class="part-top-meta">${partImpactIcons(id)}</span></div><p>${esc(p?partRole(id).replace(/`/g,''):'')}</p></div></div><div class="part-metrics">${phase}${p?partMetrics(id).map(value=>`<span>${value}</span>`).join(''):''}</div><button type="button" data-part="${esc(id)}">${t(on?'planner.btnRemove':'planner.btnInstall')}</button></article>`;
    }).join('');
    $$('#parts-list [data-part]').forEach(button=>button.addEventListener('click',()=>{
      togglePart(button.dataset.part);
      $('#parts-list [data-part="'+CSS.escape(button.dataset.part)+'"]')?.focus({preventScroll:true});
    }));
    $$('#parts-list [data-engine]').forEach(button=>button.addEventListener('click',()=>plan('setPropulsion',button.dataset.engine,button.dataset.tank,{...sel})));
    window.dispatchEvent(new Event('astro:catalog'));
  }
  function setPlannerMobileTab(tab){
    const p=$('#planner');if(!p)return;
    const next=['blueprint','catalog','telemetry'].includes(tab)?tab:'blueprint';
    p.dataset.mobileTab=next;
    p.dataset.sideTab=next==='telemetry'?'telemetry':'catalog';
    $$('#planner-mobile-tabs [data-planner-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.plannerTab===next)));
  }
  $$('#planner-mobile-tabs [data-planner-tab]').forEach(b=>b.addEventListener('click',()=>setPlannerMobileTab(b.dataset.plannerTab)));
  const assemblySections=['booster','habitat','cabin'];
  const visitedAssembly=new Set(['booster']);
  let lockedHintShown=false;
  const sectionForModule=key=>key.startsWith('stage-')?'booster':key.startsWith('habitat')?'habitat':key;
  const assemblySection=()=>sectionForModule(moduleKey(state.sel));
  let lockedStageClicks = 0, lockedStageTimer = 0, coupledFlashTimer = 0;
  function flashCoupledBooster() {
    const boosterBtn = $('#stack-overlay [data-select="booster"]');
    if (!boosterBtn) return;
    clearTimeout(coupledFlashTimer);
    boosterBtn.classList.remove('is-coupled-flash');
    void boosterBtn.offsetWidth;
    boosterBtn.classList.add('is-coupled-flash');
    coupledFlashTimer = setTimeout(() => boosterBtn.classList.remove('is-coupled-flash'), 2150);
  }
  function inspectModule(key,tab){
    if(key.startsWith('stage-')&&state.difficulty!=='hard'){
      flashCoupledBooster();
      lockedStageClicks += 1;
      clearTimeout(lockedStageTimer);
      lockedStageTimer = setTimeout(() => { lockedStageClicks = 0; }, 6000);
      if (lockedStageClicks >= 2) toast(t('planner.assembly.upperStageLockedHint'));
      return;
    }
    lockedStageClicks = 0;
    if(!visitedAssembly.has(sectionForModule(key))){
      if(!lockedHintShown){
        lockedHintShown=true;
        selectModule('booster');
        const stepEl=$('#assembly-stepper [data-assembly-step="booster"]');
        if(stepEl){
          stepEl.classList.remove('is-pulse');
          void stepEl.offsetWidth;
          stepEl.classList.add('is-pulse');
          setTimeout(()=>stepEl.classList.remove('is-pulse'),1600);
        }
      }
      return;
    }
    selectModule(key,tab);
    setPlannerMobileTab('catalog');
  }
  function goToAssembly(key){
    selectModule(key);
    setPlannerMobileTab('catalog');
    $(`#assembly-stepper [data-assembly-step="${key}"]`)?.focus();
  }
  function renderAssemblyStepper(){
    const section=assemblySection(),index=assemblySections.indexOf(section);
    $('#assembly-stepper').innerHTML=assemblySections.map((key,step)=>{
      const active=key===section,visited=visitedAssembly.has(key);
      const style=active?' active':visited && step<index?' done':'';
      const label=esc(t(`planner.assembly.step.${key}`));
      return `<button type="button" class="lobby-step-tab${style}" data-assembly-step="${key}" aria-label="${label}" ${active?'aria-current="step"':''} ${visited?'':'disabled'}>
        <span class="lobby-step-num" aria-hidden="true">${String(step+1).padStart(2,'0')}</span>
        <span class="lobby-step-copy"><strong>${label}</strong></span>
      </button>`;
    }).join('');
    $$('[data-assembly-step]').forEach(button=>button.addEventListener('click',()=>goToAssembly(button.dataset.assemblyStep)));
    $('#assembly-back').hidden=index<=0;
    $('#assembly-next').hidden=index===assemblySections.length-1;
    if(index<assemblySections.length-1){
      const nextLabel=esc(t(`planner.assembly.step.${assemblySections[index+1]}`));
      $('#assembly-next').innerHTML=`${esc(t('planner.assembly.nextTo',{step:nextLabel}))} <span aria-hidden="true">→</span>`;
    }
    $('#launch-button').hidden=index!==assemblySections.length-1;
    $('#assembly-review').hidden=!rocketNeedsReview(state.rocket);
    $('#assembly-review').textContent=t('planner.assembly.review');
  }
  $('#assembly-back').addEventListener('click',()=>goToAssembly(assemblySections[assemblySections.indexOf(assemblySection())-1]));
  $('#assembly-next').addEventListener('click',()=>goToAssembly(assemblySections[assemblySections.indexOf(assemblySection())+1]));
  function renderPlanner(){renderTelemetry();renderRocket();renderAssemblyStepper();renderCatalog();renderWizard();syncSetup();}
  function selectModule(key,tab,silent=false){
    if(key.startsWith('stage-')&&state.difficulty!=='hard')key='booster';
    const keys=rocketKeys();
    const nextIdx=keys.indexOf(key);
    if(nextIdx<0)return;
    const prevIdx=keys.indexOf(moduleKey(state.sel));
    state.sel=parseKey(key);
    visitedAssembly.add(assemblySection());
    state.tab=isBooster(state.sel)?(tab==='fins'?'fins':'sets'):state.sel.kind==='habitat'?(tab==='minigame'?'minigame':'engineering'):(tab||'helena');
    if(!silent && prevIdx>=0 && prevIdx!==nextIdx)window.ASTRO_SFX?.moduleStep?.(nextIdx>prevIdx?1:-1);
    window.dispatchEvent(new CustomEvent('astro:focus-module',{detail:key}));
    renderPlanner();
  }
  let flashGuideTimer = 0;
  function flashPlannerParts(selector) {
    if (!selector) return;
    clearTimeout(flashGuideTimer);
    $$('.is-flash-guide').forEach(el => el.classList.remove('is-flash-guide'));
    const nodes = $$(selector).map(el => el.closest('.part') || el);
    nodes.forEach(el => {
      void el.offsetWidth;
      el.classList.add('is-flash-guide');
    });
    if (nodes.length) {
      flashGuideTimer = setTimeout(() => nodes.forEach(el => el.classList.remove('is-flash-guide')), 3650);
    }
  }
  function openPlannerParts(key, tab, focusSelector = '#category-tabs [aria-selected="true"]', highlightSelector = null) {
    selectModule(key, tab);
    setPlannerMobileTab('catalog');
    const target = $(focusSelector) || $('[data-propulsion-stage][aria-pressed="true"]');
    target?.focus({ preventScroll: true });
    const list = target?.closest('.parts-list');
    if (list) {
      const bounds = list.getBoundingClientRect();
      const part = (target.closest('.part') || target).getBoundingClientRect();
      if (part.top < bounds.top || part.bottom > bounds.bottom) list.scrollTop += part.top - bounds.top;
    }
    if (highlightSelector) flashPlannerParts(highlightSelector);
    return target;
  }
  function stepRocketModule(delta){
    const keys=rocketKeys().filter(k=>!k.startsWith('stage-')||state.difficulty==='hard');
    const idx=keys.indexOf(moduleKey(state.sel));
    const next=keys[idx+delta];
    if(next && visitedAssembly.has(sectionForModule(next)))selectModule(next);
  }
  window.addEventListener('keydown',e=>{
    if(state.screen!=='planner'||(e.key!=='ArrowUp'&&e.key!=='ArrowDown'))return;
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(document.querySelector('dialog[open]'))return;
    const tag=document.activeElement?.tagName;
    if(tag==='INPUT'||tag==='SELECT'||tag==='TEXTAREA')return;
    e.preventDefault();
    stepRocketModule(e.key==='ArrowUp'?1:-1);
  });
  // Rocket changes (the shared planner): each one is an action the host applies (plan → ROCKET_ACTIONS) and then
  // sends to the room; a guest sends it to the host instead. The selection and the tab stay on each screen, so the
  // part actions carry the module they apply to. An action returns an error text for the one who did it.
  const ROCKET_ACTIONS = {
    addStage(index){
      if(state.difficulty!=='hard')return t('planner.errors.noRoomStage');
      const rocket=state.rocket;
      if(moduleCount(rocket)>=MAX_ROCKET_MODULES || !Number.isInteger(index) || index<0 || index>rocket.stages.length)return t('planner.errors.noRoomStage');
      rocket.stages.splice(index,0,{type:'booster',engine:null,tank:null});
    },
    removeStage(index){
      if(state.difficulty!=='hard')return t('planner.errors.stageGone');
      if(!Number.isInteger(index) || !state.rocket.stages[index])return t('planner.errors.stageGone');
      state.rocket.stages.splice(index,1);
    },
    addMissionModule(index){
      const rocket=state.rocket;
      if(moduleCount(rocket)>=MAX_ROCKET_MODULES)return t('planner.errors.noRoomStage');
      const modules=ensureHabitatModules(rocket);
      const at=Number.isInteger(index)?Math.max(0,Math.min(modules.length,index)):modules.length;
      modules.splice(at,0,[]);
      syncHabitat(rocket);
    },
    removeMissionModule(index){
      const rocket=state.rocket;
      if(rocket.missionModules<=1)return t('planner.errors.unknownModule');
      const modules=ensureHabitatModules(rocket);
      const at=Number.isInteger(index)&&index>=0&&index<modules.length?index:modules.length-1;
      const available=modules.reduce((sum,list,i)=>i===at?sum:sum+Math.max(0,ITEMS_PER_MISSION_MODULE-list.length),0);
      const excess=modules[at].length-available;
      if(excess>0)return t('planner.assembly.freeSlots',{n:excess});
      const [removed]=modules.splice(at,1);
      for(const id of removed){
        const target=modules.find(list=>list.length<ITEMS_PER_MISSION_MODULE);
        if(target)target.push(id);
      }
      syncHabitat(rocket);
    },
    setPropulsion(engine,tank,sel){
      if(sel?.kind==='stage'&&state.difficulty!=='hard')return t('planner.assembly.invalidSet');
      if(!DATA || !sel || !isBooster(sel) || spec(engine).engineRole!==engineRole(sel)
        || spec(tank).tankRole!=='stage' || !sameFuel(engine,tank))return t('planner.assembly.invalidSet');
      Object.assign(boosterFor(sel),{engine,tank});
      if(sel.kind==='booster'){
        const automatic=previewBooster(state.rocket,engine,tank);
        if(automatic)state.rocket.stages[0]=automatic.upper;
      }
    },
    togglePart(id,sel,tab){
      const rocket=state.rocket;
      if(typeof id!=='string' || !sel)return t('planner.errors.unknownPart');
      if(sel.kind==='booster' && tab==='fins' && part(id)?.category==='fins'){
        rocket.booster.fins=rocket.booster.fins===id?null:id;
        return;
      }
      if(sel.kind!=='cabin' && sel.kind!=='habitat')return t('planner.errors.unknownModule');
      if(sel.kind==='habitat'){
        const modules=ensureHabitatModules(rocket);
        const modIndex=habitatIndexOf(sel);
        const slotList=modules[modIndex];
        if(!slotList)return t('planner.errors.unknownModule');
        const current=modules.find(list=>list.includes(id));
        if(current===slotList){
          slotList.splice(slotList.indexOf(id),1);
          syncHabitat(rocket);
          return;
        }
        if(!current && (!HABITAT_PARTS.includes(id) || !part(id)))return t('planner.errors.unknownPart');
        if(slotList.length>=ITEMS_PER_MISSION_MODULE)return t('planner.errors.habitatFull',{max:ITEMS_PER_MISSION_MODULE});
        if(current)current.splice(current.indexOf(id),1);
        slotList.push(id);
        syncHabitat(rocket);
        return;
      }
      const items=rocket.cabin;
      const index=items.indexOf(id);
      if(index>=0){items.splice(index,1);return;}
      if(!CABIN_GROUPS.some(group=>group[2].includes(id)))return t('planner.errors.unknownPart');
      const max=CABIN_SLOTS();
      if(items.length>=max)return t('planner.errors.cabinFull',{max});
      items.push(id);
    },
  };
  function plan(name,...args){
    const isRemovingPart = name==='togglePart' && (() => {
      const [id,sel,tab]=args;
      if(!sel)return false;
      if(sel.kind==='booster' && tab==='fins')return state.rocket.booster.fins===id;
      if(sel.kind==='habitat')return installedIn(sel).includes(id);
      if(sel.kind==='cabin')return state.rocket.cabin.includes(id);
      return false;
    })();
    const isDetach = name==='removeStage' || name==='removeMissionModule' || isRemovingPart;
    if(net.isGuest){
      if(name==='togglePart'){const [id,sel]=args;if(sel.kind==='cabin'&&!state.rocket.cabin.includes(id)&&state.rocket.cabin.length>=CABIN_SLOTS()){toast(t('planner.errors.cabinFull',{max:CABIN_SLOTS()}));window.ASTRO_SFX?.error?.();return false;}
        if(sel.kind==='habitat'&&!installedIn(sel).includes(id)&&installedIn(sel).length>=ITEMS_PER_MISSION_MODULE){toast(t('planner.errors.habitatFull',{max:ITEMS_PER_MISSION_MODULE}));window.ASTRO_SFX?.error?.();return false;}}
      net.act('rocket',name,...args);
      if(isDetach)window.ASTRO_SFX?.detach?.(); else window.ASTRO_SFX?.attach?.();
      return true;
    }
    const error=ROCKET_ACTIONS[name](...args);
    if(error){toast(error);window.ASTRO_SFX?.error?.();return false;}
    if(isDetach)window.ASTRO_SFX?.detach?.(); else window.ASTRO_SFX?.attach?.();
    if(wizardState.open){
      const step=WIZARD_STEPS[wizardState.step].id;
      const installedSet=name==='setPropulsion'&&step==='booster'&&args[2].kind==='booster';
      const installedSystem=name==='togglePart'&&(
        (step==='fins'&&args[1].kind==='booster'&&state.rocket.booster.fins===args[0])
        || (step==='bays'&&args[1].kind==='habitat'&&state.rocket.habitat.includes(args[0]))
        || (step==='cabin'&&args[1].kind==='cabin'&&state.rocket.cabin.includes(args[0])));
      if(installedSet||installedSystem)wizardState.lastStepDone=false;
    }
    fitSelection();renderPlanner();return true;
  }
  // After someone else's change, a selected stage that no longer exists falls back to the booster.
  function fitSelection(){
    if(rocketKeys().includes(moduleKey(state.sel)))return;
    if(state.sel.kind==='habitat'){
      state.sel={kind:'habitat'};
      return;
    }
    state.sel={kind:'booster'};
    state.tab='sets';
  }
  function addStage(index){if(plan('addStage',index)){toast(t('planner.stageAdded',{n:index+2}));if(!net.isGuest)selectModule(`stage-${index}`,undefined,true);}}
  function addMissionModule(index){
    const tab=state.sel.kind==='habitat'?state.tab:undefined;
    if(plan('addMissionModule',index) && !net.isGuest)selectModule(index===0?'habitat':`habitat-${index}`,tab,true);
  }
  function selectAfterRemoval(previous,kind,index){
    if(net.isGuest || previous.kind!==kind || (previous.index||0)<index)return;
    const nextIndex=(previous.index??0)-1;
    state.sel=kind==='stage'
      ? parseKey(nextIndex<0?'booster':`stage-${nextIndex}`)
      : parseKey(nextIndex<=0?'habitat':`habitat-${nextIndex}`);
    window.dispatchEvent(new CustomEvent('astro:stage-removed',{detail:moduleKey(state.sel)}));
    renderPlanner();
  }
  function removeStage(index){
    const previous=state.sel;
    if(!plan('removeStage',index))return;
    toast(t('planner.stageRemoved'));
    selectAfterRemoval(previous,'stage',index);
  }
  function removeMissionModule(index){
    const previous=state.sel;
    if(plan('removeMissionModule',index))selectAfterRemoval(previous,'habitat',index);
  }
  function togglePart(id){plan('togglePart',id,{...state.sel},state.tab);}

  // Rocket Construction Wizard — Dr. Nancy Grace Roman + Compact Chalkboard (Lousa)
  // Recommends the wizard on the user's first access to #planner only; can be reopened anytime via #wizard-toggle.
  const WIZARD_SEEN_KEY = 'astro-romana-wizard-seen';
  const wizardState = { open: false, promptOpen: false, step: 0, seen: false, blinkDismissed: false, lastStepDone: null };
  try { wizardState.seen = localStorage.getItem(WIZARD_SEEN_KEY) === '1'; } catch {}
  const openCatalogTab = (key, tab) => {
    setPlannerMobileTab('catalog');
    selectModule(key, tab);
  };
  const WIZARD_STEPS = [
    {
      id: 'booster',
      targets: () => [$('#planner .catalog')].filter(Boolean),
      clip: 'action_loop',
      check: m => {
        const b = state.rocket.booster;
        const done = Boolean(m?.ready);
        const reason = !b.engine ? 'noEngine' : !b.tank ? 'noTank' : !m?.ready ? 'mismatch' : m.twr < TWR_MIN() ? 'lowTwr' : 'ready';
        return {
          done,
          reason,
          vars: { twr: m?.ready ? U.decimal(m.twr, 2) : '—' },
        };
      },
      focus: () => openCatalogTab('booster', 'sets'),
    },
    {
      id: 'fins',
      targets: () => [$('#planner .catalog')].filter(Boolean),
      clip: 'action_loop',
      canContinue: true,
      check: () => ({done: Boolean(state.rocket.booster.fins)}),
      focus: () => openCatalogTab('booster', 'fins'),
    },
    {
      id: 'telemetry',
      targets: () => [$('#planner .telemetry')].filter(Boolean),
      clip: 'action_loop',
      canContinue: true,
      check: () => ({done: false}),
      focus: () => setPlannerMobileTab('telemetry'),
    },
    {
      id: 'bays',
      targets: () => [$('#planner .catalog'), $('#power-value')?.closest('.meter')].filter(Boolean),
      clip: 'action_loop',
      check: m => ({
        done: Boolean(m && m.gen >= m.draw),
        reason: m && m.gen < m.draw ? 'deficit' : 'ready',
        vars: { gen: number(m?.gen ?? 0), draw: number(m?.draw ?? 0) },
      }),
      focus: () => {
        openCatalogTab('habitat', 'engineering');
      },
    },
    {
      id: 'cabin',
      manualAdvance: true,
      targets: () => [$('#planner .catalog')].filter(Boolean),
      clip: 'action_loop',
      check: () => ({
        done: state.rocket.cabin.length > 0,
        reason: state.rocket.cabin.length > 0 ? 'ready' : 'empty',
        vars: { used: state.rocket.cabin.length, total: CABIN_SLOTS() },
      }),
      focus: () => openCatalogTab('cabin', 'helena'),
    },
    {
      id: 'launch',
      targets: () => [$('#budget-readout'), $('#launch-button')].filter(Boolean),
      clip: 'salute',
      check: m => {
        if (!m) return { done: false, reason: 'issues', vars: { cost: '—', budget: '—', issues: 1 } };
        let issues = 0;
        if (!m.ready || m.twr < TWR_MIN()) issues++;
        if (!m.orbit) issues++;
        if (!m.marsOk) issues++;
        if (m.cost > m.budget) issues++;
        if (m.gen < m.draw) issues++;
        return {
          done: issues === 0,
          reason: issues === 0 ? 'ready' : m.cost > m.budget ? 'overBudget' : 'issues',
          vars: { cost: money(m.cost), budget: money(m.budget), issues },
        };
      },
    },
  ];
  let activeBlinkTargets = [];
  function markWizardSeen() {
    wizardState.seen = true;
    try { localStorage.setItem(WIZARD_SEEN_KEY, '1'); } catch {}
  }
  function clearWizardBlink() {
    $$('#planner .wizard-blink, #planner .wizard-highlight').forEach(el => el.classList.remove('wizard-blink', 'wizard-highlight'));
    activeBlinkTargets = [];
  }
  function stopWizardBlinkOnly() {
    $$('#planner .wizard-blink').forEach(el => el.classList.remove('wizard-blink'));
  }
  function applyWizardBlink(def) {
    clearWizardBlink();
    if (!wizardState.open || !def?.targets) return;
    activeBlinkTargets = def.targets();
    activeBlinkTargets.forEach(el => {
      el.classList.add('wizard-highlight');
      if (!wizardState.blinkDismissed) el.classList.add('wizard-blink');
    });
  }
  const compactWizard = window.matchMedia('(max-width: 1100px), (max-height: 560px)');
  function positionWizard() {
    const dock = $('#rocket-wizard');
    if (!dock || dock.hidden) return;
    dock.classList.remove('is-beside');
    dock.classList.remove('is-at-top');
    const target = activeBlinkTargets.find(el => el.getClientRects().length);
    if (!target) return;
    const bounds = target.getBoundingClientRect();
    const gap = 16;
    const leftSpace = bounds.left - gap * 2;
    const rightSpace = window.innerWidth - bounds.right - gap * 2;
    const useRight = rightSpace >= leftSpace;
    const width = Math.min(620, useRight ? rightSpace : leftSpace);
    const card = dock.querySelector('.wizard-modal-card');
    const landscape = window.innerWidth > window.innerHeight;
    if ((!compactWizard.matches || landscape) && width >= 330) {
      dock.style.setProperty('--wizard-left', `${useRight ? bounds.right + gap : bounds.left - gap - width}px`);
      dock.style.setProperty('--wizard-width', `${width}px`);
      dock.classList.add('is-beside');
      const height = card.offsetHeight;
      const centered = (bounds.top + bounds.bottom - height) / 2;
      dock.style.setProperty('--wizard-top', `${Math.max(gap, Math.min(centered, window.innerHeight - height - gap))}px`);
    }
    const panel = card.getBoundingClientRect();
    const blocked = [$('[data-assembly-action="addStage"]'), $('#launch-button')]
      .filter(control => control?.getClientRects().length)
      .map(control => control.getBoundingClientRect())
      .find(button => panel.left < button.right && panel.right > button.left
        && panel.top < button.bottom && panel.bottom > button.top);
    if (blocked) {
      dock.classList.remove('is-beside');
      dock.classList.toggle('is-at-top', blocked.top > window.innerHeight - blocked.bottom);
    }
  }
  window.addEventListener('resize', positionWizard);
  function focusWizardStep(stepIdx) {
    if (!DATA) return;
    WIZARD_STEPS[stepIdx]?.focus?.();
  }
  function setWizardStep(step) {
    wizardState.step = Math.max(0, Math.min(WIZARD_STEPS.length - 1, step));
    wizardState.blinkDismissed = false;
    wizardState.lastStepDone = null;
    focusWizardStep(wizardState.step);
    renderWizard({ gesture: true });
  }
  function advanceWizard() {
    setWizardStep(wizardState.step + 1);
  }
  function setWizardOpen(open, { step = null, gesture = true } = {}) {
    wizardState.open = !!open;
    wizardState.promptOpen = false;
    if (typeof step === 'number' && step >= 0 && step < WIZARD_STEPS.length) wizardState.step = step;
    if (wizardState.open) {
      wizardState.blinkDismissed = false;
      wizardState.lastStepDone = null;
      focusWizardStep(wizardState.step);
    }
    markWizardSeen();
    renderWizard({ gesture });
  }
  function maybeAutoOpenWizard() {
    if (!wizardState.seen && !wizardState.open && !net.isGuest) {
      if (net.mode === 'solo') {
        setWizardOpen(true, { step: 0, gesture: true });
        return;
      }
      wizardState.promptOpen = true;
      renderWizard();
    }
  }
  function renderWizard({ gesture = false } = {}) {
    const dock = $('#rocket-wizard'), promptEl = $('#wizard-prompt'), plannerEl = $('#planner'), toggle = $('#wizard-toggle');
    if (!dock || !plannerEl) return;
    if (promptEl) promptEl.hidden = !wizardState.promptOpen || wizardState.open;
    dock.hidden = !wizardState.open;
    plannerEl.classList.toggle('has-wizard', wizardState.open);
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(wizardState.open));
      const label = toggle.querySelector('span[data-i18n]');
      if (label) label.textContent = t(wizardState.open ? 'planner.wizard.closeBtn' : 'planner.wizard.openBtn');
    }
    if (!wizardState.open) {
      clearWizardBlink();
      window.dispatchEvent(new CustomEvent('astro:wizard', { detail: { open: false } }));
      return;
    }
    const idx = wizardState.step, def = WIZARD_STEPS[idx], m = DATA ? metrics() : null;
    const status = def.check(m);
    if (!def.manualAdvance && status.done && wizardState.lastStepDone === false && idx < WIZARD_STEPS.length - 1) {
      advanceWizard();
      return;
    }
    const baseKey = `planner.wizard.steps.${def.id}`;
    $('#wizard-step-kicker').textContent = t('planner.wizard.kicker', { current: String(idx + 1).padStart(2, '0'), total: String(WIZARD_STEPS.length).padStart(2, '0') });
    $('#wizard-step-title').textContent = t(`${baseKey}.title`);
    $('#wizard-step-body').textContent = t(def.id === 'booster' && status.done
      ? 'planner.wizard.steps.booster.bodyInstalled' : `${baseKey}.body`, status.vars);
    const formulaEl = $('#wizard-formula');
    if (formulaEl) formulaEl.textContent = t(`${baseKey}.formula`, status.vars);
    const checkEl = $('#wizard-check');
    if (checkEl && status.vars) {
      const reasonKey = status.reason ? `${baseKey}.reasons.${status.reason}` : null;
      const reasonText = reasonKey ? t(reasonKey, status.vars) : '';
      const checkText = (reasonText && reasonText !== reasonKey)
        ? reasonText
        : t(status.done ? `${baseKey}.checkReady` : `${baseKey}.checkPending`, status.vars);
      checkEl.textContent = t(status.done ? 'planner.wizard.checkDone' : 'planner.wizard.checkPending', { text: checkText });
      checkEl.classList.toggle('is-done', status.done);
    }
    const justFixed = wizardState.lastStepDone === false && status.done === true;
    wizardState.lastStepDone = status.done;
    if (justFixed) {
      if (checkEl) {
        checkEl.classList.remove('just-fixed');
        void checkEl.offsetWidth;
        checkEl.classList.add('just-fixed');
      }
      if (def.id === 'launch') markRocketBuilt();
    }
    const nav = $('#wizard-steps-nav');
    if (nav) {
      nav.innerHTML = WIZARD_STEPS.map((s, i) => {
        const done = s.check(m).done;
        const issue = !done;
        return `<button type="button" class="chalk-step-pip${i === idx ? ' active' : ''}${done ? ' done' : ''}${issue ? ' has-issue' : ''}" role="tab" aria-selected="${i === idx}" data-wizard-step="${i}" title="${esc(t(`planner.wizard.steps.${s.id}.title`))}">${i + 1}</button>`;
      }).join('');
      $$('[data-wizard-step]', nav).forEach(b => b.addEventListener('click', () => setWizardStep(+b.dataset.wizardStep)));
    }
    const prevBtn = $('#wizard-prev'), nextBtn = $('#wizard-next');
    if (prevBtn) prevBtn.disabled = idx === 0;
    if (nextBtn) {
      nextBtn.hidden = !status.done && !def.canContinue && LV().failures && def.id !== 'cabin' && def.id !== 'launch';
      nextBtn.textContent = t(def.manualAdvance ? 'planner.wizard.cabinReadyBtn'
        : idx === WIZARD_STEPS.length - 1 ? 'planner.wizard.finishBtn' : 'planner.wizard.nextBtn');
      nextBtn.classList.toggle('is-ready-next', status.done && idx < WIZARD_STEPS.length - 1);
    }
    applyWizardBlink(def);
    positionWizard();
    const clip = justFixed ? (def.id === 'launch' ? 'salute' : 'wave') : (def.id === 'launch' ? (status.done ? 'salute' : 'action_loop') : def.clip);
    window.dispatchEvent(new CustomEvent('astro:wizard', { detail: { open: true, step: idx, id: def.id, clip: (gesture || justFixed) ? clip : null } }));
  }
  // Stop blinking as soon as the user clicks the suggested element on screen, keeping the solid yellow border.
  $('#planner')?.addEventListener('pointerdown', e => {
    if (!wizardState.open || wizardState.blinkDismissed || !activeBlinkTargets.length) return;
    if (activeBlinkTargets.some(el => el.contains(e.target))) {
      wizardState.blinkDismissed = true;
      stopWizardBlinkOnly();
    }
  }, true);
  $('#wizard-prompt-start')?.addEventListener('click', () => setWizardOpen(true, { step: 0, gesture: true }));
  $('#wizard-prompt-dismiss')?.addEventListener('click', () => { wizardState.promptOpen = false; markWizardSeen(); renderWizard(); });
  $('#wizard-toggle')?.addEventListener('click', () => setWizardOpen(!wizardState.open, { gesture: true }));
  $('#wizard-close')?.addEventListener('click', () => setWizardOpen(false));
  $('#wizard-skip')?.addEventListener('click', () => setWizardOpen(false));
  $('#wizard-prev')?.addEventListener('click', () => { if (wizardState.step > 0) setWizardStep(wizardState.step - 1); });
  $('#wizard-next')?.addEventListener('click', () => {
    if (wizardState.step < WIZARD_STEPS.length - 1) advanceWizard();
    else setWizardOpen(false);
  });
  $('#wizard-nancy-view')?.addEventListener('click', () => {
    window.dispatchEvent(new CustomEvent('astro:wizard-gesture', { detail: { clip: 'action_loop' } }));
  });
  $('#wizard-nancy-view')?.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('astro:wizard-gesture', { detail: { clip: 'action_loop' } }));
    }
  });
  window.addEventListener('astro:settings', () => { if (wizardState.open || wizardState.promptOpen) renderWizard(); });
  let launchRiskTarget = null;
  let launchRiskHighlightTimer;
  function highlightLaunchRisk(target) {
    clearTimeout(launchRiskHighlightTimer);
    launchRiskTarget?.classList.remove('launch-risk-target');
    launchRiskTarget = target?.closest('.part') || target;
    if (!launchRiskTarget) return;
    launchRiskTarget.classList.add('launch-risk-target');
    launchRiskHighlightTimer = setTimeout(() => {
      launchRiskTarget.classList.remove('launch-risk-target');
      launchRiskTarget = null;
    }, 2250);
  }
  let launchReviewPages = [], launchReviewPage = 0;
  function showLaunchReviewRange(start, end) {
    const risks = $('#launch-summary .launch-risks');
    const metrics = $$('#launch-metrics .launch-bonus-item, #launch-metrics .launch-bonuses > p');
    const warnings = $$('.launch-risks > :not(h4)');
    [...metrics, ...warnings].forEach((item, i) => { item.hidden = i < start || i >= end; });
    $('#launch-metrics').hidden = start >= metrics.length;
    risks.hidden = end <= metrics.length;
  }
  function showLaunchReviewPage(page) {
    launchReviewPage = Math.min(launchReviewPages.length - 1, Math.max(0, page));
    showLaunchReviewRange(...launchReviewPages[launchReviewPage]);
    $('#launch-page-number').textContent = `${launchReviewPage + 1} / ${launchReviewPages.length}`;
    $('#launch-prev-page').disabled = launchReviewPage === 0;
    $('#launch-next-page').disabled = launchReviewPage === launchReviewPages.length - 1;
  }
  function paginateLaunchReview() {
    if (!$('#launch-dialog').open) return;
    const summary = $('#launch-summary'), pager = $('#launch-pager');
    const count = $$('#launch-metrics .launch-bonus-item, #launch-metrics .launch-bonuses > p, .launch-risks > :not(h4)').length;
    if (!count) return;
    const pageStart = launchReviewPages[launchReviewPage]?.[0] ?? 0;
    const fits = () => summary.scrollHeight <= summary.clientHeight + 1;
    pager.hidden = true;
    showLaunchReviewRange(0, count);
    launchReviewPages = [[0, count]];
    if (!fits()) {
      pager.hidden = false;
      launchReviewPages = [];
      for (let start = 0; start < count;) {
        let end = start + 1;
        while (end < count) {
          showLaunchReviewRange(start, end + 1);
          if (!fits()) break;
          end++;
        }
        launchReviewPages.push([start, end]);
        start = end;
      }
    }
    showLaunchReviewPage(launchReviewPages.findIndex(([start, end]) => start <= pageStart && end > pageStart));
  }
  $('#launch-prev-page').addEventListener('click', () => showLaunchReviewPage(launchReviewPage - 1));
  $('#launch-next-page').addEventListener('click', () => showLaunchReviewPage(launchReviewPage + 1));
  new ResizeObserver(paginateLaunchReview).observe($('#launch-summary'));
  function showLaunch(){
    if(rocketNeedsReview(state.rocket)){toast(t('planner.assembly.review'));return;}
    const m=metrics(),lift=liftoffOf(m),abort=lift.ok?abortOf(m):null,warnings=[];
    const addWarning = (text, key, tab, focusSelector) => warnings.push({ text, key, tab, focusSelector });
    if(abort?.reason==='too-few-stages')addWarning(abort.warn,'booster','sets');
    if (!lift.ok) {
      const tab = ['no-tank', 'propellant'].includes(lift.reason) ? 'tank' : 'engine';
      addWarning(lift.status, 'booster', tab);
    }
    if (m.cost > m.budget) addWarning(t('launch.risks.overBudget'), 'booster', 'engine');
    if (LV().failures || LV().penalties) {
    for (const stage of m.stack.slice(1)) {
      if (!stage.issue) continue;
      const name = capFirst(stageName(stage.key));
      const text = stage.issue === 'thrust'
        ? t('launch.risks.stageWeak', { stage: name, twr: U.decimal(stage.twr, 2), min: U.decimal(UPPER_TWR(), 1) })
        : t('launch.risks.stageCantFire', { stage: name });
      const parts = state.rocket.stages[Number(stage.key.slice(6))];
      const tab = stage.issue === 'propellant' || (stage.issue === 'incomplete' && parts.engine) ? 'tank' : 'engine';
      addWarning(text, stage.key, tab);
    }
    if (lift.ok && m.twr < TWR_MIN()) {
      const tab = state.rocket.booster.engine && (!state.rocket.booster.tank || m.issue === 'propellant') ? 'tank' : 'engine';
      addWarning(t('launch.risks.lowTwr', { min: U.decimal(TWR_MIN(), 1) }), 'booster', tab);
    }
    if (m.gen < m.draw) {
      addWarning(t('launch.risks.powerDeficit'), 'habitat', 'engineering');
    }
    const inst=installedParts();
    if (LV().penalties && !SHELTER_PARTS.some(id => inst.has(id))) {
      addWarning(t('launch.risks.noShelter'), 'cabin', 'maya', '[data-part="cabin-storm-shelter"]');
    }
    if (m.ready && !m.orbit) addWarning(t('launch.risks.noOrbit', { dv: U.velocityMs(m.dv), leo: U.velocityMs(m.leo) }), 'booster', 'tank');
    if (m.orbit && !m.marsOk) {
      addWarning(t('launch.risks.noMars', { marsDv: U.velocityMs(m.marsDv), transfer: U.velocityMs(m.transfer) }), m.refuelStage.key, 'tank');
    }
    }
    const abortTitle = abort?.reason==='too-few-stages' ? abort.title
      : t(abort?.reason==='no-orbit'?'launch.titleNoOrbit':'launch.titleNoMars');
    $('#launch-title').textContent=!lift.ok?t('launch.titleNoPad'):abort?abortTitle:warnings.length?t('launch.titleRisks'):t('launch.titleReady');
    $('#launch-message').textContent=!lift.ok?t('launch.msgNoPad',{detail:lift.detail}):abort?t('launch.msgAbort',{warn:abort.warn}):warnings.length&&!LV().failures?t('launch.msgEasy'):warnings.length?t('launch.msgRisks'):t('launch.msgReady');
    const summary = $('#launch-summary');
    summary.querySelector('.launch-risks')?.remove();
    const instAll = installedParts();
    const catBadge = cats => cats.map(c => `<span class="launch-cat-tag is-${c}"><svg class="part-impact-ico" viewBox="0 0 16 16" aria-hidden="true">${PART_IMPACT_SVG[c]}</svg>${esc(t(`planner.impact.${c}`))}</span>`).join('');
    const bonuses = [];
    if (state.rocket.booster.fins) {
      const pct = Math.round((1 - (spec(state.rocket.booster.fins).aeroDriftFactor ?? 1)) * 100);
      if (pct > 0) bonuses.push({ cats: ['minigame'], text: t('launch.bonuses.fins', { pct }) });
    }
    if (DISH_PARTS.some(id => instAll.has(id))) {
      bonuses.push({ cats: ['minigame', 'score'], text: t('launch.bonuses.dish') });
    }
    if (SHELTER_PARTS.some(id => instAll.has(id))) {
      bonuses.push({ cats: ['minigame'], text: t('launch.bonuses.shelter') });
    }
    if (instAll.has('cabin-orion-cockpit') || instAll.has('cabin-autonav-conjunction')) {
      bonuses.push({ cats: ['minigame'], text: t('launch.bonuses.cockpit') });
    }
    if (instAll.has('edl-trn-medli2') || instAll.has('edl-aspire-loftid')) {
      bonuses.push({ cats: ['minigame', 'score'], text: t('launch.bonuses.edl') });
    }
    const sciCount = ['truss-ingenuity', 'drill-corer-cryo', 'sci-hirise-sharad', 'sci-pixl-sherloc-supercam', 'sci-seis-caching', 'cabin-msg-minion'].filter(id => instAll.has(id)).length;
    if (sciCount > 0) {
      bonuses.push({ cats: ['score'], text: t('launch.bonuses.science', { count: sciCount }) });
    }
    if (m.gen >= m.draw && m.gen > 0) {
      bonuses.push({ cats: ['engineering'], text: t('launch.bonuses.power') });
    }
    $('#launch-metrics').innerHTML = `<section class="launch-bonuses" aria-labelledby="launch-bonuses-heading"><h4 id="launch-bonuses-heading">${esc(t('launch.bonuses.heading'))}</h4>${bonuses.length ? bonuses.map(b => `<div class="launch-bonus-item"><div class="launch-bonus-cats">${catBadge(b.cats)}</div><strong>${esc(b.text)}</strong></div>`).join('') : `<p class="muted">${esc(t('launch.bonuses.none'))}</p>`}</section>`;
    const risks = document.createElement('section');
    risks.className = 'launch-risks';
    risks.setAttribute('aria-labelledby', 'launch-risks-heading');
    const heading = document.createElement('h4');
    heading.id = 'launch-risks-heading';
    heading.textContent = t('launch.summary.risks');
    risks.append(heading);
    if (!warnings.length) {
      const clear = document.createElement('p');
      clear.textContent = t('common.allClear');
      risks.append(clear);
    }
    const dialog = $('#launch-dialog');
    for (const warning of warnings) {
      const button = document.createElement('button');
      button.className = 'launch-risk';
      button.type = 'button';
      const arrow = document.createElement('span');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';
      button.append(warning.text, arrow);
      button.addEventListener('click', () => {
        dialog.close();
        if (warning.key) {
          highlightLaunchRisk(openPlannerParts(warning.key, warning.tab, warning.focusSelector));
        } else {
          setPlannerMobileTab('blueprint');
          window.dispatchEvent(new CustomEvent('astro:focus-module', { detail: null }));
          const insertion = $('#stack-overlay [data-insert="0"]');
          if (insertion?.getClientRects().length) insertion.focus({ preventScroll: true });
          else $('#rocket-overview')?.focus({ preventScroll: true });
          highlightLaunchRisk(insertion);
        }
      });
      risks.append(button);
    }
    summary.append(risks);
    $('#launch-confirm').textContent=!lift.ok||abort?t('launch.btnLaunchAnyway'):warnings.length&&!LV().failures?t('launch.btnLaunchWarnings'):warnings.length?t('launch.btnLaunchRisks'):t('launch.btnLaunchMission');
    launchReviewPages = [];
    launchReviewPage = 0;
    $('#launch-pager').hidden = true;
    dialog.showModal();
    paginateLaunchReview();
    $('#launch-close').focus({ preventScroll: true });
  }
  function setupStars(){const canvas=$('#stars'),ctx=canvas.getContext('2d');if(!ctx)return;let stars=[];let width=0,height=0;const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;function resize(){const ratio=Math.min(devicePixelRatio||1,2);width=canvas.clientWidth;height=canvas.clientHeight;canvas.width=width*ratio;canvas.height=height*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);stars=Array.from({length:Math.min(150,Math.floor(width*height/8500))},(_,i)=>({x:((i*2819)%1009)/1009*width,y:((i*3877)%1013)/1013*height,r:.4+(i%5)*.25,phase:i*.63,c:['#FCE8A6','#f7dfff','#c9a6ff'][i%3]}));}function draw(time){ctx.clearRect(0,0,width,height);for(const star of stars){ctx.globalAlpha=.25+.45*(.5+.5*Math.sin(time*.0008+star.phase));const r=star.r*1.7;ctx.fillStyle=star.c;ctx.beginPath();ctx.moveTo(star.x,star.y-r);ctx.lineTo(star.x+r*.6,star.y);ctx.lineTo(star.x,star.y+r);ctx.lineTo(star.x-r*.6,star.y);ctx.fill();}ctx.globalAlpha=1;if(!reduce)requestAnimationFrame(draw);}resize();window.addEventListener('resize',resize);requestAnimationFrame(draw);}
  const WORLD_IDS=['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune'];
  const worldName = w => t(`orbit.worlds.${w}`);
  // Every planet can be picked; only Mars opens a mission in this prototype, the others show as unavailable.
  // The orbit map listens to astro:world (reticle, and the planet the planning background zooms into).
  state.world = state.world || 'mars';
  function selectWorld(w){
    state.world=w;
    $$('[data-world]').forEach(b=>{const on=b.dataset.world===w;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));const id=b.dataset.world,name=worldName(id);b.setAttribute('aria-label',id==='mars'?`${name}, ${t('orbit.selectedEyebrow').toLowerCase()}`:id==='earth'?`${name}, ${t('orbit.statusOrigin').toLowerCase()}`:`${name}, ${t('orbit.unavailableLower')}`);});
    const open=w==='mars',name=worldName(w);
    $('#objective-title').textContent=open?t('orbit.exploreMars'):name;
    $('#objective-description').textContent=open?t('orbit.marsDesc'):w==='earth'?t('orbit.earthDesc'):t('orbit.unavailableDesc',{name});
    $('#objective-profile').textContent=open?t('orbit.profileCrewed'):'—';
    $('#objective-constraint').textContent=open?t('orbit.constraintValue'):'—';
    $('#objective-status').textContent=open?t('orbit.statusReady'):w==='earth'?t('orbit.statusOrigin'):t('orbit.statusUnavailable');
    $('#objective-status').classList.toggle('locked',!open);
    renderLobbyStepper();
    window.dispatchEvent(new CustomEvent('astro:world',{detail:w}));
  }
  let zoomingToSite = false;
  function goToLandingSite(){
    if(net.isGuest || state.world !== 'mars' || zoomingToSite) return;
    if(state.lobbyStep === 'destination' && window.ASTRO_ZOOM_TO_PLANET){
      zoomingToSite = true;
      window.ASTRO_ZOOM_TO_PLANET().then(() => { zoomingToSite = false; setLobbyStep('site'); });
    }else{
      setLobbyStep('site');
    }
  }
  // The destination, the landing site and the difficulty are host controls; a guest only looks at the site details.
  $$('[data-world]').forEach(button=>button.addEventListener('click',()=>{
    if(net.isGuest)return;
    const w = button.dataset.world;
    selectWorld(w);
    syncSetup();
  }));
  function requestGameFullscreen() {
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    const root = document.documentElement;
    const req = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!req) return;
    try { Promise.resolve(req.call(root)).catch(() => {}); } catch {}
  }
  let playClicks = 0, playClickTimer = 0, playLaunchToken = 0, playBreakupActive = false, nancyNoticeTimer = 0, nancyOutsideOff = null;
  function hideMenuNancyNotice() {
    const el = $('#menu-nancy-notice');
    clearTimeout(nancyNoticeTimer);
    nancyOutsideOff?.();
    nancyOutsideOff = null;
    if (!el || el.hidden) return;
    el.classList.remove('show');
    setTimeout(() => { if (!el.classList.contains('show')) el.hidden = true; }, 240);
  }
  function showMenuNancyNotice(ms = 7000) {
    const el = $('#menu-nancy-notice');
    if (!el) { toast(t('menu.rocketBrokenToast'), ms); return; }
    const txt = $('#menu-nancy-text');
    if (txt) txt.textContent = t('menu.rocketBrokenToast');
    el.hidden = false;
    void el.offsetWidth;
    el.classList.add('show');
    window.ASTRO_MENU_NANCY?.show?.();
    clearTimeout(nancyNoticeTimer);
    nancyOutsideOff?.();
    const onOutside = e => {
      if (!el.contains(e.target)) hideMenuNancyNotice();
    };
    const bindTimer = setTimeout(() => {
      document.addEventListener('pointerdown', onOutside, true);
    }, 2000);
    nancyOutsideOff = () => {
      clearTimeout(bindTimer);
      document.removeEventListener('pointerdown', onOutside, true);
    };
    nancyNoticeTimer = setTimeout(hideMenuNancyNotice, ms);
  }
  $('#play-button').addEventListener('click',()=>{
    if (playBreakupActive) return;
    playClicks += 1;
    clearTimeout(playClickTimer);
    playClickTimer = setTimeout(() => { playClicks = 0; }, 1600);
    if (playClicks >= 10) {
      playClicks = 0;
      playLaunchToken += 1;
      playBreakupActive = true;
      showMenuNancyNotice(7000);
      const finish = () => { playBreakupActive = false; };
      window.ASTRO_LAUNCH_BREAKUP ? window.ASTRO_LAUNCH_BREAKUP().then(finish) : finish();
      return;
    }
    requestGameFullscreen();
    const token = ++playLaunchToken;
    const go=()=>{
      if (token !== playLaunchToken || playBreakupActive) return;
      playClicks = 0;
      setLobbyStep(net.isGuest?'crew':net.isHost?'difficulty':'mode');
      showScreen('lobby');
    };
    window.ASTRO_LAUNCH?window.ASTRO_LAUNCH().then(go):go();
  });
  $('#leaderboard-button')?.addEventListener('click',()=>openLeaderboard());
  $('#leaderboard-back')?.addEventListener('click',()=>showScreen(leaderboardReturnScreen, { localOnly: leaderboardReturnScreen === 'results' }));
  $('#leaderboard-refresh')?.addEventListener('click',()=>loadLeaderboardScreen());
  $('#results-open-lb')?.addEventListener('click',()=>openLeaderboard(net.mode==='solo'?'solo':'server'));
  $('#settings-button')?.addEventListener('click',openSettings);
  $('#menu-settings-top-btn')?.addEventListener('click',openSettings);
  $('#contact-link')?.addEventListener('click',()=>{void copyContactEmail();});
  $('#settings-back')?.addEventListener('click',()=>showScreen(settingsReturnScreen, { localOnly: true }));
  $('#lobby-back').addEventListener('click',()=>{
    if(net.isGuest)return;
    if(state.lobbyStep==='mode'&&mpExpanded){setMpExpanded(false,{focus:true});return;}
    const i = LOBBY_STEPS.indexOf(state.lobbyStep);
    if(i > 0) setLobbyStep(LOBBY_STEPS[i - 1]);
    else showScreen('menu');
  });
  $('#mode-solo-btn').addEventListener('click',()=>{
    soloSelected = true;
    syncMpExpansionUI();
    if(net.mode!=='solo'){void leaveRoomToMenu();return;}
    setLobbyStep('difficulty');
  });
  $('[data-mode-card="solo"]')?.addEventListener('click', e => {
    if (e.target.closest('button, input, a, label')) return;
    $('#mode-solo-btn')?.click();
  });
  $('[data-mode-card="multiplayer"]')?.addEventListener('click', e => {
    if (mpExpanded || e.target.closest('button, input, a, label')) return;
    $('#mode-mp-cta button:not(:disabled)')?.click();
  });
  $('#lobby-next').addEventListener('click',()=>{
    if(net.isGuest)return;
    if(state.lobbyStep==='mode' && soloSelected && !mpExpanded && net.mode==='solo')setLobbyStep('difficulty');
    else if(state.lobbyStep==='difficulty')setLobbyStep('destination');
    else if(state.lobbyStep==='destination')goToLandingSite();
    else if(state.lobbyStep==='site')setLobbyStep('crew');
    else if(state.lobbyStep==='crew')showScreen('planner');
  });
  $$('#mars-pins [data-mars-pin]').forEach(pin=>pin.addEventListener('click',()=>{
    if(net.isGuest)return;
    selectSite(pin.dataset.marsPin,true);
  }));
  $$('#lobby-stepper [data-lobby-step]').forEach(tab=>tab.addEventListener('click',()=>{
    if(net.isGuest)return;
    setLobbyStep(tab.dataset.lobbyStep);
  }));
  $('#planner-back').addEventListener('click',()=>{setLobbyStep('crew');showScreen('lobby');});
  const setDifficulty=level=>{
    state.difficulty=level;
    if(level!=='hard'){
      if(state.rocket.stages.length>1)state.rocket.stages=state.rocket.stages.slice(0,1);
      if(DATA&&state.rocket.booster.engine&&state.rocket.booster.tank){
        const auto=previewBooster(state.rocket,state.rocket.booster.engine,state.rocket.booster.tank);
        if(auto)state.rocket.stages[0]=auto.upper;
      }
      if(state.sel.kind==='stage'){state.sel={kind:'booster'};state.tab='sets';}
    }
    renderDifficultyStep();renderBadge();renderLobbyStepper();
    if(DATA)renderPlanner();else renderTelemetry();
  };
  $('#launch-button').addEventListener('click',showLaunch);
  $('#launch-close').addEventListener('click',()=>$('#launch-dialog').close());
  // Launch: the pad and the countdown (web/launch.js), then the cockpit in the pilot's view. The pad already
  // showed the ignition, so the ascent (liftoff minigame) starts at once.
  // A rocket that cannot lift off (liftoffOf) plays its failure on the pad and goes straight to the debrief.
  $('#launch-confirm').addEventListener('click',()=>{
    $('#launch-dialog').close();
    const lift=DATA?liftoffOf(metrics()):{ok:true,accel:1};
    net.emit({k:'launch',lift}); // guests watch the same pad (and, if it never lifts off, the same debrief)
    let started=false;
    const go=()=>{if(started)return;started=true;const sim=window.ASTRO_SIM;if(!lift.ok){sim?.failLaunch(lift);return;}sim?.startFlight();if(sim?.flight)sim.flight.throttle=Math.max(sim.flight.throttle,.7);};
    if(window.ASTRO_LAUNCHPAD){
      try{Promise.resolve(window.ASTRO_LAUNCHPAD(lift)).then(go,err=>{console.warn('Launchpad fallback:',err);go();});}
      catch(err){console.warn('Launchpad sync fallback:',err);go();}
    }else{go();}
  });
  // Low-poly art: planets and terrain are flat-shaded triangles, like the 3D models.
  const RAMPS = {
    mars:['#3a0f1c','#8F241E','#b8391f','#E04F26','#EE7B57','#f6a07f'],
    marsDark:['#2a0c18','#4a1420','#6e1d1d','#8F241E','#a8361f','#c4502e'],
    ice:['#8a7a86','#c9b8b0','#e9dccb','#FCE8A6','#fff6dc','#ffffff'],
    ocean:['#0b1a3a','#123a6b','#1d5f9a','#2c86ba','#5fb8dc','#a8e6f0'],
    land:['#14261a','#24432a','#3d6b3a','#5f8f4a','#93b46a','#cfe0a0'],
    jupiter:['#2e2020','#5a3e33','#8c6a50','#b8936e','#dcc19a','#f4e2c4'],
    jupiterBand:['#2a1612','#4e2c22','#7a4632','#a5643f','#c98855','#e8b27a'],
    sun:['#8F241E','#E04F26','#F59E0B','#f8c14a','#FCE8A6','#fff7df'],
    rock:['#1a1022','#33263a','#4d3d4c','#6b5a62','#8e7c7c','#b3a196'],
    jezero:['#2a0f22','#4a1420','#8F241E','#b8391f','#E04F26','#EE7B57'],
    gale:['#24101f','#3f1d24','#6e3324','#9c5129','#c27a3a','#e0a35a'],
    ground:['#1D1128','#3a1424','#5e1d22','#8F241E','#b8391f','#E04F26'],
    mercury:['#2a2428','#4a4246','#6e6468','#948a88','#b8aea6','#d8d0c6'],
    venus:['#5a4a2a','#8c7442','#bfa065','#dcc288','#efdcab','#fbf0d0'],
    saturn:['#4a3b25','#7d6542','#b09460','#d4ba82','#ead6a6','#f8ecc9'],
    saturnBand:['#3e2f1e','#6b5236','#957650','#b89a6a','#d2b88a','#e8d6ae'],
    uranus:['#1c3d48','#2f6573','#4f97a5','#7cc2cc','#aee0e3','#dff5f5'],
    neptune:['#0d1a4a','#1a2f7a','#2b4fb0','#4672d4','#7c9fe8','#b9cdf6']
  };
  const random = seed => { let s = (seed * 9973) % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  const pick = (ramp, frac) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(frac * ramp.length)))];
  const poly = (pts, fill) => `<polygon points="${pts.map(p => p[0].toFixed(3) + ',' + p[1].toFixed(3)).join(' ')}" fill="${fill}" stroke="${fill}"/>`;
  // Triangle strip between two closed rings of different vertex counts.
  function zip(A, B) {
    const T = Math.PI * 2, base = Math.atan2(A[0][1], A[0][0]);
    const ang = p => ((Math.atan2(p[1], p[0]) - base) % T + T) % T;
    let start = 0; B.forEach((p, j) => { if (ang(p) < ang(B[start])) start = j; });
    const b = B.map((_, j) => B[(start + j) % B.length]), at = A.map(ang), bt = b.map(ang), tris = [];
    let i = 0, j = 0;
    while (i < A.length || j < b.length) {
      const nextA = i < A.length ? (i + 1 < A.length ? at[i + 1] : T) : Infinity;
      const nextB = j < b.length ? (j + 1 < b.length ? bt[j + 1] : T + bt[0]) : Infinity;
      if (nextA <= nextB) { tris.push([A[i % A.length], A[(i + 1) % A.length], b[j % b.length]]); i++; }
      else { tris.push([A[i % A.length], b[(j + 1) % b.length], b[j % b.length]]); j++; }
    }
    return tris;
  }
  // Sphere seen from the front: rings of vertices lifted onto the sphere, one flat colour per face.
  function facetPolys({ ramp, seed = 1, rings = [6, 12, 18], light = [-.55, -.6, .58], regions = [] }) {
    const rnd = random(seed), L = unit(light);
    const loops = rings.map((n, i) => {
      const last = i === rings.length - 1, r = (i + 1) / rings.length, off = rnd() * 6.283;
      return Array.from({ length: n }, (_, k) => {
        const a = off + (k + (last ? 0 : (rnd() - .5) * .5)) * 6.283 / n, rr = last ? 1 : r * (.9 + rnd() * .14);
        return [rr * Math.cos(a), rr * Math.sin(a)];
      });
    });
    const tris = loops[0].map((p, k, a) => [[0, 0], p, a[(k + 1) % a.length]]);
    for (let i = 0; i + 1 < loops.length; i++) tris.push(...zip(loops[i], loops[i + 1]));
    const lift = ([x, y]) => [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))];
    return `<g stroke-width=".008" stroke-linejoin="round">${tris.map(tri => {
      const [a, b, c] = tri.map(lift), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
      if (n[2] < 0) n = n.map(x => -x);
      const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3;
      const region = regions.find(r => r.test(cx, cy));
      return poly(tri, pick(region ? region.ramp : ramp, Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) + (rnd() - .5) * .12));
    }).join('')}</g>`;
  }
  const facetPlanet = opts => `<svg viewBox="-1.02 -1.02 2.04 2.04" aria-hidden="true">${facetPolys(opts)}</svg>`;
  const PLANETS = {
    mars: { ramp: RAMPS.mars, regions: [{ test: (x, y) => y < -.8, ramp: RAMPS.ice }, { test: (x, y) => Math.sin(x * 4.2 + 1.3) * Math.cos(y * 3.1 - .4) > .42, ramp: RAMPS.marsDark }] },
    earth: { ramp: RAMPS.ocean, regions: [{ test: (x, y) => Math.abs(y) > .82, ramp: RAMPS.ice }, { test: (x, y) => Math.sin(x * 3.3 + .6) + Math.cos(y * 4.1 + x * 1.7) > .9, ramp: RAMPS.land }] },
    jupiter: { ramp: RAMPS.jupiter, regions: [{ test: (x, y) => Math.floor((y + 1) * 3.2) % 2 === 1, ramp: RAMPS.jupiterBand }] },
    mercury: { ramp: RAMPS.mercury },
    venus: { ramp: RAMPS.venus },
    saturn: { ramp: RAMPS.saturn, regions: [{ test: (x, y) => Math.floor((y + 1) * 3.6) % 2 === 1, ramp: RAMPS.saturnBand }] },
    uranus: { ramp: RAMPS.uranus },
    neptune: { ramp: RAMPS.neptune, regions: [{ test: (x, y) => Math.hypot(x + .3, y + .25) < .22, ramp: RAMPS.ocean }] }
  };
  // Landscape: rows of jittered vertices from a silhouette profile down to the bottom edge.
  function facetTerrain({ profile, ramp, seed = 1, w = 160, h = 100, cols = 12, rows = 5 }) {
    const rnd = random(seed);
    const top = x => { for (let k = 1; k < profile.length; k++) if (x <= profile[k][0]) { const [x0, y0] = profile[k - 1], [x1, y1] = profile[k]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return profile[profile.length - 1][1]; };
    const xs = Array.from({ length: cols + 1 }, (_, c) => c === 0 || c === cols ? c / cols : (c + (rnd() - .5) * .6) / cols);
    const grid = Array.from({ length: rows + 1 }, (_, r) => xs.map(x => {
      const y0 = top(x), depth = Math.pow(r / rows, 1.5), jitter = r > 0 && r < rows ? (rnd() - .5) * .05 : 0;
      return [x * w, (y0 + (1 - y0) * depth + jitter) * h];
    }));
    let out = '';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const a = grid[r][c], b = grid[r][c + 1], d = grid[r + 1][c], e = grid[r + 1][c + 1];
      const pair = (r + c) % 2 ? [[a, b, e], [a, e, d]] : [[a, b, d], [b, e, d]];
      pair.forEach((tri, k) => { out += poly(tri, pick(ramp, .78 - r / rows * .5 + (k ? -.12 : .1) + (rnd() - .5) * .22)); });
    }
    return `<g stroke-width=".25" stroke-linejoin="round">${out}</g>`;
  }
  const SITES = {
    jezero: { ramp: RAMPS.jezero, seed: 4, profile: [[0, .34], [.12, .3], [.22, .38], [.35, .44], [.5, .46], [.65, .45], [.78, .39], [.9, .31], [1, .35]] },
    gale: { ramp: RAMPS.gale, seed: 9, profile: [[0, .52], [.15, .5], [.3, .47], [.42, .36], [.5, .22], [.58, .3], [.68, .42], [.82, .49], [1, .5]] }
  };
  // Landing site photo: the real HiRISE orthoimage around the landing point (assets/sites, tools/web/site-photos.mjs).
  // The big view marks the 512 m walkable terrain (centre third of the 1.5 km photo) and credits the source.
  const sitePhoto = (id, big) => `<img class="site-photo" src="assets/sites/${id}.png" alt="${big ? t('lobby.sitePhotoAlt', { name: SITES_INFO[id].name }) : ''}">`
    + (big ? `<span class="site-walk" aria-hidden="true"><small>${t('lobby.walkArea', { dist: U.distanceM(512, 0) })}</small></span><span class="site-credit">${t('lobby.siteCredit', { width: U.distanceKm(1.5, 1) })}</span>` : '');
  const MENU_MOONS = [
    { id: 'phobos', rx: 1.38, ry: .34, deg: -14, angle: Math.PI * .8, speed: .72, scale: .088, seed: 5 },
    { id: 'deimos', rx: 1.72, ry: .43, deg: -8, angle: Math.PI * .18, speed: .18, scale: .056, seed: 9 },
  ];
  const moonPoint = (m, angle) => {
    const tilt = m.deg * Math.PI / 180;
    const x = m.rx * Math.cos(angle), y = m.ry * Math.sin(angle);
    return [x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt)];
  };
  let menuMoonsRaf = 0;
  let marsAngle = 0, marsSpinVel = 0, overdriveAccel = 0, moonSpeedMult = 1;
  const moonSelfAngle = { phobos: 0, deimos: 0 };

  let spinAudio = null, spinFadeRaf = 0;
  function playSpinSound(level = 1) {
    if (SIM?.isMuted) return;
    try {
      if (spinFadeRaf) { cancelAnimationFrame(spinFadeRaf); spinFadeRaf = 0; }
      if (!spinAudio) spinAudio = new Audio('assets/audio/spin.mp3');
      const baseVol = 0.85, fadeSec = 0.45;
      spinAudio.pause();
      spinAudio.currentTime = 0;
      spinAudio.volume = baseVol;
      spinAudio.playbackRate = 1 + (Math.min(level, 6) - 1) * 0.1;
      spinAudio.play().catch(() => {});
      const stepFade = () => {
        if (!spinAudio || spinAudio.paused || spinAudio.ended) { spinFadeRaf = 0; return; }
        const dur = spinAudio.duration;
        if (Number.isFinite(dur) && dur > fadeSec) {
          const rem = (dur - spinAudio.currentTime) / (spinAudio.playbackRate || 1);
          if (rem <= fadeSec) {
            spinAudio.volume = Math.max(0, baseVol * (rem / fadeSec));
          }
        }
        spinFadeRaf = requestAnimationFrame(stepFade);
      };
      spinFadeRaf = requestAnimationFrame(stepFade);
    } catch { /* ignore autoplay/audio errors */ }
  }

  const spinEgg = {
    active: false,
    startedAt: 0,
    level: 0,
    factor(now = performance.now()) {
      if (!this.active) return 1;
      const elapsed = Math.max(0, (now - this.startedAt) / 1000);
      return Math.min(80, 1 + this.level * 1.8 + elapsed * (0.65 * this.level));
    },
    spinRate(now = performance.now()) {
      if (!this.active) return 0;
      const elapsed = Math.max(0, (now - this.startedAt) / 1000);
      return Math.min(48, this.level * 2.2 + elapsed * (0.9 * this.level));
    },
    trigger() {
      if (!this.active) {
        this.active = true;
        this.startedAt = performance.now();
        this.level = 1;
      } else {
        this.level = Math.min(6, this.level + 1);
      }
      playSpinSound(this.level);
      window.dispatchEvent(new CustomEvent('astro:spin', { detail: { level: this.level } }));
    },
    reset() {
      this.active = false;
      this.startedAt = 0;
      this.level = 0;
    },
  };
  window.ASTRO_SPIN = spinEgg;

  let spinPointerX = -1, spinPointerY = -1, spinKeyBuf = '', spinKeyTimer = 0;
  addEventListener('pointermove', e => { spinPointerX = e.clientX; spinPointerY = e.clientY; }, { passive: true });
  function isPointerOverAnyMars() {
    if (spinPointerX < 0) return false;
    if (window.ASTRO_MENU_MARS?.isHovered?.()) return true;
    const hitCircle = (sel, ratio) => {
      const el = $(sel);
      if (!el) return false;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      return Math.hypot(spinPointerX - (r.left + r.width / 2), spinPointerY - (r.top + r.height / 2)) <= Math.min(r.width, r.height) * ratio;
    };
    if ($('#menu')?.classList.contains('active') && hitCircle('#menu .mars', .36)) return true;
    if ($('#lobby')?.classList.contains('active')) {
      const siteStep = $('#lobby-step-site');
      if (siteStep && !siteStep.hidden && hitCircle('#lobby-mars-globe, .mars-globe', .48)) return true;
      const destStep = $('#lobby-step-destination');
      if (destStep && !destStep.hidden && hitCircle('[data-world="mars"]', .75)) return true;
    }
    return false;
  }
  addEventListener('keydown', e => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return;
    if (e.ctrlKey || e.altKey || e.metaKey || !/^[a-zA-Z]$/.test(e.key)) return;
    if (!isPointerOverAnyMars()) { spinKeyBuf = ''; return; }
    spinKeyBuf = (spinKeyBuf + e.key.toLowerCase()).slice(-4);
    clearTimeout(spinKeyTimer);
    spinKeyTimer = setTimeout(() => { spinKeyBuf = ''; }, 3000);
    if (spinKeyBuf === 'spin') {
      spinKeyBuf = '';
      clearTimeout(spinKeyTimer);
      spinEgg.trigger();
    }
  });

  window.ASTRO_OVERDRIVE_MARS = () => {
    overdriveAccel += 1.6;
    marsSpinVel += 2.2;
    moonSpeedMult += 1.6;
  };
  function startMenuMoons() {
    if (menuMoonsRaf) cancelAnimationFrame(menuMoonsRaf);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let lastNow = performance.now();
    const tick = now => {
      menuMoonsRaf = requestAnimationFrame(tick);
      const dt = Math.min(.1, (now - lastNow) / 1000);
      lastNow = now;
      if (!$('#menu')?.classList.contains('active')) return;
      const spinMult = spinEgg.factor(now);
      const extraSpin = spinEgg.spinRate(now);
      if (overdriveAccel > 0 || extraSpin > 0) {
        if (overdriveAccel > 0) {
          marsSpinVel += overdriveAccel * dt;
          moonSpeedMult += overdriveAccel * .45 * dt;
        }
        marsAngle += (marsSpinVel + extraSpin) * dt;
        const marsBody = $('#menu-mars-body');
        if (marsBody) marsBody.setAttribute('transform', `rotate(${((marsAngle * 180 / Math.PI) % 360).toFixed(2)})`);
      }
      for (const m of MENU_MOONS) {
        m.angle += m.speed * moonSpeedMult * spinMult * dt;
        if (extraSpin > 0) moonSelfAngle[m.id] = (moonSelfAngle[m.id] || 0) + (extraSpin * (m.id === 'phobos' ? 2.1 : 1.45)) * dt;
        const [x, y] = moonPoint(m, m.angle);
        const depth = Math.sin(m.angle);
        const front = depth >= 0;
        const sc = (m.scale * (1 + .12 * depth)).toFixed(4);
        const rotDeg = extraSpin > 0 ? ` rotate(${((moonSelfAngle[m.id] * 180 / Math.PI) % 360).toFixed(1)})` : '';
        const tf = `translate(${x.toFixed(3)} ${y.toFixed(3)})${rotDeg} scale(${sc})`;
        const b = $(`#menu-${m.id}-back`), f = $(`#menu-${m.id}-front`);
        if (b) { b.style.display = front ? 'none' : ''; if (!front) b.setAttribute('transform', tf); }
        if (f) { f.style.display = front ? '' : 'none'; if (front) f.setAttribute('transform', tf); }
      }
    };
    menuMoonsRaf = requestAnimationFrame(tick);
  }
  function menuMars() {
    const arc = (m, t0, t1) => Array.from({ length: 15 }, (_, k) => moonPoint(m, t0 + (t1 - t0) * k / 14).map(v => v.toFixed(3)).join(',')).join(' ');
    const moon = (m, layer) => {
      const [x, y] = moonPoint(m, m.angle);
      const front = Math.sin(m.angle) >= 0;
      const show = (layer === 'front') === front;
      const sc = (m.scale * (1 + .12 * Math.sin(m.angle))).toFixed(4);
      return `<g id="menu-${m.id}-${layer}" transform="translate(${x.toFixed(3)} ${y.toFixed(3)}) scale(${sc})"${show ? '' : ' style="display:none"'}>${facetPolys({ ramp: RAMPS.rock, seed: m.seed, rings: [5, 9] })}</g>`;
    };
    return `<svg viewBox="-1.6 -1.6 3.2 3.2" aria-hidden="true">${MENU_MOONS.slice().reverse().map(m => `<polyline class="orbit-back" points="${arc(m, Math.PI, Math.PI * 2)}"/>`).join('')}${MENU_MOONS.slice().reverse().map(m => moon(m, 'back')).join('')}<g id="menu-mars-body">${facetPolys({ ...PLANETS.mars, seed: 11, rings: [6, 12, 18, 24] })}</g>${MENU_MOONS.map(m => `<polyline points="${arc(m, 0, Math.PI)}"/>`).join('')}${MENU_MOONS.map(m => moon(m, 'front')).join('')}</svg>`;
  }
  // Polygonal orbits plus a Hohmann-style transfer from Earth (r 26, 200°) to Mars arrival (r 38.5, 20°).
  function orbitRings() {
    const ring = (r, n) => `<polygon points="${Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2; return (50 + r * Math.cos(a)).toFixed(2) + ',' + (50 + r * Math.sin(a)).toFixed(2); }).join(' ')}"/>`;
    const r1 = 26, r2 = 38.5, e = (r2 - r1) / (r2 + r1), p = (r1 + r2) / 2 * (1 - e * e), th0 = 200 * Math.PI / 180;
    const transfer = Array.from({ length: 11 }, (_, k) => { const angle = k / 10 * Math.PI, r = p / (1 + e * Math.cos(angle)); return (50 + r * Math.cos(th0 + angle)).toFixed(2) + ',' + (50 - r * Math.sin(th0 + angle)).toFixed(2); }).join(' ');
    return `<svg class="orbit-rings" viewBox="0 0 100 100" aria-hidden="true">${ring(13.5, 14)}${ring(26, 20)}${ring(38.5, 26)}${ring(50, 32)}<polyline class="transfer" points="${transfer}"/></svg>`;
  }
  function paintArt() {
    $('.mars').innerHTML = menuMars();
    startMenuMoons();
    $('.orbit-system').insertAdjacentHTML('afterbegin', orbitRings());
    $('.orbit-sun').innerHTML = facetPlanet({ ramp: RAMPS.sun, seed: 7, rings: [6, 12], light: [0, 0, 1] });
    $('.earth .planet-disc').innerHTML = facetPlanet({ ...PLANETS.earth, seed: 2, rings: [5, 10, 15] });
    $('.mars-target .planet-disc').innerHTML = facetPlanet({ ...PLANETS.mars, seed: 8, rings: [6, 12, 17] });
    $('.jupiter .planet-disc').innerHTML = facetPlanet({ ...PLANETS.jupiter, seed: 6, rings: [6, 12, 18] });
    const marsFallback = $('#mars-globe-fallback');
    if (marsFallback) marsFallback.innerHTML = facetPlanet({ ...PLANETS.mars, seed: 8, rings: [6, 12, 18, 24] });
    $$('.site-thumb .thumb-art').forEach(el => { el.innerHTML = sitePhoto(el.parentElement.dataset.site); });
  }
  // ===========================================================================
  // PHASES 5–7 SIMULATION ENGINE & RAD SOUNDSCAPE (Cockpit -> Mars Surface -> Results)
  // ===========================================================================
  const SIM = (() => {
    const refuelTarget = () => flight.design?.refuelTarget ?? 100;
    const PUMP_STEP = 25; // game-balance: percentage points per transfer
    // All four flight phases are timed game-balance challenges. The stepper uses these
    // durations directly, so its fill and its remaining-time counter cannot diverge.
    // The liftoff lasts ASCENT.refS for the reference design and follows the liftoff TWR (ascentSeconds).
    const FLIGHT_PHASES = [
      { id: 'liftoff', duration: ASCENT.refS },
      { id: 'separation', duration: 60 },
      { id: 'docking', duration: 32 },
      { id: 'mars-burn', duration: 15 },
    ];
    const phaseDuration = step => (step === 0 && flight.liftoffSeconds) || (FLIGHT_PHASES[step]?.duration ?? 0);
    // Cockpit telemetry, consistent with the rocket that was built (metrics) and with the real order of a flight.
    // Ascent: x = Δv used / leo; speed = x × ORBIT.velMs (the ascent losses spread evenly over the climb) and
    // altitude = ORBIT.altKm × x^1.5 (game shape). Step 0 burns stage 1 dry (or all the way to orbit, if it gets
    // there alone); the first INSERT_S seconds of step 1 finish the climb with the stages above.
    // Landing: Perseverance's entry, descent and landing (Mars 2020) squeezed into the landing minigame.
    const INSERT_S = 6; // game-balance: seconds of upper-stage burn at the start of step 1
    // [seconds after entry, altitude km, speed m/s]. Real (references/experiments/mars-experiments.md): entry at 125 km
    // and 19,500 km/h; parachute at E+4:00, 11 km, 1,512 km/h; backshell off and powered descent from 2.1 km at E+5:50;
    // sky crane from 20 m at 2.7 km/h, 12 s before touchdown, ~7 min after entry. The rows in between are est.:
    // most of the speed goes around peak deceleration (~E+90 s).
    const EDL = [[0, 125, 5417], [60, 66, 4620], [90, 46, 2920], [120, 32, 1210], [150, 21, 590], [240, 11, 420],
      [300, 6, 160], [350, 2.1, 90], [408, 0.02, 0.75], [420, 0, 0]];
    const EDL_CHUTE = 240, EDL_POWERED = 350, EDL_END = 420;
    const DESCENT_RESERVE = 25; // game-balance: % left in the descent tanks at touchdown
    const RAD_MARS_UGY_DAY = 165; // real: quiet-window median, Curiosity RAD detector E (references/datasets/msl-rad)
    const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
    const edlAt = e => {
      const i = Math.max(1, EDL.findIndex(r => r[0] >= e)), [e0, h0, v0] = EDL[i - 1], [e1, h1, v1] = EDL[i];
      const k = (e - e0) / (e1 - e0);
      return [lerp(h0, h1, k), lerp(v0, v1, k)];
    };
    // Which stage burns when: stage 1 in step 0, the orbit stage (the one refuelled in orbit) in steps 1–2.
    function ascentPlan(d) {
      const firing = (d.stack || []).filter(s => s.m0 && s.prop), s1 = firing[0];
      if (!s1) return null;
      const k = d.ascentStage ? Math.max(0, firing.findIndex(s => s.key === d.ascentStage.key)) : firing.length - 1;
      const solo = d.orbit && k === 0, top = firing[k];
      return { s1, top, solo, burn1: solo ? s1.prop - d.ascentLeftKg : s1.prop, x0: solo ? 1 : Math.min(1, s1.dv / d.leo),
        ascentLeftPct: d.orbit ? (d.ascentLeftKg / top.prop) * 100 : 0,
        topLeftPct: d.refuelStage ? (d.orbitLeftKg / d.refuelStage.prop) * 100 : 0, g0: rule('g0Ms2', 9.80665) };
    }
    function updateTelemetry(dt) {
      const f = flight, d = f.design, p = f.ascent, climb = x => { f.velMs = x * ORBIT.velMs; f.altKm = ORBIT.altKm * Math.pow(x, 1.5); };
      if (f.step === 0) {
        const g = f.liftoff, k = g ? g.t / g.duration : 0;
        if (p && g) climb(p.s1.isp * p.g0 * Math.log(p.s1.m0 / (p.s1.m0 - k * p.burn1)) / d.leo);
        else if (g) climb(0.35 * k); // Easy with no firing stage: a plain climb
        else { f.velMs = 0; f.altKm = 0; }
        f.propellant = p ? 100 - (k * p.burn1 / p.s1.prop) * 100 : 100;
      } else if (f.step === 1) {
        f.insertT = Math.min(INSERT_S, f.insertT + dt);
        const k = f.insertT / INSERT_S;
        climb(p ? lerp(p.x0, 1, k) : 1);
        f.propellant = !p ? 0 : p.top === p.s1 ? (p.solo ? p.ascentLeftPct : 0) : lerp(100, p.ascentLeftPct, k);
        f.throttle = k < 1 && p && !p.solo ? 1 : 0; // the upper stage burns to orbit, then the engines stop
      } else if (f.step === 2) {
        f.altKm = ORBIT.altKm; f.velMs = ORBIT.velMs; f.throttle = 0;
        f.propellant = Math.min(100, (p?.topLeftPct ?? 0) + f.refuelDone);
      } else if (f.step === 3) {
        const g = f.marsBurn, e = g ? (g.t / g.duration) * EDL_END : 0;
        [f.altKm, f.velMs] = edlAt(e);
        f.propellant = e < EDL_POWERED ? 100 : lerp(100, DESCENT_RESERVE, (e - EDL_POWERED) / (EDL_END - EDL_POWERED));
        f.throttle = e >= EDL_POWERED ? 0.6 : 0; // descent engines only fire after the backshell separates
        if (e >= EDL_CHUTE && !f.edlChuteDeployed) {
          f.edlChuteDeployed = true;
          f.edlCalm = EDL_CHUTE_CALM.auto;
          logFlight(t('cockpit.logs.chuteDeployed', { alt: U.altitudeKm(11), vel: U.speedKmh(1512) }));
          radAudio.tone(820, 0.12, 'triangle', 0.06);
        }
      }
    }
    const tankLabel = () => flight.step === 3 ? t('cockpit.descentTank') : !flight.ascent ? t('cockpit.propellant')
      : flight.step === 0 ? t('cockpit.stage1Tank') : t('cockpit.stageTank', { stage: stageName(flight.step===2?(flight.design.refuelStage?.key||flight.ascent.top.key):flight.ascent.top.key) });
    const clock = seconds => `${String(Math.floor(Math.max(0, seconds) / 60)).padStart(2, '0')}:${String(Math.ceil(Math.max(0, seconds) % 60)).padStart(2, '0')}`;
    // Solar storm mix (game-balance): swell in over inS to volume, start fading at outAtS for outS, so it is gone
    // before the 21 s Mars arrival cutscene ends; skipS when the cutscene is skipped.
    const STORM_FADE = { volume: 0.3, inS: 4, outAtS: 15, outS: 5, skipS: 1.5 };
    // Geiger counter on the surface (docs/audio.md): the generated clicks, never synthesized. The numbers are the
    // `geiger` block of assets/audio/manifest.json, copied here because file:// cannot fetch the manifest.
    const GEIGER = {
      files: ['geiger_click_1.wav', 'geiger_click_2.wav', 'geiger_click_3.wav', 'geiger_click_4.wav'],
      quietDoseUgyDay: 115.7, // real: quiet-window median, Curiosity RAD detector B (references/datasets/msl-rad)
      clicksPerSAtQuiet: 0.5, // game-balance (manifest)
      maxClicksPerS: 30, // game-balance (manifest)
      volume: 0.3, // game-balance: under the surface bed (0.35)
    };
    // Pre-EVA radiation music mix (game-balance): volumes, crossfade and solar-storm ducking.
    const LANDING_EVA_FADE_S = 3.2; // game-balance: landing ambience tail over EVA loading
    const MUSIC_MIX = {
      files: {
        void: 'assets/audio/rad_void_theme.wav',
        prep: 'assets/audio/rad_prep_theme.wav',
        flight: 'assets/audio/rad_flight_theme.wav',
      },
      volume: { void: 0.45, prep: 0.40, flight: 0.42 },
      stormDuck: 0.14,
      fadeInS: 4.0,
      fadeOutS: 1.5,
    };
    const AUDIO_MUTE_KEY = 'astro_audio_muted';
    const AUDIO_SFX_KEY = 'astro_sfx_enabled';
    const AUDIO_MUSIC_VOL_KEY = 'astro_music_volume';
    const DEFAULT_MUSIC_VOL = 0.35;
    const loadSavedMute = () => { try { return localStorage.getItem(AUDIO_MUTE_KEY) === '1'; } catch { return false; } };
    const loadSavedSfx = () => { try { return localStorage.getItem(AUDIO_SFX_KEY) !== '0'; } catch { return true; } };
    const loadSavedMusicVol = () => {
      try {
        const saved = localStorage.getItem(AUDIO_MUSIC_VOL_KEY);
        if (saved === null) return DEFAULT_MUSIC_VOL;
        const raw = Number(saved);
        return Number.isFinite(raw) ? Math.max(0, Math.min(1, raw / 100)) : DEFAULT_MUSIC_VOL;
      } catch { return DEFAULT_MUSIC_VOL; }
    };
    const radAudio = {
      muted: loadSavedMute(),
      sfxEnabled: loadSavedSfx(),
      musicVolume: loadSavedMusicVol(),
      bed: null,
      ctx: null,
      geigerTimer: null,
      clicks: null,
      music: {},
      activeMusic: null,
      desiredMusic: 'prep',
      unlocked: false,
      stormActive: false,
      ensureCtx() {
        if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
          this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
      },
      tone(freq, dur = 0.08, type = 'triangle', gain = 0.05) {
        if (this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        g.gain.setValueAtTime(gain, this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
        osc.connect(g).connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + dur);
      },
      uiClick(pitch = 1) {
        if (this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(950 * pitch, now);
        filt.connect(this.ctx.destination);
        // Warm, cushioned 3-note cosmic "trarim" (A3 -> D4 -> F#4)
        [220, 293.66, 369.99].forEach((freq, idx) => {
          const start = now + idx * 0.038;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq * pitch, start);
          g.gain.setValueAtTime(0.0001, start);
          g.gain.linearRampToValueAtTime(0.018, start + 0.016);
          g.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
          osc.connect(g).connect(filt);
          osc.start(start);
          osc.stop(start + 0.24);
        });
      },
      sfxSoftTap() {
        if (this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.045);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.022, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
        osc.connect(g).connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.07);
      },
      sfxTwoTone(notes) {
        if (this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        notes.forEach((freq, idx) => {
          const start = now + idx * 0.045;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, start);
          g.gain.setValueAtTime(0.0001, start);
          g.gain.linearRampToValueAtTime(0.028, start + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
          osc.connect(g).connect(this.ctx.destination);
          osc.start(start);
          osc.stop(start + 0.18);
        });
      },
      sfxDifficulty() {
        this.sfxTwoTone([329.63, 440]);
      },
      sfxForward() {
        this.sfxTwoTone([293.66, 440]);
      },
      sfxBack() {
        this.sfxTwoTone([220, 261.63]);
      },
      sfxPartAttach() {
        if (this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        // Soft mechanical lock: low thump + crisp harmonic confirm
        const thump = this.ctx.createOscillator();
        const tg = this.ctx.createGain();
        thump.type = 'triangle';
        thump.frequency.setValueAtTime(145, now);
        thump.frequency.exponentialRampToValueAtTime(88, now + 0.07);
        tg.gain.setValueAtTime(0.0001, now);
        tg.gain.linearRampToValueAtTime(0.045, now + 0.008);
        tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
        thump.connect(tg).connect(this.ctx.destination);
        thump.start(now);
        thump.stop(now + 0.095);

        const ping = this.ctx.createOscillator();
        const pg = this.ctx.createGain();
        ping.type = 'sine';
        ping.frequency.setValueAtTime(440, now + 0.025);
        ping.frequency.exponentialRampToValueAtTime(587.33, now + 0.095);
        pg.gain.setValueAtTime(0.0001, now + 0.025);
        pg.gain.linearRampToValueAtTime(0.024, now + 0.038);
        pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        ping.connect(pg).connect(this.ctx.destination);
        ping.start(now + 0.025);
        ping.stop(now + 0.15);
      },
      sfxPartDetach() {
        if (this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(175, now + 0.095);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.028, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
        osc.connect(g).connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.12);
      },
      sfxModuleStep(dir = 1) {
        if (this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const up = dir >= 0;
        // Soft mechanical slide/detent in the same vibe as attach/detach
        const tick = this.ctx.createOscillator();
        const tg = this.ctx.createGain();
        tick.type = 'triangle';
        tick.frequency.setValueAtTime(up ? 175 : 235, now);
        tick.frequency.exponentialRampToValueAtTime(up ? 235 : 165, now + 0.055);
        tg.gain.setValueAtTime(0.0001, now);
        tg.gain.linearRampToValueAtTime(0.032, now + 0.007);
        tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
        tick.connect(tg).connect(this.ctx.destination);
        tick.start(now);
        tick.stop(now + 0.08);

        const chime = this.ctx.createOscillator();
        const cg = this.ctx.createGain();
        chime.type = 'sine';
        chime.frequency.setValueAtTime(up ? 392 : 329.63, now + 0.018);
        cg.gain.setValueAtTime(0.0001, now + 0.018);
        cg.gain.linearRampToValueAtTime(0.018, now + 0.028);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
        chime.connect(cg).connect(this.ctx.destination);
        chime.start(now + 0.018);
        chime.stop(now + 0.105);
      },
      sfxError() {
        if (this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        [175, 145].forEach((freq, idx) => {
          const start = now + idx * 0.075;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, start);
          g.gain.setValueAtTime(0.0001, start);
          g.gain.linearRampToValueAtTime(0.032, start + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, start + 0.07);
          osc.connect(g).connect(this.ctx.destination);
          osc.start(start);
          osc.stop(start + 0.08);
        });
      },
      sfxRestart() {
        if (this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        [466.16, 349.23, 523.25].forEach((freq, idx) => {
          const start = now + idx * 0.042;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, start);
          g.gain.setValueAtTime(0.0001, start);
          g.gain.linearRampToValueAtTime(0.024, start + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
          osc.connect(g).connect(this.ctx.destination);
          osc.start(start);
          osc.stop(start + 0.12);
        });
      },
      sfxResult(stars) {
        if (this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const notes = stars <= 0
          ? [293.66, 220]
          : stars === 1
            ? [293.66, 369.99]
            : stars === 2
              ? [293.66, 369.99, 440]
              : [293.66, 369.99, 440, 587.33];
        notes.forEach((freq, idx) => {
          const start = now + idx * 0.065;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, start);
          g.gain.setValueAtTime(0.0001, start);
          g.gain.linearRampToValueAtTime(0.026, start + 0.014);
          g.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
          osc.connect(g).connect(this.ctx.destination);
          osc.start(start);
          osc.stop(start + 0.26);
        });
      },
      _noiseBuf: null,
      _roar: null,
      _pump: null,
      getNoiseBuffer() {
        if (this._noiseBuf || !this.ctx) return this._noiseBuf;
        const len = this.ctx.sampleRate * 2;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        this._noiseBuf = buf;
        return buf;
      },
      sfxCountdownBeep(final = false) {
        if (this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(final ? 1174.66 : 880, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(final ? 0.045 : 0.028, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, now + (final ? 0.36 : 0.11));
        osc.connect(g).connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + (final ? 0.38 : 0.12));
      },
      sfxArmRetract() {
        if (this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.linearRampToValueAtTime(76, now + 0.55);
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(280, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.032, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
        osc.connect(filt).connect(g).connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.62);
      },
      setRocketRoar(intensity) {
        const level = Math.max(0, Math.min(1, Number(intensity) || 0));
        if (this.muted || !this.sfxEnabled || level <= 0.005) {
          this.stopRocketRoar();
          return;
        }
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        if (!this._roar) {
          const src = this.ctx.createBufferSource();
          src.buffer = this.getNoiseBuffer();
          src.loop = true;
          const filt = this.ctx.createBiquadFilter();
          filt.type = 'lowpass';
          filt.frequency.setValueAtTime(320, now);
          const nGain = this.ctx.createGain();
          nGain.gain.setValueAtTime(0.0001, now);
          src.connect(filt).connect(nGain).connect(this.ctx.destination);
          src.start(now);

          const sub = this.ctx.createOscillator();
          sub.type = 'sawtooth';
          sub.frequency.setValueAtTime(52, now);
          const sFilt = this.ctx.createBiquadFilter();
          sFilt.type = 'lowpass';
          sFilt.frequency.setValueAtTime(130, now);
          const sGain = this.ctx.createGain();
          sGain.gain.setValueAtTime(0.0001, now);
          sub.connect(sFilt).connect(sGain).connect(this.ctx.destination);
          sub.start(now);
          this._roar = { src, filt, nGain, sub, sGain };
        }
        this._roar.filt.frequency.setTargetAtTime(180 + level * 460, now, 0.08);
        this._roar.nGain.gain.setTargetAtTime(level * 0.14, now, 0.08);
        this._roar.sGain.gain.setTargetAtTime(level * 0.065, now, 0.08);
      },
      stopRocketRoar() {
        if (!this._roar) return;
        const r = this._roar;
        this._roar = null;
        try {
          const now = this.ctx?.currentTime ?? 0;
          r.nGain.gain.setTargetAtTime(0.0001, now, 0.05);
          r.sGain.gain.setTargetAtTime(0.0001, now, 0.05);
          setTimeout(() => { try { r.src.stop(); r.sub.stop(); } catch {} }, 180);
        } catch {}
      },
      setPumpHum(intensity) {
        const level = Math.max(0, Math.min(1, Number(intensity) || 0));
        if (this.muted || !this.sfxEnabled || level <= 0.005) {
          this.stopPumpHum();
          return;
        }
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        if (!this._pump) {
          const osc = this.ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(98, now);
          const filt = this.ctx.createBiquadFilter();
          filt.type = 'lowpass';
          filt.frequency.setValueAtTime(240, now);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.0001, now);
          osc.connect(filt).connect(g).connect(this.ctx.destination);
          osc.start(now);
          this._pump = { osc, g };
        }
        this._pump.g.gain.setTargetAtTime(level * 0.04, now, 0.1);
      },
      stopPumpHum() {
        if (!this._pump) return;
        const p = this._pump;
        this._pump = null;
        try {
          const now = this.ctx?.currentTime ?? 0;
          p.g.gain.setTargetAtTime(0.0001, now, 0.05);
          setTimeout(() => { try { p.osc.stop(); } catch {} }, 160);
        } catch {}
      },
      stopCutsceneLoops() {
        this.stopRocketRoar();
        this.stopPumpHum();
      },
      sfxRcsPuff() {
        if (this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.getNoiseBuffer();
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(1400, now);
        filt.Q.setValueAtTime(1.4, now);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.038, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        src.connect(filt).connect(g).connect(this.ctx.destination);
        src.start(now);
        src.stop(now + 0.26);
      },
      sfxStageSep() {
        if (this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const thud = this.ctx.createOscillator();
        const tg = this.ctx.createGain();
        thud.type = 'triangle';
        thud.frequency.setValueAtTime(190, now);
        thud.frequency.exponentialRampToValueAtTime(52, now + 0.18);
        tg.gain.setValueAtTime(0.0001, now);
        tg.gain.linearRampToValueAtTime(0.09, now + 0.008);
        tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        thud.connect(tg).connect(this.ctx.destination);
        thud.start(now);
        thud.stop(now + 0.24);

        const hiss = this.ctx.createBufferSource();
        hiss.buffer = this.getNoiseBuffer();
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'highpass';
        filt.frequency.setValueAtTime(900, now);
        const hg = this.ctx.createGain();
        hg.gain.setValueAtTime(0.0001, now + 0.02);
        hg.gain.linearRampToValueAtTime(0.055, now + 0.05);
        hg.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
        hiss.connect(filt).connect(hg).connect(this.ctx.destination);
        hiss.start(now + 0.02);
        hiss.stop(now + 0.45);
      },
      sfxDockClamp() {
        if (this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        [0, 0.14].forEach((offset, idx) => {
          const t0 = now + offset;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(idx === 0 ? 150 : 120, t0);
          osc.frequency.exponentialRampToValueAtTime(58, t0 + 0.12);
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(0.08, t0 + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.15);
          osc.connect(g).connect(this.ctx.destination);
          osc.start(t0);
          osc.stop(t0 + 0.16);
        });
        const seal = this.ctx.createOscillator();
        const sg = this.ctx.createGain();
        seal.type = 'sine';
        seal.frequency.setValueAtTime(523.25, now + 0.26);
        sg.gain.setValueAtTime(0.0001, now + 0.26);
        sg.gain.linearRampToValueAtTime(0.028, now + 0.28);
        sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
        seal.connect(sg).connect(this.ctx.destination);
        seal.start(now + 0.26);
        seal.stop(now + 0.52);
      },
      sfxTouchdown() {
        if (this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const thud = this.ctx.createOscillator();
        const tg = this.ctx.createGain();
        thud.type = 'triangle';
        thud.frequency.setValueAtTime(110, now);
        thud.frequency.exponentialRampToValueAtTime(38, now + 0.28);
        tg.gain.setValueAtTime(0.0001, now);
        tg.gain.linearRampToValueAtTime(0.1, now + 0.012);
        tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
        thud.connect(tg).connect(this.ctx.destination);
        thud.start(now);
        thud.stop(now + 0.36);
      },
      sfxSplashdown() {
        if (this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.getNoiseBuffer();
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(620, now);
        filt.frequency.exponentialRampToValueAtTime(220, now + 0.75);
        filt.Q.setValueAtTime(0.9, now);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.11, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
        src.connect(filt).connect(g).connect(this.ctx.destination);
        src.start(now);
        src.stop(now + 0.9);
      },
      getMusicClip(id) {
        if (!MUSIC_MIX.files[id]) return null;
        if (!this.music[id]) {
          const clip = new Audio(MUSIC_MIX.files[id]);
          clip.loop = true;
          clip.volume = 0;
          this.music[id] = clip;
        }
        return this.music[id];
      },
      musicTargetVolume(id) {
        const base = (id === 'flight' && this.stormActive) ? MUSIC_MIX.stormDuck : (MUSIC_MIX.volume[id] ?? 0.16);
        return base * this.musicVolume;
      },
      setMusic(id) {
        this.desiredMusic = id;
        if (this.muted || !this.unlocked) return;
        if (this.activeMusic && this.activeMusic !== id) {
          const prev = this.music[this.activeMusic];
          if (prev) this.fade(prev, 0, MUSIC_MIX.fadeOutS, clip => clip.pause());
        }
        this.activeMusic = id;
        if (!id) return;
        try {
          const next = this.getMusicClip(id);
          if (!next) return;
          const target = this.musicTargetVolume(id);
          if (target <= 0) { next.volume = 0; next.pause(); return; }
          if (next.paused) { next.volume = 0; next.play().catch(() => {}); }
          this.fade(next, target, MUSIC_MIX.fadeInS);
        } catch { /* file:// or autoplay policy fallback */ }
      },
      unlock() {
        if (this.unlocked) return;
        this.unlocked = true;
        this.ensureCtx();
        if (!this.muted && this.desiredMusic) this.setMusic(this.desiredMusic);
        this.syncCockpitAudio();
      },
      _cockpitBeepTimer: null,
      playCockpitAmbientFx() {
        if (state.screen !== 'cockpit' || flight?.cutscene || !this.unlocked || this.muted || !this.sfxEnabled) return;
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const pick = Math.floor(Math.random() * 4);
        if (pick === 0) {
          // Soft telemetry ping
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1046.5, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.015, now + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
          osc.connect(g).connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.095);
        } else if (pick === 1) {
          // Quick double data-link pip
          [784, 1046.5].forEach((freq, idx) => {
            const start = now + idx * 0.065;
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, start);
            g.gain.setValueAtTime(0.0001, start);
            g.gain.linearRampToValueAtTime(0.013, start + 0.006);
            g.gain.exponentialRampToValueAtTime(0.0001, start + 0.055);
            osc.connect(g).connect(this.ctx.destination);
            osc.start(start);
            osc.stop(start + 0.065);
          });
        } else if (pick === 2) {
          // Soft avionics relay click
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(420, now);
          osc.frequency.exponentialRampToValueAtTime(240, now + 0.035);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.016, now + 0.005);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
          osc.connect(g).connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.05);
        } else {
          // Subtle cabin valve micro-hiss
          const src = this.ctx.createBufferSource();
          src.buffer = this.getNoiseBuffer();
          const filt = this.ctx.createBiquadFilter();
          filt.type = 'bandpass';
          filt.frequency.setValueAtTime(1600, now);
          filt.Q.setValueAtTime(1.8, now);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.012, now + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
          src.connect(filt).connect(g).connect(this.ctx.destination);
          src.start(now);
          src.stop(now + 0.14);
        }
      },
      syncCockpitBeeps(active) {
        if (!active) {
          clearTimeout(this._cockpitBeepTimer);
          this._cockpitBeepTimer = null;
          return;
        }
        if (this._cockpitBeepTimer) return;
        const schedule = () => {
          this._cockpitBeepTimer = setTimeout(() => {
            this._cockpitBeepTimer = null;
            if (state.screen !== 'cockpit' || !this.unlocked || this.muted || !this.sfxEnabled) return;
            if (!flight?.cutscene) this.playCockpitAmbientFx();
            schedule();
          }, 3500 + Math.random() * 5000);
        };
        schedule();
      },
      syncCockpitAudio(fault = this.cockpitFault, descentVolume = this.descentVolume, retroVolume = this.retroVolume,
        landing = this.landingAudioActive) {
        this.cockpitFault = fault;
        this.descentVolume = descentVolume;
        this.retroVolume = retroVolume;
        this.landingAudioActive = landing;
        const audible = state.screen === 'cockpit' && this.unlocked && !this.muted && this.sfxEnabled;
        this.syncCockpitBeeps(audible && !flight?.cutscene);
        this.setCockpitLoop('cockpitBed', audible, 'cockpit_airflow.wav', 0.27);
        this.setCockpitLoop('cockpitAlarm', audible && fault, 'cockpit_breaker_alert.wav', 0.42);
        const fadeOutS = state.screen === 'surface' && !this.muted && this.sfxEnabled ? LANDING_EVA_FADE_S : 0;
        this.setCockpitLoop('descentClip', audible && landing, 'cockpit_descent.wav', descentVolume, 160, fadeOutS);
        this.setCockpitLoop('retroClip', audible && landing, 'cockpit_retrofire.wav', retroVolume, 90, fadeOutS);
      },
      playTouchdown() {
        if (!this.unlocked || this.muted || !this.sfxEnabled) return;
        this.touchdownClip ??= new Audio('assets/audio/cockpit_touchdown.wav');
        this.touchdownClip.currentTime = 0;
        this.touchdownClip.volume = 0.34;
        this.touchdownClip.play().catch(() => {});
      },
      setCockpitLoop(key, audible, file, volume, smoothingMs = 0, fadeOutS = 0) {
        const existing = this[key];
        if (!audible) {
          if (!existing) return;
          const stop = () => {
            clearInterval(existing.fadeTimer);
            existing.pause();
            existing.currentTime = 0;
            this[key] = null;
          };
          if (!fadeOutS || existing.volume <= 0) stop();
          else if (!existing.fadingOut) {
            existing.fadingOut = true;
            this.fade(existing, 0, fadeOutS, stop);
          }
          return;
        }
        if (existing) {
          const clip = existing;
          const now = performance.now();
          if (clip.fadingOut) {
            clearInterval(clip.fadeTimer);
            clip.fadingOut = false;
            clip.lastMixAt = now;
          }
          const blend = smoothingMs ? 1 - Math.exp(-(now - clip.lastMixAt) / smoothingMs) : 1;
          clip.volume += (volume - clip.volume) * blend;
          clip.lastMixAt = now;
          return;
        }
        const clip = new Audio(`assets/audio/${file}`);
        this[key] = clip;
        clip.loop = true;
        clip.volume = volume;
        clip.lastMixAt = performance.now();
        clip.play().catch(() => {});
      },
      startSurfaceBed() {
        this.setMusic(null);
        if (this.muted) return;
        try {
          if (!this.bed) {
            this.bed = new Audio('assets/audio/rad_surface_bed.wav');
            this.bed.loop = true;
            this.bed.volume = 0.35;
          }
          this.bed.play().catch(() => {});
        } catch { /* file:// or autoplay policy fallback */ }
        this.startGeiger(GEIGER.quietDoseUgyDay); // the surface is a quiet sol: no storm reaches it
      },
      // Rate = clicksPerSAtQuiet × dose / quietDoseUgyDay, capped; random (exponential) intervals, like a real counter.
      // Off the surface (Settings, a minigame screen) it keeps its timer but stays silent; stopAll() ends it.
      startGeiger(doseUgyDay) {
        clearTimeout(this.geigerTimer);
        const rate = Math.min(GEIGER.maxClicksPerS, GEIGER.clicksPerSAtQuiet * doseUgyDay / GEIGER.quietDoseUgyDay);
        if (!(rate > 0)) return;
        const next = () => {
          this.geigerTimer = setTimeout(() => {
            if (!this.muted && state.screen === 'surface') this.click();
            next();
          }, (-Math.log(1 - Math.random()) / rate) * 1000);
        };
        next();
      },
      click() {
        if (this.muted || !this.sfxEnabled) return;
        try {
          this.clicks ||= GEIGER.files.map(file => {
            const clip = new Audio(`assets/audio/${file}`);
            clip.preload = 'auto';
            return clip;
          });
          const pick = this.clicks[Math.floor(Math.random() * this.clicks.length)];
          const clip = pick.paused || pick.ended ? pick : pick.cloneNode(); // overlapping clicks at high rates
          clip.volume = GEIGER.volume;
          clip.currentTime = 0;
          clip.play().catch(() => {});
        } catch { /* autoplay policy */ }
      },
      // The storm rides under the Mars cruise cutscene: it swells in, never starts at once, and fades out before the
      // arrival ends (STORM_FADE, game mix values; the WAV itself is never changed).
      storm() {
        if (this.muted) return;
        this.stormActive = true;
        if (this.activeMusic === 'flight' && this.music.flight && !this.music.flight.paused) {
          this.fade(this.music.flight, this.musicTargetVolume('flight'), MUSIC_MIX.fadeOutS);
        }
        try {
          this.stormClip ||= new Audio('assets/audio/rad_storm_2024_05_20.wav');
          this.stormClip.volume = 0;
          this.stormClip.currentTime = 0;
          this.stormClip.play().catch(() => {});
          this.fade(this.stormClip, STORM_FADE.volume, STORM_FADE.inS);
          clearTimeout(this.stormOut);
          this.stormOut = setTimeout(() => {
            this.stormActive = false;
            this.fade(this.stormClip, 0, STORM_FADE.outS, clip => clip.pause());
            if (!this.muted && this.activeMusic === 'flight' && this.music.flight && !this.music.flight.paused) {
              this.fade(this.music.flight, this.musicTargetVolume('flight'), MUSIC_MIX.fadeOutS);
            }
          }, STORM_FADE.outAtS * 1000);
        } catch { /* file:// or autoplay policy */ }
      },
      calmStorm() {
        this.stormActive = false;
        if (!this.muted && this.activeMusic === 'flight' && this.music.flight && !this.music.flight.paused) {
          this.fade(this.music.flight, this.musicTargetVolume('flight'), MUSIC_MIX.fadeOutS);
        }
        const clip = this.stormClip;
        if (!clip || clip.paused) return;
        clearTimeout(this.stormOut);
        this.fade(clip, 0, STORM_FADE.skipS, c => c.pause());
      },
      // Linear volume ramp on an HTMLAudioElement (a new fade on the same clip replaces the old one).
      fade(clip, to, seconds, done) {
        clearInterval(clip.fadeTimer);
        const from = clip.volume, start = performance.now();
        clip.fadeTimer = setInterval(() => {
          const k = Math.min(1, (performance.now() - start) / (seconds * 1000));
          clip.volume = Math.max(0, Math.min(1, from + (to - from) * k));
          if (k >= 1) { clearInterval(clip.fadeTimer); done?.(clip); }
        }, 50);
      },
      stopMusic() {
        Object.values(this.music).forEach(clip => {
          clearInterval(clip.fadeTimer);
          clip.pause();
          clip.volume = 0;
        });
        this.activeMusic = null;
      },
      stopAll() {
        this.stormActive = false;
        this.stopMusic();
        this.setCockpitLoop('cockpitBed', false);
        this.setCockpitLoop('cockpitAlarm', false);
        this.setCockpitLoop('descentClip', false);
        this.setCockpitLoop('retroClip', false);
        this.touchdownClip?.pause();
        if (this.bed) { this.bed.pause(); this.bed.currentTime = 0; }
        if (this.stormClip) { clearInterval(this.stormClip.fadeTimer); clearTimeout(this.stormOut); this.stormClip.pause(); }
        clearTimeout(this.geigerTimer);
        this.geigerTimer = null;
      },
      syncControls() {
        const cockpitBtn = $('#audio-toggle-cockpit');
        if (cockpitBtn) cockpitBtn.textContent = this.muted ? t('cockpit.audioOff') : t('cockpit.audioOn');
        const settingsBtn = $('#settings-audio-btn');
        const settingsLabel = $('#settings-audio-label');
        if (settingsBtn) settingsBtn.setAttribute('aria-pressed', String(!this.muted));
        if (settingsLabel) settingsLabel.textContent = this.muted ? t('settings.audioOff') : t('settings.audioOn');
        const sfxBtn = $('#settings-sfx-btn');
        const sfxLabel = $('#settings-sfx-label');
        if (sfxBtn) sfxBtn.setAttribute('aria-pressed', String(this.sfxEnabled));
        if (sfxLabel) sfxLabel.textContent = this.sfxEnabled ? t('settings.sfxOn') : t('settings.sfxOff');
        const volInput = $('#settings-music-vol');
        const volVal = $('#settings-music-vol-val');
        const pct = Math.round(this.musicVolume * 100);
        if (volInput) volInput.value = String(pct);
        if (volVal) volVal.textContent = `${pct}%`;
      },
      setMusicVolume(pct) {
        const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
        this.musicVolume = clamped / 100;
        try { localStorage.setItem(AUDIO_MUSIC_VOL_KEY, String(clamped)); } catch { /* ignore */ }
        if (!this.muted && this.activeMusic && this.music[this.activeMusic]) {
          const clip = this.music[this.activeMusic];
          clearInterval(clip.fadeTimer);
          const target = this.musicTargetVolume(this.activeMusic);
          if (target <= 0) { clip.volume = 0; clip.pause(); }
          else {
            if (clip.paused && this.unlocked) clip.play().catch(() => {});
            clip.volume = target;
          }
        }
        if (this.bed && !this.muted) this.bed.volume = 0.35 * this.musicVolume;
        this.syncControls();
      },
      toggleSfx() {
        this.sfxEnabled = !this.sfxEnabled;
        if (!this.sfxEnabled) this.touchdownClip?.pause();
        try { localStorage.setItem(AUDIO_SFX_KEY, this.sfxEnabled ? '1' : '0'); } catch { /* ignore */ }
        this.syncControls();
        this.syncCockpitAudio();
      },
      toggleMute() {
        this.unlocked = true;
        this.muted = !this.muted;
        try { localStorage.setItem(AUDIO_MUTE_KEY, this.muted ? '1' : '0'); } catch { /* ignore */ }
        if (this.muted) this.stopAll();
        else if (state.screen === 'surface') this.startSurfaceBed();
        else if (this.desiredMusic) this.setMusic(this.desiredMusic);
        this.syncCockpitAudio();
        this.syncControls();
      }
    };
    syncAudioForScreen = (id) => {
      radAudio.syncCockpitAudio(false, 0, 0, false);
      if (id === 'menu') radAudio.setMusic('prep');
      else if (id === 'results') {
        radAudio.desiredMusic = null;
        radAudio.stopMusic();
      }
      else if (id === 'lobby' || id === 'planner') radAudio.setMusic('void');
      else if (id === 'settings' || id === 'leaderboard' || id === 'surface' || id === 'launchpad' || id === 'cockpit') radAudio.setMusic(null);
    };
    window.ASTRO_SFX = {
      click: () => radAudio.uiClick(),
      emailCopied: () => radAudio.uiClick(2),
      tap: () => radAudio.sfxSoftTap(),
      difficulty: () => radAudio.sfxDifficulty(),
      forward: () => radAudio.sfxForward(),
      back: () => radAudio.sfxBack(),
      attach: () => radAudio.sfxPartAttach(),
      detach: () => radAudio.sfxPartDetach(),
      moduleStep: (dir) => radAudio.sfxModuleStep(dir),
      error: () => radAudio.sfxError(),
      restart: () => radAudio.sfxRestart(),
      result: (stars) => radAudio.sfxResult(stars),
      countdownBeep: (final) => radAudio.sfxCountdownBeep(final),
      armRetract: () => radAudio.sfxArmRetract(),
      setRocketRoar: (v) => radAudio.setRocketRoar(v),
      stopRocketRoar: () => radAudio.stopRocketRoar(),
      setPumpHum: (v) => radAudio.setPumpHum(v),
      stopCutsceneLoops: () => radAudio.stopCutsceneLoops(),
      rcsPuff: () => radAudio.sfxRcsPuff(),
      stageSep: () => radAudio.sfxStageSep(),
      dockClamp: () => radAudio.sfxDockClamp(),
      touchdown: () => radAudio.sfxTouchdown(),
      splashdown: () => radAudio.sfxSplashdown(),
    };
    const SILENT_MENU_BTN_SEL = '#play-button, #leaderboard-button, #settings-button, #dev-button, #menu-fullscreen-btn, #contact-link';
    const FORWARD_BTN_SEL = '#lobby-next, #assembly-next, #launch-button, #launch-confirm, #launch-next-page, #launchpad-skip, #wizard-prompt-start, #wizard-next, #results-replay, #rotate-continue-btn, #dev-eva-start, #mode-solo-btn, #mode-mp-btn';
    const BACK_BTN_SEL = '#lobby-back, #planner-back, #assembly-back, #settings-back, #leaderboard-back, #settings-button, #menu-settings-top-btn, #surface-settings-btn, #room-leave, #mode-leave-btn, #room-leave-confirm, #room-leave-cancel, #launch-close, #launch-prev-page, #minigame-close, #wizard-prev, #wizard-close, #wizard-prompt-dismiss, #chat-close, #hint-dialog-close, #dev-close, #dev-eva-close, #dev-exp-back, #dev-exp-close';
    document.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('button');
      if (!btn) {
        const modeCard = e.target?.closest?.('[data-mode-card]');
        if (modeCard && !modeCard.hasAttribute('aria-disabled')) radAudio.sfxForward();
        return;
      }
      if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;
      if (btn.matches(SILENT_MENU_BTN_SEL)) return;
      if (btn.matches('#site-cards [data-site], #mars-pins [data-mars-pin]')) return;
      if (btn.matches('[data-difficulty], [data-part], [data-propulsion-stage], [data-mission-module], [data-action="addStage"], [data-action="removeStage"], [data-action="addMissionModule"], [data-action="removeMissionModule"], .mg-restart, #rocket-overview, #rocket-up, #rocket-down')) return;
      if (btn.matches(FORWARD_BTN_SEL)) { radAudio.sfxForward(); return; }
      if (btn.matches(BACK_BTN_SEL)) { radAudio.sfxBack(); return; }
      if (btn.closest('#minigame-dialog')) { radAudio.sfxSoftTap(); return; }
      if (btn.closest('#menu, #settings, #leaderboard, #lobby, #planner, #launchpad, #results, dialog')) {
        radAudio.uiClick();
      }
    });
    const unlockAudioOnce = () => {
      radAudio.unlock();
      window.removeEventListener('pointerdown', unlockAudioOnce);
      window.removeEventListener('keydown', unlockAudioOnce);
    };
    window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
    window.addEventListener('keydown', unlockAudioOnce, { passive: true });
    radAudio.syncControls();
    $('#audio-toggle-cockpit')?.addEventListener('click', () => radAudio.toggleMute());
    $('#settings-audio-btn')?.addEventListener('click', () => radAudio.toggleMute());
    $('#settings-sfx-btn')?.addEventListener('click', () => radAudio.toggleSfx());
    $('#settings-music-vol')?.addEventListener('input', (e) => radAudio.setMusicVolume(e.target.value));
    syncAudioForScreen(state.screen || 'menu');

    const flight = {
      active: false,
      step: 0, // 0=Liftoff & Max-Q, 1=Bus & Stage Sep, 2=Refuel & Solar Storm, 3=Mars EDL
      progress: 0,
      altKm: 0,
      velMs: 0,
      hull: 100,
      propellant: 100,
      throttle: 0.4,
      pitchX: 0,
      pitchY: 0,
      stability: 100,
      breakers: [false, false, false],
      stageSeparated: false,
      separationAdvancing: false,
      refuelDone: 0,
      stormShielded: false,
      edlChuteDeployed: false, edlCalm: 1,
      score: 100,
      design: null,
      phaseElapsed: 0,
      phaseTimedOut: false,
      completedPhases: new Set(),
      docking: null,
      docked: false,
      marsBurn: null,
      keys: new Set(),
      raf: 0,
      lastTime: 0,
      sparksUntil: 0,
    };

    // Surface experiments: the MVP ground candidates of docs/minigames.md, one per crew member. The owner runs
    // the minigame next to its block and the experiment counts in the results. Real facts come from
    // references/experiments/minigames/*/README.md.
    const SURFACE_TASKS = [
      {
        id: 'H-S1', crew: 'helena',
        get title() { return t('surface.tasks.H-S1.title'); },
        get minigame() { return t('surface.tasks.H-S1.minigame'); },
        get mechanic() { return t('surface.tasks.H-S1.mechanic'); },
        get basis() { return t('surface.tasks.H-S1.basis'); },
        get desc() { return t('surface.tasks.H-S1.desc'); },
        get fact() { return t('surface.tasks.H-S1.fact', { dist: U.distanceKm(17, 0) }); },
      },
      {
        id: 'L-S1', crew: 'lucas',
        get title() { return t('surface.tasks.L-S1.title'); },
        get minigame() { return t('surface.tasks.L-S1.minigame'); },
        get mechanic() { return t('surface.tasks.L-S1.mechanic'); },
        get basis() { return t('surface.tasks.L-S1.basis'); },
        get desc() { return t('surface.tasks.L-S1.desc', { range: U.tempRangeC(780, 820), target: U.tempC(800), goal: U.massGrams(6.0, 1) }); },
        get fact() { return t('surface.tasks.L-S1.fact', { total: U.massGrams(122, 0), target: U.tempC(800) }); },
      },
      {
        id: 'O-S1', crew: 'oscar',
        get title() { return t('surface.tasks.O-S1.title'); },
        get minigame() { return t('surface.tasks.O-S1.minigame'); },
        get mechanic() { return t('surface.tasks.O-S1.mechanic'); },
        get basis() { return t('surface.tasks.O-S1.basis'); },
        get desc() { return t('surface.tasks.O-S1.desc'); },
        get fact() { return t('surface.tasks.O-S1.fact'); },
      },
      {
        id: 'M-S1', crew: 'maya',
        get title() { return t('surface.tasks.M-S1.title'); },
        get minigame() { return t('surface.tasks.M-S1.minigame'); },
        get mechanic() { return t('surface.tasks.M-S1.mechanic'); },
        get basis() { return t('surface.tasks.M-S1.basis'); },
        get desc() { return t('surface.tasks.M-S1.desc'); },
        get fact() { return t('surface.tasks.M-S1.fact'); },
      },
    ];

    // Surface state (rules). The 3D module walks the crew on the real terrain and reports back.
    const surf = { active: false, timerSec: 180, lastTick: 0, raf: 0, activeCrew: 'helena', tasks: SURFACE_TASKS, completed: new Set(), stranded: [] };

    const flightLog = []; // the lines on screen, newest first (also sent to the guests)
    function logFlight(msg) {
      flightLog.unshift(msg); flightLog.length = Math.min(flightLog.length, 7);
      renderFlightLog(flightLog);
    }
    function renderFlightLog(lines) {
      const box = $('#flight-log');
      if (!box) return;
      box.replaceChildren(...lines.map(text => { const line = document.createElement('div'); line.textContent = text; return line; }));
    }

    const IRRADIATED_TOAST_DELAY_MS = 4200; // after the landing hint toast (3.5 s)
    const runConsequences = d => ({ maxStars: d.hasDish ? 4 : CONSEQUENCE.noDishMaxStars, cut: d.budgetPenalty ? CONSEQUENCE.budgetCut : 0 });
    function captureDesign() {
      const r = state.rocket;
      const installed = new Set([r.booster.engine, r.booster.tank, ...r.stages.map(s => s.item), ...r.cabin, ...(r.habitat || [])].filter(Boolean));
      const landed = new Set(landingEquipment(r));
      const m = DATA ? metrics() : { cost: 0, mass: 0, draw: 0, gen: 0, dv: 0, budget: budgetOf(state.difficulty), leo: 9400, twr: 0, ready: false, orbit: false, marsOk: false, refuelPct: 0 };
      const overweight = LV().penalties && (!m.ready || m.twr < TWR_MIN());
      const hasDish = DISH_PARTS.some(id => installed.has(id));
      return {
        ...m,
        // Share of the refuelling stage's tank to pump in orbit (metrics); a full tank when Mars is out of reach. A low
        // TWR adds the gravity losses of the slow climb.
        refuelTarget: m.marsOk ? Math.min(100, Math.ceil(m.refuelPct + (overweight ? CONSEQUENCE.lowTwrRefuelExtra : 0))) : 100,
        refuelTank: m.refuelStage ? stageName(m.refuelStage.key) : null,
        lowTwr: !m.ready || m.twr < TWR_MIN(), // facts for the debrief; the flags below are the in-flight trouble
        overweight,
        dataCapped: false,
        budgetPenalty: LV().penalties && m.cost > m.budget,
        finsDrift: r.booster.fins ? (spec(r.booster.fins).aeroDriftFactor ?? 1) : 1, // aerodynamic minigames: gust scale
        overBudget: m.cost > m.budget,
        powerDeficit: LV().penalties && m.gen < m.draw,
        lowDv: !m.orbit,
        hasHera: installed.has('cabin-hera-dosimetry'),
        hasShelter: SHELTER_PARTS.some(id => installed.has(id)),
        hasCockpitUpgrade: installed.has('cabin-orion-cockpit') || installed.has('cabin-autonav-conjunction'),
        hasLoftid: landed.has('edl-aspire-loftid'),
        hasTrn: landed.has('edl-trn-medli2'),
        hasDrill: landed.has('drill-corer-cryo') || landed.has('sci-seis-caching'),
        hasSpec: landed.has('sci-pixl-sherloc-supercam') || installed.has('sci-hirise-sharad') || landed.has('truss-ingenuity'),
        hasDna: landed.has('cabin-msg-minion'),
        hasReactionWheels: installed.has('attitude-reaction-wheels'),
        hasLaunchSeats: installed.has('cabin-launch-seats'),
        hasSsr: installed.has('data-rad750-ssr'),
        surfaceBonusS: (installed.has('isru-moxie-rodwell') ? PART_BONUS.isruSurfaceBonusS : 0)
          + (installed.has('cabin-ared-exercise') ? PART_BONUS.aredSurfaceBonusS : 0),
        landingHeavy: LV().penalties && m.landingOk === false, // the cabin descends over maxLandingMassKg: manual landing
        hasDish,
      };
    }

    function startFlight({ preview = false, orbitalPreview = null } = {}) {
      if (!preview) markRocketBuilt();
      flight.design = captureDesign();
      flight.previewStation = null;
      flight.stationDone = { lucas: null, oscar: null, maya: null };
      flight.vehicle = { assembly: structuredClone(state.rocket), boosterDetached: false };
      flight.missionId = 'm-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
      flightLog.length = 0; remoteInput.clear();
      flight.liftoffSeconds = flight.design.ready && flight.design.twr >= TWR_BARE() ? ascentSeconds(flight.design.twr) : 0;
      flight.ascent = ascentPlan(flight.design);
      flight.insertT = 0;
      flight.landingShare = null;
      flight.active = true;
      flight.step = 0;
      flight.progress = 0;
      flight.altKm = 0;
      flight.velMs = 0;
      flight.hull = 100;
      flight.propellant = 100;
      flight.throttle = 0.35;
      flight.pitchX = 0;
      flight.pitchY = 0;
      flight.stability = 100;
      flight.liftoff = null;
      flight.hold = null;
      flight.breakers = [
        flight.design.powerDeficit,
        flight.design.powerDeficit || flight.design.overweight,
        false,
      ];
      flight.stageSeparated = false;
      flight.separationAdvancing = false;
      flight.refuelDone = 0;
      flight.stormShielded = false;
      flight.edlChuteDeployed = false; flight.edlCalm = 1;
      flight.score = 100 - (flight.design.budgetPenalty ? 12 : 0) - (flight.design.overweight ? 10 : 0);
      flight.sparksUntil = flight.design.powerDeficit || flight.design.overweight ? performance.now() + 2800 : 0;
      flight.phaseElapsed = 0;
      flight.phaseTimedOut = false;
      flight.orbitalDeparting = false;
      flight.orbitalEmergency = null;
      flight.completedPhases = new Set();
      flight.docking = null;
      flight.docked = false;
      flight.marsBurn = null;
      flight.orbit = null;
      flight.cutscene = null;
      flight.descentHold = false;
      flight.orbitalPreview = orbitalPreview;
      flight.emergencyStep = orbitalPreview
        ? (['manual', 'controls', 'spectator'].includes(orbitalPreview) ? 2 : null)
        : pickEmergencyStep(flight.design);
      // The experiments of this run (docs/experiments-implementation.md §3): 8 drawn now, 1 orbit + 1 ground per
      // crew member, each revealed only when it comes into play (Mars orbit, descent, surface).
      state.run = window.ASTRO_RUN ? window.ASTRO_RUN.create({ difficulty: state.difficulty, ...runConsequences(flight.design) }) : null;
      if (net.isHost && state.run) {
        net.startMission?.({
          site: state.site,
          difficulty: state.difficulty,
          design: { ...flight.design, maxStars: state.run.consequences?.maxStars ?? 3 },
          experiments: state.run.experiments,
          runSeed: state.run.seed,
        });
      }
      flight.brownoutIn = null; flight.brownouts = 0; flight.pogoLogged = false;

      logFlight(t('cockpit.logs.deckOnline'));
      if (flight.design.ready) logFlight(t('cockpit.logs.twrClimb', { twr: U.decimal(flight.design.twr, 2), sec: phaseDuration(0) }));
      if (flight.design.overweight) logFlight(t('cockpit.logs.lowTwrAlert', { min: U.decimal(TWR_MIN(), 1) }));
      if (flight.design.powerDeficit) logFlight(t('cockpit.logs.powerAlert'));
      if (flight.design.landingHeavy) logFlight(t('cockpit.logs.landingHeavyAlert', { mass: tonnes(flight.design.landingKg), max: tonnes(flight.design.landingMax) }));
      if (flight.design.budgetPenalty) logFlight(t('cockpit.logs.budgetAlert'));
      if (flight.design.overweight && flight.design.marsOk) logFlight(t('cockpit.logs.refuelExtra', { extra: CONSEQUENCE.lowTwrRefuelExtra }));
      if (flight.design.dataCapped) logFlight(t('cockpit.logs.noDishAlert', { max: starsText(CONSEQUENCE.noDishMaxStars) }));
      if (state.run?.consequences?.dropped.length) logFlight(t('cockpit.logs.budgetCut'));
      lastCockpitGuideId = null;
      showScreen('cockpit');
      hideFlightCutscene();
      if (orbitalPreview === 'arrival') {
        flight.step = 2;
        transposeCabin();
        flight.docked = true;
        flight.refuelDone = refuelTarget();
        startMarsArrivalCutscene();
      } else if (flight.emergencyStep === 0) {
        renderFlightUI();
      } else if (!preview && abortBeforeOrbitalActivities()) {
        return;
      } else if (flight.emergencyStep === 1) {
        setFlightStep(1);
      } else if (flight.emergencyStep === 2) {
        // Manual refuel docking: with a mini-habitat, the Apollo-style transposition plays first (not in previews).
        if (flight.vehicle?.assembly?.habitatId && !orbitalPreview) startCabinDockCutscene(); else setFlightStep(2);
      } else {
        startRefuelCutscene();
      }
      cancelAnimationFrame(flight.raf);
      flight.lastTime = performance.now();
      flight.raf = requestAnimationFrame(flightTick);
    }

    function pickEmergencyStep(d) {
      if (!LV().penalties) return null; // Easy mode: the cockpit steps use automatic sequences.
      if (!d.ready || d.overweight || !state.rocket.booster.fins) return 0; // Liftoff manual
      if (d.powerDeficit || !d.marsOk || d.refuelTarget > 65) return 2; // Unified orbital docking (+ Lucas breakers on power deficit)
      if ((!d.hasTrn && !d.hasLoftid) || d.landingHeavy) return 3; // Landing manual without either landing aid, or too heavy a cabin
      return null;
    }

    function hideFlightCutscene() {
      const box = $('#flight-cutscene');
      if (box) { box.hidden = true; box.classList.remove('is-refuel', 'is-mars'); }
      const refArt = $('#cutscene-refuel-art');
      if (refArt) refArt.hidden = true;
      radAudio.stopCutsceneLoops();
      radAudio.syncCockpitAudio();
      window.dispatchEvent(new CustomEvent('astro:mars-cutscene', { detail: { active: false } }));
    }

    function showFlightCutscene(c) {
      radAudio.setMusic(null);
      radAudio.stopCutsceneLoops();
      c._sfx = {};
      if (c.kind === 'refuel' && (c.approach ?? 0) > 0) radAudio.sfxRcsPuff();
      const box = $('#flight-cutscene'), refArt = $('#cutscene-refuel-art');
      if (box) {
        if (box.parentElement !== document.body) document.body.append(box);
        box.hidden = false;
        box.classList.toggle('is-refuel', c.kind === 'refuel');
        box.classList.toggle('is-mars', c.kind !== 'refuel');
      }
      if (refArt) refArt.hidden = c.kind !== 'refuel';
      const prefix = `cockpit.cutscene.${c.kind}`;
      const ey = $('#cutscene-eyebrow'), ti = $('#cutscene-title'), bo = $('#cutscene-body');
      if (ey) ey.textContent = t(`${prefix}Eyebrow`);
      if (ti) ti.textContent = t(`${prefix}Title`);
      if (bo) bo.textContent = t(`${prefix}Body`);
      if (c.kind === 'refuel') {
        const eased = 1 - (1 - refuelProgress(c)) ** 2;
        const pct = Math.round(c.fromPct + (c.toPct - c.fromPct) * eased);
        const pctEl = $('#cutscene-prop-pct'), fillEl = $('#cutscene-prop-fill');
        if (pctEl) pctEl.textContent = `${pct}%`;
        if (fillEl) fillEl.style.width = `${pct}%`;
      }
      window.dispatchEvent(new CustomEvent('astro:mars-cutscene', { detail: { active: c.kind !== 'refuel', kind: c.kind, duration: c.duration, vehicle: flight.vehicle && { ...flight.vehicle }, elapsed: c.t, separationAt: c.separationAt } }));
    }

    function startRefuelCutscene() {
      flight.cutscene = { kind: 'earthTransfer', t: 0, duration: 5, separationAt: 2.5 };
      showFlightCutscene(flight.cutscene);
      renderFlightUI();
    }

    function startCabinDockCutscene() {
      if (flight.vehicle) flight.vehicle.boosterDetached = true;
      flight.completedPhases.add(0);
      flight.step = 1;
      flight.cutscene = { kind: 'cabinDock', t: 0, duration: 10 }; // Apollo-style transposition and docking (web/views.js)
      showFlightCutscene(flight.cutscene);
      renderFlightUI();
    }

    // After the Apollo-style transposition the cabin rides nose-down on the mini-habitat (web/views.js builds it that
    // way). Every way into the refuel step goes through here, so the ship is already in that configuration there.
    function transposeCabin() {
      if (flight.vehicle?.assembly?.habitatId) flight.vehicle.transposed = true;
    }

    function startRefuelSequence() {
      transposeCabin();
      // Commit the separation even when the ascent animation was skipped or WebGL was unavailable.
      if (flight.vehicle) flight.vehicle.boosterDetached = true;
      flight.completedPhases.add(0);
      flight.completedPhases.add(1);
      flight.step = 2;
      const approach = flight.portDock?.status === 'success' && isOrbitalPortDock() ? 0 : 4;
      flight.docked = approach === 0;
      flight.refuelDone = 0;
      const fromPct = Math.round(flight.ascent?.topLeftPct ?? 18);
      const transferStart = approach + 1.1;
      flight.cutscene = { kind: 'refuel', t: 0, duration: transferStart + 5, approach, transferStart, fromPct, toPct: 100 };
      flight.lastRefuelDuration = flight.cutscene.duration;
      showFlightCutscene(flight.cutscene);
      logFlight(t('cockpit.logs.orbitAchieved', { target: refuelTarget() }));
      radAudio.tone(660, 0.12, 'triangle', 0.05);
      renderFlightUI();
    }

    function refuelProgress(c) {
      const start = c.transferStart ?? 0;
      return Math.max(0, Math.min(1, (c.t - start) / (c.duration - start)));
    }

    function startMarsArrivalCutscene(enterDescentAfter = false) {
      flight.cutscene = { kind: 'mars', t: 0, duration: 21.0, enterDescentAfter };
      showFlightCutscene(flight.cutscene);
      radAudio.tone(520, 0.16, 'triangle', 0.05);
      renderFlightUI();
    }

    function startLandingCutscene() {
      if (!flight.active || flight.cutscene || flight.emergencyStep === 3) return;
      flight.cutscene = { kind: 'landing', t: 0, duration: 5.5 };
      flight.landingShare = 100;
      showFlightCutscene(flight.cutscene);
      renderFlightUI();
    }

    function finishFlightCutscene() {
      if (net.isGuest) return;
      const c = flight.cutscene;
      if (!c) return;
      flight.cutscene = null;
      hideFlightCutscene();
      if (c.kind === 'refuel') {
        flight.docked = true;
        flight.refuelDone = refuelTarget();
        toMars();
      } else if (c.kind === 'earthTransfer') {
        if (flight.vehicle?.assembly?.habitatId) startCabinDockCutscene();
        else startRefuelSequence();
      } else if (c.kind === 'cabinDock') {
        if (flight.emergencyStep === 2) { transposeCabin(); setFlightStep(2); } else startRefuelSequence();
      } else if (c.kind === 'mars') {
        radAudio.calmStorm();
        if (c.enterDescentAfter) enterDescent(); else startMarsOrbit();
      } else if (c.kind === 'landing') {
        finishFlightAndLand();
      }
    }
    $('#cutscene-skip')?.addEventListener('click', finishFlightCutscene);

    // Reusable mechanic "keep in range" (docs/minigames.md): a value drifts on its own and the player pushes it
    // back (input −1…1) to keep it inside the green band. The value has inertia, so corrections overshoot.
    // Stars come from the share of time spent inside the band (0–3, docs/minigames.md rule 3).
    // axes: 1 (a gauge) or 2 (a reticle: inside the band when the distance to the centre is ≤ band).
    // drift(t) and input return one number per axis.
    function createKeepInRange({ duration, band, limit, authority, damping = 1.5, drift, axes = 1 }) {
      const g = { t: 0, value: Array(axes).fill(0), rate: Array(axes).fill(0), inBand: 0, duration, band, limit, axes, error: 0, done: false };
      g.tick = (dt, input) => {
        if (g.done) return g;
        g.t = Math.min(duration, g.t + dt);
        const d = [].concat(drift(g.t, g.value)), u = [].concat(input);
        for (let k = 0; k < axes; k++) {
          g.rate[k] += ((d[k] || 0) + (u[k] || 0) * authority - g.rate[k] * damping) * dt;
          g.value[k] = Math.max(-limit, Math.min(limit, g.value[k] + g.rate[k] * dt));
          if (Math.abs(g.value[k]) === limit) g.rate[k] = 0;
        }
        g.error = Math.hypot(...g.value);
        if (g.error <= band) g.inBand += dt;
        g.done = g.t >= duration;
        return g;
      };
      g.share = () => (g.t ? g.inBand / g.t : 1);
      g.stars = () => { const k = g.share(); return k >= 0.85 ? 3 : k >= 0.65 ? 2 : k >= 0.4 ? 1 : 0; };
      return g;
    }

    // Liftoff (Helena, keep in range on the navball): hold the ascent program through Max-Q in pitch and yaw.
    // value = [pitch, yaw] error in degrees (pitch > 0 = nose high, yaw > 0 = nose right); the band is a circle.
    // Gusts grow at Max-Q and with a low TWR; fins damp them (design.finsDrift). All numbers are game-balance.
    // The climb lasts phaseDuration(0), set by the liftoff TWR; maxQ is the share of it where the gusts peak.
    const LIFTOFF = { band: 3, limit: 12, authority: 8, maxQ: [0.4, 0.67], throttle: 0.7 };
    const PORT_DOCK = { band: 0.18, scope: 1.0, zStart: 5.0, zLatch: 0.36 }; // game-balance: cabin docking capture radius (m), 2D scope half-range (m), initial and latch distances (m)
    const isOrbitalPortDock = () => flight.step === 2 && flight.emergencyStep === 2;
    function startLiftoff() {
      const d = flight.design, s1 = Math.random() * 100, s2 = Math.random() * 100, duration = phaseDuration(0);
      const gust = (d.overweight ? 1.6 : 1) * (d.finsDrift ?? 1); // low TWR: the stack wallows more
      return createKeepInRange({
        axes: 2, duration, band: LIFTOFF.band, limit: LIFTOFF.limit,
        authority: LIFTOFF.authority * (d.hasCockpitUpgrade ? 1.25 : 1),
        drift: time => {
          const u = time / duration, k = gust * (u > LIFTOFF.maxQ[0] && u < LIFTOFF.maxQ[1] ? 2.4 : 1); // gusts peak around Max-Q
          const pogoScale = (d.hasReactionWheels ? PART_BONUS.attitudePogoFactor : 1) * (d.hasLaunchSeats ? PART_BONUS.seatsPogoFactor : 1);
          const pogo = d.overweight && u > CONSEQUENCE.pogo.from ? CONSEQUENCE.pogo.amp * pogoScale * Math.sin(time * CONSEQUENCE.pogo.rate) : 0;
          return [k * (3.2 * Math.sin(time * 0.9 + s1) + 2.6 * Math.sin(time * 2.3 + s1 * 1.7) + 1) + pogo,
            k * (2.8 * Math.sin(time * 1.1 + s2) + 2.2 * Math.sin(time * 1.9 + s2 * 1.3))];
        },
      });
    }
    function finishLiftoff(g) {
      const stars = g.stars(), share = Math.round(g.share() * 100);
      flight.liftoffStars = stars;
      flight.score += (stars - 1) * 4;
      const starStr = starsText(stars);
      logFlight(t('cockpit.logs.meco', { pct: share, stars: starStr }));
      crewToast(t('cockpit.toasts.liftoffResult', { stars: starStr, pct: share }));
      if (abortBeforeOrbitalActivities()) return;
      startRefuelCutscene();
    }

    function abortBeforeOrbitalActivities() {
      const abort = abortOf(flight.design);
      if (!abort) return false;
      abortMission(abort);
      return true;
    }

    function toMars() {
      solarStorm();
      startMarsArrivalCutscene(!orbitExperiments().length);
    }
    // Solar storm on the cruise (game event; the sound is the real storm the Curiosity RAD measured on 2024-05-20). With
    // a storm shelter the crew rides it out; without one, one crew member (picked by the seed) takes a dose and moves
    // slower on the surface (web/views.js). Easy: a warning only.
    function solarStorm() {
      const c = state.run?.consequences;
      if (!c || c.storm) return;
      c.storm = true;
      radAudio.storm();
      if (flight.design.hasShelter) { logFlight(t('cockpit.logs.stormSheltered')); return; }
      if (!LV().penalties) { logFlight(t('cockpit.logs.stormEasy')); return; }
      const ids = crew.map(x => x.id);
      c.irradiated = ids[Math.floor(window.ASTRO_EXPERIMENTS.random.rngFor(state.run.seed, 'storm')() * ids.length)];
      logFlight(t('cockpit.logs.stormDose', { name: crewNameOf(c.irradiated) }));
      crewToast(t('cockpit.toasts.stormDose', { name: crewNameOf(c.irradiated) }));
    }

    // -------------------------------------------------------------------------
    // MARS ORBIT: the drawn orbit experiments, before the descent (docs/experiments-implementation.md §4.5).
    // flight.step stays 2 (no renumbering of the 4 flight steps); flight.orbit marks the stage. Bots do the AI
    // seats on average (§4.12). Solo: you play your own and may take over an AI seat while its bot still works.
    // In a room: each player plays their own seat; the host keeps the AI seats with the bots.
    // -------------------------------------------------------------------------
    const ORBIT_WINDOW_S = 150; // game-balance: time in Mars orbit before the descent starts on its own
    const BOT_START_S = [1.5, 4]; // game-balance: a bot starts its experiment a moment after the stage begins
    let orbitBots = null;
    const RUN = () => window.ASTRO_RUN;
    const starsText = k => { const of = RUN()?.maxStarsOf(state.run) ?? 3; return RUN() ? RUN().stars(k, of) : `★ ${k}/${of}`; };
    const starsHtml = k => { const of = RUN()?.maxStarsOf(state.run) ?? 3; return RUN() ? RUN().starsHtml(k, of) : `★ ${k}/${of}`; };
    const orbitExperiments = () => (RUN() && state.run ? RUN().ofPlace(state.run, 'orbit') : []);
    const soloCrewId = () => (state.detail?.kind === 'crew' ? state.detail.id : 'helena');
    const humanSeat = id => (net.mode === 'solo' ? id === soloCrewId() : !!net.peerOf(id));
    const crewNameOf = id => crew.find(c => c.id === id)?.name ?? id;
    const expTitle = id => t(`experiments.${id}.title`);
    const orbitAllDone = () => orbitExperiments().every(e => state.run.results[e.id]);
    const mineHere = e => (net.mode === 'solo' ? true : e.crew === net.seat);

    function startMarsOrbit() {
      flight.orbit = { active: true, done: false, left: ORBIT_WINDOW_S, bots: {} };
      orbitBots = RUN().bots(state.run, (id, res) => {
        if (net.isHost) net.finishExperiment?.({ expId: id, stars: res.stars, bot: true });
        logFlight(t('experiments.common.botDone', { name: crewNameOf(window.ASTRO_EXPERIMENTS.byId(id).crew), title: expTitle(id), stars: RUN().stars(res.stars) }));
        renderFlightUI();
      });
      for (const e of orbitExperiments()) if (!humanSeat(e.crew)) orbitBots.start(e.id, BOT_START_S[0] + Math.random() * (BOT_START_S[1] - BOT_START_S[0]));
      logFlight(t('experiments.orbit.log', { count: orbitExperiments().length }));
      radAudio.tone(600, 0.14, 'triangle', 0.05);
      triggerPhaseTransition();
      renderFlightUI();
    }
    function orbitTick(dt) {
      const o = flight.orbit, list = orbitExperiments();
      const paused = net.mode === 'solo' && !!$('#minigame-dialog')?.open; // solo: the window waits while you play
      orbitBots?.pause(paused);
      orbitBots?.tick(dt);
      if (!flight.orbit?.active) return;
      if (!paused) o.left = Math.max(0, o.left - dt);
      o.bots = Object.fromEntries(list.map(e => [e.id, orbitBots?.progress(e.id)]).filter(([, p]) => p != null));
      flight.progress = list.length ? (list.filter(e => state.run.results[e.id]).length / list.length) * 100 : 100;
      if (o.left <= 0) closeOrbitWindow(); else updateOrbitLive();
    }
    function recordOrbit(id, stars, by) {
      if (!RUN()?.record(state.run, id, { stars, by })) return;
      orbitBots?.take(id);
      logFlight(t('experiments.common.done', { name: crewNameOf(window.ASTRO_EXPERIMENTS.byId(id).crew), title: expTitle(id), stars: RUN().stars(stars) }));
      renderFlightUI();
    }
    function playOrbit(id) {
      const e = window.ASTRO_EXPERIMENTS?.byId(id);
      if (!e || !flight.orbit?.active || state.run.results[id] || !mineHere(e)) return;
      if (net.mode === 'solo') orbitBots?.take(id); // taking over an AI seat stops its bot
      else net.startExperiment?.({ expId: id });
      RUN().playInDialog({
        run: state.run, id, crewName: crewNameOf(e.crew),
        onFinish: r => {
          if (net.mode !== 'solo') net.finishExperiment?.({ expId: id, stars: r.stars, bot: false });
          if (net.isGuest) { net.act('exp', id, r.stars); RUN().record(state.run, id, { stars: r.stars, by: net.you?.id }); renderFlightUI(); }
          else recordOrbit(id, r.stars, net.you?.id ?? 'solo');
        },
        // Leaving an AI seat unfinished in solo gives it back to its bot.
        onClose: finished => { if (!finished && net.mode === 'solo' && flight.orbit?.active && !state.run.results[id] && !humanSeat(e.crew)) orbitBots?.start(id); renderFlightUI(); },
      });
    }
    function skipMyOrbit() {
      for (const e of orbitExperiments()) {
        if (!humanSeat(e.crew) || !mineHere(e) || state.run.results[e.id]) continue;
        if (net.isGuest) { net.act('exp', e.id, 0); RUN().record(state.run, e.id, { stars: 0, by: net.you?.id }); } else recordOrbit(e.id, 0, null);
      }
      renderFlightUI();
    }
    // The window closed: bots still working finish with their planned result; unfinished human seats count 0.
    function closeOrbitWindow() {
      for (const e of orbitExperiments()) {
        if (state.run.results[e.id]) continue;
        if (!humanSeat(e.crew)) {
          const plan = window.ASTRO_MINIGAMES.botResult(e.id, state.run.seed, state.run.level);
          if (net.isHost) net.finishExperiment?.({ expId: e.id, stars: plan.stars, bot: true });
          RUN().record(state.run, e.id, { stars: plan.stars, by: 'bot', bot: true });
        } else RUN().record(state.run, e.id, { stars: 0, by: null });
      }
      crewToast(t('experiments.orbit.windowClosed'));
      endMarsOrbit();
    }
    function endMarsOrbit() {
      if (!flight.orbit?.active || net.isGuest) return;
      flight.orbit = { ...flight.orbit, active: false, done: true, bots: {} };
      orbitBots?.clear(); orbitBots = null;
      if (RUN()?.playing && $('#minigame-dialog')?.open) $('#minigame-dialog').close();
      enterDescent();
    }
    function updateOrbitLive() {
      const w = $('#orbit-window');
      if (w) w.textContent = t('experiments.orbit.window', { time: clock(flight.orbit.left) });
      for (const [id, p] of Object.entries(flight.orbit.bots || {})) {
        const bar = $(`.orbit-exp[data-exp="${id}"] .orbit-exp-bar span`);
        if (bar) bar.style.width = `${Math.round(p * 100)}%`;
      }
    }
    function renderOrbitCard(box) {
      const run = state.run, o = flight.orbit, list = orbitExperiments();
      const rows = list.map(e => {
        const c = crew.find(x => x.id === e.crew), res = run.results[e.id], human = humanSeat(e.crew), botP = o.bots?.[e.id];
        const status = res
          ? `<span class="orbit-exp-status is-done">${RUN().starsHtml(res.stars)}${res.bot ? ` <em>${t('experiments.results.ai')}</em>` : ''}</span>`
          : botP != null ? `<span class="orbit-exp-status">${t('experiments.common.botWorking', { name: c.name })}</span>`
            : `<span class="orbit-exp-status">${human ? (mineHere(e) ? t('experiments.orbit.yours') : t('experiments.orbit.waiting', { name: c.name })) : ''}</span>`;
        const button = !res && mineHere(e) && (human || net.mode === 'solo')
          ? `<button class="button ${human ? 'primary' : 'secondary'}" type="button" data-orbit-play="${e.id}">${t(human ? 'experiments.orbit.play' : 'experiments.orbit.takeOver')}</button>` : '';
        return `<div class="orbit-exp" style="--crew:${c.color}" data-exp="${e.id}"><span class="orbit-exp-name"><small>${c.name} · ${e.id}</small><strong>${expTitle(e.id)}</strong><span>${t(`experiments.mechanics.${e.mechanic}`)}</span></span>${status}${button}<span class="orbit-exp-bar"><span style="width:${res ? 100 : Math.round((botP ?? 0) * 100)}%"></span></span></div>`;
      }).join('');
      const all = orbitAllDone(), myPending = list.some(e => humanSeat(e.crew) && mineHere(e) && !run.results[e.id]);
      box.innerHTML = `
        <span class="eyebrow">${t('experiments.orbit.eyebrow')}</span>
        <h4>${t('experiments.orbit.title')}</h4>
        <div class="orbit-exp-list">${rows}</div>
        <div class="orbit-foot"><span class="orbit-window" id="orbit-window">${t('experiments.orbit.window', { time: clock(o.left) })}</span>
          ${myPending ? `<button class="button quiet" type="button" data-orbit-skip>${t('experiments.orbit.skip').replace(/\b0\b/g, '<span class="slashed-zero">0</span>')}</button>` : ''}
          ${net.isGuest ? `<span class="mp-watch">${t('experiments.orbit.waitHost')}</span>` : `<button class="button primary" type="button" data-orbit-end ${all ? '' : 'disabled'}>${t(all ? 'experiments.orbit.startDescent' : 'experiments.orbit.locked')}</button>`}</div>`;
      $$('[data-orbit-play]', box).forEach(b => b.addEventListener('click', () => playOrbit(b.dataset.orbitPlay)));
      $('[data-orbit-skip]', box)?.addEventListener('click', skipMyOrbit);
      $('[data-orbit-end]', box)?.addEventListener('click', endMarsOrbit);
    }

    // DESCENT: when H-S2 (Helena's precision landing) was drawn, it runs before the landing burn starts. Solo and
    // the host (Helena's seat) play it; otherwise it is done by the AI.
    function enterDescent() {
      setFlightStep(3);
      const id = 'H-S2';
      if (!RUN() || !state.run?.experiments.includes(id) || state.run.results[id] || net.isGuest) {
        if (!net.isGuest) startLandingCutscene();
        return;
      }
      const done = (stars, by, bot) => {
        if (!RUN().record(state.run, id, { stars, by, bot })) return;
        if (net.mode !== 'solo') net.finishExperiment?.({ expId: id, stars, bot: !!bot });
        logFlight(t(bot ? 'experiments.common.botDone' : 'experiments.common.done', { name: crewNameOf('helena'), title: expTitle(id), stars: RUN().stars(stars) }));
      };
      if (net.mode === 'solo' || humanSeat('helena')) {
        flight.descentHold = true;
        logFlight(t('experiments.descent.log', { name: crewNameOf('helena') }));
        if (net.mode !== 'solo') net.startExperiment?.({ expId: id });
        RUN().playInDialog({
          run: state.run, id, crewName: crewNameOf('helena'),
          onFinish: r => done(r.stars, net.you?.id ?? 'solo', false),
          onClose: finished => {
            if (!finished) { done(0, null, false); logFlight(t('experiments.descent.skipped')); }
            flight.descentHold = false;
            renderFlightUI();
            startLandingCutscene();
          },
        });
      } else {
        const plan = window.ASTRO_MINIGAMES.botResult(id, state.run.seed, state.run.level);
        done(plan.stars, 'bot', true);
        startLandingCutscene();
      }
      renderFlightUI();
    }

    // Δv abort: the flight stops, the capsule comes down under parachutes into the sea (web/launch.js) and the
    // debrief shows the cause with an empty podium.
    function abortMission(info) {
      flight.active = false;
      cancelAnimationFrame(flight.raf);
      logFlight(`ABORT. ${info.detail}`);
      net.emit({ k: 'abort', info }); // guests play the same splashdown and debrief
      const debrief = () => failLaunch(info);
      if (window.ASTRO_SPLASHDOWN) window.ASTRO_SPLASHDOWN(info).then(debrief); else debrief();
    }

    // Phase 03: relative motion to the station, seen from the centre console's external camera.
    // The station is intentionally close to keep the MVP legible; values are game-balance.
    const DOCKING = { duration: 18, band: 0.18, limit: 1, authority: 1.35 };
    function startDocking() {
      const s1 = Math.random() * 100, s2 = Math.random() * 100;
      const consequence = flight.liftoffStars < 2 || !flight.stageSeparated ? 1.35 : 1;
      return createKeepInRange({
        axes: 2, ...DOCKING,
        drift: time => [
          consequence * (.36 * Math.sin(time * 1.35 + s1) + .18 * Math.sin(time * 2.8 + s1 * .7)),
          consequence * (.32 * Math.sin(time * 1.1 + s2) + .16 * Math.sin(time * 2.4 + s2 * 1.2)),
        ],
      });
    }
    function finishDocking(g) {
      const aligned = Math.round(g.share() * 100);
      flight.docked = true;
      flight.stability = aligned;
      flight.score += g.stars() * 3;
      logFlight(t('cockpit.logs.hardDock', { pct: aligned }));
      crewToast(t('cockpit.toasts.dockingSecure', { pct: aligned }));
      renderFlightUI();
    }

    // Phase 04 reuses the pilot mechanic of the liftoff (same controls): keep the descent burn in the corridor.
    const MARS_BURN = { duration: phaseDuration(3), band: LIFTOFF.band, limit: LIFTOFF.limit, authority: LIFTOFF.authority };
    // game-balance: once the parachute is out it damps the gusts for the rest of the burn (drift × this). Deployed by
    // the crew it steadies more, and most with Terrain Relative Navigation or LOFTID aboard; deployed by the
    // automatic trigger at EDL_CHUTE it helps a little.
    const EDL_CHUTE_CALM = { guided: 0.7, manual: 0.85, auto: 0.92 };
    function startMarsBurn() {
      const s1 = Math.random() * 100, s2 = Math.random() * 100;
      const transferPenalty = flight.docking?.stars() < 2 ? 1.25 : 1;
      const k = () => transferPenalty * (flight.edlCalm ?? 1);
      return createKeepInRange({
        axes: 2, ...MARS_BURN,
        drift: time => [
          k() * (2.6 * Math.sin(time * .82 + s1) + 1.9 * Math.sin(time * 2.1 + s1 * 1.4)),
          k() * (2.2 * Math.sin(time * 1.16 + s2) + 1.7 * Math.sin(time * 2.5 + s2 * .8)),
        ],
      });
    }
    function finishMarsBurn(g, timedOut = false) {
      const share = Math.round(g.share() * 100), stars = g.stars();
      flight.score += (stars - 1) * 5 - (timedOut ? 8 : 0);
      flight.landingShare = share;
      const starStr = starsText(stars);
      logFlight(t('cockpit.logs.touchdown', { pct: share }));
      crewToast(t('cockpit.toasts.landingResult', { stars: starStr, pct: share }));
      finishFlightAndLand();
    }

    function triggerPhaseTransition() {
      for (const el of [$('#cockpit-viewport'), $('#cockpit-minigame')]) {
        if (!el) continue;
        el.classList.remove('is-transitioning');
        void el.offsetWidth;
        el.classList.add('is-transitioning');
        window.setTimeout(() => el.classList.remove('is-transitioning'), 600);
      }
    }

    function setFlightStep(nextStep) {
      flight.completedPhases.add(flight.step);
      flight.step = nextStep;
      flight.progress = 0;
      flight.phaseElapsed = 0;
      flight.phaseTimedOut = false;
      if (nextStep !== 1) flight.separationAdvancing = false;
      flight.input = null;
      flight.hold = null;
      triggerPhaseTransition();
      if (nextStep === 1) {
        const roughAscent = (flight.liftoffStars ?? 0) < 2;
        flight.portDock = {
          x: roughAscent ? 0.62 : 0.45,
          y: roughAscent ? -0.42 : -0.3,
          z: 5,
          fuel: 100,
          status: 'approach',
        };
        flight.breakers = [false, false, false];
        flight.sparksUntil = 0;
        logFlight(t(roughAscent ? 'cockpit.logs.roughAscent' : 'cockpit.logs.boosterSep'));
        radAudio.tone(520, 0.14, 'triangle', 0.05);
      } else if (nextStep === 2) {
        transposeCabin();
        flight.docking = flight.emergencyStep === 2 ? null : startDocking();
        flight.docked = false;
        flight.refuelDone = 0;
        if (flight.emergencyStep === 2) {
          flight.portDock = { x: .45, y: -.3, z: PORT_DOCK.zStart, fuel: 100, status: 'approach' };
          flight.breakers = [Boolean(flight.design?.powerDeficit), false, false];
          flight.sparksUntil = flight.design?.powerDeficit ? performance.now() + 2800 : 0;
          flight.orbitalEmergency = {
            stage: ['controls', 'spectator'].includes(flight.orbitalPreview) ? 'control' : 'approach', elapsed: 0,
            reason: flight.design.marsOk ? 'highDemand' : 'shortfall',
          };
        }
        logFlight(t('cockpit.logs.orbitAchieved', { target: refuelTarget() }));
        radAudio.tone(660, 0.12, 'triangle', 0.05);
      } else if (nextStep === 3) {
        flight.marsBurn = flight.emergencyStep === 3 ? startMarsBurn() : null;
        logFlight(t('cockpit.logs.tmiComplete', { alt: U.altitudeKm(125), vel: U.speedKmh(19500) }));
        radAudio.tone(520, 0.15, 'triangle', 0.05);
      }
      renderFlightUI();
    }

    // Every cockpit action passes here (buttons, keys, 3D clicks). In a room, only the crew member who owns the
    // action may do it (crewFor); a guest sends it to the host, which checks the seat the server stamped.
    function handleCockpitAction(actionId, arg) {
      if (flight.orbit?.active || flight.descentHold) return; // Mars orbit experiments or H-S2: no flight controls
      if (flight.orbitalEmergency && flight.orbitalEmergency.stage !== 'control') return;
      const seats = crewFor(actionId);
      if (!canAct(seats)) { if (flight.active) toast(t('cockpit.toasts.onlyOwner', { names: crewNames(seats), verb: seats.length > 1 ? t('cockpit.toasts.doPlural') : t('cockpit.toasts.doSingular') })); return; }
      if (net.isGuest) { net.act('cockpit', actionId, arg); return; }
      applyCockpitAction(actionId, arg);
    }
    function applyCockpitAction(actionId, arg) {
      if (!flight.active || flight.cutscene || (flight.orbitalEmergency && flight.orbitalEmergency.stage !== 'control')) return;
      if (actionId === 'throttle_up') {
        flight.throttle = Math.min(1, flight.throttle + 0.35);
        radAudio.tone(240 + flight.throttle * 180, 0.09, 'triangle', 0.05);
        if (flight.step === 0) logFlight(t('cockpit.logs.throttlePushed', { pct: Math.round(flight.throttle * 100) }));
      } else if (actionId === 'steer') {
        const [dx, dy] = arg || [0, 0];
        const gain = flight.design.hasCockpitUpgrade ? 0.32 : 0.24;
        const g = flight.step === 0 ? flight.liftoff : flight.step === 2 && !flight.docked ? flight.docking : flight.step === 3 ? flight.marsBurn : null;
        if (g && !g.done) {
          g.value[1] = Math.max(-g.limit, Math.min(g.limit, g.value[1] + dx * g.band * 1.4));
          g.value[0] = Math.max(-g.limit, Math.min(g.limit, g.value[0] + dy * g.band * 1.4));
          g.rate[1] *= 0.45;
          g.rate[0] *= 0.45;
          g.error = Math.hypot(...g.value);
        } else if ((flight.step === 1 || isOrbitalPortDock()) && flight.portDock?.status === 'approach') {
          const d = flight.portDock;
          d.x = Math.max(-2, Math.min(2, d.x + dx * 0.28));
          d.y = Math.max(-2, Math.min(2, d.y + dy * 0.28));
          d.fuel = Math.max(0, d.fuel - (Math.abs(dx) + Math.abs(dy)) * 0.65);
        } else {
          flight.pitchX = Math.max(-1, Math.min(1, flight.pitchX + dx * gain));
          flight.pitchY = Math.max(-1, Math.min(1, flight.pitchY + dy * gain));
        }
        radAudio.tone(440, 0.04, 'sine', 0.03);
      } else if (actionId === 'stabilize') {
        const g = flight.step === 0 ? flight.liftoff : flight.step === 2 && !flight.docked ? flight.docking : flight.step === 3 ? flight.marsBurn : null;
        if (g && !g.done) {
          g.value = g.value.map(v => v * 0.65);
          g.rate = g.rate.map(v => v * 0.2);
          g.error = Math.hypot(...g.value);
          flight.stability = Math.min(100, flight.stability + 8);
          if (flight.step === 2) logFlight(t('cockpit.logs.trimFired'));
          radAudio.tone(540, 0.06, 'triangle', 0.04);
          renderFlightUI();
          return;
        }
        if ((flight.step === 1 || isOrbitalPortDock()) && flight.portDock?.status === 'approach') {
          const d = flight.portDock;
          d.x *= 0.72;
          d.y *= 0.72;
          if (Math.hypot(d.x, d.y) < 0.24) d.z = Math.max(0.35, d.z - 0.32);
          d.fuel = Math.max(0, d.fuel - 1.1);
          radAudio.tone(540, 0.06, 'triangle', 0.04);
          updateCockpitHUD();
          return;
        }
        flight.pitchX *= 0.25;
        flight.pitchY *= 0.25;
        flight.stability = Math.min(100, flight.stability + 12);
        radAudio.tone(540, 0.06, 'triangle', 0.04);
      } else if (actionId === 'breaker') {
        const idx = typeof arg === 'number' ? arg : flight.breakers.findIndex(Boolean);
        if (idx >= 0) {
          flight.breakers[idx] = false;
          logFlight(t('cockpit.logs.breakerReset', { idx: idx + 1 }));
          radAudio.tone(780, 0.07, 'triangle', 0.05);
        }
      } else if (actionId === 'stage_sep') {
        if ((flight.step === 1 || isOrbitalPortDock()) && flight.portDock?.status === 'approach') {
          const d = flight.portDock;
          d.x *= 0.65;
          d.y *= 0.65;
          if (Math.hypot(d.x, d.y) < 0.22) d.z = Math.max(0.35, d.z - 0.45);
          d.fuel = Math.max(0, d.fuel - 1.4);
          radAudio.tone(620, 0.08, 'triangle', 0.05);
          updateCockpitHUD();
          return;
        }
        if (flight.step === 1 && !flight.portDock && !flight.breakers.some(Boolean) && !flight.stageSeparated) {
          flight.stageSeparated = true;
          flight.separationAdvancing = true;
          logFlight(t('cockpit.logs.stageSep'));
          radAudio.tone(880, 0.14, 'triangle', 0.06);
          renderFlightUI();
          window.setTimeout(() => {
            if (flight.active && flight.step === 1 && flight.separationAdvancing) startRefuelCutscene();
          }, 1800);
          return;
        }
        toast(t('cockpit.toasts.resetBreakers'));
      } else if (actionId === 'pump_fuel') {
        if (flight.step === 2 && flight.docked) {
          const target = refuelTarget();
          if (flight.refuelDone >= target) return;
          flight.refuelDone = Math.min(target, flight.refuelDone + PUMP_STEP);
          flight.progress = Math.min(100, (flight.refuelDone / target) * 100);
          logFlight(t('cockpit.logs.fuelTransfer', { done: flight.refuelDone, target }));
          radAudio.tone(500, 0.06, 'sine', 0.04);
        } else if (flight.step === 2) {
          toast(t('cockpit.toasts.holdDock'));
        }
      } else if (actionId === 'shield_storm') {
        flight.stormShielded = true;
        logFlight(t(flight.design.hasShelter ? 'cockpit.logs.shelterSealed' : 'cockpit.logs.waterBags'));
        radAudio.tone(740, 0.1, 'triangle', 0.05);
      } else if (actionId === 'edl_arm') {
        if (flight.step === 3 && !flight.edlChuteDeployed) {
          flight.edlChuteDeployed = true;
          const guided = flight.design.hasTrn || flight.design.hasLoftid;
          flight.edlCalm = guided ? EDL_CHUTE_CALM.guided : EDL_CHUTE_CALM.manual; // the burn's gusts calm down from now on
          logFlight(t(guided ? 'cockpit.logs.edlFull' : 'cockpit.logs.edlBackup'));
          radAudio.tone(820, 0.12, 'triangle', 0.06);
        }
      } else if (actionId === 'complete_step') {
        if (flight.step === 2 && flight.docked && flight.refuelDone >= refuelTarget()) {
          if (flight.orbitalDeparting) return;
          flight.orbitalDeparting = true;
          window.dispatchEvent(new Event('astro:orbital-departure'));
          window.setTimeout(() => {
            if (flight.active && flight.step === 2 && flight.orbitalDeparting) {
              flight.orbitalDeparting = false;
              toMars();
            }
          }, 1300);
          return;
        }
      }
      renderFlightUI();
    }

    function finishFlightAndLand() {
      flight.active = false;
      cancelAnimationFrame(flight.raf);
      crewToast(t('cockpit.toasts.arrivedSite', { site: SITES_INFO[state.site].name }));
      startSurface();
      radAudio.playTouchdown();
    }

    function pilotInput() {
      const { keys: k, hold } = inputOf(), h = hold || {};
      return [
        (k.has('KeyW') || k.has('ArrowUp') || h.up ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') || h.down ? 1 : 0),
        (k.has('KeyD') || k.has('ArrowRight') || h.right ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') || h.left ? 1 : 0),
      ];
    }

    function timeOutFlightPhase() {
      if (flight.phaseTimedOut) return;
      flight.phaseTimedOut = true;
      if (flight.step === 1) {
        flight.score -= 10;
        flight.hull = Math.max(55, flight.hull - 12);
        flight.stageSeparated = true;
        logFlight(t('cockpit.logs.sepTimeout'));
        startRefuelCutscene();
      } else if (flight.step === 2) {
        flight.score -= flight.docked ? 4 : 12;
        flight.docked = true;
        flight.refuelDone = refuelTarget();
        logFlight(t('cockpit.logs.dockTimeout'));
        if (isOrbitalPortDock()) {
          if (flight.portDock) flight.portDock.status = 'failed';
          startRefuelCutscene();
        } else toMars();
      }
    }

    // Power deficit: every so often the bus browns out and trips a breaker; the displays flicker (web/flight.js) and the
    // stage cannot separate until Lucas resets it. Not while a breaker is already out, nor in the Mars orbit stage.
    function brownoutTick(dt) {
      const span = CONSEQUENCE.brownoutS[state.difficulty];
      if (!flight.design?.powerDeficit || !span || flight.orbit?.active || flight.breakers.some(Boolean)) return;
      flight.brownoutIn ??= span[0] + Math.random() * (span[1] - span[0]);
      flight.brownoutIn -= dt;
      if (flight.brownoutIn > 0) return;
      flight.brownoutIn = null;
      flight.breakers[Math.floor(Math.random() * flight.breakers.length)] = true;
      flight.brownouts = (flight.brownouts || 0) + 1;
      flight.sparksUntil = performance.now() + 1600;
      const msg = t('cockpit.logs.brownout');
      logFlight(msg); crewToast(msg); // the log panel is not on screen: the toast is what the crew sees
      renderFlightUI();
    }

    const hostOffline = () => net.mode !== 'solo' && net.isHost && net.status !== 'open';

    function flightTick(now) {
      if (!flight.active || state.screen !== 'cockpit') return;
      if (window.ASTRO_MINIGAME_GUIDE?.isOpen?.('cockpit') || hostOffline()) {
        flight.lastTime = now;
        flight.raf = requestAnimationFrame(flightTick);
        return;
      }
      const rawDt = Math.max(0, (now - flight.lastTime) / 1000);
      const dt = Math.min(0.05, rawDt);
      flight.lastTime = now;
      const keys = inputOf().keys; // mine and the remote pilot's, when we fly this step
      if (!net.isGuest) brownoutTick(dt);

      // Keyboard steering (disabled during step 1 3D camera translation)
      if (flight.step !== 1) {
        if (keys.has('ArrowLeft') || keys.has('KeyA')) flight.pitchX = Math.max(-1, flight.pitchX - dt * 1.4);
        if (keys.has('ArrowRight') || keys.has('KeyD')) flight.pitchX = Math.min(1, flight.pitchX + dt * 1.4);
        if (keys.has('ArrowUp') || keys.has('KeyW')) flight.pitchY = Math.max(-1, flight.pitchY - dt * 1.4);
        if (keys.has('ArrowDown') || keys.has('KeyS')) flight.pitchY = Math.min(1, flight.pitchY + dt * 1.4);
      }

      if (flight.cutscene) {
        const c = flight.cutscene;
        // Cutscenes have no spring-damper physics; allow up to 0.5s/frame so low-FPS / SwiftShader renders keep real-time pacing.
        c.t += Math.min(0.5, rawDt);
        const p = Math.min(1, c.t / c.duration);
        const fx = (c._sfx ||= {});
        if (c.kind === 'earthTransfer') {
          if (c.t < c.separationAt) {
            radAudio.setRocketRoar(0.32);
          } else {
            if (!fx.sep) { fx.sep = true; radAudio.stopRocketRoar(); radAudio.sfxStageSep(); }
            if (c.t >= c.separationAt + 0.6) radAudio.setRocketRoar(0.22);
          }
          if (c.t >= c.separationAt && flight.vehicle) flight.vehicle.boosterDetached = true;
        }
        if (c.kind === 'cabinDock') {
          if (!fx.p1 && c.t >= 1.2) { fx.p1 = true; radAudio.sfxRcsPuff(); }
          if (!fx.p2 && c.t >= 4.2) { fx.p2 = true; radAudio.sfxRcsPuff(); }
          if (!fx.p3 && c.t >= 6.8) { fx.p3 = true; radAudio.sfxRcsPuff(); }
          if (!fx.dock && c.t >= 8.2) { fx.dock = true; radAudio.sfxDockClamp(); }
        }
        if (c.kind === 'refuel') {
          flight.docked = c.t >= (c.approach ?? 0);
          if (flight.docked && !fx.dock) { fx.dock = true; radAudio.sfxDockClamp(); }
          const transfer = refuelProgress(c);
          radAudio.setPumpHum(transfer > 0 && transfer < 1 ? 0.55 : 0);
          flight.refuelDone = refuelTarget() * transfer;
          const eased = 1 - Math.pow(1 - transfer, 2);
          const pct = Math.round(c.fromPct + (c.toPct - c.fromPct) * eased);
          const pctEl = $('#cutscene-prop-pct'), fillEl = $('#cutscene-prop-fill');
          if (pctEl) pctEl.textContent = `${pct}%`;
          if (fillEl) fillEl.style.width = `${pct}%`;
        }
        if (c.kind === 'mars') {
          if (c.t < 3.5) radAudio.setRocketRoar(0.28 * (1 - c.t / 3.5));
          else if (c.t >= 15.5) radAudio.setRocketRoar(0.3);
          else radAudio.stopRocketRoar();
        }
        if (c.kind === 'landing') {
          radAudio.stopRocketRoar();
          updateCockpitAudio();
        }
        window.dispatchEvent(new CustomEvent('astro:cockpit', { detail: flight }));
        updateFlightStepper();
        if (keys.has('Escape') || p >= 1) {
          finishFlightCutscene();
        }
        syncFlight();
        flight.raf = requestAnimationFrame(flightTick);
        return;
      }

      if (flight.orbitalEmergency && flight.orbitalEmergency.stage !== 'control') {
        const emergency = flight.orbitalEmergency;
        emergency.elapsed += dt;
        if (emergency.stage === 'approach' && emergency.elapsed >= 2.4) {
          emergency.stage = 'warning'; emergency.elapsed = 0;
        } else if (emergency.stage === 'warning' && emergency.elapsed >= 3.2) {
          emergency.stage = 'zoom'; emergency.elapsed = 0;
        } else if (emergency.stage === 'zoom' && emergency.elapsed >= 1.8) {
          emergency.stage = 'control'; emergency.elapsed = 0;
          renderFlightUI();
        }
        window.dispatchEvent(new CustomEvent('astro:cockpit', { detail: flight }));
        updateCockpitHUD();
        syncFlight();
        flight.raf = requestAnimationFrame(flightTick);
        return;
      }

      if (flight.orbit?.active) {
        orbitTick(dt);
      } else if (flight.step === 0) {
        if (!flight.liftoff && flight.throttle >= LIFTOFF.throttle) {
          flight.liftoff = startLiftoff();
          logFlight(t('cockpit.logs.liftoffHold', { sec: phaseDuration(0) }));
          renderFlightUI();
        }
        const g = flight.liftoff;
        if (g) {
          const [pitch, yaw] = pilotInput();
          flight.input = { up: pitch > 0, down: pitch < 0, right: yaw > 0, left: yaw < 0 };
          g.tick(dt, [pitch, yaw]);
          flight.phaseElapsed = g.t;
          flight.progress = (g.t / g.duration) * 100;
          flight.stability = Math.round(g.share() * 100);
          flight.pitchX = g.value[1] / g.limit; // the RHC leans with the error
          flight.pitchY = -g.value[0] / g.limit;
          if (g.error > g.limit * 0.75) flight.hull = Math.max(50, flight.hull - dt * 3); // off-program loads
          if (flight.design.overweight && !flight.pogoLogged && g.t / g.duration > CONSEQUENCE.pogo.from) { flight.pogoLogged = true; const msg = t('cockpit.logs.pogo'); logFlight(msg); crewToast(msg); }
          if (g.done) { finishLiftoff(g); }
        }
      } else if (flight.step === 1) {
        const d = flight.portDock, { keys: k, hold } = inputOf(), h = hold || {};
        if (d && d.status === 'approach') {
          flight.phaseElapsed += dt;
          const hasAny = (...codes) => codes.some(c => k.has(c)) ? 1 : 0;
          const x = (hasAny('ArrowRight', 'KeyD') || h.right ? 1 : 0) - (hasAny('ArrowLeft', 'KeyA') || h.left ? 1 : 0);
          const y = (hasAny('ArrowUp') || h.up ? 1 : 0) - (hasAny('ArrowDown') || h.down ? 1 : 0);
          const z = (hasAny('KeyE', 'KeyW') || h.forward ? 1 : 0) - (hasAny('KeyQ', 'KeyS') || h.back ? 1 : 0);
          d.input = { left: x < 0, right: x > 0, up: y > 0, down: y < 0, forward: z > 0, back: z < 0 };
          flight.input = d.input;
          const movement = Math.abs(x) + Math.abs(y) + Math.abs(z);
          const speed = .55; // game-balance: metres per second of relative translation
          d.x = Math.max(-2, Math.min(2, d.x + x * speed * dt));
          d.y = Math.max(-2, Math.min(2, d.y + y * speed * dt));
          d.z = Math.max(.35, Math.min(7, d.z - z * speed * dt));
          d.fuel = Math.max(0, d.fuel - movement * 3 * dt); // game-balance: percent per axis-second
          flight.pitchX = Math.max(-1, Math.min(1, d.x));
          flight.pitchY = Math.max(-1, Math.min(1, -d.y));
          flight.stability = Math.round(Math.max(0, 100 - Math.hypot(d.x, d.y) * 100));
          flight.progress = Math.max(0, Math.min(100, (5 - d.z) / 4.65 * 100));
          if (d.z <= .36 && Math.hypot(d.x, d.y) < .18) {
            d.status = 'success'; flight.stageSeparated = true; flight.score += 10;
            logFlight(t('cockpit.logs.hatchLatched'));
            radAudio.tone(880, 0.14, 'triangle', 0.06);
            crewToast(t('cockpit.toasts.dockingComplete')); renderFlightUI();
            window.setTimeout(() => { if (flight.active && flight.step === 1 && d.status === 'success') startRefuelCutscene(); }, 1400);
          } else if (d.fuel <= 0 || flight.phaseElapsed >= phaseDuration(1)) {
            d.status = 'failed'; flight.score -= 5;
            logFlight(t(d.fuel <= 0 ? 'cockpit.logs.rcsDepleted' : 'cockpit.logs.approachExpired'));
            radAudio.tone(240, 0.16, 'sawtooth', 0.06);
            crewToast(t('cockpit.toasts.dockingFailed')); renderFlightUI();
            window.setTimeout(() => { if (flight.active && flight.step === 1 && d.status === 'failed') startRefuelCutscene(); }, 1400);
          }
        }
      } else if (flight.step === 2) {
        flight.phaseElapsed += dt;
        const d = flight.portDock;
        if (isOrbitalPortDock() && d?.status === 'approach') {
          const { keys: k, hold } = inputOf(), h = hold || {};
          const pressed = (...codes) => codes.some(c => k.has(c));
          const x = (pressed('ArrowRight', 'KeyD') || h.right ? 1 : 0) - (pressed('ArrowLeft', 'KeyA') || h.left ? 1 : 0);
          const y = (pressed('ArrowUp') || h.up ? 1 : 0) - (pressed('ArrowDown') || h.down ? 1 : 0);
          const z = (pressed('KeyE', 'KeyW') || h.forward ? 1 : 0) - (pressed('KeyQ', 'KeyS') || h.back ? 1 : 0);
          d.input = { left: x < 0, right: x > 0, up: y > 0, down: y < 0, forward: z > 0, back: z < 0 };
          flight.input = d.input;
          const speed = .55; // game-balance: relative RCS translation (m/s)
          d.x = Math.max(-2, Math.min(2, d.x + x * speed * dt));
          d.y = Math.max(-2, Math.min(2, d.y + y * speed * dt));
          d.z = Math.max(PORT_DOCK.zLatch, Math.min(7, d.z - z * speed * dt));
          d.fuel = Math.max(0, d.fuel - (Math.abs(x) + Math.abs(y) + Math.abs(z)) * 3 * dt);
          flight.pitchX = Math.max(-1, Math.min(1, d.x));
          flight.pitchY = Math.max(-1, Math.min(1, -d.y));
          flight.stability = Math.round(Math.max(0, 100 - Math.hypot(d.x, d.y) * 100));
          flight.progress = Math.min(65, (PORT_DOCK.zStart - d.z) / (PORT_DOCK.zStart - PORT_DOCK.zLatch) * 65);
          if (d.z <= PORT_DOCK.zLatch && Math.hypot(d.x, d.y) < PORT_DOCK.band) {
            d.status = 'success'; flight.docked = true; flight.score += 10;
            logFlight(t('cockpit.logs.hardDock', { pct: flight.stability }));
            renderFlightUI();
            // The orbital emergency already completed cabin approach; starting the
            // earth-transfer cutscene here would replay the cabin transposition and
            // re-enter this same docking stage in a loop.
            window.setTimeout(() => { if (flight.active && flight.step === 2 && d.status === 'success') startRefuelSequence(); }, 900);
          } else if (d.fuel <= 0) {
            timeOutFlightPhase();
          }
        } else if (isOrbitalPortDock()) {
          flight.progress = 65;
        } else {
        const g = flight.docking;
        if (g && !flight.docked) {
          const [pitch, yaw] = pilotInput();
          flight.input = { up: pitch > 0, down: pitch < 0, right: yaw > 0, left: yaw < 0 };
          g.tick(dt, [pitch, yaw]);
          flight.stability = Math.round(g.share() * 100);
          flight.progress = Math.min(65, (g.t / g.duration) * 65);
          flight.pitchX = g.value[1] / g.limit;
          flight.pitchY = -g.value[0] / g.limit;
          if (g.done) finishDocking(g);
        } else if (flight.docked) {
          flight.progress = 65 + (refuelTarget() ? flight.refuelDone / refuelTarget() : 1) * 35;
        }
        }
        if (flight.phaseElapsed >= phaseDuration(2) && (!isOrbitalPortDock() || d?.status === 'approach')) { timeOutFlightPhase(); }
      } else if (flight.step === 3 && !flight.descentHold) { // descentHold: H-S2 picks the landing spot first
        const g = flight.marsBurn;
        if (g) {
          const [pitch, yaw] = pilotInput();
          flight.input = { up: pitch > 0, down: pitch < 0, right: yaw > 0, left: yaw < 0 };
          g.tick(dt, [pitch, yaw]);
          flight.phaseElapsed = g.t;
          flight.progress = (g.t / g.duration) * 100;
          flight.stability = Math.round(g.share() * 100);
          flight.pitchX = g.value[1] / g.limit;
          flight.pitchY = -g.value[0] / g.limit;
          if (g.error > g.limit * .75) flight.hull = Math.max(50, flight.hull - dt * 2);
          if (g.done) {
            finishMarsBurn(g);
            return;
          }
        }
        if (flight.phaseElapsed >= phaseDuration(3) && g) {
          finishMarsBurn(g, true);
          return;
        }
      }

      updateTelemetry(dt);
      window.dispatchEvent(new CustomEvent('astro:cockpit', { detail: flight }));
      updateCockpitHUD();
      syncFlight();
      flight.raf = requestAnimationFrame(flightTick);
    }

    // Steps come from data-fstep: the 4 flight steps (0–3) plus "orbit", the Mars orbit stage between 2 and 3.
    function updateFlightStepper() {
      const orbitOn = !!flight.orbit?.active, orbitPassed = !!flight.orbit?.done || flight.step >= 3;
      $$('#flight-stepper .flight-phase, #cutscene-stepper .flight-phase').forEach(el => {
        let active, done, total, left;
        if (el.dataset.fstep === 'orbit') {
          total = ORBIT_WINDOW_S; active = orbitOn; done = !orbitOn && orbitPassed;
          left = active ? flight.orbit.left : done ? 0 : total;
        } else {
          const idx = Number(el.dataset.fstep);
          active = !orbitOn && idx === flight.step; done = idx < flight.step || (orbitOn && idx === flight.step);
          if (active && flight.cutscene) {
            const c = flight.cutscene;
            const MARS_ARRIVAL_DUR = 21.0;
            if (idx === 2 && c.kind === 'refuel') {
              total = c.duration + MARS_ARRIVAL_DUR;
              left = Math.max(0, total - (c.t || 0));
            } else if (idx === 2 && c.kind === 'mars') {
              const refuelDur = flight.lastRefuelDuration || 10.1;
              total = refuelDur + c.duration;
              left = Math.max(0, c.duration - (c.t || 0));
            } else {
              total = Math.max(0.1, c.duration || 1);
              left = Math.max(0, total - (c.t || 0));
            }
          } else {
            total = phaseDuration(idx);
            left = done ? 0 : active ? total - flight.phaseElapsed : total;
          }
        }
        const fill = done ? 100 : active ? Math.min(100, Math.max(0, (1 - left / total) * 100)) : 0;
        el.classList.toggle('active', active);
        el.classList.toggle('done', done);
        el.style.setProperty('--phase-fill', `${fill}%`);
        el.setAttribute('aria-current', active ? 'step' : 'false');
        const readout = el.querySelector('[data-phase-time]');
        if (readout) readout.textContent = clock(Math.max(0, left));
      });
    }

    function updateCockpitAudio() {
      const descending = flight.active && flight.step === 3 && !flight.descentHold
        && (flight.cutscene?.kind === 'landing' || flight.emergencyStep === 3);
      if (descending && (!radAudio.landingAudioActive || radAudio.desiredMusic)) {
        radAudio.desiredMusic = null;
        radAudio.stopMusic();
      }
      const automatic = flight.cutscene?.kind === 'landing' ? flight.cutscene : null;
      const progress = Math.max(0, Math.min(1, automatic ? automatic.t / automatic.duration : flight.progress / 100));
      // Game-balance mix: fade out the wind as the engines take over, and taper both smoothly as the lander reaches safe touchdown speed.
      const burn = Math.max(0, (progress - EDL_POWERED / EDL_END) / (1 - EDL_POWERED / EDL_END));
      const speedFade = automatic
        ? (progress > 0.62 ? Math.max(0, 1 - (progress - 0.62) / 0.38) : 1)
        : Math.min(
          flight.velocity < 18 ? Math.max(0.05, flight.velocity / 18) : 1,
          progress > 0.72 ? Math.max(0.05, 1 - (progress - 0.72) / 0.28) : 1,
        );
      const wind = descending ? (flight.edlChuteDeployed ? 0.15 : 0.24) * (1 - burn) * speedFade : 0;
      const retro = descending ? 0.28 * Math.min(1, burn * 4) * speedFade : 0;
      radAudio.syncCockpitAudio(flight.active && Boolean(flight.breakers?.some(Boolean)), wind, retro, descending);
    }
    function updateCockpitHUD() {
      updateCockpitAudio();
      updateFlightStepper();
      $('#flight-progress-val').textContent = Math.round(flight.progress) + '%';
      const dockFuel = $('#port-dock-fuel');
      if (dockFuel && flight.portDock) {
        const d = flight.portDock;
        const fuel = Math.max(0, d.fuel);
        dockFuel.style.width = `${fuel}%`;
        dockFuel.classList.toggle('amber', fuel <= 45 && fuel > 20);
        dockFuel.classList.toggle('danger', fuel <= 20);
        $('#port-dock-fuel-value').textContent = `${Math.ceil(fuel)}%`;
        $('#port-dock-distance').textContent = U.distanceM(d.z, 1);
        const err = Math.hypot(d.x, d.y);
        const aligned = err < PORT_DOCK.band;
        const offsetEl = $('#port-dock-offset');
        if (offsetEl) {
          offsetEl.textContent = aligned
            ? t('cockpit.cards.dockLocked', { dist: U.distanceM(err, 2) })
            : t('cockpit.cards.dockOffset', { dist: U.distanceM(err, 2) });
        }
        const dockMark = $('#kir-mark');
        if (dockMark && (flight.step === 1 || isOrbitalPortDock())) {
          const nx = Math.max(-1, Math.min(1, d.x / PORT_DOCK.scope));
          const ny = Math.max(-1, Math.min(1, d.y / PORT_DOCK.scope));
          dockMark.style.left = `${50 + nx * 50}%`;
          dockMark.style.top = `${50 - ny * 50}%`;
          dockMark.classList.toggle('out', !aligned);
        }
        const zProg = Math.max(0, Math.min(1, (PORT_DOCK.zStart - d.z) / (PORT_DOCK.zStart - PORT_DOCK.zLatch)));
        const ringEl = $('#port-dock-ring');
        if (ringEl) {
          const minPct = (PORT_DOCK.band / PORT_DOCK.scope) * 100;
          ringEl.style.width = `${(88 - (88 - minPct) * zProg).toFixed(1)}%`;
          ringEl.classList.toggle('aligned', aligned);
        }
        const zFill = $('#port-dock-z-fill');
        if (zFill) {
          zFill.style.width = `${(zProg * 100).toFixed(1)}%`;
          zFill.classList.toggle('aligned', aligned);
        }
      }
      $('#flight-alt-val').textContent = U.altitudeKm(flight.altKm);
      $('#flight-vel-val').textContent = flight.velMs < 10 ? U.velocityMs(flight.velMs, 1) : U.velocityMs(flight.velMs, 0);
      $('#flight-hull-val').textContent = `${Math.round(flight.propellant)}% / ${Math.round(flight.hull)}%`;
      $('#flight-hull-val').previousElementSibling.textContent = `${tankLabel()}${t('cockpit.hullSuffix')}`;
      const goalLabels = t('cockpit.goalLabels');
      const goal = flight.step === 1 || isOrbitalPortDock()
        ? Math.round(Math.max(0, 100 - Math.hypot(flight.portDock?.x ?? 0, flight.portDock?.y ?? 0) * 100))
        : flight.step === 2 && flight.docking && !flight.docked
          ? Math.round(flight.docking.share() * 100)
          : flight.docked ? 100 : Math.round(flight.stability);
      $('#flight-goal-label').textContent = goalLabels[flight.step];
      $('#flight-goal-val').textContent = goal + '%';
      setBar('#flight-goal-fill', goal / 100, goal < 55 ? 'danger' : '');

      const g = flight.step === 0 ? flight.liftoff : flight.step === 3 ? flight.marsBurn : null, mark = $('#kir-mark');
      if (g && mark) {
        mark.style.left = `${50 + (g.value[1] / g.limit) * 50}%`;
        mark.style.top = `${50 - (g.value[0] / g.limit) * 50}%`;
        mark.classList.toggle('out', g.error > g.band);
        $('#kir-time').textContent = t(flight.step === 0 ? 'cockpit.cards.timeToMeco' : 'cockpit.cards.timeToTouchdown', { sec: Math.ceil(g.duration - g.t) });
        $('#kir-share').textContent = t('cockpit.cards.inBandPct', { pct: Math.round(g.share() * 100) });
        const st = g.stars(); $('#kir-stars').innerHTML = starsHtml(st);
      }
      if (flight.step === 2 && flight.docking && !flight.docked && mark) {
        const g = flight.docking;
        mark.style.left = `${50 + (g.value[1] / g.limit) * 50}%`;
        mark.style.top = `${50 - (g.value[0] / g.limit) * 50}%`;
        mark.classList.toggle('out', g.error > g.band);
        // The card's readouts follow the approach (renderFlightUI only draws them once).
        const align = $('#dock-align'), left = $('#dock-time');
        if (align) align.textContent = t('cockpit.cards.alignmentReadout', { pct: Math.round(g.share() * 100) });
        if (left) left.textContent = t('cockpit.cards.approachTime', { sec: Math.ceil(g.duration - g.t) });
      }
      const activeInput = flight.step === 1 || isOrbitalPortDock() ? flight.portDock?.input : flight.input;
      $$('[data-hold]').forEach(b => b.classList.toggle('on', !!activeInput?.[b.dataset.hold]));
      const pip = $('#cockpit-pip');
      if (pip) {
        pip.style.translate = `calc(-50% + ${Math.round(flight.pitchX * 48)}px) calc(-50% + ${Math.round(flight.pitchY * 48)}px)`;
        pip.classList.toggle('danger', Math.hypot(flight.pitchX, flight.pitchY) > 0.55);
      }
      const hasAlert = flight.breakers.some(Boolean) || (flight.step === 2 && !flight.docked);
      $('#cockpit-badge').textContent = hasAlert ? t('cockpit.badgeAction') : t('cockpit.badgeNominal');
      $('#cockpit-alert-tag').textContent = hasAlert ? t('cockpit.alertActive') : t('cockpit.alertNominal');
      // Real RAD data exists only for the surface of Mars (Curiosity), so the tag appears on arrival.
      const rad = $('#cockpit-rad-tag');
      rad.style.display = flight.step === 3 ? '' : 'none';
      rad.textContent = t('cockpit.radTag', { val: RAD_MARS_UGY_DAY });
      const actionBtn = $('#cockpit-minigame [data-act="complete_step"]');
      if (actionBtn && flight.step === 2) actionBtn.disabled = !flight.docked || flight.refuelDone < refuelTarget();
      const dockReadout = $('#docking-monitor-readout'), docking = flight.docking;
      if (dockReadout && flight.step === 2 && docking) {
        const align = Math.round(Math.max(0, 100 - (docking.error / docking.limit) * 100));
        dockReadout.textContent = flight.docked ? t('cockpit.hardDock') : t('cockpit.alignPct', { pct: align });
        $('#docking-monitor').style.setProperty('--dock-x', `${docking.value[1] * 28}px`);
        $('#docking-monitor').style.setProperty('--dock-y', `${-docking.value[0] * 18}px`);
      }
    }

    $('#cockpit-minigame').addEventListener('contextmenu', event => {
      if (event.target.closest('button, .kir-2d')) event.preventDefault();
    });

    function renderFlightUI() {
      updateFlightStepper();
      const titles = t('cockpit.phaseTitles'), orbitOn = !!flight.orbit?.active;
      $('.cockpit-reticle')?.toggleAttribute('hidden', true);
      $('#cockpit-eyebrow').textContent = orbitOn ? t('experiments.orbit.eyebrow') : titles[flight.step][0];
      $('#cockpit-title').textContent = orbitOn ? t('experiments.orbit.title') : titles[flight.step][1];
      const exterior = $('#flight-exterior'), monitor = $('#docking-monitor');
      exterior?.toggleAttribute('hidden', true);
      exterior?.classList.toggle('is-separated', flight.stageSeparated);
      monitor?.toggleAttribute('hidden', true);

      const outcome = $('#port-dock-outcome');
      if (outcome) {
        const st = flight.step === 1 || isOrbitalPortDock() ? flight.portDock?.status : null;
        const done = st === 'success' || st === 'failed';
        outcome.hidden = !done;
        outcome.className = `dock-outcome${st === 'success' ? ' is-success' : st === 'failed' ? ' is-failed' : ''}`;
        outcome.innerHTML = st === 'success'
          ? `<span class="dock-outcome-mark" aria-hidden="true"><svg viewBox="0 0 36 36"><polyline points="7,19 15,27 29,10"/></svg></span><strong>${t('cockpit.dockComplete')}</strong>`
          : st === 'failed'
            ? `<span class="dock-outcome-mark" aria-hidden="true"><svg viewBox="0 0 36 36"><line x1="9" y1="9" x2="27" y2="27"/><line x1="27" y1="9" x2="9" y2="27"/></svg></span><strong>${t('cockpit.dockFailed')}</strong>`
            : '';
      }

      const supportSeat = !orbitOn && !flight.cutscene && !(flight.orbitalEmergency && flight.orbitalEmergency.stage !== 'control') && !(flight.step === 3 && flight.emergencyStep !== 3)
        ? (flight.previewStation
          || (net.mode !== 'solo' && !canAct(stepCrew()) && ['lucas', 'oscar', 'maya'].includes(net.seat) ? net.seat : null))
        : null;
      const guideBtn = $('#cockpit-guide-toggle');
      const guideId = state.screen === 'cockpit' && flight.active
        ? (supportSeat
          ? `cockpit-${supportSeat}`
          : (!net.isGuest && flight.orbitalPreview !== 'spectator' && !orbitOn && !flight.cutscene && (!flight.orbitalEmergency || flight.orbitalEmergency.stage === 'control') && flight.step === flight.emergencyStep
            ? (['cockpit-ascent', 'cockpit-cabin-dock', 'cockpit-orbital-dock', 'cockpit-landing'][flight.step] || null)
            : null))
        : null;
      const landModeEl = $('#cockpit-landing-mode');
      if (landModeEl) {
        const showLandMode = !net.isGuest && (flight.step === 3 || orbitOn || flight.cutscene?.kind === 'landing');
        landModeEl.hidden = !showLandMode;
        if (showLandMode) {
          const isManual = flight.emergencyStep === 3;
          landModeEl.textContent = t(isManual ? 'cockpit.landingModeManual' : 'cockpit.landingModeAuto');
          landModeEl.classList.toggle('is-manual', isManual);
          landModeEl.classList.toggle('is-auto', !isManual);
        }
      }
      if (guideBtn) guideBtn.hidden = !guideId;
      if (guideId !== lastCockpitGuideId) {
        lastCockpitGuideId = guideId;
        if (guideId) {
          window.ASTRO_MINIGAME_GUIDE?.onEnter(guideId, {
            slot: 'cockpit',
            container: $('#cockpit'),
            button: guideBtn,
          });
        } else {
          window.ASTRO_MINIGAME_GUIDE?.close('cockpit');
        }
      }

      const box = $('#cockpit-minigame');
      if (orbitOn) { window.ASTRO_COCKPIT_STATIONS?.unmount(); renderOrbitCard(box); updateCockpitHUD(); syncFlight(true); return; }
      if (flight.cutscene || (flight.orbitalEmergency && flight.orbitalEmergency.stage !== 'control') || (flight.step === 3 && flight.emergencyStep !== 3)) {
        window.ASTRO_COCKPIT_STATIONS?.unmount();
        box.textContent = '';
        updateCockpitHUD();
        syncFlight(true);
        return;
      }
      if (supportSeat && flight.active && window.ASTRO_COCKPIT_STATIONS) {
        window.ASTRO_COCKPIT_STATIONS.mount(box, {
          seat: supportSeat,
          difficulty: state.difficulty,
          seed: flight.stationSeed ?? state.run?.seed ?? Date.now(),
          allowReplay: Boolean(flight.previewStation),
          tone: (...args) => radAudio.tone(...args),
          onAssist: info => {
            if (net.isGuest) net.act('crew_assist', info.kind, info.detail || '');
            else applyCrewAssist(info.seat, info.kind, info.detail || '');
          },
          onComplete: info => {
            if (net.isGuest) net.act('crew_station_done', info.stars);
            else {
              flight.stationDone = { ...(flight.stationDone || {}), [info.seat]: { stars: info.stars } };
              syncFlight(true);
            }
          },
        });
        updateCockpitHUD();
        syncFlight(true);
        return;
      }
      window.ASTRO_COCKPIT_STATIONS?.unmount();
      if (flight.step === 0) {
        const g = flight.liftoff;
        box.innerHTML = `
          <span class="eyebrow">${t('cockpit.cards.helenaLiftoffEyebrow')}</span>
          <h4>${t('cockpit.cards.helenaLiftoffTitle')}</h4>
          <div class="kir-row">
            <div class="kir kir-2d" style="--band:${(LIFTOFF.band / LIFTOFF.limit) * 100}%"><div class="kir-band"></div><div class="kir-mark" id="kir-mark"></div><span class="kir-label top">${t('cockpit.cards.noseHigh')}</span><span class="kir-label bottom">${t('cockpit.cards.noseLow')}</span></div>
            <div class="kir-ctrl ${g ? 'kir-pad' : ''}">${g
              ? '<button class="button secondary up" type="button" data-hold="up">▲<kbd>W · ↑</kbd></button><button class="button secondary left" type="button" data-hold="left">◀<kbd>A · ←</kbd></button><button class="button secondary right" type="button" data-hold="right">▶<kbd>D · →</kbd></button><button class="button secondary down" type="button" data-hold="down">▼<kbd>S · ↓</kbd></button>'
              : `<button class="button primary" type="button" data-act="throttle_up">${t('cockpit.cards.throttleBtn', { pct: Math.round(flight.throttle * 100) })}</button>`}</div>
          </div>
          <div class="kir-stats"><span id="kir-time">${t('cockpit.cards.timeToMeco', { sec: phaseDuration(0) })}</span><span id="kir-share">—</span><span id="kir-stars">${starsHtml(0)}</span></div>`;
      } else if (flight.step === 1 || isOrbitalPortDock()) {
        const dockActive = flight.portDock?.status === 'approach';
        box.innerHTML = `
          <span class="eyebrow">${t(isOrbitalPortDock() ? 'cockpit.emergency.orbitalEyebrow' : 'cockpit.cards.helenaDockEyebrow')}</span>
          <h4>${t(isOrbitalPortDock() ? 'cockpit.emergency.orbitalTitle' : 'cockpit.cards.helenaDockTitle')}</h4>
          <div class="meter"><div class="meter-head"><span class="meter-label">${t('cockpit.cards.dockFuelLabel')}</span><strong id="port-dock-fuel-value">100%</strong></div><div class="meter-track"><div class="meter-fill" id="port-dock-fuel" style="width:100%"></div></div></div>
          <div class="docking-readout"><span id="port-dock-offset">${t('cockpit.cards.dockOffset', { dist: U.distanceM(0.54, 2) })}</span><strong id="port-dock-distance">${U.distanceM(PORT_DOCK.zStart, 1)}</strong></div>
          <div class="kir-row">
            <div class="kir kir-2d dock-kir${dockActive ? '' : ' is-disabled'}" style="--band:${(PORT_DOCK.band / PORT_DOCK.scope) * 100}%"><span class="dock-kir-axis x" aria-hidden="true"></span><span class="dock-kir-axis y" aria-hidden="true"></span><div class="dock-kir-ring" id="port-dock-ring" aria-hidden="true"></div><div class="kir-band"></div><div class="kir-mark" id="kir-mark"></div></div>
            <div class="kir-ctrl kir-pad"><button class="button secondary up" type="button" data-hold="up" ${dockActive ? '' : 'disabled'}>▲<kbd>↑</kbd></button><button class="button secondary left" type="button" data-hold="left" ${dockActive ? '' : 'disabled'}>◀<kbd>A · ←</kbd></button><button class="button secondary right" type="button" data-hold="right" ${dockActive ? '' : 'disabled'}>▶<kbd>D · →</kbd></button><button class="button secondary down" type="button" data-hold="down" ${dockActive ? '' : 'disabled'}>▼<kbd>↓</kbd></button></div>
          </div>
          <div class="dock-z-track" aria-hidden="true"><div class="dock-z-fill" id="port-dock-z-fill"></div></div>
          <div class="control-grid dock-depth-grid">
            <button class="button primary" type="button" data-hold="forward" ${dockActive ? '' : 'disabled'}>${t('cockpit.cards.dockForwardBtn')}</button>
            <button class="button secondary" type="button" data-hold="back" ${dockActive ? '' : 'disabled'}>${t('cockpit.cards.dockBackBtn')}</button>
          </div>
          ${flight.breakers.some(Boolean) ? `<button class="button amber" type="button" data-act="breaker">${t('cockpit.cards.resetBreakerBtn')}</button>` : ''}
          <p>${flight.portDock?.status === 'failed' ? t('cockpit.cards.dockFailedMsg') : flight.portDock?.status === 'success' ? t('cockpit.cards.dockSuccessMsg') : t('cockpit.cards.dockHelpMsg', { dist: U.distanceM(PORT_DOCK.zLatch, 2) })}</p>`;
      } else if (flight.step === 2) {
        const g = flight.docking, aligned = g ? Math.round(g.share() * 100) : 0;
        box.innerHTML = `
          <span class="eyebrow">${t('cockpit.cards.oscarMayaEyebrow')}</span>
          <h4>${t('cockpit.cards.oscarMayaTitle')}</h4>
          <div class="docking-readout"><span id="dock-align">${flight.docked ? t('cockpit.cards.latchedReadout') : t('cockpit.cards.alignmentReadout', { pct: aligned })}</span><strong id="dock-time">${flight.docked ? `${flight.refuelDone}/${refuelTarget()}%` : t('cockpit.cards.approachTime', { sec: Math.ceil((g?.duration ?? 0) - (g?.t ?? 0)) })}</strong></div>
          ${!flight.docked ? `<div class="kir-row">
            <div class="kir kir-2d" style="--band:${(DOCKING.band / DOCKING.limit) * 100}%"><div class="kir-band"></div><div class="kir-mark" id="kir-mark"></div></div>
            <div class="kir-ctrl kir-pad"><button class="button secondary up" type="button" data-hold="up">▲<kbd>W · ↑</kbd></button><button class="button secondary left" type="button" data-hold="left">◀<kbd>A · ←</kbd></button><button class="button secondary right" type="button" data-hold="right">▶<kbd>D · →</kbd></button><button class="button secondary down" type="button" data-hold="down">▼<kbd>S · ↓</kbd></button></div>
          </div>` : ''}
          <div class="control-grid">
            <button class="button secondary" type="button" data-act="pump_fuel" ${flight.docked && flight.refuelDone < refuelTarget() ? '' : 'disabled'}>${t('cockpit.cards.transferBtn', { done: flight.refuelDone, target: refuelTarget() })}</button>
            <button class="button secondary" type="button" data-act="stabilize" ${flight.docked ? 'disabled' : ''}>${t('cockpit.cards.trimBtn')}</button>
          </div>
          <button class="button primary" type="button" data-act="complete_step" ${!flight.docked || flight.refuelDone < refuelTarget() ? 'disabled' : ''}>${t('cockpit.cards.continueMarsBtn')}</button>`;
      } else {
        const g = flight.marsBurn;
        box.innerHTML = `
          <span class="eyebrow">${t('cockpit.cards.helenaLandingEyebrow')}</span>
          <h4>${t('cockpit.cards.helenaLandingTitle')}</h4>
          <div class="kir-row">
            <div class="kir kir-2d" style="--band:${(MARS_BURN.band / MARS_BURN.limit) * 100}%"><div class="kir-band"></div><div class="kir-mark" id="kir-mark"></div><span class="kir-label top">${t('cockpit.cards.burnHigh')}</span><span class="kir-label bottom">${t('cockpit.cards.burnLow')}</span></div>
            <div class="kir-ctrl kir-pad"><button class="button secondary up" type="button" data-hold="up">▲<kbd>W · ↑</kbd></button><button class="button secondary left" type="button" data-hold="left">◀<kbd>A · ←</kbd></button><button class="button secondary right" type="button" data-hold="right">▶<kbd>D · →</kbd></button><button class="button secondary down" type="button" data-hold="down">▼<kbd>S · ↓</kbd></button></div>
          </div>
          <div class="control-grid">
            <button class="button secondary" type="button" data-act="edl_arm" ${flight.edlChuteDeployed ? 'disabled' : ''}>${t(flight.edlChuteDeployed ? 'cockpit.cards.edlDeployedBtn' : 'cockpit.cards.edlDeployBtn')}</button>
            <button class="button secondary" type="button" data-act="stabilize">${t('cockpit.cards.trimBtn')}</button>
          </div>
          <div class="kir-stats"><span id="kir-time">${t('cockpit.cards.timeToTouchdown', { sec: MARS_BURN.duration })}</span><span id="kir-share">—</span><span id="kir-stars">${starsHtml(0)}</span></div>`;
      }
      $$('[data-hold]', box).forEach(btn => {
        const holdLabels = { up: 'Up', down: 'Down', left: 'Left', right: 'Right', forward: 'Forward', back: 'Back' };
        if (!btn.getAttribute('aria-label')) btn.setAttribute('aria-label', holdLabels[btn.dataset.hold] || btn.dataset.hold || 'Control');
        btn.addEventListener('pointerdown', e => {
          e.preventDefault();
          try { btn.setPointerCapture(e.pointerId); } catch {}
          flight.hold = { [btn.dataset.hold]: true };
          sendInput();
        });
        for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
          btn.addEventListener(ev, () => { flight.hold = null; sendInput(); });
        }
      });
      const kirPad = $('.kir-2d', box);
      if (kirPad) {
        let kirDragging = false;
        const canDragKir = () => ((flight.step !== 1 && !isOrbitalPortDock()) || flight.portDock?.status === 'approach') && (net.mode === 'solo' || canAct(stepCrew()));
        const steerFromKir = e => {
          if (!canDragKir()) return;
          const r = kirPad.getBoundingClientRect();
          const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
          const ny = -((e.clientY - r.top) / r.height) * 2 + 1;
          const h = {};
          if (nx > 0.16) h.right = true; else if (nx < -0.16) h.left = true;
          if (ny > 0.16) h.up = true; else if (ny < -0.16) h.down = true;
          flight.hold = Object.keys(h).length ? h : null;
          sendInput();
        };
        kirPad.addEventListener('pointerdown', e => {
          if (!canDragKir()) return;
          e.preventDefault();
          kirDragging = true;
          try { kirPad.setPointerCapture(e.pointerId); } catch {}
          steerFromKir(e);
        });
        kirPad.addEventListener('pointermove', e => { if (kirDragging) steerFromKir(e); });
        for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
          kirPad.addEventListener(ev, () => { if (kirDragging) { kirDragging = false; flight.hold = null; sendInput(); } });
        }
      }
      $$('[data-act]', box).forEach(btn => btn.addEventListener('click', () => {
        const idx = btn.dataset.idx !== undefined ? Number(btn.dataset.idx) : undefined;
        handleCockpitAction(btn.dataset.act, idx);
      }));
      // In a room, the crew member who flies this step has the controls; the others watch (except Lucas resetting a tripped breaker).
      const seats = stepCrew();
      if (net.mode !== 'solo') {
        $$('[data-act]', box).forEach(b => { if (!canAct(crewFor(b.dataset.act))) b.disabled = true; });
      }
      if (net.mode !== 'solo' && !canAct(seats)) {
        $$('[data-hold]', box).forEach(b => { b.disabled = true; });
        if (!canAct(ACTION_CREW.breaker) || !flight.breakers.some(Boolean)) {
          box.insertAdjacentHTML('beforeend', `<p class="mp-watch">${t('cockpit.cards.watchCrew', { names: crewNames(seats), verb: seats.length > 1 ? t('cockpit.cards.flyPlural') : t('cockpit.cards.flySingular') })}</p>`);
        }
      }
      updateCockpitHUD();
      syncFlight(true);
    }

    // -------------------------------------------------------------------------
    // PHASE 7: MARS SURFACE EXPLORATION
    // -------------------------------------------------------------------------
    function startSurface(opts = {}) {
      flight.design ||= captureDesign();
      surf.active = true;
      surf.departing = false;
      surf.rushWarned = false;
      surf.timerSec = (Number.isFinite(opts?.timerSec) && opts.timerSec > 0) ? opts.timerSec : difficulty[state.difficulty].surfaceS + (flight.design?.surfaceBonusS || 0);
      // Solo: starts on Helena (commander) and the player can switch freely among all 4 crew members (1–4). In a room, each player starts on their chosen seat.
      surf.activeCrew = net.mode !== 'solo' ? (net.seat || crew[0].id) : crew[0].id;
      surf.completed = new Set();
      surf.stranded = [];
      surf.strandedIds = [];
      // The surface experiments of this run (a jump straight to the surface still gets a draw of its own).
      if (RUN() && !state.run) {
        state.run = RUN().create({ difficulty: state.difficulty, ...runConsequences(flight.design) });
        if (net.isHost) {
          net.startMission?.({
            site: state.site,
            difficulty: state.difficulty,
            design: { ...flight.design, maxStars: state.run.consequences?.maxStars ?? 3 },
            experiments: state.run.experiments,
            runSeed: state.run.seed,
          });
        }
      }
      surf.run = state.run;
      // Landing radiation exposure (game-balance): without a radiation shelter aboard, 1 crew member (2 on Hard)
      // picked deterministically from the run seed lands with radiation nausea until Maya treats them.
      if (RUN() && state.run) {
        const buffs = RUN().ensureBuffs(state.run);
        if (!flight.design?.hasShelter && buffs.irradiated.length === 0) {
          const rng = window.ASTRO_EXPERIMENTS?.random?.rngFor(state.run.seed, 'landing-rad') || Math.random;
          const pool = crew.map(c => c.id);
          const count = state.difficulty === 'hard' ? 2 : 1;
          for (let i = 0; i < count && pool.length; i++) {
            const pickIdx = Math.floor(rng() * pool.length);
            buffs.irradiated.push(pool.splice(pickIdx, 1)[0]);
          }
          state.run.consequences.irradiated = buffs.irradiated[0] || null;
        }
      }
      surf.tasks = RUN() && state.run ? RUN().tasks(state.run, 'surface') : SURFACE_TASKS;
      for (const task of surf.tasks) if (state.run?.results[task.id]) surf.completed.add(task.id);
      surf.bots = RUN() && state.run ? RUN().bots(state.run, onSurfaceBotDone) : null;
      // The experiment spots come from this seed, so every screen places them alike (web/views.js, placeBlocks).
      surf.seed = Math.floor(Math.random() * 2 ** 31);
      surf.control = Object.fromEntries(crew.map(c => [c.id, net.peerOf(c.id)?.id ?? null])); // crew → peer id (null: AI)
      surf.loaded = new Set(); surf.startedAt = performance.now();
      showScreen('surface');
      radAudio.startSurfaceBed();
      // After the controls hint the surface shows on landing (web/views.js), so it is not replaced by it.
      const dosedList = RUN()?.ensureBuffs?.(state.run)?.irradiated || [];
      if (dosedList.length) {
        const names = dosedList.map(id => crewNameOf(id)).join(', ');
        setTimeout(() => { if (surf.active) toast(t('surface.irradiatedToast', { name: names })); }, IRRADIATED_TOAST_DELAY_MS);
      }
      window.dispatchEvent(new CustomEvent('astro:land', { detail: { site: state.site, crew: surf.activeCrew, seed: surf.seed } }));
      updateSurfaceTimer();
      syncSurface(true);
      cancelAnimationFrame(surf.raf);
      surf.lastTick = performance.now();
      surf.raf = requestAnimationFrame(surfaceTick);
    }

    // by: the peer that sent it (the host checks that it controls the experiment's owner); none: this screen.
    // stars: 0–3 from the minigame (web/minigames/core.js).
    function completeSurfaceTask(id, by, stars = 0) {
      const task = surf.tasks.find(item => item.id === id);
      stars = Math.max(0, Math.min(4, Number(stars) | 0));
      if (net.isGuest) { // the host confirms; the block shows done right away
        if (surf.active && task && task.crew === surf.activeCrew && !surf.completed.has(id)) {
          net.act('task', id, stars); surf.completed.add(id);
          if (state.run) RUN()?.record(state.run, id, { stars, by: net.you?.id });
        }
        return;
      }
      const owner = by ? surf.control?.[task?.crew] === by : task?.crew === surf.activeCrew;
      if (!surf.active || !task || !owner || surf.completed.has(id)) return;
      surf.completed.add(id);
      surf.bots?.take(id);
      if (state.run) RUN()?.record(state.run, id, { stars, by: by ?? net.you?.id ?? 'solo' });
      syncSurface(true);
      radAudio.tone(860, 0.14, 'triangle', 0.06);
      crewToast(surf.completed.size === surf.tasks.length ? t('surface.allDoneToast') : t('surface.taskDoneToast', { id, title: task.title, done: surf.completed.size, total: surf.tasks.length }));
      window.dispatchEvent(new CustomEvent('astro:surface', { detail: surf }));
    }

    // Cooperative surface proximity skills (Maya heal/self-heal, Helena +35% EVA speed ×2, Oscar -1 diff + 4★ ×1, Lucas +1 bonus minigame ×1).
    function useCrewSkill(kind, target, by) {
      if (!surf.active || !state.run || !RUN()) return false;
      if (net.isGuest) { net.act('crew_skill', kind, target); return true; }
      const actor = by ? Object.keys(surf.control || {}).find(id => surf.control[id] === by) : surf.activeCrew;
      if (!actor || !crew.some(c => c.id === target)) return false;
      const buffs = RUN().ensureBuffs(state.run);
      if (kind === 'heal' && actor === 'maya' && buffs.irradiated.includes(target)) {
        buffs.irradiated = buffs.irradiated.filter(id => id !== target);
        if (state.run.consequences?.irradiated === target) state.run.consequences.irradiated = buffs.irradiated[0] || null;
        radAudio.tone(740, 0.14, 'triangle', 0.06);
        crewToast(t('surface.skillHealToast', { name: crewNameOf(target) }));
      } else if (kind === 'self_heal' && actor === 'maya' && buffs.irradiated.includes('maya')) {
        buffs.irradiated = buffs.irradiated.filter(id => id !== 'maya');
        if (state.run.consequences?.irradiated === 'maya') state.run.consequences.irradiated = buffs.irradiated[0] || null;
        radAudio.tone(740, 0.14, 'triangle', 0.06);
        crewToast(t('surface.skillSelfHealToast'));
      } else if (kind === 'helena_boost' && actor === 'helena' && target !== 'helena' && buffs.helena.length < 2 && !buffs.helena.includes(target)) {
        buffs.helena.push(target);
        radAudio.tone(660, 0.12, 'triangle', 0.05);
        crewToast(t('surface.skillHelenaToast', { name: crewNameOf(target), left: 2 - buffs.helena.length }));
      } else if (kind === 'oscar_amp' && actor === 'oscar' && target !== 'oscar' && !buffs.oscar) {
        buffs.oscar = target;
        radAudio.tone(820, 0.14, 'triangle', 0.05);
        crewToast(t('surface.skillOscarToast', { name: crewNameOf(target) }));
      } else if (kind === 'lucas_mod' && actor === 'lucas' && target !== 'lucas' && !buffs.lucas) {
        const bonusId = RUN().addBonusExperiment(state.run, target);
        if (!bonusId) return false;
        surf.tasks = RUN().tasks(state.run, 'surface');
        radAudio.tone(580, 0.14, 'triangle', 0.05);
        crewToast(t('surface.skillLucasToast', { name: crewNameOf(target), id: bonusId }));
      } else {
        return false;
      }
      syncSurface(true);
      window.dispatchEvent(new CustomEvent('astro:surface-buffs'));
      return true;
    }

    // A bot finished an AI crew member's surface experiment (1–2 stars, plan §4.12).
    function onSurfaceBotDone(id, res) {
      const task = surf.tasks.find(item => item.id === id);
      if (!surf.active || !task || surf.completed.has(id)) return;
      if (net.isHost) net.finishExperiment?.({ expId: id, stars: res.stars, bot: true });
      surf.completed.add(id);
      syncSurface(true);
      crewToast(t('experiments.common.botDone', { name: crewNameOf(task.crew), title: task.title, stars: RUN().stars(res.stars) }));
      window.dispatchEvent(new CustomEvent('astro:surface', { detail: surf }));
    }
    // Bots work for the crew members nobody controls: solo, everyone but the astronaut on screen; in a room, the
    // seats without a player. Taking an astronaut over stops its bot; leaving it starts the bot again. Solo pauses
    // them while you play a minigame, like the return window.
    function updateSurfaceBots(dt) {
      if (!surf.bots || net.isGuest) return;
      for (const task of surf.tasks) {
        if (surf.completed.has(task.id)) continue;
        const human = net.mode === 'solo' ? task.crew === surf.activeCrew : !!surf.control?.[task.crew];
        if (human) surf.bots.take(task.id); else if (!surf.bots.has(task.id)) surf.bots.start(task.id);
      }
      surf.bots.pause(!surfaceClockRuns() || (net.mode === 'solo' && !!$('#minigame-dialog')?.open));
      surf.bots.tick(dt);
    }

    function boardShipAndFinish(forcedTimeout = false) {
      if (surf.departing) return;
      surf.active = false;
      surf.departing = true;
      if ($('#minigame-dialog').open) $('#minigame-dialog').close();
      cancelAnimationFrame(surf.raf);
      radAudio.stopAll();
      radAudio.tone(240, 0.45, 'sawtooth', 0.07);
      // game-balance: on timeout, any crew member outside the lander boarding perimeter (6.5 m) is left behind on Mars.
      const reach = window.ASTRO_SURFACE?.boardSafeReach ?? 6.5;
      const left = forcedTimeout ? crew.filter(p => (window.ASTRO_SURFACE?.distanceToLander(p.id) ?? 0) > reach) : [];
      surf.strandedIds = left.map(p => p.id);
      surf.stranded = left.map(p => p.name);
      net.emit({ k: 'depart', forced: !!forcedTimeout, strandedIds: surf.strandedIds });
      const finish = () => { surf.departing = false; showResults(forcedTimeout); };
      if (window.ASTRO_SURFACE?.playDeparture) window.ASTRO_SURFACE.playDeparture(surf.strandedIds).then(finish);
      else finish();
    }

    // The launch window only counts down while the crew is walking (not paused, loading or in a minigame).
    function surfaceTick(now) {
      if (!surf.active || state.screen !== 'surface') return;
      const dt = Math.min(0.1, (now - surf.lastTick) / 1000);
      surf.lastTick = now;
      if (surfaceClockRuns()) surf.timerSec = Math.max(0, surf.timerSec - dt);
      if (!hostOffline()) updateSurfaceBots(dt);
      if (surf.timerSec <= 10 && surf.timerSec > 0 && !surf.rushWarned) {
        surf.rushWarned = true;
        radAudio.tone(680, 0.22, 'sawtooth', 0.06);
        crewToast(t('surface.returnRushToast'));
      }
      syncSurface();
      if (surf.timerSec <= 0) {
        crewToast(t('surface.windowReached'));
        boardShipAndFinish(true);
        return;
      }
      updateSurfaceTimer();
      surf.raf = requestAnimationFrame(surfaceTick);
    }

    function updateSurfaceTimer() {
      const timerEl = $('#surface-timer'), m = Math.floor(surf.timerSec / 60), sec = Math.floor(surf.timerSec % 60);
      timerEl.textContent = `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
      timerEl.classList.toggle('urgent', surf.timerSec <= 30);
    }

    document.addEventListener('keydown', e => {
      if (e.target?.closest?.('input, textarea, select, [contenteditable]')) return;
      if (state.screen === 'cockpit') {
        flight.keys.add(e.code);
        if (e.code.startsWith('Arrow')) e.preventDefault(); // steer, do not scroll the page
        if (!e.repeat && flight.step === 2 && flight.docked) {
          if (e.code === 'ArrowUp') handleCockpitAction('pump_fuel');
          if (e.code === 'ArrowRight') handleCockpitAction('complete_step');
        }
        if (e.code === 'Space' && e.repeat) { e.preventDefault(); return; }
        if (e.code === 'Space') { e.preventDefault(); if (flight.step !== 1) handleCockpitAction(flight.step === 0 ? 'throttle_up' : flight.step === 2 ? 'pump_fuel' : 'stabilize'); }
      }
    });
    document.addEventListener('keyup', e => flight.keys.delete(e.code));
    window.addEventListener('blur', () => { flight.keys.clear(); flight.hold = null; });

    // -------------------------------------------------------------------------
    // FINAL RESULTS, RANKING & ANIMATED PODIUM
    // -------------------------------------------------------------------------
    // The debrief screen serves both endings: the mission flown (showResults) or a rocket stuck on the pad (failLaunch).
    // failed: 'pad' (never left the pad), 'sea' (aborted, splashed down) or false (the mission flown).
    function setResultsMode(failed) {
      $('#results').classList.toggle('is-failed', !!failed);
      $('#results-retry').hidden = !failed;
      $('#results-eyebrow').textContent = failed === 'sea' ? t('results.eyebrowSea') : failed ? t('results.eyebrowPad') : t('results.eyebrowSuccess');
      $('#results-title').textContent = failed === 'sea' ? t('results.titleSea') : failed ? t('results.titlePad') : t('results.titleSuccess');
    }

    function showResults(forcedTimeout) {
      setResultsMode(false);
      const d = flight.design;
      if (!Array.isArray(surf.strandedIds) || (!surf.strandedIds.length && surf.stranded?.length)) {
        surf.strandedIds = crew.filter(c => surf.stranded?.includes(c.name) || surf.stranded?.includes(c.id)).map(c => c.id);
      }
      surf.stranded = surf.strandedIds.map(id => crew.find(c => c.id === id)?.name ?? id);
      const strandedSet = new Set(surf.strandedIds);
      const strandedCount = strandedSet.size;
      // Experiments (docs/experiments-implementation.md §4.6): the stars of each crew member's drawn experiments,
      // ASTRO_RUN.STAR_POINTS per star. Without a draw (older saves), the old fixed surface points.
      const run = RUN() && state.run ? state.run : null;
      const expPts = id => (run ? RUN().crewPoints(run, id) : null);
      const tasksDone = run ? run.experiments.filter(id => (run.results[id]?.stars || 0) > 0).length : surf.completed.size;
      const tasksTotal = run ? run.experiments.length : surf.tasks.length;
      // game-balance (decided 2026-11-23): easy ×0.75, normal ×1, hard ×1.5 on points; the grade comes before it.
      const mult = RUN()?.multiplier(state.difficulty) ?? 1;
      const scienceBonus = (d.hasDrill ? 6 : 0) + (d.hasSpec ? 6 : 0) + (d.hasDna ? 6 : 0) + (d.hasDish ? 5 : 0);
      const edlBonus = (d.hasLoftid && d.hasTrn) ? 14 : (d.hasLoftid || d.hasTrn) ? 9 : 4;
      const timeBonus = Math.round(surf.timerSec * 0.08);

      // Each astronaut computes their individual score first. If an astronaut is left behind on Mars,
      // their score is zeroed (0 pts) and every other seat + shared bonus takes a -25% penalty per stranded astronaut
      // (game-balance). If every human player is left behind, the mission fails rescue with 0 pts and grade F.
      const STRANDED_TEAM_PENALTY = 0.25;
      const rawScores = {
        helena: Math.round(210 + flight.stability * 1.1 + edlBonus * 4 + (expPts('helena') ?? (surf.completed.has('H-S1') ? 60 : 0))),
        lucas: Math.round(200 + (d.powerDeficit ? 10 : 45) + (expPts('lucas') ?? (surf.completed.has('L-S1') ? 130 : 25))),
        oscar: Math.round(195 + (d.hasDish ? 45 : 15) + (expPts('oscar') ?? (surf.completed.has('O-S1') ? 130 : 25))),
        maya: Math.round(200 + scienceBonus * 4 + (expPts('maya') ?? (surf.completed.has('M-S1') ? 145 : 25))),
      };
      const humanSeats = net.mode === 'solo' ? ['helena'] : net.peers.map(p => p.seat);
      const allHumansStranded = humanSeats.length > 0 && humanSeats.every(s => strandedSet.has(s));
      const strandedFactor = allHumansStranded ? 0 : Math.max(0, 1 - strandedCount * STRANDED_TEAM_PENALTY);
      const helenaPts = strandedSet.has('helena') ? 0 : Math.round(rawScores.helena * strandedFactor);
      const lucasPts = strandedSet.has('lucas') ? 0 : Math.round(rawScores.lucas * strandedFactor);
      const oscarPts = strandedSet.has('oscar') ? 0 : Math.round(rawScores.oscar * strandedFactor);
      const mayaPts = strandedSet.has('maya') ? 0 : Math.round(rawScores.maya * strandedFactor);
      const unpenalizedTotal = rawScores.helena + rawScores.lucas + rawScores.oscar + rawScores.maya + Math.round(flight.score * 2.5 + timeBonus);
      const crewSum = helenaPts + lucasPts + oscarPts + mayaPts;
      const sharedBonus = Math.round((flight.score * 2.5 + timeBonus) * strandedFactor);
      const penalizedTotal = allHumansStranded ? 0 : Math.max(0, crewSum + sharedBonus);
      const total = Math.round(penalizedTotal * (d.hasSsr ? PART_BONUS.ssrScoreMult : 1));
      const lostFromStranded = Math.max(0, unpenalizedTotal - penalizedTotal);
      const grade = allHumansStranded ? 'F' : (total >= 1150 && !strandedCount ? 'S+' : total >= 950 ? 'A' : total >= 740 ? 'B' : 'C');
      const scored = Math.round(total * mult);

      $('#results-rank-letter').textContent = grade;
      $('#results-score-text').textContent = t(run ? 'experiments.results.totalScore' : 'results.totalScore', { pts: number(scored), done: tasksDone, total: tasksTotal });
      $('#results-status-badge').textContent = strandedCount ? t('results.leftBehind', { names: surf.stranded.join(', ').toUpperCase() }) : t('results.allReturned');
      $('#results-headline').textContent = strandedCount ? t('results.headlinePartial') : grade === 'S+' ? t('results.headlineTriumph') : t('results.headlineComplete');
      $('#podium-site-tag').textContent = t('results.podiumTagSuccess', { site: SITES_INFO[state.site].name.toUpperCase(), grade });

      const positions = t('results.positions');
      const ranked = [
        { ...crew[0], pts: helenaPts, stranded: strandedSet.has('helena') },
        { ...crew[1], pts: lucasPts, stranded: strandedSet.has('lucas') },
        { ...crew[2], pts: oscarPts, stranded: strandedSet.has('oscar') },
        { ...crew[3], pts: mayaPts, stranded: strandedSet.has('maya') },
      ].sort((a, b) => (a.stranded !== b.stranded ? (a.stranded ? 1 : -1) : b.pts - a.pts)).map((c, idx) => ({
        ...c,
        pos: positions[idx],
        grade: c.stranded ? 'F' : c.pts >= 360 ? 'S+' : c.pts >= 310 ? 'A' : c.pts >= 240 ? 'B' : 'C',
      })).map(c => ({ ...c, pts: Math.round(c.pts * mult) })); // grade on the raw points, shown points multiplied

      $('#results-leaderboard').innerHTML = ranked.map(r => `
        <div class="leader-row">
          <span class="leader-pos">${r.pos}</span>
          <span><b>${r.name}</b> <small class="muted">· ${r.role}</small>${r.stranded ? `<span class="tag is-ghost-tag">${t('results.ghostTag')}</span>` : ''}</span>
          <strong>${t('results.ptsSuffix', { pts: r.pts })}</strong>
          <span class="leader-grade">${r.grade}</span>
        </div>`).join('');

      const cons = [
        d.dataCapped && t('results.breakdown.consNoDish', { max: starsText(RUN()?.maxStarsOf(run) ?? 2) }),
        run?.consequences?.dropped?.length && t('results.breakdown.consBudgetCut', { title: run.consequences.dropped.map(expTitle).join(', ') }),
        run?.consequences?.irradiated && t('results.breakdown.consIrradiated', { name: crewNameOf(run.consequences.irradiated) }),
        flight.brownouts > 0 && t('results.breakdown.consBrownouts', { count: flight.brownouts }),
        d.overweight && t('results.breakdown.consLowTwr', { extra: CONSEQUENCE.lowTwrRefuelExtra }),
      ].filter(Boolean);
      $('#results-breakdown').innerHTML = [
        [t('results.breakdown.consequences'), cons.length ? cons.join(' · ') : t('results.breakdown.noConsequences')],
        [t('results.breakdown.budgetTwr'), `${d.overBudget ? (d.budgetPenalty ? t('results.breakdown.exceeded') : t('results.breakdown.exceededWarn')) : t('results.breakdown.onBudget')} · ${d.lowTwr ? (d.overweight ? t('results.breakdown.lowTwrBuffet') : t('results.breakdown.lowTwrWarn')) : t('results.breakdown.twrNominal')}`],
        [t('results.breakdown.edlLanding'), t('results.breakdown.edlValue', { pct: flight.landingShare ?? 0, suite: hasEdlLabel(d) })],
        [t('results.breakdown.surfaceWindow'), forcedTimeout ? (strandedCount ? t('results.breakdown.timeoutStranded', { names: surf.stranded.join(', '), pts: lostFromStranded }) : t('results.breakdown.timeoutOk')) : t('results.breakdown.clearedMargin', { sec: Math.floor(surf.timerSec) })],
        ...(run ? [
          ...run.experiments.map(id => {
            const r = run.results[id], who = crew.find(c => c.id === window.ASTRO_EXPERIMENTS?.byId(id)?.crew)?.name || '';
            return [`${id} · ${expTitle(id)} · ${who}`, r ? `${RUN().starsHtml(r.stars)}${r.bot ? ` · ${t('experiments.results.ai')}` : ''}` : t('experiments.results.notDone')];
          }),
          [t('experiments.results.multiplier', { mult: U.number(mult, { maximumFractionDigits: 2 }) }), t('experiments.results.points', { raw: number(total), mult: U.number(mult, { maximumFractionDigits: 2 }), total: number(scored) })],
        ] : []),
      ].map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join('');

      $('#podium-fallback').innerHTML = ranked.map((r, i) => `
        <div class="podium-col${r.stranded ? ' is-ghost' : ''}">
          ${astronaut(r, r.stranded)}
          <div class="podium-step${r.stranded ? ' is-ghost' : ''}" style="background:${r.color};padding-top:${(4 - i) * 10}px">${r.pos} · ${r.name.toUpperCase()} (${r.stranded ? t('results.podiumGhostSuffix') : r.grade})</div>
        </div>`).join('');

      // Guests run this same function on the host's numbers (it has no randomness).
      const missionId = flight.missionId || ('m-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8));
      net.emit({ k: 'results', missionId, forced: !!forcedTimeout, flight: flightSnapshot(), surf: { completed: [...surf.completed], stranded: surf.stranded, strandedIds: surf.strandedIds, timerSec: surf.timerSec } });
      showScreen('results');
      window.dispatchEvent(new CustomEvent('astro:results', { detail: { ranked, grade } }));

      const lbPlayers = net.mode === 'solo'
        ? [{ playerName: net.getPlayerName?.() || t('leaderboard.soloDefaultName'), seat: 'helena', score: helenaPts, grade: ranked.find(r => r.id === 'helena').grade, stranded: strandedSet.has('helena') }]
        : net.peers.map(p => {
            const member = ranked.find(r => r.id === p.seat);
            const pName = net.sanitizePlayerName?.(p.meta?.name) || '';
            return {
              playerName: pName.length >= 2 ? pName : (member?.name || capFirst(p.seat)),
              seat: p.seat,
              score: member?.pts ?? 0,
              grade: member?.grade ?? 'F',
              stranded: !!member?.stranded,
            };
          });
      const lbRecord = {
        id: missionId,
        roomCode: net.code || null,
        mode: net.mode === 'solo' ? 'solo' : 'multiplayer',
        site: state.site,
        difficulty: state.difficulty,
        grade,
        teamScore: scored,
        tasksDone,
        tasksTotal,
        ...(run ? { experiments: RUN().summary(run).map(e => (e.bot ? { id: e.id, stars: e.stars, bot: true } : { id: e.id, stars: e.stars })), runSeed: run.seed, scoreMultiplier: mult } : {}),
        strandedCount,
        players: lbPlayers,
        createdAt: Date.now(),
      };
      submitAndShowResultsLeaderboard(lbRecord, {
        flightStability: flight.stability,
        flightScore: flight.score,
        timerSec: surf.timerSec,
        strandedIds: surf.strandedIds,
      });
    }

    // Mission failed: on the pad (liftoffOf: no ignition, or thrust below weight) or after a Δv abort (abortOf: no orbit,
    // or Mars out of reach) that ended in a splashdown. Nothing is scored and the podium stays empty.
    function failLaunch(lift) {
      const sea = Boolean(lift.sea || lift.reason === 'no-orbit' || lift.reason === 'no-mars' || lift.pad === 'SPLASHDOWN');
      flight.design = captureDesign();
      flight.active = false;
      cancelAnimationFrame(flight.raf);
      surf.active = false;
      surf.completed = new Set();
      surf.stranded = [];
      const d = flight.design;
      setResultsMode(sea ? 'sea' : 'pad');
      radAudio.tone(150, 0.6, 'sawtooth', 0.05);
      $('#results-rank-letter').textContent = 'F';
      $('#results-score-text').textContent = t('results.totalScore', { pts: 0, done: 0, total: surf.tasks.length });
      $('#results-status-badge').textContent = sea ? t('results.failedSeaBadge') : t('results.failedPadBadge');
      $('#results-headline').textContent = lift.title;
      $('#podium-site-tag').textContent = sea ? t('results.podiumTagSea', { title: lift.title.toUpperCase() }) : t('results.podiumTagPad', { pad: lift.pad });
      $('#results-leaderboard').innerHTML = `<p class="muted">${t('results.noRanking', { cause: sea ? t('results.causeAborted') : t('results.causePad') })}</p>`;
      $('#results-breakdown').innerHTML = [
        ...(sea ? [
          [t('results.breakdown.abort'), lift.detail],
          [t('results.breakdown.dvOrbit'), `${U.velocityMs(d.dv)} / ${U.velocityMs(d.leo)}`],
          [t('results.breakdown.marsTransfer'), d.orbit ? `${U.velocityMs(d.marsDv)} / ${U.velocityMs(d.transfer)}${t('results.breakdown.refuelledSuffix')}` : '—'],
        ] : [
          [t('results.breakdown.liftoff'), lift.detail],
          [t('results.breakdown.twr'), d.ready ? t('results.breakdown.twrNeeds', { twr: U.decimal(d.twr, 2), bare: U.decimal(TWR_BARE(), 1) }) : t('results.breakdown.noThrust')],
        ]),
        [t('results.breakdown.budget'), d.overBudget ? t('results.breakdown.exceeded') : t('results.breakdown.onBudget')],
        [t('results.breakdown.mars'), t('results.breakdown.marsNotReached', { total: surf.tasks.length })],
      ].map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join('');
      $('#podium-fallback').innerHTML = t('results.positions').map((pos, i) => `
        <div class="podium-col"><div class="podium-step is-empty" style="padding-top:${(4 - i) * 10}px">${pos} · —</div></div>`).join('');
      showScreen('results');
      window.dispatchEvent(new CustomEvent('astro:results', { detail: { ranked: [], grade: 'F', failed: true } }));
    }

    function hasEdlLabel(d) {
      if (d.hasLoftid && d.hasTrn) return t('results.edlFull');
      if (d.hasLoftid || d.hasTrn) return t('results.edlCabin');
      return t('results.edlMinimal');
    }

    const clearMission = () => { net.setState('flight', null); net.setState('surface', null); };
    $('#results-retry').addEventListener('click', () => { clearMission(); showScreen('planner'); });
    $('#results-replay').addEventListener('click', () => {
      clearMission();
      state.rocket = defaultRocket();
      state.sel = { kind: 'booster' };
      state.tab = 'sets';
      visitedAssembly.clear();
      visitedAssembly.add('booster');
      lockedHintShown = false;
      setLobbyStep('crew');
      showScreen('lobby');
    });

    // ---- Multiplayer: flight, surface and results (docs/multiplayer.md, items 5–7) ---------------------------
    // The host runs the flight and the surface as in solo and sends snapshots; guests draw them and send their
    // actions and their steering. Who flies each step (acts and steers); a few switches belong to one specialist.
    const STEP_CREW = [['helena'], ['helena'], ['oscar', 'maya'], ['helena']];
    const ACTION_CREW = { breaker: ['lucas'], stage_sep: ['lucas'], shield_storm: ['maya'] };
    const stepCrew = () => isOrbitalPortDock() ? ['helena'] : STEP_CREW[flight.step] || [];
    const crewFor = actionId => ACTION_CREW[actionId] || stepCrew();
    const canAct = seats => seats.some(seat => net.owns(seat)); // mine, or AI crew while I host (solo: everyone)
    const crewNames = seats => seats.map(id => crew.find(c => c.id === id)?.name ?? id).join(` ${t('common.and')} `);
    function crewToast(text) { toast(text); net.emit({ k: 'toast', text }); }

    // Steering: the keys and pad of whoever may fly the current step, here and on the guests' screens.
    const PILOT_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyQ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    const HOLDS = ['up', 'down', 'left', 'right', 'forward', 'back'];
    const remoteInput = new Map(); // seat → { keys: Set, hold }
    function setPilotHold(nextHold) {
      if (nextHold && typeof nextHold === 'object') {
        const clean = Object.fromEntries(HOLDS.filter(h => nextHold[h]).map(h => [h, true]));
        flight.hold = Object.keys(clean).length ? clean : null;
      } else {
        flight.hold = null;
      }
      sendInput();
    }
    function inputOf() {
      const seats = stepCrew(), mine = canAct(seats);
      const keys = new Set(mine ? flight.keys : []);
      let hold = mine ? flight.hold : null;
      for (const [seat, input] of remoteInput) if (seats.includes(seat)) { input.keys.forEach(k => keys.add(k)); hold ||= input.hold; }
      return { keys, hold };
    }
    let sentInput = '';
    function sendInput() {
      if (!net.isGuest || state.screen !== 'cockpit') return;
      const keys = PILOT_KEYS.filter(k => flight.keys.has(k)), text = JSON.stringify([keys, flight.hold]);
      if (text === sentInput) return;
      sentInput = text;
      net.act('input', keys, flight.hold);
    }
    document.addEventListener('keydown', sendInput);
    document.addEventListener('keyup', sendInput);
    window.addEventListener('blur', sendInput);

    // Flight snapshot (host → guests, ~10 Hz and on every change of step or controls). The keep-in-range games
    // travel as plain numbers and get their share()/stars() back on the guest.
    const FLIGHT_FIELDS = ['active', 'step', 'progress', 'altKm', 'velMs', 'hull', 'propellant', 'throttle', 'pitchX', 'pitchY', 'stability', 'breakers',
      'vehicle', 'stageSeparated', 'separationAdvancing', 'refuelDone', 'stormShielded', 'edlChuteDeployed', 'edlCalm', 'score', 'phaseElapsed', 'phaseTimedOut', 'docked',
      'liftoffStars', 'landingShare', 'liftoffSeconds', 'input', 'portDock', 'orbit', 'descentHold', 'brownouts', 'emergencyStep', 'orbitalEmergency', 'cutscene', 'stationDone'];
    const FLIGHT_SYNC_MS = 100; // game-balance: snapshot interval
    const kirOut = g => g && { t: g.t, value: g.value, rate: g.rate, inBand: g.inBand, duration: g.duration, band: g.band, limit: g.limit, error: g.error, done: g.done, axes: g.axes };
    const kirIn = o => o && { ...o, share() { return this.t ? this.inBand / this.t : 1; }, stars() { const k = this.share(); return k >= 0.85 ? 3 : k >= 0.65 ? 2 : k >= 0.4 ? 1 : 0; }, tick() { return this; } };
    function flightSnapshot() {
      const o = Object.fromEntries(FLIGHT_FIELDS.map(k => [k, flight[k] ?? null]));
      Object.assign(o, { liftoff: kirOut(flight.liftoff), docking: kirOut(flight.docking), marsBurn: kirOut(flight.marsBurn),
        completedPhases: [...flight.completedPhases], run: state.run, sparksIn: Math.max(0, (flight.sparksUntil || 0) - performance.now()), log: flightLog });
      return o;
    }
    let flightSentAt = 0;
    function syncFlight(force) {
      if (!net.isHost || !flight.active) return;
      const now = performance.now();
      if (!force && now - flightSentAt < FLIGHT_SYNC_MS) return;
      flightSentAt = now;
      net.setState('flight', flightSnapshot());
    }
    let guestFlight = false, shownLog = '';
    const flightUiKey = () => JSON.stringify([flight.orbit?.active, flight.descentHold, Object.keys(state.run?.results || {}).length, flight.step, flight.cutscene?.kind, flight.emergencyStep, flight.orbitalEmergency?.stage, !!flight.liftoff, flight.docked, flight.refuelDone, flight.stageSeparated, flight.edlChuteDeployed, flight.portDock?.status, flight.breakers, Math.round(flight.throttle * 100)]);
    function applyFlight(o) {
      if (!net.isGuest || !o) return;
      const first = !guestFlight;
      if (first) { // the host is in the cockpit: show it here, drawn from its snapshots
        guestFlight = true; guestSurface = false;
        flight.design = captureDesign(); // the same rocket and difficulty as the host's (state 'setup')
        flight.keys.clear(); flight.hold = null; sentInput = ''; shownLog = '';
        showScreen('cockpit');
      }
      const before = first ? '' : flightUiKey();
      const previousCutscene = flight.cutscene?.kind;
      for (const k of FLIGHT_FIELDS) flight[k] = o[k];
      if (flight.cutscene?.kind !== previousCutscene) {
        if (flight.cutscene) showFlightCutscene(flight.cutscene);
        else hideFlightCutscene();
      } else if (flight.cutscene?.kind === 'refuel') {
        const c = flight.cutscene, eased = 1 - (1 - refuelProgress(c)) ** 2;
        const pct = Math.round(c.fromPct + (c.toPct - c.fromPct) * eased);
        const pctEl = $('#cutscene-prop-pct'), fillEl = $('#cutscene-prop-fill');
        if (pctEl) pctEl.textContent = `${pct}%`;
        if (fillEl) fillEl.style.width = `${pct}%`;
      }
      flight.liftoff = kirIn(o.liftoff); flight.docking = kirIn(o.docking); flight.marsBurn = kirIn(o.marsBurn);
      flight.completedPhases = new Set(o.completedPhases || []);
      if (o.run) state.run = o.run; // the host's experiment draw and results
      const playing = RUN()?.playing, playingOrbit = playing && window.ASTRO_EXPERIMENTS?.byId(playing)?.place === 'orbit';
      if (playingOrbit && !flight.orbit?.active && $('#minigame-dialog')?.open) $('#minigame-dialog').close();
      flight.sparksUntil = o.sparksIn ? performance.now() + o.sparksIn : 0;
      const log = (o.log || []).join('\n');
      if (log !== shownLog) { shownLog = log; renderFlightLog(o.log || []); }
      window.dispatchEvent(new CustomEvent('astro:cockpit', { detail: flight }));
      if (flightUiKey() !== before) renderFlightUI(); else updateCockpitHUD();
    }

    // Surface state (host → guests, 2 Hz and on every change): the seed of the experiment spots, the timer, what is
    // done and who controls each astronaut. The astronauts themselves travel as poses (web/views.js).
    const SURFACE_SYNC_MS = 500, LOAD_WAIT_MS = 20000; // game-balance
    let surfaceSentAt = 0;
    const surfaceSnapshot = () => ({ site: state.site, seed: surf.seed, timerSec: surf.timerSec, completed: [...surf.completed], control: surf.control, active: surf.active, run: state.run || null, results: state.run?.results || null });
    function syncSurface(force) {
      if (!net.isHost || !surf.active) return;
      const now = performance.now();
      if (!force && now - surfaceSentAt < SURFACE_SYNC_MS) return;
      surfaceSentAt = now;
      net.setState('surface', surfaceSnapshot());
    }
    // The return window counts down while the crew can play: solo pauses it in minigames; in a room it never
    // pauses for one player's minigame, only until everyone has loaded the terrain (or LOAD_WAIT_MS).
    function surfaceClockRuns() {
      if (hostOffline()) return false;
      const view = window.ASTRO_SURFACE;
      if (net.mode === 'solo') return view?.running?.() ?? true;
      if (!(view?.loaded?.() ?? true)) return false;
      const waiting = net.peers.filter(p => p.online && !p.host && !surf.loaded.has(p.id));
      return !waiting.length || performance.now() - surf.startedAt > LOAD_WAIT_MS;
    }
    let guestSurface = false, shownControl = '', shownBuffs = '';
    function applySurface(o) {
      if (!net.isGuest || !o?.seed || o.active === false) return;
      const landedFromCockpit = state.screen === 'cockpit' && flight.step === 3;
      flight.active = false;
      hideFlightCutscene();
      surf.timerSec = o.timerSec; surf.completed = new Set(o.completed); surf.control = o.control; surf.active = o.active;
      const runChanged = Boolean(o.run && surf.run?.seed !== o.run.seed);
      if (o.run) { state.run = o.run; surf.run = state.run; }
      else if (o.results && state.run) state.run.results = o.results;
      if (!guestSurface || surf.seed !== o.seed || state.screen !== 'surface' || runChanged) {
        if ($('#minigame-dialog')?.open) $('#minigame-dialog').close();
        guestSurface = true; shownControl = ''; shownBuffs = '';
        flight.design ||= captureDesign();
        surf.stranded = []; surf.seed = o.seed;
        surf.run = state.run; // the host's draw (flight snapshot / surface snapshot): the same surface experiments here
        if (RUN() && state.run) surf.tasks = RUN().tasks(state.run, 'surface');
        surf.activeCrew = myCrew() || net.seat;
        if (SITES_INFO[o.site]) state.site = o.site;
        showScreen('surface');
        radAudio.startSurfaceBed();
        if (landedFromCockpit) radAudio.playTouchdown();
        window.dispatchEvent(new CustomEvent('astro:land', { detail: { site: state.site, crew: surf.activeCrew, seed: o.seed } }));
      }
      const buffSig = JSON.stringify({ b: state.run?.crewBuffs || null, n: state.run?.experiments?.length || 0 });
      if (buffSig !== shownBuffs) {
        shownBuffs = buffSig;
        if (RUN() && state.run) surf.tasks = RUN().tasks(state.run, 'surface');
        window.dispatchEvent(new CustomEvent('astro:surface-buffs'));
      }
      updateSurfaceTimer();
      const control = JSON.stringify(o.control);
      if (control !== shownControl) { shownControl = control; window.dispatchEvent(new CustomEvent('astro:control')); }
    }
    // The astronaut I move: the one the control map gives me (solo: the one on screen).
    const myCrew = () => net.mode === 'solo' ? surf.activeCrew : Object.keys(surf.control || {}).find(id => surf.control[id] === net.you?.id) || null;
    // Keys 1–4 in a room: take an AI astronaut (the host decides, so two players never move the same one).
    function requestCrew(id) {
      if (net.isGuest) { net.act('control', id); return; }
      const error = grantCrew(id, net.you.id);
      if (error) toast(error); else window.dispatchEvent(new CustomEvent('astro:control'));
    }
    function grantCrew(id, peerId) {
      if (!surf.active || !surf.control || !(id in surf.control)) return t('surface.notNow');
      const holder = surf.control[id];
      if (holder && holder !== peerId) return t('surface.controlledByOther', { names: crewNames([id]) });
      for (const k of Object.keys(surf.control)) if (surf.control[k] === peerId) surf.control[k] = null;
      surf.control[id] = peerId;
      syncSurface(true);
      return null;
    }
    // Boarding in a room: only with every online player at the lander. The timer still leaves behind whoever is
    // far when it runs out (boardShipAndFinish).
    const BOARD_SLACK_M = 1.5; // game-balance: the host sees remote astronauts a little late
    function playersAway() {
      if (net.mode === 'solo') return [];
      const online = new Set(net.peers.filter(p => p.online).map(p => p.id)), reach = (window.ASTRO_SURFACE?.boardReach ?? 5) + BOARD_SLACK_M;
      return crew.filter(c => online.has(surf.control?.[c.id]) && (window.ASTRO_SURFACE?.distanceToLander(c.id) ?? 0) > reach).map(c => c.name);
    }
    function board(by) {
      if (net.isGuest) { net.act('board'); return; }
      if (!surf.active) return;
      const away = playersAway();
      if (away.length) { const text = t('surface.waitingCrew', { names: away.join(', ') }); if (by) net.send({ k: 'toast', text }, by); else toast(text); return; }
      boardShipAndFinish(false);
    }

    // Host: what the guests ask for. The server stamped the sender (from.id, from.seat).
    function applyCrewAssist(seat, kind, detail = '') {
      if (!flight.active || state.screen !== 'cockpit') return;
      flight.stability = Math.min(100, (flight.stability || 80) + 3);
      const g = flight.step === 0 ? flight.liftoff : flight.step === 2 && !flight.docked ? flight.docking : flight.step === 3 ? flight.marsBurn : null;
      if (g && !g.done && Array.isArray(g.rate)) g.rate = g.rate.map(v => v * 0.72);
      if (kind === 'breaker') {
        const idx = flight.breakers.findIndex(Boolean);
        if (idx >= 0) flight.breakers[idx] = false;
        logFlight(t('cockpit.logs.assistLucas', { bus: detail || 'BUS' }));
      } else if (kind === 'antenna') {
        logFlight(t('cockpit.logs.assistOscar'));
      } else if (kind === 'shield') {
        logFlight(t('cockpit.logs.assistMaya'));
      }
      radAudio.tone(720, 0.06, 'triangle', 0.04);
      updateCockpitHUD();
      syncFlight(true);
    }

    function onAct(data, from) {
      if (!net.isHost || !data || !Array.isArray(data.args)) return;
      const args = data.args, reply = text => net.send({ k: 'toast', text }, from.id);
      if (data.name === 'cockpit') {
        const [actionId, arg] = args;
        if (state.screen !== 'cockpit' || typeof actionId !== 'string' || !crewFor(actionId).includes(from.seat)) return;
        applyCockpitAction(actionId, arg);
      } else if (data.name === 'crew_assist') {
        if (state.screen !== 'cockpit' || !['lucas', 'oscar', 'maya'].includes(from.seat)) return;
        applyCrewAssist(from.seat, String(args[0] || ''), String(args[1] || ''));
      } else if (data.name === 'crew_station_done') {
        if (state.screen !== 'cockpit' || !['lucas', 'oscar', 'maya'].includes(from.seat)) return;
        flight.stationDone = { ...(flight.stationDone || {}), [from.seat]: { stars: Math.max(0, Math.min(3, Number(args[0]) | 0)) } };
        syncFlight(true);
      } else if (data.name === 'input') {
        const [keys, hold] = args;
        remoteInput.set(from.seat, { keys: new Set((Array.isArray(keys) ? keys : []).filter(k => PILOT_KEYS.includes(k))),
          hold: hold && typeof hold === 'object' ? Object.fromEntries(HOLDS.filter(h => hold[h]).map(h => [h, true])) : null });
      } else if (data.name === 'task') completeSurfaceTask(String(args[0]), from.id, args[1]);
      else if (data.name === 'crew_skill') useCrewSkill(String(args[0]), String(args[1]), from.id);
      else if (data.name === 'exp') { // an orbit experiment finished by its seat owner
        const id = String(args[0]), e = window.ASTRO_EXPERIMENTS?.byId(id);
        if (e && e.place === 'orbit' && e.crew === from.seat && flight.orbit?.active && state.run?.experiments.includes(id)) recordOrbit(id, Math.max(0, Math.min(3, Number(args[1]) | 0)), from.id);
      }
      else if (data.name === 'control') { const error = grantCrew(String(args[0]), from.id); if (error) reply(error); else window.dispatchEvent(new CustomEvent('astro:control')); }
      else if (data.name === 'board') board(from.id);
      else if (data.name === 'loaded' && surf.active) surf.loaded.add(from.id);
    }
    // Host: a player who left for good gives their astronaut back to the AI. If this client was promoted from guest to host, take over the active simulation loop.
    function onPeers() {
      if (!net.isHost) return;
      if (guestFlight) {
        guestFlight = false;
        flight.active = true;
        flight.design ||= captureDesign();
        flight.ascent ||= ascentPlan(flight.design);
        cancelAnimationFrame(flight.raf);
        flight.lastTime = performance.now();
        flight.raf = requestAnimationFrame(flightTick);
        renderFlightUI();
      }
      if (guestSurface) {
        guestSurface = false;
        surf.active = true;
        surf.loaded ||= new Set();
        surf.startedAt ||= performance.now();
        if (!surf.bots && RUN() && state.run) surf.bots = RUN().bots(state.run, onSurfaceBotDone);
        cancelAnimationFrame(surf.raf);
        surf.lastTick = performance.now();
        surf.raf = requestAnimationFrame(surfaceTick);
      }
      if (!surf.active || !surf.control) return;
      const here = new Set(net.peers.map(p => p.id));
      let changed = false;
      for (const k of Object.keys(surf.control)) if (surf.control[k] && !here.has(surf.control[k])) { surf.control[k] = null; changed = true; }
      if (changed) { syncSurface(true); window.dispatchEvent(new CustomEvent('astro:control')); }
    }
    // Guest: the host's one-shot events.
    function onEvent(data) {
      if (!net.isGuest || !data) return;
      if (data.k === 'toast' && typeof data.text === 'string') toast(data.text);
      else if (data.k === 'launch') {
        const lift = data.lift || { ok: true, accel: 1 };
        const after = () => {
          if (!lift.ok && state.screen !== 'results') failLaunch(lift);
          else if (lift.ok && net.cached.flight) applyFlight(net.cached.flight);
        };
        if (window.ASTRO_LAUNCHPAD) Promise.resolve(window.ASTRO_LAUNCHPAD(lift)).then(after, after); else after();
      } else if (data.k === 'abort') {
        guestFlight = false; flight.active = false;
        const debrief = () => failLaunch(data.info || {});
        if (window.ASTRO_SPLASHDOWN) window.ASTRO_SPLASHDOWN(data.info || {}).then(debrief); else debrief();
      } else if (data.k === 'depart') {
        surf.active = false;
        if ($('#minigame-dialog').open) $('#minigame-dialog').close();
        radAudio.stopAll();
        radAudio.tone(240, 0.45, 'sawtooth', 0.07);
        window.ASTRO_SURFACE?.playDeparture?.(data.strandedIds || []);
      } else if (data.k === 'results') {
        guestFlight = false; guestSurface = false;
        flight.missionId = data.missionId || flight.missionId;
        for (const k of FLIGHT_FIELDS) if (data.flight && k in data.flight) flight[k] = data.flight[k];
        flight.active = false;
        surf.active = false;
        surf.completed = new Set(data.surf?.completed || []);
        if (data.flight?.run) state.run = data.flight.run;
        surf.stranded = data.surf?.stranded || [];
        surf.strandedIds = data.surf?.strandedIds || [];
        surf.timerSec = data.surf?.timerSec ?? 0;
        if ($('#minigame-dialog').open) $('#minigame-dialog').close();
        radAudio.stopAll();
        showResults(data.forced);
      }
    }
    // Guest: the host left the cockpit or the surface (another mission, or the room closed).
    function leaveMission() { lastCockpitGuideId = null; window.ASTRO_MINIGAME_GUIDE?.close('cockpit'); guestFlight = false; guestSurface = false; flight.active = false; surf.active = false; radAudio.stopAll(); }

    return { startFlight, failLaunch, handleCockpitAction, setPilotHold, startSurface, completeSurfaceTask, useCrewSkill, board: () => board(null), flight, surf,
      applyFlight, applySurface, onAct, onEvent, onPeers, leaveMission, requestCrew, myCrew,
      // Who is acting in the cockpit now (the solo camera and the lower-seat displays follow them): the crew member
      // playing an orbit experiment, Lucas while a breaker is tripped, else the step's crew (step 2: Oscar flies the
      // approach, Maya runs the propellant transfer once docked).
      cockpitCrew: () => {
        if (flight.previewStation) return flight.previewStation;
        const playing = RUN()?.playing, exp = playing ? window.ASTRO_EXPERIMENTS?.byId(playing) : null;
        if (flight.orbit?.active) return exp?.crew || null;
        if (flight.breakers?.some(Boolean)) return ACTION_CREW.breaker[0];
        const seats = stepCrew();
        return seats[seats.length > 1 && flight.docked ? 1 : 0] || null;
      },
      jumpCockpit: step => { startFlight({ preview: true }); flight.cutscene = null; hideFlightCutscene(); if (step === 3) enterDescent(); else if (step > 0) setFlightStep(step); else { flight.step = 0; renderFlightUI(); } },
      previewOrbital: mode => { if (net.mode === 'solo') startFlight({ preview: true, orbitalPreview: mode }); },
      previewCrewStation: (seat, seed) => {
        if (!['lucas', 'oscar', 'maya'].includes(seat)) return;
        startFlight({ preview: true });
        if (Number.isFinite(seed)) flight.stationSeed = seed;
        flight.cutscene = null;
        hideFlightCutscene();
        flight.step = 0;
        flight.emergencyStep = 0;
        flight.previewStation = seat;
        flight.active = true;
        renderFlightUI();
      },
      // Dev Mode: straight to the Mars orbit experiments (after the refuelling step), with a fresh draw.
      jumpMarsOrbit: seed => { startFlight({ preview: true }); flight.cutscene = null; hideFlightCutscene(); if (Number.isFinite(seed) && RUN()) state.run = RUN().create({ seed, difficulty: state.difficulty, ...runConsequences(flight.design) }); setFlightStep(2); flight.docked = true; flight.refuelDone = refuelTarget(); startMarsOrbit(); },
      jumpResults: () => { flight.active = false; cancelAnimationFrame(flight.raf); if (!flight.design) flight.design = captureDesign(); surf.tasks = surf.tasks?.length ? surf.tasks : SURFACE_TASKS(); showResults(false); },
      refreshUI: () => { if (flight.active) renderFlightUI(); },
      get isMuted() { return radAudio.muted; },
      surfaceLoaded: () => { if (net.isGuest) net.act('loaded'); } };
  })();
  window.ASTRO_SIM = SIM;
  // Shared with the 3D modules below.
  function renderBadge(){const lv=LV(),s=lv.surfaceS,badge=$('#modifier-badge');badge.textContent=`${lv.label.toUpperCase()} · ${t('lobby.badge',{budget:money(budgetOf(state.difficulty)),time:formatSurfaceClock(s),rules:lv.rules})}`;badge.title=lv.about;}
  window.ASTRO_ART={RAMPS,PLANETS};
  window.ASTRO={state,crew,sites:SITES_INFO,selectSite,setDifficulty:id=>{if(difficulty[id])setDifficulty(id);},setLobbyStep,toast,show:showScreen,showScreen,land:opts=>SIM.startSurface(opts),surfaceDuration:()=>difficulty[state.difficulty]?.surfaceS??180,jumpCockpit:step=>SIM.jumpCockpit(step),jumpMarsOrbit:seed=>SIM.jumpMarsOrbit(seed),jumpResults:()=>SIM.jumpResults(),launchPad:()=>window.ASTRO_LAUNCHPAD?.({ok:true,accel:1.4}),data:()=>DATA,selectedKey:()=>moduleKey(state.sel),select:(key,tab)=>selectModule(key,tab),inspectModule,wizard:{open:(step=0)=>setWizardOpen(true,{step,gesture:true}),close:()=>setWizardOpen(false),goTo:step=>setWizardStep(step),isOpen:()=>wizardState.open},CREW_MODELS,COCKPIT_MODEL};
  // ---- Multiplayer: lobby, screens and the shared planner (docs/multiplayer.md, items 1–4; 5–7 live in SIM) ------
  // The host sends the mission setup (state 'setup') whenever it changes; guests copy it. Only what everyone must
  // agree on travels: the selection, the tab and the open details stay on each screen.
  const GUEST_SCREENS = ['orbit','lobby','planner']; // screens a guest opens on the host's word alone
  let lastSetup='';
  function syncSetup(){
    if(!net.isHost)return;
    const setup={world:state.world,site:state.site,difficulty:state.difficulty,rocket:state.rocket},text=JSON.stringify(setup);
    if(text===lastSetup)return;
    lastSetup=text;net.setState('setup',setup);
  }
  // Guests copy the host's setup. A host that reloaded the page gets its own setup back from the room (force).
  function applySetup(s,force){
    if(!s||!(net.isGuest||force))return;
    if(WORLD_IDS.includes(s.world)&&s.world!==state.world)selectWorld(s.world);
    if(SITES_INFO[s.site])state.site=s.site;
    if(difficulty[s.difficulty]&&s.difficulty!==state.difficulty)setDifficulty(s.difficulty);
    if(s.rocket?.booster&&Array.isArray(s.rocket.stages)&&Array.isArray(s.rocket.cabin))state.rocket=normalizeRocket(s.rocket);
    fitSelection();renderLobby();renderPlanner();lockGuest();
  }
  // A guest follows the host's screen. The buttons that change screens or launch stay off, saying who decides.
  const HOST_BUTTONS=['#lobby-back','#lobby-next','#planner-back','#launch-button','#results-retry','#results-replay'];
  function lockGuest(){
    const guest=net.isGuest;let unlocked=false;
    HOST_BUTTONS.forEach(sel=>{const b=$(sel);if(!b)return;
      if(guest){if(b.dataset.label==null)b.dataset.label=b.innerHTML;b.disabled=true;b.textContent=t('common.waitingForHost');}
      else if(b.dataset.label!=null){b.innerHTML=b.dataset.label;b.disabled=false;delete b.dataset.label;unlocked=true;}});
    if(unlocked)selectWorld(state.world); // the objective button depends on the destination
    $$('#difficulty-buttons button,[data-world]').forEach(b=>b.toggleAttribute('aria-disabled',guest));
    document.body.classList.toggle('is-guest',guest);
    renderLobbyStepper();
  }
  // The pad, the cockpit, the surface and the debrief open from the host's events and snapshots (SIM), which carry
  // what those screens need; a guest who comes back mid-mission gets the last snapshot from the room.
  function guestScreen(phase){
    if(!net.isGuest||!phase)return;
    const screen = phase === 'orbit' || phase === 'menu' ? 'lobby' : phase;
    if(GUEST_SCREENS.includes(screen)){SIM.leaveMission();if(screen==='lobby')state.lobbyStep='crew';if(screen!==state.screen)showScreen(screen);else renderLobbyStepper();return;}
    if(phase==='launchpad'&&state.screen!=='launchpad'&&state.screen!=='cockpit'){
      if(window.ASTRO_LAUNCHPAD)Promise.resolve(window.ASTRO_LAUNCHPAD({ok:true,accel:1})).then(()=>{if(net.cached.flight)SIM.applyFlight(net.cached.flight);},()=>{});
      else showScreen('launchpad');
      return;
    }
    if(phase==='cockpit'&&net.cached.flight)SIM.applyFlight(net.cached.flight);
    if(phase==='surface'&&net.cached.surface)SIM.applySurface(net.cached.surface);
  }
  let role='solo'; // the role in the room, kept after it closes
  net.on('welcome',m=>{
    lastSetup='';role=net.mode;
    moduleViewers = Array.isArray(net.cached.moduleViewers) ? net.cached.moduleViewers : [];
    moduleViewOrder = Math.max(0, ...moduleViewers.map(v => v.order || 0));
    if(state.screen==='menu'){state.lobbyStep=net.isGuest?'crew':'difficulty';showScreen('lobby', {localOnly:true});}
    if(net.isGuest){state.lobbyStep='crew';applySetup(net.cached.setup);guestScreen(net.phase);if(m.t!=='resumed')toast(t('lobby.room.joinedRoom',{code:net.code}));}
    else if(m.t==='resumed'){applySetup(net.cached.setup,true);if(GUEST_SCREENS.includes(net.phase)&&net.phase!==state.screen)showScreen(net.phase);else net.setPhase(state.screen);}
    else{net.setPhase(state.screen);syncSetup();}
    lockGuest();renderLobby();
  });
  net.on('peers',()=>{
    const becameHost=role==='guest'&&net.isHost;
    role=net.mode;
    if(becameHost){
      moduleViewOrder = Math.max(moduleViewOrder, ...moduleViewers.map(v => v.order || 0));
      lockGuest();
      syncSetup();
      toast(t('lobby.room.promotedHost'));
    }
    renderLobby();
    if(state.detail.kind==='crew')renderDetail();
    SIM.onPeers();
  });
  net.on('phase',guestScreen);
  net.on('state',(key,data)=>{
    if(key==='moduleViewers' && Array.isArray(data)){moduleViewers=data;paintModuleViewers();}
    if(key==='setup')applySetup(data);
    else if(key==='flight'&&net.phase==='cockpit')SIM.applyFlight(data);
    else if(key==='surface'&&(net.phase==='surface'||(data?.active&&state.screen==='cockpit')))SIM.applySurface(data);
  });
  net.on('event',data=>SIM.onEvent(data));
  net.on('status',()=>renderRoom());
  net.on('closed',reason=>{
    lastSetup='';
    draftRoomPassword='';
    // A guest mid-mission has nothing left to draw. One the host removed leaves the mission wherever they are, as
    // if they had left the room: the host's crew and rocket are not theirs to go on with.
    const kicked=reason==='kicked';
    if(role==='guest'&&(kicked||(!GUEST_SCREENS.includes(state.screen)&&state.screen!=='results'))){
      SIM.leaveMission();
      if(kicked){state.lobbyStep='mode';forgetRoomLink();}
      showScreen('menu');
    }
    role='solo';
    browserState.status='idle';
    lockGuest();renderLobby();if(reason!=='left')toast(net.message(reason));
  });
  net.on('error',err=>{
    if(err?.code==='password-required'&&err.roomCode){joinRoomWithPrompt(err.roomCode,true,true);return;}
    toast(net.message(err));
  });
  // Host: a guest's planner action, checked against the list of rocket actions (the server stamps who sent it).
  net.on('act',(data,from)=>{
    if(!net.isHost||!data)return;
    if(data.name!=='rocket'){SIM.onAct(data,from);return;}
    const [name,...args]=Array.isArray(data.args)?data.args:[];
    if(!Object.hasOwn(ROCKET_ACTIONS,name))return;
    if(!['lobby','planner'].includes(state.screen))return; // the rocket is frozen once launched
    let error;
    try{error=ROCKET_ACTIONS[name](...args);}catch{error=t('planner.errors.changeFailed');}
    if(error){net.send({k:'toast',text:error},from.id);return;}
    fitSelection();renderPlanner();
  });
  net.on('msg',(data,from)=>{if(data?.k==='moduleView'&&net.isHost)updateModuleViewer(from?.id || from,data.module);if(data?.k==='toast'&&typeof data.text==='string')toast(data.text);});

  window.addEventListener('astro:settings',()=>{
    HOST_BUTTONS.forEach(sel=>{const b=$(sel);if(b&&b.dataset.label!=null)delete b.dataset.label;});
    selectWorld(state.world);
    renderBadge();
    renderDifficultyStep();
    renderLobby();
    renderPlanner();
    lockGuest();
    const audioBtn=$('#audio-toggle-cockpit');
    if(audioBtn)audioBtn.textContent=SIM.isMuted?t('cockpit.audioOff'):t('cockpit.audioOn');
    SIM.refreshUI();
    browserState.status='idle';browserState.rooms=[];browserState.fetchedAt=0;
    if(state.screen==='lobby'&&state.lobbyStep==='mode'&&mpExpanded)refreshRoomBrowser(true);
    if(state.screen==='leaderboard')renderLeaderboardScreen();
  });

  // ---- Leaderboards (Server SQLite Co-op + Local Solo localStorage) ----------------------------------------
  const lbState = { source: 'server', tab: 'missions', difficulty: 'all', site: 'all', players: 'all' };
  let leaderboardReturnScreen = 'menu';
  let lastSubmittedMissionId = '';

  function renderLeaderboardRows(entries, tab, highlightId = null) {
    const myLower = (net.getPlayerName?.() || '').toLowerCase();
    return entries.map((entry, idx) => {
      const rank = `#${idx + 1}`;
      const medalClass = idx === 0 ? ' lb-gold' : idx === 1 ? ' lb-silver' : idx === 2 ? ' lb-bronze' : '';
      if (tab === 'players') {
        const isMe = !!(myLower && String(entry.playerName || '').toLowerCase() === myLower);
        const seatName = crew.find(c => c.id === entry.lastSeat)?.name || capFirst(entry.lastSeat || '');
        return `<div class="lb-row${medalClass}${isMe ? ' lb-me' : ''}">
          <span class="leader-pos">${rank}</span>
          <div class="lb-main-col">
            <strong>${esc(shownPlayerName(entry.playerName))}</strong>
            <div class="lb-tags">
              ${isMe ? `<span class="tag is-you">${t('leaderboard.youTag')}</span>` : ''}
              <span class="tag">${esc(t('leaderboard.missionsCount', { count: entry.missions }))}</span>
              ${seatName ? `<span class="tag">${esc(seatName)}</span>` : ''}
            </div>
          </div>
          <span class="lb-score">${t('results.ptsSuffix', { pts: number(entry.bestScore) })}</span>
          <span class="leader-grade">${esc(entry.bestGrade)}</span>
        </div>`;
      }
      const players = Array.isArray(entry.players) ? entry.players : [];
      const isMe = !!(highlightId && entry.id === highlightId) || !!(myLower && players.some(p => String(p.playerName || '').toLowerCase() === myLower));
      const namesLine = players.map(p => shownPlayerName(p.playerName)).join(' · ') || '—';
      const siteLabel = SITES_INFO[entry.site]?.name || entry.site || '';
      const diffLabel = difficulty[entry.difficulty]?.label || entry.difficulty || '';
      return `<div class="lb-row${medalClass}${isMe ? ' lb-me' : ''}">
        <span class="leader-pos">${rank}</span>
        <div class="lb-main-col">
          <strong>${esc(namesLine)}</strong>
          <div class="lb-tags">
            ${isMe ? `<span class="tag is-you">${t('leaderboard.youTag')}</span>` : ''}
            ${siteLabel ? `<span class="tag">${esc(siteLabel)}</span>` : ''}
            ${diffLabel ? `<span class="tag">${esc(diffLabel)}</span>` : ''}
            <span class="tag">${esc(t('leaderboard.tasksCount', { done: entry.tasksDone ?? 0, total: entry.tasksTotal ?? 4 }))}</span>
            ${entry.strandedCount ? `<span class="tag is-warn">${esc(t('leaderboard.strandedTag', { count: entry.strandedCount }))}</span>` : `<span class="tag">${t('leaderboard.allReturnedTag')}</span>`}
          </div>
        </div>
        <span class="lb-score">${t('results.ptsSuffix', { pts: number(entry.teamScore) })}</span>
        <span class="leader-grade">${esc(entry.grade)}</span>
      </div>`;
    }).join('');
  }

  function submitAndShowResultsLeaderboard(record, missionPayload) {
    if (record.mode === 'solo') {
      if (lastSubmittedMissionId !== record.id) {
        lastSubmittedMissionId = record.id;
        net.recordSoloScore?.(record);
      }
      return;
    }
    if (net.isHost) {
      if (lastSubmittedMissionId !== record.id) {
        lastSubmittedMissionId = record.id;
        if (missionPayload) net.finishMission?.(missionPayload);
      }
    }
  }

  function syncLeaderboardControls() {
    $$('#lb-source [data-lb-source]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lbSource === lbState.source)));
    $$('#lb-tab [data-lb-tab]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lbTab === lbState.tab)));
    const diffSel = $('#lb-filter-difficulty'), siteSel = $('#lb-filter-site'), playersSel = $('#lb-filter-players'), playersWrap = $('#lb-filter-players-wrap');
    if (diffSel) diffSel.value = lbState.difficulty;
    if (siteSel) siteSel.value = lbState.site;
    if (playersSel) playersSel.value = lbState.players;
    if (playersWrap) playersWrap.hidden = lbState.source === 'solo';
  }

  let leaderboardSnapshot = null, leaderboardLoading = false, leaderboardFailed = false;
  let leaderboardUsesLegacyApi = false;
  let leaderboardRequest = 0;
  const leaderboardFilters = () => ({ tab: lbState.tab, difficulty: lbState.difficulty, site: lbState.site, players: lbState.source === 'solo' ? 'all' : lbState.players, limit: 25 });
  const leaderboardFilterKey = ({ tab, difficulty, site, players = 'all' }) => players === 'all' ? `${tab}:${difficulty}:${site}` : `${tab}:${difficulty}:${site}:${players}`;
  function renderLeaderboardScreen() {
    syncLeaderboardControls();
    const list = $('#leaderboard-list'), status = $('#leaderboard-status');
    const opts = leaderboardFilters();
    const entries = lbState.source === 'solo'
      ? net.getSoloLeaderboard?.(opts)?.entries || []
      : leaderboardSnapshot?.[leaderboardFilterKey(opts)] || [];
    status.textContent = lbState.source === 'server' && leaderboardLoading ? t('leaderboard.loading')
      : lbState.source === 'server' && leaderboardFailed ? t('leaderboard.offlineServer')
      : entries.length ? t('leaderboard.countSummary', { count: entries.length })
      : t(lbState.source === 'solo' ? 'leaderboard.emptySolo' : 'leaderboard.emptyServer');
    list.innerHTML = renderLeaderboardRows(entries, lbState.tab);
    $('#leaderboard-refresh').disabled = leaderboardLoading;
  }
  async function loadLeaderboardScreen(force = true) {
    const filters = leaderboardFilters(), key = leaderboardFilterKey(filters);
    const hasCached = Boolean(leaderboardSnapshot?.[key]);
    if (!force && (lbState.source !== 'server' || leaderboardLoading || (hasCached && (!leaderboardUsesLegacyApi || filters.players === 'all')))) {
      renderLeaderboardScreen();
      return;
    }
    if (lbState.source !== 'server') { renderLeaderboardScreen(); return; }
    const request = ++leaderboardRequest;
    leaderboardLoading = true; leaderboardFailed = false;
    renderLeaderboardScreen();
    try {
      const response = filters.players !== 'all'
        ? await net.getLeaderboard?.(filters)
        : await net.getLeaderboardSnapshot?.(filters);
      if (request !== leaderboardRequest) return;
      if (response?.snapshot) {
        leaderboardSnapshot = { ...(force ? {} : leaderboardSnapshot), ...response.snapshot };
        leaderboardUsesLegacyApi = false;
      } else if (Array.isArray(response?.entries)) {
        if (force || (!leaderboardSnapshot)) leaderboardSnapshot = {};
        leaderboardSnapshot[key] = response.entries;
        if (filters.players === 'all') leaderboardUsesLegacyApi = true;
      } else {
        throw new Error('Leaderboard response unavailable');
      }
    } catch {
      if (request === leaderboardRequest) leaderboardFailed = true;
    } finally {
      if (request === leaderboardRequest) {
        leaderboardLoading = false;
        renderLeaderboardScreen();
        if (!leaderboardFailed && key !== leaderboardFilterKey(leaderboardFilters())) void loadLeaderboardScreen(false);
      }
    }
  }

  function openLeaderboard(source = null) {
    if (source === 'solo' || source === 'server') lbState.source = source;
    leaderboardReturnScreen = state.screen === 'results' ? 'results' : 'menu';
    const back = $('#leaderboard-back');
    back.dataset.i18n = leaderboardReturnScreen === 'results' ? 'leaderboard.backResults' : 'leaderboard.back';
    back.textContent = t(back.dataset.i18n);
    showScreen('leaderboard', { localOnly: leaderboardReturnScreen === 'results' });
    loadLeaderboardScreen();
  }

  $$('#lb-source [data-lb-source]').forEach(b => b.addEventListener('click', () => { lbState.source = b.dataset.lbSource; void loadLeaderboardScreen(false); }));
  $$('#lb-tab [data-lb-tab]').forEach(b => b.addEventListener('click', () => { lbState.tab = b.dataset.lbTab; void loadLeaderboardScreen(false); }));
  $('#lb-filter-difficulty')?.addEventListener('change', e => { lbState.difficulty = e.target.value; void loadLeaderboardScreen(false); });
  $('#lb-filter-site')?.addEventListener('change', e => { lbState.site = e.target.value; void loadLeaderboardScreen(false); });
  $('#lb-filter-players')?.addEventListener('change', e => { lbState.players = e.target.value; void loadLeaderboardScreen(false); });

  // Small global Support / Bug Report modal (persists to SQLite via POST /api/support).
  (() => {
    const openBtn = $('#support-open'), dlg = $('#support-dialog'), form = $('#support-form');
    const screenSel = $('#support-screen'), typeSel = $('#support-type');
    const titleInp = $('#support-title-input'), descInp = $('#support-desc');
    const statusEl = $('#support-status'), submitBtn = $('#support-submit');
    if (!openBtn || !dlg || !form) return;
    const VALID_SCREENS = new Set(['menu', 'lobby', 'planner', 'launchpad', 'cockpit', 'surface', 'minigame', 'results', 'other']);
    const detectScreen = () => {
      if ($('#minigame-dialog')?.open || $('#dev-exp-dialog')?.open) return 'minigame';
      if (state.screen === 'leaderboard') return 'results';
      return VALID_SCREENS.has(state.screen) ? state.screen : 'menu';
    };
    const closeDlg = () => { if (dlg.open) dlg.close(); };
    openBtn.addEventListener('click', () => {
      if (document.pointerLockElement) document.exitPointerLock();
      if (screenSel) screenSel.value = detectScreen();
      if (statusEl) { statusEl.hidden = true; statusEl.textContent = ''; statusEl.classList.remove('is-err'); }
      if (submitBtn) submitBtn.disabled = false;
      if (!dlg.open) dlg.showModal();
      titleInp?.focus();
    });
    $('#support-close')?.addEventListener('click', closeDlg);
    $('#support-cancel')?.addEventListener('click', closeDlg);
    dlg.addEventListener('click', ev => { if (ev.target === dlg) closeDlg(); });
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      const title = (titleInp?.value || '').trim();
      const description = (descInp?.value || '').trim();
      if (title.length < 3 || description.length < 5) {
        if (statusEl) { statusEl.textContent = t('support.invalidMsg'); statusEl.classList.add('is-err'); statusEl.hidden = false; }
        return;
      }
      if (submitBtn) submitBtn.disabled = true;
      if (statusEl) { statusEl.textContent = t('support.sending'); statusEl.classList.remove('is-err'); statusEl.hidden = false; }
      try {
        const res = await net.submitSupport({
          screen: screenSel?.value || 'other',
          bugType: typeSel?.value || 'other',
          title,
          description,
          gameVersion: window.ASTRO_VERSION || null,
          lang: window.ASTRO_I18N?.language || 'en',
          playerName: net.getPlayerName?.() || null,
          roomCode: net.code || null,
          viewport: `${window.innerWidth}x${window.innerHeight}`,
        });
        form.reset();
        if (statusEl) { statusEl.textContent = t('support.sentMsg', { id: res?.id ?? '' }); statusEl.classList.remove('is-err'); statusEl.hidden = false; }
        toast(t('support.sentMsg', { id: res?.id ?? '' }));
        setTimeout(closeDlg, 900);
      } catch (err) {
        const code = err?.code || err?.message || '';
        const msgKey = code === 'rate-limited' ? 'support.rateLimitMsg' : 'support.errorMsg';
        if (statusEl) { statusEl.textContent = t(msgKey); statusEl.classList.add('is-err'); statusEl.hidden = false; }
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  })();

  window.addEventListener('astro:lang', () => {
    selectWorld(state.world);
    renderLobby();
    renderBadge();
    renderPlanner();
    SIM.refreshUI?.();
    if (state.screen === 'leaderboard') renderLeaderboardScreen();
  });
  selectWorld(state.world);paintArt();renderLobby();renderBadge();renderPlanner();setupStars();lockGuest();net.start();
  if(!DATA)fetch('assets/models/parts/manifest.json').then(r=>r.json()).then(m=>{useData(m);renderBadge();renderDifficultyStep();renderPlanner();}).catch(()=>toast(t('planner.loadPartsError')));
})();
