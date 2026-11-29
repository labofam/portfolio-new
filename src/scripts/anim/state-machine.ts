/**
 * Character state machine (§7C). The brain. It consumes the movement
 * signal + the current section + the clock, and emits one Skeleton per
 * frame plus a readable state name. It owns every TIME-BASED behaviour —
 * the hero intro, the recovery sequence, idle breathing, secondary actions
 * (stretch/drink) with cooldowns, and section poses — while deferring to
 * the scroll-driven gait whenever the visitor is actually moving.
 *
 * The split is the whole design (§3): moving = a function of scroll
 * (reversible, deterministic); stopped/arriving = a clock-driven routine.
 * Nothing here knows how the figure is drawn.
 */
import type { MovementState } from "./movement";
import type { Facing, Skeleton } from "./skeleton";
import { GAITS, NEUTRAL, POSES, gaitSkeleton, easeInOut, lerpGait, lerpSkeleton } from "./skeleton";
import type { GaitConfig } from "./skeleton";

export interface AnimOutput {
  skeleton: Skeleton; // drives the SVG renderer (procedural placeholder)
  state: string; // readable label for the playground / debugging
  facing: Facing;
  // Drives the sprite renderer (drawn frames). `clip` is the stable
  // animation name = an asset folder (idle/walk/jog/run/sprint/recovery/
  // intro/stretch/drink/pose-<section>); `clipTime` is 0..1 progress —
  // the loop phase for cyclic clips, or elapsed/duration for one-shots.
  clip: string;
  clipTime: number;
  // Seconds since the current clip began (resets when the clip changes).
  // Lets a time-driven clip play at a fixed fps from its first frame.
  clipElapsed: number;
}

const seqDuration = (steps: Step[]) =>
  steps.reduce((d, s) => d + s.blendMs + (s.holdMs === Infinity ? 0 : s.holdMs), 0);

interface Step {
  pose: Skeleton;
  blendMs: number; // time to blend in from the previous skeleton
  holdMs: number; // time to hold after blending (Infinity = until interrupted)
  breatheAmp?: number; // vertical breathing while holding
  breathePeriod?: number; // seconds per breath
}

// Timing knobs (ms). Exposed so the playground can surface them later.
const MOVE_BLEND_MS = 260;
const REST_TAU = 0.18; // seconds; approach time-constant toward the rest pose
const IDLE_SECONDARY_DELAY = 6000; // idle this long before a secondary action
const SECONDARY_COOLDOWN = 11000; // min gap between secondary actions

const breath = (now: number, amp: number, periodS: number) =>
  Math.sin((now / 1000) * ((Math.PI * 2) / periodS)) * amp;

// ── Routines ──
const recoverySteps = (): Step[] => [
  { pose: NEUTRAL, blendMs: 220, holdMs: 120 }, // decelerate, plant
  { pose: POSES.handsOnKnees, blendMs: 440, holdMs: 1900, breatheAmp: 2.6, breathePeriod: 1.15 },
  { pose: POSES.stand, blendMs: 560, holdMs: 0 }, // stand upright -> rest
];
const stretchSteps = (): Step[] => [
  { pose: POSES.stretch, blendMs: 420, holdMs: 1400, breatheAmp: 0.6, breathePeriod: 3 },
  { pose: POSES.stand, blendMs: 400, holdMs: 0 },
];
const drinkSteps = (): Step[] => [
  { pose: POSES.drink, blendMs: 420, holdMs: 1500, breatheAmp: 0.5, breathePeriod: 3 },
  { pose: POSES.stand, blendMs: 400, holdMs: 0 },
];
const introSteps = (): Step[] => [
  { pose: POSES.stand, blendMs: 300, holdMs: 500, breatheAmp: 1.0, breathePeriod: 3.2 },
  { pose: POSES.stretch, blendMs: 520, holdMs: 1200, breatheAmp: 0.5, breathePeriod: 3 },
  { pose: POSES.stand, blendMs: 380, holdMs: 350 },
  { pose: POSES.ready, blendMs: 440, holdMs: Infinity, breatheAmp: 0.8, breathePeriod: 2.4 },
];

// Recovery is EARNED, not played on every stop. Moving builds "effort"
// (seconds of jogging; walking counts for much less); stopping with enough
// effort bends him over to catch his breath, otherwise he simply settles.
const EFFORT_RATE: Record<string, number> = { walk: 0.25, jog: 1, run: 1.5, sprint: 2 };
const EFFORT_FOR_RECOVERY = 4.0; // ~4s of jogging; sections are far apart now, so he is not winded at every stop
const EFFORT_DECAY = 0.4; // effort lost per second while resting
// He must stay stopped this long before bending over, so a brief pause
// between scroll flicks does not flash the recovery and snap back.
const RECOVERY_DELAY_MS = 250;

type Mode = "intro" | "move" | "recover" | "secondary" | "rest";

