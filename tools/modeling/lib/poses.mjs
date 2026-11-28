import { smooth, wave } from './animations.mjs';

// ---------------------------------------------------------------------------
// Dramatic poses (one-shot emotes) shared by every avatar: solo poses and poses for two.
// Each clip strikes the pose with a snappy overshoot, holds it while breathing, and
// releases back to rest, so pose(0) = pose(1) = rest (it can also play on a loop).
// Duo poses are two clips, `<name>_a` and `<name>_b`; DUO_LAYOUT says where each partner
// stands. Same rotation signs as lib/animations.mjs (faces +Z, left = +X):
//   limb forward -> negative X   knee / torso forward -> positive X
//   left arm out -> positive Z   right arm out        -> negative Z
// All angles and timings are game values (game-balance: animation feel), not measurements.
// ---------------------------------------------------------------------------

// Keys are dense on the snappy entry and the exit and sparse while the pose is held,
// which keeps the nine clips inside the 400 KB GLB budget.
export const POSE_TIMING = {
  duration: 3.6,
  at: [0, 0.06, 0.1, 0.14, 0.18, 0.22, 0.27, 0.35, 0.5, 0.65, 0.8, 0.87, 0.93, 1],
};

// Entry, hold and exit, as fractions of the clip. Body parts lag behind the hips a little
// (arms, then the head) so the pose snaps in like a whip instead of all at once.
const ENTER = [0.03, 0.22];
const EXIT = [0.84, 1.0];
const LAG = { core: 0, arm: 0.035, hand: 0.05, head: 0.06 };
const OVERSHOOT = 1.35; // easeOutBack strength

const easeOutBack = (t) => {
  const c = OVERSHOOT;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};

const groupOf = (pivot) =>
  pivot === 'Head' ? 'head' : pivot.startsWith('Hand') ? 'hand' : /Arm/.test(pivot) ? 'arm' : 'core';

/** 0 → 1 with overshoot on the way in, smooth 1 → 0 on the way out. */
function envelope(u, lag) {
  const t = Math.min(1, Math.max(0, (u - ENTER[0] - lag) / (ENTER[1] - ENTER[0])));
  const inside = t <= 0 ? 0 : easeOutBack(t);
  return inside * (1 - smooth(EXIT[0] + lag * 0.5, EXIT[1], u));
}

const scale3 = (v, k) => v && v.map((x) => x * k);
const add3 = (a, b) => (a ? (b ? a.map((x, i) => x + b[i]) : a) : b);

/**
 * Builds a pose(u) from a static target pose plus a small "held" motion while the pose lasts.
 * `delay` shifts the whole timing later (the second partner echoing the first one).
 */
export function strikePose(target, { hold = () => ({}), delay = 0 } = {}) {
  return (u) => {
    const out = {};
    const live = hold(u);
    for (const pivot of new Set([...Object.keys(target), ...Object.keys(live)])) {
      const e = envelope(u, delay + LAG[groupOf(pivot)]);
      const base = target[pivot] ?? {};
      const extra = live[pivot] ?? {};
      const r = add3(scale3(base.r, e), scale3(extra.r, e));
      const p = add3(scale3(base.p, e), scale3(extra.p, e));
      // Morph weights (hand shapes) follow the envelope without the overshoot.
      const m = base.m && Object.fromEntries(Object.entries(base.m).map(([k, w]) => [k, w * Math.min(1, Math.max(0, e))]));
      out[pivot] = { ...(r && { r }), ...(p && { p }), ...(m && { m }) };
    }
    return out;
  };
}

/** Mirror image of a pose: swaps left and right and flips the sideways rotations. */
export function mirrorPose(pose) {
  const out = {};
  for (const [pivot, v] of Object.entries(pose)) {
    const name = pivot.endsWith('_L') ? pivot.replace(/_L$/, '_R') : pivot.endsWith('_R') ? pivot.replace(/_R$/, '_L') : pivot;
    out[name] = { ...(v.r && { r: [v.r[0], -v.r[1], -v.r[2]] }), ...(v.p && { p: [-v.p[0], v.p[1], v.p[2]] }) };
  }
  return out;
}

/** Breathing and a slow menacing sway while the pose is held. */
const breathe = (phase = 0, sway = 2) => (u) => {
  const b = wave(u, 1, phase);
  const s = wave(u, 0.5, phase + 0.25);
  return {
    Hips: { p: [0, 0.008 * b, 0] },
    Torso: { r: [1.2 * b, sway * s, 0] },
    Head: { r: [-1 * b, 1.5 * s, 0] },
  };
};

// --- Solo poses ------------------------------------------------------------

