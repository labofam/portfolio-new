/**
 * The skeleton model — the shared vocabulary of the animation engine.
 *
 * A Skeleton is one frozen arrangement of the figure: joint angles (deg)
 * plus two vertical offsets. EVERYTHING the character does resolves to a
 * Skeleton — a gait frame, a section pose, a mid-transition blend — and
 * the renderer's only job is to apply one to the SVG. This keeps the
 * behaviour logic (state machine) completely independent of the artwork
 * (renderer), per the §7 architecture: swap the drawing later, keep the
 * brain.
 *
 * Geometry matches Character.astro / scripts/character.ts exactly:
 *   hip 60,108 · knee 60,150 · shoulder 60,70 · feet y≈191 · viewBox 120×192
 */

export type Facing = "forward" | "backward";

export interface Skeleton {
  legF: number; // front thigh rotation about the hip
  legB: number; // back thigh
  shinF: number; // front shin about the knee
  shinB: number; // back shin
  armF: number; // front arm about the shoulder
  armB: number; // back arm
  torso: number; // torso lean about the hip (+ = forward, toward the nose)
  bob: number; // vertical offset of the whole figure, − = up (run bounce)
  lift: number; // vertical offset, + = down (seated / crouch)
}

/** Standing neutral. Shins keep a hair of bend so knees never hyperextend. */
export const NEUTRAL: Skeleton = {
  legF: 0,
  legB: 0,
  shinF: 4,
  shinB: 4,
  armF: 0,
  armB: 0,
  torso: 0,
  bob: 0,
  lift: 0,
};

export const sk = (p: Partial<Skeleton>): Skeleton => ({ ...NEUTRAL, ...p });

// ── Gaits (§2). Amplitude + lean grow with speed; the cycle phase is
// driven by scroll DISTANCE elsewhere, so a faster scroll also raises
// cadence. Walk and run match the values already shipping on the live
// site; jog sits between, sprint beyond. ──
export type Gait = "idle" | "walk" | "jog" | "run" | "sprint";

export interface GaitConfig {
  thigh: number;
  knee: number;
  arm: number;
  bob: number;
  tilt: number; // constant forward lean held through the gait
}

export const GAITS: Record<Exclude<Gait, "idle">, GaitConfig> = {
  walk: { thigh: 18, knee: 22, arm: 14, bob: 2.0, tilt: 2 },
  jog: { thigh: 26, knee: 30, arm: 20, bob: 3.2, tilt: 5 },
  run: { thigh: 34, knee: 36, arm: 27, bob: 4.2, tilt: 9 },
  sprint: { thigh: 41, knee: 43, arm: 33, bob: 4.8, tilt: 14 },
};

const TAU = Math.PI * 2;

/** Distance of scroll (px) that advances the gait through one full cycle. */
export const PX_PER_CYCLE = 180;

/**
 * A gait frame as a Skeleton. `phase` is the continuous cycle position in
 * [0,1); signed advance elsewhere means scroll-up rewinds the stride.
 */
export function gaitSkeleton(cfg: GaitConfig, phase: number): Skeleton {
  const a = phase * TAU;
  const s = Math.sin(a);
  const s2 = Math.sin(a + Math.PI);
  return {
    legF: cfg.thigh * s,
    legB: cfg.thigh * s2,
    // Knee bends most as its leg swings back (sin < 0).
    shinF: Math.max(0, -s) * cfg.knee + 4,
    shinB: Math.max(0, -s2) * cfg.knee + 4,
    // Arms swing opposite their same-side leg.
    armF: -cfg.arm * s,
    armB: -cfg.arm * s2,
    torso: cfg.tilt,
    bob: -Math.abs(s) * cfg.bob, // two bobs per stride
    lift: 0,
  };
}

/** Blend two gait configs (smooth accel/decel between tiers). */
export function lerpGait(a: GaitConfig, b: GaitConfig, t: number): GaitConfig {
  const L = (x: number, y: number) => x + (y - x) * t;
  return {
    thigh: L(a.thigh, b.thigh),
    knee: L(a.knee, b.knee),
    arm: L(a.arm, b.arm),
    bob: L(a.bob, b.bob),
    tilt: L(a.tilt, b.tilt),
  };
}

/** Field-wise blend between two skeletons. */
export function lerpSkeleton(a: Skeleton, b: Skeleton, t: number): Skeleton {
  const L = (x: number, y: number) => x + (y - x) * t;
  return {
    legF: L(a.legF, b.legF),
    legB: L(a.legB, b.legB),
    shinF: L(a.shinF, b.shinF),
    shinB: L(a.shinB, b.shinB),
    armF: L(a.armF, b.armF),
    armB: L(a.armB, b.armB),
    torso: L(a.torso, b.torso),
    bob: L(a.bob, b.bob),
    lift: L(a.lift, b.lift),
  };
}

// ── Pose library (§3, §4, §5). Static skeletons the state machine holds
// and blends toward. Section poses carry over the values already tuned on
// the live site; the recovery/intro poses are new and meant to be dialled
// in from the playground. ──
export const POSES: Record<string, Skeleton> = {
  // Section poses (§5) — reached when stopped at a station.
  workbench: sk({ legF: -7, legB: 8, shinF: 5, shinB: 5, armF: -165, armB: -150, torso: -6 }),
  desk: sk({ legF: 5, legB: -5, shinF: 6, shinB: 6, armF: -128, armB: 18, torso: -11 }),
  shelf: sk({ legF: -6, legB: 10, shinF: 4, shinB: 7, armF: -150, armB: -12, torso: -9 }),
  trail: sk({ legF: -15, legB: 15, shinF: 6, shinB: 10, armF: 22, armB: 26, torso: 2 }),
  bench: sk({ legF: 74, legB: 70, shinF: 74, shinB: 78, armF: -118, armB: 66, torso: 10, lift: 34 }),
  door: sk({ legF: -8, legB: 11, shinF: 4, shinB: 6, armF: 64, armB: -18, torso: -3 }),

  // Behaviour poses (§3, §4) — new, tune from the playground.
  stand: sk({}),
  // Recovery: bent forward, hands dropped toward the knees, catching breath.
  handsOnKnees: sk({ legF: -6, legB: 14, shinF: 16, shinB: 18, armF: 34, armB: 40, torso: 46, lift: 10 }),
  // Overhead stretch (hero intro + idle secondary).
  stretch: sk({ legF: -7, legB: 8, shinF: 5, shinB: 5, armF: -165, armB: -150, torso: -6 }),
  // Drink: front hand to mouth, head tipped back.
  drink: sk({ legF: 5, legB: -5, shinF: 6, shinB: 6, armF: -128, armB: 18, torso: -11 }),
  // Ready: slight crouch, arms drawn back — anticipation before the first run.
  ready: sk({ legF: -14, legB: 16, shinF: 12, shinB: 8, armF: 20, armB: 30, torso: 8, lift: 2 }),
};

/** Ease in-out cubic — the default for pose transitions. */
export const easeInOut = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
