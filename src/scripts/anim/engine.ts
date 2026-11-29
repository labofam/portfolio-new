/**
 * Engine. One rAF loop that wires the pieces together: an input source ->
 * MovementController -> CharacterStateMachine -> SkeletonRenderer. The same
 * engine drives the live site (input = real scroll) and the playground
 * (input = a simulated velocity), so the behaviour under test is exactly
 * the behaviour that ships.
 *
 * It writes nothing but the character transforms and pauses with the tab.
 */
import { createMovementController } from "./movement";
import { createStateMachine } from "./state-machine";
import type { AnimOutput } from "./state-machine";
import { createSkeletonRenderer } from "./renderer";
import type { CharacterRenderer } from "./renderer";
import { createSpriteRenderer, hasSpriteAssets, spriteClipSeconds } from "./sprite-renderer";
import { CHARACTER_RENDERER } from "./config";
import { NEUTRAL } from "./skeleton";

export interface EngineOpts {
  root: Element; // the character root (data-character)
  getSection?: () => string | null;
  onFrame?: (
    out: AnimOutput,
    dbg: { dy: number; speed: number; gait: string; drive: number; cadence: number; sustain: number },
  ) => void;
  respectReducedMotion?: boolean; // default true
  /** Override the configured renderer (the playground forces this). */
  renderer?: CharacterRenderer;
}

export function createEngine(opts: EngineOpts) {
  const { root, getSection, onFrame } = opts;
  const movement = createMovementController();
  // Pick artwork from the config switch (the Character surface follows the
  // same switch, so they always match). `hasSpriteAssets` is kept only for
  // a dev warning.
  const useSprite = CHARACTER_RENDERER === "sprite";
  // With drawn art, routines are sized to their clips (see state-machine).
  const sm = createStateMachine({ clipDuration: useSprite ? spriteClipSeconds : undefined });
  if (useSprite && !hasSpriteAssets && import.meta.env?.DEV) {
    console.warn("[character] CHARACTER_RENDERER is 'sprite' but no frames found in src/assets/character/*");
  }
  const renderer =
    opts.renderer ?? (useSprite ? createSpriteRenderer(root) : createSkeletonRenderer(root));
  renderer.preload?.();

  // Input: real scroll by default; the playground can inject a velocity.
  let simVel: number | null = null; // px/s when simulating, else null
  let lastScrollY = window.scrollY;

  let raf = 0;
  let running = false;
  let lastT = performance.now();

  const reduce =
    (opts.respectReducedMotion ?? true) && matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduce) {
    // A real, still version (§8/§9): draw a calm idle once, no loop.
    renderer.apply({ skeleton: NEUTRAL, state: "IDLE", facing: "forward", clip: "idle", clipTime: 0, clipElapsed: 0 });
    return {
      stop() {},
      sm,
      setSimulated(_v: number | null) {},
      reduced: true,
    };
  }

  // One deterministic frame. Exposed as `tick` so a test harness (or the
  // playground) can pump frames at a fixed dt, independent of rAF cadence.
  function tick(now: number, dt: number) {
    let dy: number;
    if (simVel !== null) {
      dy = simVel * dt;
    } else {
      const y = window.scrollY;
      dy = y - lastScrollY;
      lastScrollY = y;
    }
    const mv = movement.update(dy, dt);
    const section = getSection ? getSection() : null;
    const out = sm.update(mv, section, now, dt);
    renderer.apply(out);
    onFrame?.(out, { dy, speed: mv.speed, gait: mv.gait, drive: mv.drive, cadence: mv.cadence, sustain: mv.sustain });
    return out;
  }

  function frame(now: number) {
    const dt = Math.min(0.05, Math.max(1e-3, (now - lastT) / 1000)); // clamp big gaps
    lastT = now;
    tick(now, dt);
    if (running) raf = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    lastT = performance.now();
    lastScrollY = window.scrollY;
    raf = requestAnimationFrame(frame);
  }

  const onVisibility = () => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(raf);
    } else {
      start();
    }
  };
  document.addEventListener("visibilitychange", onVisibility);
  start();

  return {
    sm,
    reduced: false,
    /** Run one frame by hand (test harness / deterministic stepping). */
    tick,
    /** Inject a simulated scroll velocity (px/s); pass null to resume real scroll. */
    setSimulated(v: number | null) {
      simVel = v;
      if (v === null) lastScrollY = window.scrollY;
    },
    pause() {
      running = false;
      cancelAnimationFrame(raf);
    },
    resume() {
      start();
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}
