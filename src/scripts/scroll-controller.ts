/**
 * Scroll controller (§2, §6, §10). Turns scroll POSITION and VELOCITY
 * into the §6.1 frame-state, every animation frame. This is scroll-
 * LINKED, not scroll-triggered: no IntersectionObserver, no timeline.
 * It also moves the camera — the world translates, the character never
 * does (§2 camera-follow). It knows nothing about how the character is
 * drawn; it just emits state through `onFrame`.
 *
 * The loop only ever writes transform and opacity (§10), reads scroll
 * once per frame, and pauses when the tab is hidden.
 */

import type { CharState, Facing, FrameState } from "./character";

// ─────────────────────────────────────────────────────────────
// TUNING (§6.4). Frames per pixel of scroll governs perceived
// smoothness, not fps. One locomotion gait now: a jog. The §14 open
// item to settle by feel.
// ─────────────────────────────────────────────────────────────
export const SCROLL_PX_PER_JOG_FRAME = 30; // one run-cycle frame per 30px
const WORLD_PX_PER_SCROLL_PX = 1; // ten px of scroll -> ten px of world

// One gait: any real movement runs (jogs); below this he stops. No slow
// walk (Ammar's call). px/s of scroll speed.
const V_IDLE = 40;
// Debounce so the jog does not flicker on/off at the threshold.
const STATE_MIN_DWELL_MS = 110;
const VEL_SMOOTH = 0.2;
const FACING_DEADZONE = 0.6; // px/frame; ignore sub-pixel jitter

interface StationRef {
  id: string;
  x: number; // world position in px (matches the station's CSS left)
  el?: Element; // the scene element (carried by the world)
  // The scroll zone the section owns, in px before/after its arrival. When
  // given, the section is "reached" for the whole zone (its content plays
  // and he holds its pose), not just near the arrival point.
  before?: number;
  after?: number;
}

interface Opts {
  worldEl: HTMLElement;
  heroEl?: HTMLElement | null;
  onFrame: (fs: FrameState) => void;
  // Proximity/arrival (§7.2). Stations in world coords + the character's
  // fixed screen x; the controller reports which station is reached.
  stations?: StationRef[];
  charEl?: Element | null;
  onActiveStation?: (id: string | null) => void;
}

// A station is "reached" once it is within this screen distance of the
// character. Fraction of viewport width.
const PROXIMITY = 0.2;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function createScrollController({
  worldEl,
  heroEl,
  onFrame,
  stations,
  charEl,
  onActiveStation,
}: Opts) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Character screen x, measured once and on resize (no per-frame layout
  // reads in the loop). Falls back to a third from the left.
  let charScreenX = window.innerWidth * 0.33;
  const measureChar = () => {
    if (charEl) {
      const r = charEl.getBoundingClientRect();
      charScreenX = r.left + r.width / 2;
    }
  };
  measureChar();
  let lastActive: string | null = null;

  // Reduced motion is a real version, not a degradation (§9): a static
  // figure, no scroll-linked movement, world and copy at rest.
  if (reduce) {
    onFrame({ state: "idle", frame: 0, poseId: null, facing: "forward" });
    return { stop() {} };
  }

  const getY = () => window.scrollY || document.documentElement.scrollTop || 0;
  const vh = () => window.innerHeight || 1;

  let lastY = getY();
  let lastT = performance.now();
  let vel = 0;
  let state: CharState = "idle";
  let pending: CharState = "idle";
  let pendingSince = lastT;
  let facing: Facing = "forward";
  let cyclePos = 0; // continuous frame position within the walk/run cycle
  let idlePhase = 0;
  let raf = 0;
  let running = true;

  // Hysteresis: leaving a faster gait needs a clear drop, so the state
  // does not chatter when speed hovers on a threshold.
  const targetState = (speed: number, cur: CharState): CharState => {
    // Hysteresis: start the jog a bit above idle, hold it until nearly stopped.
    if (cur === "run") return speed > V_IDLE ? "run" : "idle";
    return speed > V_IDLE * 1.5 ? "run" : "idle";
  };

  function tick(t: number) {
    const y = getY();
    const dt = Math.max(1, t - lastT) / 1000;
    const dy = y - lastY;

    // Velocity, smoothed.
    vel += (dy / dt - vel) * VEL_SMOOTH;
    const speed = Math.abs(vel);

    // State: hysteresis target, committed only after a min dwell.
    const tgt = targetState(speed, state);
    if (tgt !== pending) {
      pending = tgt;
      pendingSince = t;
    }
    if (pending !== state && t - pendingSince >= STATE_MIN_DWELL_MS) state = pending;

    // Facing follows travel direction; held through sub-pixel jitter.
    if (dy > FACING_DEADZONE) facing = "forward";
    else if (dy < -FACING_DEADZONE) facing = "backward";

    // Frame position, a function of scroll distance (walk/run) or a slow
    // clock (idle). Signed accumulation makes scroll-up reverse the gait.
    let frame: number;
    if (state === "idle") {
      idlePhase = (idlePhase + dt / 2.8) % 1;
      frame = idlePhase;
    } else {
      // Jogging: advance the 6-frame run cycle by scroll distance, signed
      // so scroll-up reverses the gait.
      const cycle = 6;
      cyclePos = (cyclePos + dy / SCROLL_PX_PER_JOG_FRAME) % cycle;
      if (cyclePos < 0) cyclePos += cycle;
      frame = cyclePos;
    }

    // Camera-follow: move the world, never the character (§2, §12).
    worldEl.style.transform = `translate3d(${(-y * WORLD_PX_PER_SCROLL_PX).toFixed(1)}px,0,0)`;

    // At-rest copy fades as the walk begins, well before the first station.
    if (heroEl) heroEl.style.opacity = String(clamp(1 - y / (vh() * 0.4), 0, 1));

    // Reached station. A station is reached while its zone is under him (its
    // content plays, he holds its pose). Its object is the mid layer: it rides
    // the world at 1x like the ground line. The far layer (the scene
    // illustration) is moved separately, in scripts/spreads.ts.
    if (stations && stations.length) {
      const vw = window.innerWidth;
      let best: string | null = null;
      let bestD = Infinity;
      let zoneHit: string | null = null;
      let hasZones = false;
      for (const s of stations) {
        const d = Math.abs(s.x - y - charScreenX);
        const o = y - (s.x - charScreenX); // scroll px past this station's arrival
        if (s.before !== undefined && s.after !== undefined) {
          hasZones = true;
          if (o >= -s.before && o <= s.after) zoneHit = s.id;
        }
        if (d < bestD) {
          bestD = d;
          best = s.id;
        }
      }
      if (onActiveStation) {
        const active = hasZones ? zoneHit : bestD < vw * PROXIMITY ? best : null;
        if (active !== lastActive) {
          lastActive = active;
          onActiveStation(active);
        }
      }
    }

    // Stopped at a reached station: strike its pose (§6.3). Moving past
    // a station stays walk/run — he only poses when he actually stops.
    let emitState: CharState = state;
    let emitPose: string | null = null;
    if (state === "idle" && lastActive) {
      emitState = "pose";
      emitPose = lastActive;
    }
    onFrame({ state: emitState, frame, poseId: emitPose, facing });

    lastY = y;
    lastT = t;
    if (running) raf = requestAnimationFrame(tick);
  }

  const onVisibility = () => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(raf);
    } else if (!running) {
      running = true;
      lastT = performance.now();
      lastY = getY();
      raf = requestAnimationFrame(tick);
    }
  };
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("resize", measureChar, { passive: true });

  raf = requestAnimationFrame(tick);

  return {
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", measureChar);
    },
  };
}
