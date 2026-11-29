/**
 * Movement controller (§7B). Turns a stream of scroll deltas into a
 * smoothed speed, a gait tier, a stride cadence, a direction, and a
 * reliable moving/stopped signal. It does not know where the deltas come
 * from: real scroll on the site, or the playground's velocity simulator,
 * both call update(dy, dt).
 *
 * Two ideas keep the gait looking natural:
 *
 * 1. MOMENTUM. Gait above a walk follows `drive`, a slow-attack version of
 *    the scroll speed: it climbs over about a second of sustained scrolling
 *    and falls away quicker. So a flick stays a walk, steady scrolling
 *    builds into a jog, and only faster and longer scrolling reaches a run
 *    and then a sprint. Walking still answers instantly.
 *
 * 2. CADENCE LADDER. How fast the legs cycle is NOT scroll distance. It is
 *    a bounded, rising ladder (cycles per second) that climbs across the
 *    gaits and joins up at each switch. The screen redraws at 60 Hz, so a
 *    cycle tied to raw scroll speed quickly outruns what can be drawn and
 *    turns into strobing. A bounded cadence stays readable at any scroll
 *    speed; the world simply moves faster than the legs, like a game.
 */
import type { Gait } from "./skeleton";
import { PX_PER_CYCLE } from "./skeleton";
import { capGait } from "./config";

export interface MovementState {
  gait: Gait;
  speed: number; // smoothed |velocity|, px/s (answers instantly)
  drive: number; // momentum: slow-attack speed, px/s (picks the gait above walk)
  cadence: number; // stride cycles per second right now (0 when stopped)
  sustain: number; // seconds of continuous scrolling (lifts slow scrolling to a jog)
  dir: 1 | -1; // last committed travel direction (+ = forward/right)
  moving: boolean;
  phase: number; // continuous gait-cycle position in [0,1), time-driven
}

// ── Gait tiers on momentum (px/s). Entry (speeding up) is higher than exit
// (slowing down) so a tier does not flicker on its boundary. ──
const TIERS: { gait: Gait; enter: number; exit: number }[] = [
  { gait: "sprint", enter: 2400, exit: 2000 },
  { gait: "run", enter: 1100, exit: 900 },
  { gait: "jog", enter: 450, exit: 340 },
  { gait: "walk", enter: 40, exit: 22 },
];
const MOVING_EXIT = 18; // below this smoothed speed he is stopped

// ── Cadence ladder, in stride cycles per second. ──
// Walk keeps the original feel: one cycle per PX_PER_CYCLE of scroll, so the
// legs track the scroll exactly, but never faster than WALK_MAX. Jog, run and
// sprint ramp linearly across their band of `drive`, rising continuously
// from one gait to the next. Retune by feel: raise to speed the legs up,
// lower to slow them down. (A 12-frame cycle shows frames at 12 x cycles/s.)
const WALK_MIN = 0.25;
const WALK_MAX = 1.1; // reached at about 200 px/s, so normal scrolling is unchanged
const LADDER: Partial<Record<Gait, { from: number; to: number; bandTop: number }>> = {
  jog: { from: 0.95, to: 1.2, bandTop: 1100 }, // bandTop = where the next gait starts
  run: { from: 1.2, to: 1.5, bandTop: 2400 },
  sprint: { from: 1.5, to: 1.85, bandTop: 3600 },
};

// ── Momentum timing (seconds). ──
const DRIVE_RISE_TAU = 1.0; // how slowly momentum builds when you speed up
const DRIVE_FALL_TAU = 0.3; // how quickly it fades when you slow down
// A faster gait must be earned for this long before he switches up, so a
// brief hard flick does not make him jolt into a jog and straight back.
const UPGRADE_HOLD = 0.15;

// ── Endurance: time on the move, not just speed. ──
// Keep scrolling, even slowly, and after JOG_AFTER seconds he settles into a
// jog; speed can then lift him to run and sprint from there, and slowing
// down brings him back to a jog, not a walk, while you keep going.
const JOG_AFTER = 3.0;
// A pause shorter than this keeps everything: the build-up AND the exact
// stride position (stop on frame 4, carry on from frame 5). A longer stop is
// a real stop: the build-up resets and the stride starts again at frame 1.
const WARM_WINDOW = 1.2;
// Cadence eases toward its target, so a change of gait never jumps the legs.
const CADENCE_TAU = 0.15;

const VEL_SMOOTH = 0.2; // EMA on velocity
const DIR_DEADZONE = 0.5; // px/frame; ignore sub-pixel jitter when facing