/** Deep lunge close to the ground toward the viewer: the right hand reaches out, palm open; the left fist pulls back. */
const REACH = {
  Hips: { p: [0, -0.37, 0.12], r: [6, 16, 0] },
  Torso: { r: [34, 22, -6] },
  Head: { r: [-40, -18, 6] },
  UpperLeg_L: { r: [-88, -10, 12] },
  LowerLeg_L: { r: [104, 0, 0] },
  Foot_L: { r: [-22, 0, 0] },
  UpperLeg_R: { r: [50, -10, -14] },
  LowerLeg_R: { r: [10, 0, 0] },
  Foot_R: { r: [40, 0, 0] },
  UpperArm_R: { r: [-108, 0, 14] },
  LowerArm_R: { r: [-6, 0, 0] },
  Hand_R: { r: [-60, 0, 0] },
  UpperArm_L: { r: [48, 0, 34] },
  LowerArm_L: { r: [-84, 0, 0] },
  Hand_L: { r: [-20, 0, 0] },
};

/** Wide low stance: the left forearm stands up beside the head, the right forearm lies across the chest. */
const HORNS = {
  Hips: { p: [0.1, -0.2, 0], r: [0, 18, -4] },
  Torso: { r: [6, -14, -6] },
  Head: { r: [6, 4, -10] },
  UpperLeg_L: { r: [-30, 0, 26] },
  LowerLeg_L: { r: [62, 0, 0] },
  Foot_L: { r: [-24, 0, -14] },
  UpperLeg_R: { r: [6, 0, -40] },
  LowerLeg_R: { r: [6, 0, 0] },
  Foot_R: { r: [-6, 0, 34] },
  UpperArm_L: { r: [0, -34, 72] },
  LowerArm_L: { r: [0, 0, 104] },
  Hand_L: { r: [0, 0, -18], m: { horns: 1 } },
  UpperArm_R: { r: [-72, 18, 6] },
  LowerArm_R: { r: [0, 0, 106] },
  Hand_R: { r: [0, 0, 10] },
};

/** Sunk low on bent knees and arched far back, arms flung wide and low: a triumphant laugh. */
const LEAN = {
  Hips: { p: [0, -0.3, 0.16], r: [-14, 18, 0] },
  Torso: { r: [-32, -16, 12] },
  Head: { r: [10, -10, 14] },
  UpperLeg_L: { r: [-46, 0, 16] },
  LowerLeg_L: { r: [100, 0, 0] },
  Foot_L: { r: [-50, 0, -10] },
  UpperLeg_R: { r: [-8, 0, -18] },
  LowerLeg_R: { r: [86, 0, 0] },
  Foot_R: { r: [-70, 0, 14] },
  UpperArm_L: { r: [34, 0, 68] },
  LowerArm_L: { r: [-20, 0, 12] },
  Hand_L: { r: [0, 0, 34] },
  UpperArm_R: { r: [34, 0, -68] },
  LowerArm_R: { r: [-20, 0, -12] },
  Hand_R: { r: [0, 0, -34] },
};

// --- Duo poses (partner a in front or on the left, partner b behind or on the right) ---

/** Both hands frame a picture in front of the visor; the partner behind echoes it a beat later. */
const FRAME = {
  Hips: { p: [0, -0.04, 0], r: [0, -22, 0] },
  Torso: { r: [4, 18, -4] },
  Head: { r: [2, 6, -12] },
  UpperLeg_L: { r: [-14, 0, 8] },
  LowerLeg_L: { r: [18, 0, 0] },
  UpperLeg_R: { r: [4, 0, -10] },
  LowerLeg_R: { r: [6, 0, 0] },
  UpperArm_L: { r: [-78, 0, -14] },
  LowerArm_L: { r: [-82, 0, 0] },
  Hand_L: { r: [0, 70, 0] },
  UpperArm_R: { r: [-58, 0, 10] },
  LowerArm_R: { r: [-66, 0, 0] },
  Hand_R: { r: [0, -70, 0] },
};

/** Front partner leans back with crossed legs, one hand at the chin, the other across the waist. */
const LEAN_FRONT = {
  Hips: { p: [0.03, -0.03, -0.02], r: [0, -20, 8] },
  Torso: { r: [-12, 16, 10] },
  Head: { r: [-6, 4, 14] },
  UpperLeg_L: { r: [-12, 0, -12] },
  LowerLeg_L: { r: [22, 0, 0] },
  Foot_L: { r: [-8, 0, 8] },
  UpperLeg_R: { r: [0, 0, 4] },
  UpperArm_L: { r: [-66, 0, -22] },
  LowerArm_L: { r: [-112, 0, 0] },
  Hand_L: { r: [-20, 0, 0] },
  UpperArm_R: { r: [-24, 0, 18] },
  LowerArm_R: { r: [0, 0, 96] },
};