export interface StateMachineOpts {
  /**
   * Seconds a drawn one-shot clip takes (frames / fps), or undefined when
   * there is no drawn clip (SVG mode, or no frames yet). Routines then use
   * their built-in timings.
   */
  clipDuration?: (clip: string) => number | undefined;
}

// Routine label -> the clip (asset folder) it plays.
const clipForLabel = (label: string) => (label === "HERO_INTRO" ? "intro" : label.toLowerCase());

export function createStateMachine(opts: StateMachineOpts = {}) {
  let mode: Mode = "rest";
  let current: Skeleton = { ...NEUTRAL }; // last emitted skeleton
  let facing: Facing = "forward";
  let section: string | null = null;

  // Sequence player state.
  let steps: Step[] = [];
  let stepIdx = 0;
  let stepStart = 0;
  let stepFrom: Skeleton = { ...NEUTRAL };
  let onSeqDone: (() => void) | null = null;
  let seqLabel = "";
  let seqStart = 0; // whole-sequence start (for one-shot clip progress)
  let seqDur = 1;
  let lastClip = ""; // for clipElapsed: when the emitted clip last changed
  let clipStart = 0;

  // Move state.
  let gaitCfg: GaitConfig = { ...GAITS.walk };
  let moveBlendFrom: Skeleton = { ...NEUTRAL };
  let moveBlendStart = 0;

  // Rest state.
  let restBase: Skeleton = { ...NEUTRAL };
  let idleSince = 0;
  let secondaryCooldownUntil = 0;
  let lastSecondary = "";
  let effort = 0; // see EFFORT_* above
  let recoverAt: number | null = null; // when a pending recovery should start

  function startSeq(mNode: Mode, label: string, s: Step[], now: number, done: () => void) {
    // With drawn art, a routine lasts exactly as long as its clip (frames /
    // fps), so any number of frames just works. Scale every finite blend
    // and hold by one factor, keeping the routine's internal rhythm. An
    // open-ended hold (the intro's "ready", until the first scroll) stays
    // open; only its lead-in is fitted to the clip.
    const clipSec = opts.clipDuration?.(clipForLabel(label));
    const base = seqDuration(s);
    if (clipSec && clipSec > 0 && base > 0) {
      const k = (clipSec * 1000) / base;
      s = s.map((st) => ({
        ...st,
        blendMs: st.blendMs * k,
        holdMs: st.holdMs === Infinity ? Infinity : st.holdMs * k,
      }));
    }

    mode = mNode;
    seqLabel = label;
    steps = s;
    stepIdx = 0;
    stepStart = now;
    stepFrom = current;
    onSeqDone = done;
    seqStart = now;
    seqDur = seqDuration(s) || 1;
  }

  function toRest(now: number) {
    mode = "rest";
    restBase = current;
    idleSince = now;
  }

  function toMove(now: number) {
    mode = "move";
    moveBlendFrom = current;
    moveBlendStart = now;
  }

  function tickSeq(now: number): Skeleton {
    const step = steps[stepIdx];
    const t = now - stepStart;
    const amp = step.breatheAmp ?? 0;
    const per = step.breathePeriod ?? 3.2;
    const target: Skeleton = amp
      ? { ...step.pose, bob: step.pose.bob + breath(now, amp, per) }
      : step.pose;

    if (t < step.blendMs) {
      return lerpSkeleton(stepFrom, target, easeInOut(t / step.blendMs));
    }
    // Holding.
    if (step.holdMs !== Infinity && t >= step.blendMs + step.holdMs) {
      // Advance to the next step, or finish the sequence.
      if (stepIdx < steps.length - 1) {
        stepIdx++;
        stepStart = now;
        stepFrom = current;
        return current;
      }
      const done = onSeqDone;
      onSeqDone = null;
      if (done) done();
      return current;
    }
    return target;
  }

  function maybeSecondary(now: number) {
    if (section) return; // at a station he holds the section pose
    if (recoverAt !== null) return; // a recovery is about to play
    if (now < secondaryCooldownUntil) return;
    if (now - idleSince < IDLE_SECONDARY_DELAY) return;
    const pick = lastSecondary === "STRETCH" ? "DRINK" : Math.random() < 0.5 ? "STRETCH" : "DRINK";
    lastSecondary = pick;
    secondaryCooldownUntil = now + SECONDARY_COOLDOWN;
    startSeq("secondary", pick, pick === "STRETCH" ? stretchSteps() : drinkSteps(), now, () => toRest(now));
  }

  // `pose` is the section pose to hold, or null to stand.
  function tickRest(now: number, dt: number, pose: string | null): Skeleton {
    const target = pose ? (POSES[pose] ?? POSES.stand) : POSES.stand; // a stop with no pose yet just stands
    const k = 1 - Math.exp(-Math.max(1e-3, dt) / REST_TAU);
    restBase = lerpSkeleton(restBase, target, k);
    const amp = pose ? 0.7 : 1.1;
    const per = pose ? 3 : 3.2;
    const b = breath(now, amp, per);
    maybeSecondary(now);
    return { ...restBase, bob: restBase.bob + b, torso: restBase.torso + b * 0.25 };
  }

  function update(mv: MovementState, sect: string | null, now: number, dt: number): AnimOutput {
    const sectionChanged = sect !== section;
    section = sect;

    // Facing only tracks while moving, so a pose never flips underfoot.
    if (mv.moving) facing = mv.dir === -1 ? "backward" : "forward";

    // Starting to move interrupts any stationary behaviour (including the
    // tail of the intro once he is in the ready stance).
    if (mv.moving && mode !== "move") {
      toMove(now);
      recoverAt = null; // moving again cancels a pending recovery
    }

    let out: Skeleton = current;
    let label = "IDLE";
    let clip = "idle";
    let clipTime = 0;
    const seqProgress = () => Math.min(1, Math.max(0, (now - seqStart) / seqDur));

    // The resting frame: stand, or hold the section pose (but not while a
    // recovery is pending, so he does not pose, bend, then pose again).
    const restFrame = () => {
      if (sectionChanged) idleSince = now; // re-arm the secondary timer
      const pose = section && recoverAt === null ? section : null;
      out = tickRest(now, dt, pose);
      label = pose ? "SECTION_POSE" : "IDLE";
      clip = pose ? `pose-${pose}` : "idle";
      clipTime = (now / 1000 / (pose ? 3 : 3.2)) % 1; // breathing loop phase
    };

    switch (mode) {
      case "intro": {
        out = tickSeq(now);
        label = "HERO_INTRO";
        clip = "intro";
        clipTime = seqProgress();
        break;
      }
      case "move": {
        gaitCfg = lerpGait(gaitCfg, GAITS[mv.gait === "idle" ? "walk" : mv.gait], 0.12);
        const g = gaitSkeleton(gaitCfg, mv.phase);
        const bt = (now - moveBlendStart) / MOVE_BLEND_MS;
        out = bt < 1 ? lerpSkeleton(moveBlendFrom, g, easeInOut(bt)) : g;
        label = mv.gait.toUpperCase();
        clip = mv.gait === "idle" ? "walk" : mv.gait;
        clipTime = mv.phase; // cyclic
        effort += dt * (EFFORT_RATE[mv.gait] ?? 0);
        if (!mv.moving) {
          // Stopped. With enough effort, schedule a recovery; otherwise he
          // just settles. Either way he eases to a stand right away.
          if (effort >= EFFORT_FOR_RECOVERY) recoverAt = now + RECOVERY_DELAY_MS;
          toRest(now);
          restFrame();
        }
        break;
      }
      case "recover": {
        out = tickSeq(now);
        label = "RECOVERY";
        clip = "recovery";
        clipTime = seqProgress();
        break;
      }
      case "secondary": {
        out = tickSeq(now);
        label = seqLabel;
        clip = seqLabel.toLowerCase(); // "stretch" | "drink"
        clipTime = seqProgress();
        break;
      }
      default: {
        // rest
        if (recoverAt !== null && now >= recoverAt) {
          // Stayed stopped long enough: bend over and catch his breath.
          recoverAt = null;
          effort = 0;
          startSeq("recover", "RECOVERY", recoverySteps(), now, () => toRest(now));
          out = current;
          label = "RECOVERY";
          clip = "recovery";
          clipTime = 0;
        } else {
          if (recoverAt === null) effort = Math.max(0, effort - EFFORT_DECAY * dt);
          restFrame();
        }
        break;
      }
    }

    if (clip !== lastClip) {
      lastClip = clip;
      clipStart = now;
    }

    current = out;
    return { skeleton: out, state: label, facing, clip, clipTime, clipElapsed: (now - clipStart) / 1000 };
  }

  // ── Imperative hooks for the playground ──
  function playIntro(now: number) {
    startSeq("intro", "HERO_INTRO", introSteps(), now, () => toRest(now));
  }
  function trigger(name: "recovery" | "stretch" | "drink" | "intro" | "idle", now: number) {
    if (name === "intro") return playIntro(now);
    if (name === "idle") {
      recoverAt = null;
      return toRest(now);
    }
    if (name === "recovery") {
      recoverAt = null;
      effort = 0;
      return startSeq("recover", "RECOVERY", recoverySteps(), now, () => toRest(now));
    }
    const pick = name === "stretch" ? "STRETCH" : "DRINK";
    startSeq("secondary", pick, name === "stretch" ? stretchSteps() : drinkSteps(), now, () => toRest(now));
  }
  function setSection(id: string | null) {
    section = id;
  }
  function reset(now: number) {
    mode = "rest";
    current = { ...NEUTRAL };
    restBase = { ...NEUTRAL };
    section = null;
    idleSince = now;
    facing = "forward";
    effort = 0;
    recoverAt = null;
  }

  return { update, trigger, playIntro, setSection, reset };
}
