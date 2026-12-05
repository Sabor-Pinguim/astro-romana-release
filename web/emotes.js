// Surface emotes: the emote wheel, the poses (solo and for two), the alien kittens copying your emotes and
// striking poses of their own at random (watching one teaches it to you), and what an emote looks like over
// multiplayer. web/views.js creates it once for the surface with window.ASTRO_EMOTES.create(ctx).
// Pose clips come from the avatar GLBs (tools/modeling/lib/poses.mjs); where each partner of a duo pose stands
// comes from the GLB extras (duoPoses). Texts: web/locales/emotes.js. Styles: web/emotes.css.
(() => {
  'use strict';

  // Game-balance (feel), not measurements.
  const DUO_REACH_M = 3.0; // another astronaut must be this close for a duo pose
  const DUO_GLIDE_S = 0.45; // the partner slides into its spot over this time
  const DUO_WINDOW_MS = 5000; // brief window for the partner to accept a duo pose
  const DUO_ACCEPT_MS = 1600; // how long the accept signal rides on multiplayer poses
  const DUO_LEARN_M = 6.0; // nearby players within this distance learn a duo pose
  const CAT_POSE_EVERY_S = [12, 24]; // the kittens strike a random pose this often (min, max)
  const CAT_POSE_MS = 3600; // one pose, as long as the astronaut clips
  const CAT_REACT_MS = 3200; // a kitten copies your wave, salute, action or walk for this long
  const CAT_REACT_M = 10; // they copy you within this distance, when you face them
  const CAT_SEE_M = 16; // to learn a pose by watching you must be this close
  const CAT_SEE_DOT = 0.8; // and looking at them (cosine of the angle off the view centre)
  const CAT_SEE_S = 0.6; // for this long while the pose is held
  const CAT_SOUND_M = 20; // they meow when they strike a pose within this distance
  const STORE_KEY = 'astro-romana-poses'; // poses this browser has learned
  const POSE_VIEW_RAD = 0.55; // during a pose the chase camera swings to the front, this far off the face (3/4 view)
  const DEG = Math.PI / 180;

  // Geometric low-poly SVG icons (24×24 viewBox, currentColor) — no system emojis.
  const ICON_SVG = {
    wave: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" d="M7 13V6l2-1v6m0-6V4l2-1v8m0-7V5l2-1v7m0-4l2 1v7l-2 5H8l-3-5 1-3 1 1zM18 5c2 2 2 5 0 7M20 3c3 3 3 8 0 11"/></svg>',
    salute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" d="M4 9l5-4h7l2 3H9L7 11m2 0h9l2 3-3 1h-7v5H7v-7z"/></svg>',
    walk: '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,3 14.5,5.5 12,8 9.5,5.5" fill="currentColor"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" d="M12 8v5l4 4 1 4M12 13l-4 4-2 4M7 12l5-2 5 2"/></svg>',
    idle: '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,3 14.5,5.5 12,8 9.5,5.5" fill="currentColor"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" d="M8 10h8v5h-2v6h-4v-6H8z"/></svg>',
    helena: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" d="M12 3l4 6v6l-4-2-4 2V9zM8 15l-3 4h3M16 15l3 4h-3M12 16v5"/></svg>',
    lucas: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" d="M7 9l2 2-2 2M11 13h5M2 20h20"/></svg>',
    oscar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" d="M5 12a7 7 0 0 0 10 0l-5-5-5 5zm5 2v7M6 21h8M14 5c2.5 0 5 2.5 5 5M14 2c4.5 0 8 3.5 8 8"/></svg>',
    maya: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" d="M9 3h6M10 3v5l-5 9 2 4h10l2-4-5-9V3M7 15h10"/></svg>',
    pose_reach: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" d="M3 13l7-3 9-3 1 2-8 4 2 5-4 2-3-4-4 1zM18 3l3 1M20 11l3 1"/></svg>',
    pose_horns: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" d="M7 13V4h2v7h2V9h2v2h2V4h2v9l-2 7H9z"/></svg>',
    pose_lean: '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,5 14,7 12,9 10,7" fill="currentColor"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" d="M4 5l4 6h8l4-6M9 11v9M15 11v9"/></svg>',
    duo_frame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4"/><polygon points="12,8 16,12 12,16 8,12" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    duo_lean: '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="8,4 10,6 8,8 6,6" fill="currentColor"/><polygon points="16,4 18,6 16,8 14,6" fill="currentColor"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" d="M6 20l2-10 4 4 4-4 2 10"/></svg>',
    duo_cross: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" d="M5 5l14 14M19 5L5 19M4 8l4-4M16 4l4 4"/></svg>',
  };
  const POSES = [
    { id: 'pose_reach', icon: 'pose_reach' },
    { id: 'pose_horns', icon: 'pose_horns' },
    { id: 'pose_lean', icon: 'pose_lean' },
    { id: 'duo_frame', icon: 'duo_frame', duo: true },
    { id: 'duo_lean', icon: 'duo_lean', duo: true },
    { id: 'duo_cross', icon: 'duo_cross', duo: true },
  ];
  const POSE_BY_ID = Object.fromEntries(POSES.map(p => [p.id, p]));
  const ACTION_ICON = { helena: 'helena', lucas: 'lucas', oscar: 'oscar', maya: 'maya' };
  const BASIC = ['wave', 'salute', 'action'];
  /** A clip name another screen may send: a solo pose, or one partner's side of a duo pose. */
  const isPoseClip = name => typeof name === 'string'
    && (POSE_BY_ID[name] ? !POSE_BY_ID[name].duo : /^duo_\w+_[ab]$/.test(name) && !!POSE_BY_ID[name.slice(0, -2)]?.duo);

  const loadLearned = () => { try { return new Set(JSON.parse(localStorage.getItem(STORE_KEY) || '[]').filter(id => POSE_BY_ID[id])); } catch { return new Set(); } };
  const saveLearned = set => { try { localStorage.setItem(STORE_KEY, JSON.stringify([...set])); } catch { /* private mode: learned for this visit only */ } };

  const smooth = x => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
  const easeOutBack = t => 1 + 2.35 * (t - 1) ** 3 + 1.35 * (t - 1) ** 2;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

  // ---- Kitten poses (the astronaut poses re-made for a body with no legs: body, head, paws, antennae, tail) ----
  // Written with the kitten's left = +X (paw/antenna "L" is on +X). views.js names its parts the other way round
  // (pawR, antR on +X), so CAT_PART maps these names onto its objects. Degrees and meters, relative to rest;
  // `s` stretches a paw along its length (cartoon stretch, so a raised paw clears the big head); `horn` grows the
  // two little fingers of the horns hand.
  const CAT_PART = { body: 'catGroup', head: 'headGrp', tail: 'tailGrp', pawL: 'pawR', pawR: 'pawL', antL: 'antR', antR: 'antL' };
  const CAT_LAG = { body: 0, tail: 0.02, pawL: 0.035, pawR: 0.035, head: 0.06, antL: 0.08, antR: 0.08 };
  const CAT_POSE = {
    pose_reach: { body: { p: [0, -0.13, 0.08], r: [30, -20, 4] }, head: { r: [-26, 16, -6] }, pawR: { r: [-100, 0, -8], s: 1.7 }, pawL: { r: [55, 0, 30], s: 1.2 }, tail: { r: [40, 0, 0] }, antL: { r: [30, 0, -10] }, antR: { r: [30, 0, 10] } },
    pose_horns: { body: { p: [0.02, -0.02, 0], r: [4, 22, -8] }, head: { r: [6, -10, -12] }, pawL: { p: [0.07, 0.06, 0], r: [-172, 0, 18], s: 1.8, horn: 1 }, pawR: { r: [-78, 30, 48], s: 1.4 }, tail: { r: [0, 0, 40] }, antL: { r: [0, 0, -14] }, antR: { r: [0, 0, 22] } },
    pose_lean: { body: { p: [0, -0.11, -0.03], r: [-34, 18, 6] }, head: { r: [-24, -6, 14] }, pawL: { r: [16, 0, 105], s: 1.5 }, pawR: { r: [16, 0, -105], s: 1.5 }, tail: { r: [-30, 0, 0] }, antL: { r: [-20, 0, -30] }, antR: { r: [-20, 0, 30] } },
    duo_frame: {
      a: { at: [-0.1, 0, 0.25], body: { r: [4, -18, -4] }, head: { r: [4, 8, -14] }, pawL: { r: [-138, 0, -28], s: 1.6 }, pawR: { r: [-120, 0, 34], s: 1.5 }, antL: { r: [0, 0, -12] }, antR: { r: [0, 0, 12] } },
      b: { at: [0.28, 0.12, -0.3], scale: 1.2, delay: 0.06, body: { r: [4, 18, 4] }, head: { r: [4, -8, 14] }, pawR: { r: [-138, 0, 28], s: 1.6 }, pawL: { r: [-120, 0, -34], s: 1.5 }, antR: { r: [0, 0, 12] }, antL: { r: [0, 0, -12] } },
    },
    duo_lean: {
      a: { at: [0.14, 0, 0.22], body: { p: [0, 0, -0.03], r: [-18, -20, 12] }, head: { r: [-8, 10, 18] }, pawL: { r: [-150, 0, -40], s: 1.5 }, pawR: { r: [-40, 0, 50], s: 1.2 }, tail: { r: [0, 0, 30] } },
      b: { at: [-0.28, 0.06, -0.22], yaw: 16, scale: 1.15, delay: 0.03, body: { p: [0, -0.02, 0.04], r: [26, 18, -10] }, head: { r: [16, -10, -14] }, pawR: { r: [-150, 0, 38], s: 1.5 }, pawL: { r: [-70, 0, -58], s: 1.6 }, tail: { r: [0, 0, -30] } },
    },
    duo_cross: {
      a: { at: [-0.22, 0, 0.12], yaw: 38, body: { r: [-6, -6, -8] }, head: { r: [16, 12, -16] }, pawR: { p: [-0.04, 0.06, 0], r: [-160, 0, -38], s: 2.4 }, pawL: { r: [-70, 0, -30], s: 1.2 }, tail: { r: [0, 0, -40] } },
      b: { at: [0.28, 0, -0.14], yaw: -38, delay: 0.03, body: { r: [-8, 8, 10] }, head: { r: [10, -12, 16] }, pawL: { p: [0.04, 0.06, 0], r: [-162, 0, 32], s: 2.5 }, pawR: { r: [-150, 0, 40], s: 1.4 }, tail: { r: [0, 0, 40] } },
    },
  };
  // Same timing as the astronaut clips: a snappy entry with overshoot, a hold, a smooth release.
  const catEnvelope = (u, lag) => {
    const t = Math.min(1, Math.max(0, (u - 0.03 - lag) / 0.19));
    return (t <= 0 ? 0 : easeOutBack(t)) * (1 - smooth((u - 0.84 - lag * 0.5) / (1 - 0.84 - lag * 0.5)));
  };

  function create(ctx) {
    const { THREE, t, $s, s, reduce } = ctx;
    const world = () => ctx.world();
    const learned = loadLearned();
    const label = kind => t(`emotes.labels.${kind}`);
    const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), camDir = new THREE.Vector3(), ray = new THREE.Raycaster();

    // ---- Clips on an avatar -------------------------------------------------------------------------------------
    function poseAction(a, name) {
      a.poseActions ||= {};
      if (!a.poseActions[name]) {
        const clip = a.clips?.find(c => c.name === name);
        if (!clip) return null; // an older GLB without the pose clips
        const action = a.mixer.clipAction(clip);
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = false;
        a.poseActions[name] = action;
      }
      return a.poseActions[name];
    }
    // A hand shape (the horns morph) keeps its last weight once its clip stops: put it back to rest.
    const resetMorphs = a => a.body.traverse(o => { if (o.morphTargetInfluences) o.morphTargetInfluences.fill(0); });
    function stopPoses(a) {
      for (const action of Object.values(a.poseActions || {})) action.stop();
      a.pose = null; a.remotePose = null;
      resetMorphs(a);
    }
    function duoLayout(a, kind) {
      let layout = null;
      a.body.traverse(o => { if (!layout && o.userData?.duoPoses) layout = o.userData.duoPoses; });
      return layout?.[kind] ?? { a: { x: 0, z: 0, yaw: 0 }, b: { x: 0.6, z: 0, yaw: 0 } };
    }
    const posOf = a => (a === world()?.avatar ? s.pos : a.pos);

    // ---- Duo partners -------------------------------------------------------------------------------------------
    function nearestPartner() {
      const w = world();
      let best = null, bestD = DUO_REACH_M;
      for (const o of w?.avatars?.values() ?? []) {
        if (o === w.avatar || !o.body.visible) continue;
        const d = Math.hypot(o.pos.x - s.pos.x, o.pos.z - s.pos.z);
        if (d <= bestD) { best = o; bestD = d; }
      }
      return best;
    }
    const partnerBusy = o => o.ai?.state === 'pose' || isPoseClip(o.ai?.state);
    // Where partner b stands when the player (partner a) strikes `kind` right where it is.
    function partnerSpot(a, kind) {
      const lay = duoLayout(a, kind), pairYaw = s.bodyYaw - lay.a.yaw * DEG;
      const toWorld = (x, z) => [x * Math.cos(pairYaw) + z * Math.sin(pairYaw), -x * Math.sin(pairYaw) + z * Math.cos(pairYaw)];
      const [ax, az] = toWorld(lay.a.x, lay.a.z), [bx, bz] = toWorld(lay.b.x, lay.b.z);
      return { x: s.pos.x - ax + bx, z: s.pos.z - az + bz, yaw: pairYaw + lay.b.yaw * DEG };
    }
    // An astronaut this screen moves by AI takes partner b's side: it slides to its spot and plays the clip.
    function startPartner(o, kind, to) {
      const clip = `${kind}_b`, action = poseAction(o, clip);
      if (!action) return false;
      o.action.stop(); o.wave.stop(); o.salute.stop(); o.actW = 0; o.walkW = 0;
      for (const p of o.props) p.visible = false;
      o.idle.setEffectiveWeight(0); o.walk.setEffectiveWeight(0); o.action.setEffectiveWeight(0);
      action.reset().setEffectiveWeight(1).play();
      o.pose = { clip, action, from: { x: o.pos.x, z: o.pos.z, yaw: o.bodyYaw }, to, t: 0 };
      o.ai.state = 'pose';
      return true;
    }
    /** Runs an AI astronaut that is in a duo pose; false when it is not (the normal AI runs instead). */
    function stepPartner(o, dt) {
      const p = o.pose;
      if (o.ai.state !== 'pose' || !p) return false;
      p.t += dt;
      const k = smooth(p.t / DUO_GLIDE_S), hf = world().hf;
      o.pos.x = p.from.x + (p.to.x - p.from.x) * k;
      o.pos.z = p.from.z + (p.to.z - p.from.z) * k;
      if (hf) o.pos.y = hf.at(o.pos.x, o.pos.z);
      o.bodyYaw = p.from.yaw + wrap(p.to.yaw - p.from.yaw) * k;
      if (p.action.isRunning()) return true;
      p.action.stop(); resetMorphs(o); o.pose = null;
      o.idle.setEffectiveWeight(1);
      o.ai.state = 'idle'; o.ai.timer = 1.5 + Math.random() * 2;
      return false;
    }
    // The player takes partner b's side because another screen asked (the requester is partner a).
    let glide = null;
    function joinAsPartner(d) {
      const a = world()?.avatar;
      if (!a || ctx.busy() || s.speed > 0 || (s.emote && POSE_BY_ID[s.emote.kind])) return;
      end();
      const action = poseAction(a, `${d.k}_b`);
      if (!action) return;
      s.emote = { kind: d.k, role: 'b' };
      a.emoteAction = action; action.reset().play();
      glide = { from: { x: s.pos.x, z: s.pos.z, yaw: s.bodyYaw }, to: { x: d.x, z: d.z, yaw: d.yaw }, t: 0 };
      if (s.mode === 'first') { s.emoteCam = true; ctx.setMode('third'); }
      faceCamera(d.yaw);
    }
    /** Slides the player into partner b's spot (called by the player's step, before the body is placed). */
    function glidePlayer(dt) {
      const now = Date.now();
      if (activeOffer && now > activeOffer.expiresAt) {
        activeOffer = null;
        if (request?.phase === 'offer') request = null;
        if (s.emote?.role === 'wait') end();
      }
      if (incomingOffer) {
        const sender = world()?.avatars?.get(incomingOffer.from);
        const far = !sender || Math.hypot(sender.pos.x - s.pos.x, sender.pos.z - s.pos.z) > DUO_LEARN_M;
        if (now > incomingOffer.expiresAt || far || ctx.busy()) {
          incomingOffer = null;
          inviteBtn.hidden = true;
        }
      }
      if (!glide) return;
      if (s.emote?.role !== 'b') { glide = null; return; }
      glide.t += dt;
      const k = smooth(glide.t / DUO_GLIDE_S);
      s.pos.x = glide.from.x + (glide.to.x - glide.from.x) * k;
      s.pos.z = glide.from.z + (glide.to.z - glide.from.z) * k;
      s.bodyYaw = glide.from.yaw + wrap(glide.to.yaw - glide.from.yaw) * k;
      if (k >= 1) glide = null;
    }
    // Multiplayer: duo poses use a brief offer/accept window so both players strike the pose together.
    let request = null, activeOffer = null, incomingOffer = null;
    const answered = new Set();
    const inviteBtn = document.createElement('button');
    inviteBtn.type = 'button';
    inviteBtn.className = 'duo-invite';
    inviteBtn.hidden = true;
    $s('emote-wheel')?.parentElement?.append(inviteBtn);
    function learnFromPlayer(kind, crewId) {
      if (!POSE_BY_ID[kind]?.duo || learned.has(kind)) return;
      learned.add(kind);
      saveLearned(learned);
      ctx.toast(t('emotes.learnedFromPlayer', { name: ctx.crewName(crewId), emote: label(kind) }));
    }
    function startDuoInitiator(kind) {
      const w = world(), a = w?.avatar;
      const action = a ? poseAction(a, `${kind}_a`) : null;
      if (!a || !action) return;
      end();
      s.emote = { kind, role: 'a' };
      a.emoteAction = action; action.reset().play();
      if (s.mode === 'first') { s.emoteCam = true; ctx.setMode('third'); }
      faceCamera(s.bodyYaw);
      catsCopy(kind);
    }
    function acceptOffer() {
      const offer = incomingOffer;
      incomingOffer = null;
      inviteBtn.hidden = true;
      const a = world()?.avatar;
      if (!offer || !a || Date.now() >= offer.expiresAt) return;
      request = { phase: 'accept', k: offer.k, from: offer.from, w: a.id, n: offer.n, until: Date.now() + DUO_ACCEPT_MS };
      joinAsPartner(offer);
    }
    inviteBtn.addEventListener('click', acceptOffer);
    function onRequest(d) {
      if (!d || typeof d !== 'object' || !POSE_BY_ID[d.k]?.duo || !Number.isFinite(d.n)) return;
      const phase = d.phase || 'offer';
      const fromId = d.from || d.w;
      const key = `${phase}:${fromId}:${d.w}:${d.n}`;
      if (answered.has(key)) return;
      answered.add(key);
      const w = world(), o = w?.avatars?.get(d.w);
      if (phase === 'accept') {
        if (activeOffer && activeOffer.n === d.n && ctx.driverOf(activeOffer.from) === 'me') {
          activeOffer = null;
          if (request?.phase === 'offer') request = null;
          startDuoInitiator(d.k);
        }
        return;
      }
      if (!o || ![d.x, d.z, d.yaw].every(Number.isFinite)) return;
      const who = ctx.driverOf(d.w);
      if (who === 'me') {
        learnFromPlayer(d.k, fromId);
        incomingOffer = { ...d, from: fromId, expiresAt: Date.now() + DUO_WINDOW_MS };
        const ico = ICON_SVG[POSE_BY_ID[d.k]?.icon] || '';
        inviteBtn.replaceChildren();
        if (ico) { const sp = document.createElement('span'); sp.className = 'duo-invite-ico'; sp.innerHTML = ico; inviteBtn.append(sp); }
        inviteBtn.append(document.createTextNode(t('emotes.duoInvite', { name: ctx.crewName(fromId), emote: label(d.k) })));
        inviteBtn.hidden = false;
      } else if (who === 'ai' && !partnerBusy(o)) {
        startPartner(o, d.k, { x: d.x, z: d.z, yaw: d.yaw });
        request = { phase: 'accept', k: d.k, from: fromId, w: d.w, n: d.n, until: Date.now() + DUO_ACCEPT_MS };
      }
    }

    // ---- The player's emotes ------------------------------------------------------------------------------------
    // A pose is for showing: the chase camera swings round to the front (the view the poses were made for) and
    // comes back to where it was when the emote ends.
    let viewYaw = null;
    function faceCamera(bodyYaw) {
      viewYaw ??= s.yaw;
      s.yaw = bodyYaw + POSE_VIEW_RAD;
    }
    function play(kind) {
      const w = world(), a = w?.avatar;
      if (!a) return;
      if (incomingOffer && incomingOffer.k === kind && Date.now() < incomingOffer.expiresAt) { acceptOffer(); return; }
      const pose = POSE_BY_ID[kind];
      let partner = null;
      if (pose?.duo) {
        partner = nearestPartner();
        if (!partner) { ctx.toast(t('emotes.needPartner', { name: label(kind) })); return; }
        if (partnerBusy(partner)) { ctx.toast(t('emotes.partnerBusy', { name: ctx.crewName(partner.id) })); return; }
        if (ctx.driverOf(partner.id) === 'player') {
          end();
          const spot = partnerSpot(a, kind), now = Date.now(), expiresAt = now + DUO_WINDOW_MS;
          activeOffer = { k: kind, from: a.id, w: partner.id, x: +spot.x.toFixed(2), z: +spot.z.toFixed(2), yaw: +spot.yaw.toFixed(3), n: now, expiresAt };
          request = { phase: 'offer', k: kind, from: a.id, w: partner.id, x: activeOffer.x, z: activeOffer.z, yaw: activeOffer.yaw, n: now, until: expiresAt };
          s.emote = { kind: 'wave', role: 'wait' };
          a.emoteAction = a.wave; a.wave.reset().play();
          ctx.toast(t('emotes.duoWaiting', { name: ctx.crewName(partner.id), emote: label(kind) }));
          return;
        }
      }
      end();
      if (kind === 'idle') return;
      const clip = pose ? (pose.duo ? `${kind}_a` : kind) : null;
      const action = clip ? poseAction(a, clip) : null;
      if (clip && !action) return;
      s.emote = { kind, role: pose?.duo ? 'a' : null };
      for (const p of a.props) p.visible = (kind === 'action');
      if (BASIC.includes(kind)) { a.emoteAction = a[kind]; a.emoteAction.reset().play(); }
      else if (action) { a.emoteAction = action; action.reset().play(); }
      if (s.mode === 'first') { s.emoteCam = true; ctx.setMode('third'); }
      if (pose) faceCamera(s.bodyYaw);
      if (partner) {
        const spot = partnerSpot(a, kind);
        if (ctx.driverOf(partner.id) === 'ai') startPartner(partner, kind, spot);
        else request = { k: kind, w: partner.id, x: +spot.x.toFixed(2), z: +spot.z.toFixed(2), yaw: +spot.yaw.toFixed(3), n: Date.now() };
      }
      catsCopy(kind);
    }
    function end() {
      activeOffer = null;
      if (request?.phase === 'offer') request = null;
      if (!s.emote) return;
      const a = world()?.avatar;
      if (a) for (const p of a.props) p.visible = false;
      s.emote = null; glide = null;
      if (viewYaw != null) { s.yaw = viewYaw; viewYaw = null; }
      if (s.emoteCam) { s.emoteCam = false; ctx.setMode('first'); }
    }
    /** For the mixer's 'finished' event: true when it was a pose clip (the player's ends its emote). */
    function finished(a, action) {
      if (!Object.values(a.poseActions || {}).includes(action)) return false;
      if (world()?.avatar === a && a.emoteAction === action) end();
      return true;
    }
    /** What the player's astronaut is doing, as sent to the other screens (null: walking or idle). */
    function netAnim() {
      const kind = s.emote?.kind;
      if (BASIC.includes(kind)) return kind;
      const pose = POSE_BY_ID[kind];
      if (!pose) return null;
      return pose.duo ? `${kind}_${s.emote.role || 'a'}` : kind;
    }
    const aiAnim = o => (o.ai.state === 'pose' ? o.pose?.clip ?? 'idle' : o.ai.state);
    const duoRequest = () => {
      if (!request || Date.now() >= request.until) return null;
      const out = { ...request };
      delete out.until;
      return out;
    };
    // Another screen's astronaut: play the pose clip it sends (others are handled by views.js).
    function remoteAnim(o, anim) {
      if (o.remotePose && o.remotePose.clip !== anim) { o.remotePose.action.stop(); o.remotePose = null; resetMorphs(o); }
      if (!isPoseClip(anim) || o.remotePose) return;
      if (/^duo_\w+_[ab]$/.test(anim) && Math.hypot(o.pos.x - s.pos.x, o.pos.z - s.pos.z) <= DUO_LEARN_M) {
        learnFromPlayer(anim.slice(0, -2), o.id);
      }
      const action = poseAction(o, anim);
      if (!action) return;
      o.action.stop(); o.wave.stop(); o.salute.stop();
      action.reset().setEffectiveWeight(1).play();
      o.remotePose = { clip: anim, action };
    }
    const remoteWeight = o => (o.remotePose?.action.isRunning() ? 1 : 0);

    // ---- The wheel ----------------------------------------------------------------------------------------------
    // Hold Q, aim with the mouse and release; or click/tap the emotes button and pick. The list is fixed while the
    // wheel is open, so the picked index always names the slot on screen. Learned poses join the basic emotes;
    // a duo pose with nobody close enough shows dimmed.
    const wheelEl = $s('emote-wheel');
    const wheel = { open: false, hold: false, pick: -1, x: 0, y: 0, list: [] };
    const WHEEL_DEAD_PX = 18, WHEEL_AIM_PX = 60; // UI feel: dead zone and the cap on the captured-mouse aim vector (px)
    const wheelButtons = () => [...wheelEl.querySelectorAll('button')];
    function emotes() {
      const list = [['wave', 'wave'], ['salute', 'salute']];
      if (ACTION_ICON[s.crew]) list.push(['action', ACTION_ICON[s.crew], s.crew]);
      list.push(['walk', 'walk'], ['idle', 'idle']);
      const near = nearestPartner();
      for (const p of POSES) if (learned.has(p.id)) list.push([p.id, p.icon, p.id, { duo: !!p.duo, off: !!p.duo && !near }]);
      return list.map(([kind, icon, key = kind, flags = {}]) => [kind, icon, label(key), flags]);
    }
    function setPick(i) {
      wheel.pick = i;
      wheelButtons().forEach((b, j) => b.classList.toggle('on', j === i));
      const item = wheel.list[i];
      $s('emote-name').textContent = !item ? t('surface.emotesTitle') : item[3].duo ? `${item[2]} · ${t('emotes.duoTag')}` : item[2];
    }
    function pickToward(dx, dy) { // a direction from the centre picks the nearest slot (slot 0 at the top, clockwise)
      if (Math.hypot(dx, dy) < WHEEL_DEAD_PX) return;
      const n = wheel.list.length, ang = (Math.atan2(dx, -dy) + Math.PI * 2) % (Math.PI * 2);
      setPick(Math.round(ang / (Math.PI * 2 / n)) % n);
    }
    function openWheel(hold) {
      if (!world()?.avatar || ctx.busy()) return;
      wheel.list = emotes();
      wheelButtons().forEach(b => b.remove());
      wheelEl.classList.toggle('is-big', wheel.list.length > 6);
      wheel.list.forEach(([kind, icon, text, flags], i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.setAttribute('role', 'menuitem'); b.dataset.emote = kind;
        b.style.setProperty('--a', `${i * 360 / wheel.list.length}deg`);
        b.classList.toggle('is-duo', !!flags.duo); b.classList.toggle('is-off', !!flags.off);
        if (flags.off) b.title = t('emotes.needPartner', { name: text });
        const icoEl = document.createElement('span');
        icoEl.className = 'emote-ico';
        icoEl.innerHTML = ICON_SVG[icon] || '';
        b.append(icoEl);
        const small = document.createElement('small'); small.textContent = text; b.append(small);
        wheelEl.append(b);
      });
      Object.assign(wheel, { open: true, hold, x: 0, y: 0 });
      setPick(-1);
      wheelEl.hidden = false; s.keys.clear(); s.drag = null;
    }
    function closeWheel(playIt) {
      if (!wheel.open) return;
      const kind = wheel.list[wheel.pick]?.[0];
      wheel.open = false; wheel.hold = false; wheelEl.hidden = true;
      if (playIt && kind) play(kind);
    }
    function aimWheel(dx, dy) { // captured mouse: add up the motion, capped so turning back answers at once
      wheel.x += dx; wheel.y += dy;
      const r = Math.hypot(wheel.x, wheel.y);
      if (r > WHEEL_AIM_PX) { wheel.x *= WHEEL_AIM_PX / r; wheel.y *= WHEEL_AIM_PX / r; }
      pickToward(wheel.x, wheel.y);
    }
    function aimWheelAt(x, y) { // free cursor: the direction from the wheel's centre, even with the cursor outside it
      const r = wheelEl.getBoundingClientRect();
      pickToward(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
    }
    const WHEEL_KEYS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowRight: [1, 0], KeyD: [1, 0], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0] };
    function wheelKey(e) { // keys while the wheel is open; everything else stays blocked so the astronaut does not move
      if (e.code === 'Escape') return closeWheel(false);
      const dir = WHEEL_KEYS[e.code];
      if (dir) { e.preventDefault(); return pickToward(dir[0] * 100, dir[1] * 100); }
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); return closeWheel(true); }
      const n = +(/^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1] ?? 0);
      if (n && n <= wheel.list.length) { e.preventDefault(); setPick(n - 1); closeWheel(true); }
    }
    wheelEl.addEventListener('pointerover', e => { // hovering a slot picks it (touch, pen, and a mouse over the wheel)
      const b = e.target.closest('[data-emote]');
      if (b) setPick(wheelButtons().indexOf(b));
    });
    wheelEl.addEventListener('click', e => {
      const b = e.target.closest('[data-emote]');
      if (b) { setPick(wheelButtons().indexOf(b)); closeWheel(true); }
      else if (!wheel.hold) closeWheel(false); // a tap on the wheel's empty middle cancels
    });
    $s('surface-emote').addEventListener('click', () => (wheel.open ? closeWheel(false) : openWheel(false)));

    // ---- The alien kittens ----------------------------------------------------------------------------------------
    // ac = the kittens of the current site (views.js buildAlienCat): { group, cats, x, z, greeted }.
    const kittens = () => world()?.terrain?.userData?.alienCat ?? null;
    function playCatAudio(src) {
      try { if (localStorage.getItem('astro-romana-muted') === '1') return; } catch { /* storage blocked: play */ }
      const audio = new Audio(src);
      audio.volume = 0.55;
      audio.play()?.catch?.(() => {});
    }
    // Facing them within reach, the kittens copy what you do (and a pose of yours, they pose back).
    function catsCopy(kind) {
      const ac = kittens(), cam = world()?.camera;
      if (!ac || !cam) return;
      const dx = ac.x - s.pos.x, dz = ac.z - s.pos.z, dist = Math.hypot(dx, dz);
      if (dist >= CAT_REACT_M) return;
      cam.getWorldDirection(camDir);
      if ((camDir.x * dx + camDir.z * dz) / Math.max(0.001, dist) <= 0.55) return;
      ac.greeted = true;
      const now = performance.now();
      if (POSE_BY_ID[kind]) startCatPose(ac, kind, now, [0, 1]);
      else ac.cats.forEach((cat, idx) => { cat.emote = { kind, start: now + idx * 160, dur: CAT_REACT_MS }; });
      ac.cats.forEach((cat, idx) => setTimeout(() => playCatAudio(cat.audioSrc), idx * 180));
    }
    function catBase(ac, cat) {
      if (!cat.base) {
        const g = cat.catGroup;
        cat.base = { x: g.position.x, y: g.position.y, z: g.position.z, s: g.scale.x };
        cat.restAnt = { antL: cat.antL.rotation.z, antR: cat.antR.rotation.z };
      }
      return cat.base;
    }
    // Two little fingers on the +X paw for the horns hand, grown only during that pose.
    function catFingers(cat) {
      if (cat.horn) return cat.horn;
      const paw = cat.pawR, mat = paw.children.find(m => m.isMesh && m.geometry.type === 'IcosahedronGeometry')?.material;
      const horn = new THREE.Group();
      horn.position.set(0, -0.15, 0.06); horn.scale.setScalar(0.001);
      for (const fx of [-1, 1]) {
        const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.016, 0.085, 5), mat);
        finger.position.set(fx * 0.03, -0.036, 0); finger.rotation.z = fx * 0.5;
        const tip = new THREE.Mesh(new THREE.IcosahedronGeometry(0.014, 0), mat);
        tip.position.set(fx * 0.05, -0.074, 0);
        horn.add(finger, tip);
      }
      paw.add(horn);
      return (cat.horn = horn);
    }
    function startCatPose(ac, id, now, who) {
      const w = world();
      ac.cats.forEach(cat => catBase(ac, cat));
      // They turn to whoever is watching: the player, in the group's own frame.
      const local = ac.group.worldToLocal(tmpA.copy(s.pos));
      const cx = ac.cats.reduce((sum, c) => sum + c.base.x, 0) / ac.cats.length, cz = ac.cats.reduce((sum, c) => sum + c.base.z, 0) / ac.cats.length;
      ac.pose = { id, start: now, who, face: Math.atan2(local.x - cx, local.z - cz), centre: [cx, cz], seen: 0 };
      if (w && Math.hypot(s.pos.x - ac.x, s.pos.z - ac.z) < CAT_SOUND_M) who.forEach((i, k) => setTimeout(() => playCatAudio(ac.cats[i].audioSrc), k * 200));
    }
    const nextPoseIn = () => (CAT_POSE_EVERY_S[0] + Math.random() * (CAT_POSE_EVERY_S[1] - CAT_POSE_EVERY_S[0])) * 1000;
    function pickCatPose(ac, now) {
      const p = POSES[Math.floor(Math.random() * POSES.length)];
      const who = p.duo || ac.cats.length < 2 ? ac.cats.map((_, i) => i) : [[0], [1], [0, 1]][Math.floor(Math.random() * 3)];
      startCatPose(ac, p.id, now, who);
    }
    function applyCatPose(ac, cat, def, u, place, idle) {
      const b = cat.base, e = k => (reduce ? (u > 0.05 && u < 0.95 ? 1 : 0) : catEnvelope(u, (place.delay || 0) + CAT_LAG[k]));
      const eb = e('body'), m = Math.min(1, Math.max(0, eb));
      // Body: from its seat to its spot of the pose (duo), turned to the viewer.
      const [cx, cz] = ac.pose.centre, f = ac.pose.face;
      let tx = b.x, ty = b.y, tz = b.z;
      if (place.at) {
        const [ox, oy, oz] = place.at;
        tx = cx + ox * Math.cos(f) + oz * Math.sin(f); tz = cz - ox * Math.sin(f) + oz * Math.cos(f); ty = b.y + oy;
      }
      const bp = def.body?.p ?? [0, 0, 0], br = def.body?.r ?? [0, 0, 0], g = cat.catGroup;
      g.position.set(b.x + (tx - b.x) * m + bp[0] * eb, b.y + (ty - b.y) * m + bp[1] * eb, b.z + (tz - b.z) * m + bp[2] * eb);
      g.rotation.set(br[0] * DEG * eb, (f + (place.yaw || 0) * DEG) * m + br[1] * DEG * eb, br[2] * DEG * eb);
      g.scale.setScalar(b.s * (1 + ((place.scale || 1) - 1) * m));
      // Paws: rotation, stretch and the horns fingers.
      for (const k of ['pawL', 'pawR']) {
        const o = cat[CAT_PART[k]], d = def[k] ?? {}, ek = e(k), r = d.r ?? [0, 0, 0], p = d.p ?? [0, 0, 0];
        o.rotation.set(r[0] * DEG * ek, r[1] * DEG * ek, r[2] * DEG * ek);
        o.userData.rest ||= o.position.toArray();
        o.position.set(o.userData.rest[0] + p[0] * ek, o.userData.rest[1] + p[1] * ek, o.userData.rest[2] + p[2] * ek);
        o.scale.set(1, 1 + ((d.s || 1) - 1) * Math.max(0, ek), 1);
        if (d.horn || (o === cat.pawR && cat.horn)) {
          const hw = Math.max(0.001, (d.horn || 0) * Math.min(1, Math.max(0, ek)));
          catFingers(cat).scale.set(1.35 * hw, 1.35 * hw / o.scale.y, 1.35 * hw);
        }
      }
      // The head takes the pose outright (the body already turned to the viewer); antennae and tail add to the
      // wiggle views.js gives them every frame, or to their rest when motion is reduced (it does not move them).
      const eh = e('head'), hr = def.head?.r ?? [0, 0, 0];
      cat.headGrp.rotation.set(hr[0] * DEG * eh, hr[1] * DEG * eh, hr[2] * DEG * eh);
      for (const k of ['antL', 'antR']) {
        const o = cat[CAT_PART[k]], ea = e(k), r = def[k]?.r ?? [0, 0, 0];
        o.rotation.x = r[0] * DEG * ea;
        o.rotation.z = (idle ? cat.restAnt[CAT_PART[k]] : o.rotation.z) + r[2] * DEG * ea;
      }
      const et = e('tail'), tr = def.tail?.r ?? [0, 0, 0];
      cat.tailGrp.rotation.x = tr[0] * DEG * et; cat.tailGrp.rotation.z = tr[2] * DEG * et;
      cat.tailGrp.rotation.y = (idle ? 0 : cat.tailGrp.rotation.y) + tr[1] * DEG * et;
    }
    function restCat(cat) {
      const b = cat.base;
      if (!b) return;
      cat.catGroup.position.x = b.x; cat.catGroup.position.z = b.z;
      cat.catGroup.rotation.set(0, 0, 0); cat.catGroup.scale.setScalar(b.s);
      for (const o of [cat.pawL, cat.pawR]) { o.scale.set(1, 1, 1); if (o.userData.rest) o.position.fromArray(o.userData.rest); }
      cat.headGrp.rotation.x = 0; cat.antL.rotation.x = 0; cat.antR.rotation.x = 0;
      cat.tailGrp.rotation.x = 0; cat.tailGrp.rotation.z = 0;
      if (cat.horn) cat.horn.scale.setScalar(0.001);
    }
    // Watching: close, looking at them, the boulder not in the way, while the pose is held.
    function watching(ac) {
      const cam = world()?.camera;
      if (!cam) return false;
      cam.getWorldDirection(camDir);
      const boulder = ac.boulder ??= ac.group.children.find(o => o.isMesh && o.geometry?.type === 'DodecahedronGeometry') ?? null;
      return ac.pose.who.some(i => {
        const head = ac.cats[i].headGrp.getWorldPosition(tmpB), dist = head.distanceTo(cam.position);
        if (dist > CAT_SEE_M) return false;
        tmpA.copy(head).sub(cam.position).normalize();
        if (tmpA.dot(camDir) < CAT_SEE_DOT) return false;
        if (!boulder) return true;
        ray.set(cam.position, tmpA); ray.far = dist;
        return !ray.intersectObject(boulder, false).length;
      });
    }
    function learn(id) {
      if (learned.has(id)) return;
      learned.add(id); saveLearned(learned);
      ctx.toast(t(POSE_BY_ID[id].duo ? 'emotes.unlockedDuo' : 'emotes.unlocked', { name: label(id) }));
    }
    /**
     * Every frame after views.js moved the kittens (antennae, tail, head toward you): their copy of your emote,
     * or a pose of their own (one at random every so often), or their resting bob.
     */
    function animateCats(now, dt) {
      const ac = kittens();
      if (!ac) return;
      ac.cats.forEach(cat => catBase(ac, cat));
      const dist = Math.hypot(s.pos.x - ac.x, s.pos.z - ac.z);
      ac.nextPoseAt ??= now + nextPoseIn();
      if (!ac.pose && now >= ac.nextPoseAt && !ac.cats.some(c => c.emote)) pickCatPose(ac, now);
      let posing = false;
      if (ac.pose) {
        const u = (now - ac.pose.start) / CAT_POSE_MS;
        if (u >= 1) { ac.pose = null; ac.nextPoseAt = now + nextPoseIn(); ac.cats.forEach(restCat); }
        else {
          posing = true;
          const id = ac.pose.id, def = CAT_POSE[id], duo = POSE_BY_ID[id].duo;
          ac.cats.forEach((cat, i) => {
            if (!ac.pose.who.includes(i)) return;
            const side = duo ? def[i === 0 ? 'a' : 'b'] : def;
            applyCatPose(ac, cat, side, u, duo ? side : { delay: ac.pose.who.length > 1 ? i * 0.04 : 0 }, reduce);
          });
          if (u > 0.22 && u < 0.84 && watching(ac)) {
            ac.pose.seen += dt;
            if (ac.pose.seen >= CAT_SEE_S) learn(id);
          }
        }
      }
      if (reduce) return;
      for (const [i, cat] of ac.cats.entries()) {
        if (posing && ac.pose.who.includes(i)) continue;
        const em = cat.emote;
        if (em && now >= em.start && now < em.start + em.dur) {
          const tEm = (now - em.start) / 1000;
          if (em.kind === 'wave') {
            cat.pawR.rotation.x = -2.3;
            cat.pawR.rotation.z = -0.35 + Math.sin(tEm * 12) * 0.45;
            cat.pawL.rotation.set(0, 0, 0);
            cat.headGrp.rotation.z = Math.sin(tEm * 6) * 0.12;
            cat.catGroup.position.y = cat.baseY;
          } else if (em.kind === 'salute') {
            cat.pawR.rotation.set(-2.5, 0, 0.45);
            cat.pawL.rotation.set(0, 0, 0);
            cat.headGrp.rotation.z = 0;
            cat.catGroup.position.y = cat.baseY;
          } else if (em.kind === 'action') {
            cat.pawL.rotation.x = -1.6 + Math.sin(tEm * 14) * 0.5;
            cat.pawR.rotation.x = -1.6 - Math.sin(tEm * 14) * 0.5;
            cat.antL.rotation.z = 0.24 + Math.sin(tEm * 18) * 0.35;
            cat.antR.rotation.z = -0.24 - Math.sin(tEm * 18) * 0.35;
            cat.catGroup.position.y = cat.baseY;
          } else if (em.kind === 'walk') {
            cat.pawL.rotation.x = Math.sin(tEm * 10) * 0.65;
            cat.pawR.rotation.x = -Math.sin(tEm * 10) * 0.65;
            cat.catGroup.position.y = cat.baseY + Math.abs(Math.sin(tEm * 10)) * 0.1;
          } else {
            cat.pawL.rotation.set(-2.1, 0, 0.2);
            cat.pawR.rotation.set(-2.1, 0, -0.2);
            cat.catGroup.position.y = cat.baseY + Math.abs(Math.sin(tEm * 8)) * 0.16;
          }
        } else {
          if (em && now >= em.start + em.dur) cat.emote = null;
          restCat(cat);
          cat.pawL.rotation.set(0, 0, 0);
          cat.pawR.rotation.set(0, 0, 0);
          cat.headGrp.rotation.z = 0;
          cat.catGroup.position.y = cat.baseY + (dist < 4.5 ? Math.abs(Math.sin(now * 0.008 + cat.phase)) * 0.14 : 0);
        }
      }
    }

    return {
      wheel, openWheel, closeWheel, wheelKey, aimWheel, aimWheelAt,
      play, end, finished, stopPoses, resetMorphs,
      stepPartner, glidePlayer, onRequest, netAnim, aiAnim, duoRequest, remoteAnim, remoteWeight, isPoseClip,
      animateCats,
      // Test and debug (console, Playwright): what is learned, teach or forget everything, make the kittens pose.
      debug: {
        learned: () => [...learned],
        learnAll: () => { for (const p of POSES) learned.add(p.id); saveLearned(learned); },
        forget: () => { learned.clear(); saveLearned(learned); },
        catPose: id => { const ac = kittens(); if (ac && CAT_POSE[id]) startCatPose(ac, id, performance.now(), POSE_BY_ID[id].duo ? [0, 1] : [0]); },
      },
    };
  }

  window.ASTRO_EMOTES = { create, POSES, isPoseClip };
})();