export interface MovementOpts {
  pxPerCycle?: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const rank = (g: Gait) => ({ idle: 0, walk: 1, jog: 2, run: 3, sprint: 4 })[g];

export function createMovementController(opts: MovementOpts = {}) {
  const pxPerCycle = opts.pxPerCycle ?? PX_PER_CYCLE;
  let vel = 0; // smoothed signed velocity, px/s
  let drive = 0; // momentum, px/s
  let gait: Gait = "idle";
  let dir: 1 | -1 = 1;
  let phase = 0;
  let upHold = 0; // seconds a faster gait has been wanted (see UPGRADE_HOLD)
  let sustain = 0; // seconds of continuous scrolling (see JOG_AFTER)
  let stillTime = 0; // seconds stopped since he last moved (see WARM_WINDOW)
  let cadenceNow = 0; // eased cadence, cycles per second

  // Highest tier whose ENTER we clear; stay in the current tier until we
  // drop under its EXIT (clean hysteresis).
  function tierFor(value: number, cur: Gait): Gait {
    for (const t of TIERS) {
      const threshold = cur === t.gait ? t.exit : t.enter;
      if (value >= threshold) return t.gait;
    }
    return "idle";
  }

  function cadenceFor(g: Gait, speed: number): number {
    if (g === "idle") return 0;
    if (g === "walk") return clamp(speed / pxPerCycle, WALK_MIN, WALK_MAX);
    const band = LADDER[g];
    if (!band) return WALK_MAX;
    const t = TIERS.find((x) => x.gait === g)!;
    const k = clamp((drive - t.enter) / (band.bandTop - t.enter), 0, 1);
    return band.from + (band.to - band.from) * k;
  }

  function update(dy: number, dt: number): MovementState {
    const safeDt = Math.max(1e-3, dt);
    const instV = dy / safeDt; // px/s, signed
    vel += (instV - vel) * VEL_SMOOTH;
    const speed = Math.abs(vel);

    // Momentum: slow to build, quicker to fade.
    const tau = speed > drive ? DRIVE_RISE_TAU : DRIVE_FALL_TAU;
    drive += (speed - drive) * (1 - Math.exp(-safeDt / tau));

    // Walking answers instantly to the real speed; anything faster needs
    // the momentum to have built up. Below the floor he is stopped.
    const walking = speed >= (gait === "idle" ? TIERS[3].enter : TIERS[3].exit);
    const byDrive = tierFor(drive, gait);
    let next: Gait = walking ? "walk" : "idle";
    if (walking && rank(byDrive) > rank(next)) next = byDrive;
    if (speed < MOVING_EXIT) next = "idle";

    // Endurance. Starting again after a real stop begins a fresh run at
    // frame 1; a short pause carries straight on. Sustained scrolling lifts
    // the floor to a jog even when the scroll itself stays slow.
    if (next !== "idle") {
      if (stillTime > WARM_WINDOW) {
        sustain = 0;
        phase = 0;
        cadenceNow = 0;
      }
      stillTime = 0;
      sustain += safeDt;
      if (sustain >= JOG_AFTER && rank(next) < rank("jog")) next = "jog";
    } else {
      stillTime += safeDt;
    }

    // Hold an upgrade back until it has lasted UPGRADE_HOLD; slowing down
    // and stopping stay immediate.
    if (rank(next) > rank(gait) && gait !== "idle") {
      upHold += safeDt;
      if (upHold < UPGRADE_HOLD) next = gait;
    } else {
      upHold = 0;
    }

    gait = capGait(next);
    const moving = gait !== "idle";

    if (dy > DIR_DEADZONE) dir = 1;
    else if (dy < -DIR_DEADZONE) dir = -1;

    // The stride advances with TIME at the gait's cadence, always forward
    // (the mirror alone turns him around for scrolling up).
    if (!moving) {
      cadenceNow = 0;
    } else {
      const target = cadenceFor(gait, speed);
      // Start at the target (walking answers instantly); ease changes after.
      cadenceNow =
        cadenceNow === 0 ? target : cadenceNow + (target - cadenceNow) * (1 - Math.exp(-safeDt / CADENCE_TAU));
      phase = (phase + cadenceNow * safeDt) % 1;
    }

    return { gait, speed, drive, cadence: cadenceNow, sustain, dir, moving, phase };
  }

  function reset() {
    vel = 0;
    drive = 0;
    gait = "idle";
    phase = 0;
    upHold = 0;
    sustain = 0;
    stillTime = 0;
    cadenceNow = 0;
  }

  return { update, reset };
}