/** Back partner bends over the front one, a hand at its own chin, the other arm reaching around. */
const LEAN_BACK = {
  Hips: { p: [0, -0.02, 0], r: [0, 16, 0] },
  Torso: { r: [22, -8, -14] },
  Head: { r: [8, -6, -4] },
  UpperLeg_L: { r: [0, 0, 8] },
  UpperLeg_R: { r: [-10, 0, -6] },
  LowerLeg_R: { r: [10, 0, 0] },
  UpperArm_L: { r: [-62, 0, -6] },
  LowerArm_L: { r: [-118, 0, 0] },
  Hand_L: { r: [-16, 0, 0] },
  UpperArm_R: { r: [14, 0, -38] },
  LowerArm_R: { r: [-30, 0, 76] },
};

/**
 * The pair stands at three-quarters facing each other, a slightly in front and overlapping b.
 * Each raises the OUTER fist high above the head (a with the elbow bent, b almost straight);
 * a keeps the inner hand at the chest, b grips the helmet's brim. Heads tilt toward each other.
 */
const CROSS_A = {
  Hips: { p: [0.02, -0.03, 0], r: [0, 0, -3] },
  Torso: { r: [-8, -8, -6] },
  Head: { r: [16, 12, -14] },
  UpperLeg_L: { r: [-18, 0, -6] },
  LowerLeg_L: { r: [26, 0, 0] },
  Foot_L: { r: [-8, 0, 0] },
  UpperLeg_R: { r: [6, 0, -6] },
  LowerLeg_R: { r: [4, 0, 0] },
  UpperArm_R: { r: [-22, 0, -152] },
  LowerArm_R: { r: [-58, 0, 0] },
  Hand_R: { r: [-10, 0, 0] },
  UpperArm_L: { r: [-36, 0, -12] },
  LowerArm_L: { r: [-84, 0, 0] },
  Hand_L: { r: [0, 20, 0] },
};
const CROSS_B = {
  Hips: { p: [-0.02, -0.02, 0], r: [0, 0, 3] },
  Torso: { r: [-10, 10, 10] },
  Head: { r: [10, -12, 14] },
  UpperLeg_L: { r: [4, 0, 8] },
  LowerLeg_L: { r: [4, 0, 0] },
  UpperLeg_R: { r: [-14, 0, 6] },
  LowerLeg_R: { r: [20, 0, 0] },
  Foot_R: { r: [-6, 0, 0] },
  UpperArm_L: { r: [-10, 0, 168] },
  LowerArm_L: { r: [-18, 0, 0] },
  Hand_L: { r: [-8, 0, 0] },
  UpperArm_R: { r: [10, 30, -112] },
  LowerArm_R: { r: [-120, 0, -64] },
  Hand_R: { r: [4, 0, -10] },
};

/** Where each partner of a duo pose stands, relative to the pair's centre (meters, yaw in degrees). */
export const DUO_LAYOUT = {
  duo_frame: { a: { x: -0.2, z: 0.3, yaw: 0 }, b: { x: 0.55, z: -0.55, yaw: 0 } },
  duo_lean: { a: { x: 0.22, z: 0.3, yaw: 0 }, b: { x: -0.48, z: -0.35, yaw: 15 } },
  duo_cross: { a: { x: -0.26, z: 0.16, yaw: 40 }, b: { x: 0.34, z: -0.22, yaw: -40 } },
};

/** Every pose clip: name, description (pt-BR, for the manifest) and pose(u). */
export const POSES = [
  { name: 'pose_reach', label: 'Pose: avanço com a mão estendida', pose: strikePose(REACH, { hold: breathe(0, 1.5) }) },
  { name: 'pose_horns', label: 'Pose: base larga, antebraço erguido ao lado do capacete', pose: strikePose(HORNS, { hold: breathe(0.1) }) },
  { name: 'pose_lean', label: 'Pose: inclinado para trás com os braços abertos', pose: strikePose(LEAN, { hold: breathe(0.2, 3) }) },
  { name: 'duo_frame_a', label: 'Pose em dupla (frente): enquadra com as mãos', pose: strikePose(FRAME, { hold: breathe(0) }) },
  { name: 'duo_frame_b', label: 'Pose em dupla (atrás): repete o enquadramento em eco', pose: strikePose(mirrorPose(FRAME), { hold: breathe(0.3), delay: 0.06 }) },
  { name: 'duo_lean_a', label: 'Pose em dupla (frente): recostada, mão no queixo', pose: strikePose(LEAN_FRONT, { hold: breathe(0) }) },
  { name: 'duo_lean_b', label: 'Pose em dupla (atrás): debruçado sobre o parceiro', pose: strikePose(LEAN_BACK, { hold: breathe(0.4), delay: 0.03 }) },
  { name: 'duo_cross_a', label: 'Pose em dupla (esquerda, à frente): punho de fora erguido com o cotovelo dobrado', pose: strikePose(CROSS_A, { hold: breathe(0) }) },
  { name: 'duo_cross_b', label: 'Pose em dupla (direita, atrás): punho de fora erguido reto, mão na aba do capacete', pose: strikePose(CROSS_B, { hold: breathe(0.5), delay: 0.03 }) },
];
