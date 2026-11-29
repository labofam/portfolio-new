/**
 * Clip manifest — the one place that describes HOW each drawn animation
 * plays. The frame FILES are discovered automatically from the asset
 * folders (see sprite-renderer.ts), so dropping in new frames needs no
 * code change; this file only records per-clip playback: frame rate and
 * whether it loops.
 *
 * A "clip" name is an asset folder under src/assets/character/. The state
 * machine emits these names:
 *   idle · walk · jog · run · sprint        (looping)
 *   recovery · intro · stretch · drink      (one-shot, hold last frame)
 *   pose-workbench · pose-desk · pose-shelf · pose-trail · pose-bench ·
 *   pose-door                               (looping — a gentle breathing hold)
 *
 * Anything not listed falls back to DEFAULT_CLIP.
 */
export interface ClipMeta {
  /**
   * Frames per second. ONLY used when `drive` is "time". The gait clips
   * (walk/jog/run/sprint) play at a cadence set in movement.ts (cycles per
   * second, rising with momentum), so their `fps` here has no effect.
   */
  fps: number;
  loop: boolean; // cyclic (idle/gaits/poses) vs one-shot (recovery/intro)
  /**
   * What advances the frames:
   *   "time"     — real clock at `fps`. Loops wrap; one-shots play once and
   *                hold the last frame.
   *   (omitted)  — the engine's clipTime (the gait cycle phase, see movement.ts)
   */
  drive?: "time";
}

export const DEFAULT_CLIP: ClipMeta = { fps: 12, loop: true };

// Everything not driven by scroll speed runs on the clock at 6 fps.
const T = { fps: 6, drive: "time" } as const;

export const CLIPS: Record<string, ClipMeta> = {
  idle: { ...T, loop: true },
  // Gaits: cadence comes from the ladder in movement.ts, not from here.
  walk: { fps: 12, loop: true },
  jog: { fps: 14, loop: true },
  run: { fps: 16, loop: true },
  sprint: { fps: 18, loop: true },
  // One-shots.
  recovery: { ...T, loop: false },
  intro: { ...T, loop: false },
  stretch: { ...T, loop: false },
  drink: { ...T, loop: false },
  // Section holds.
  "pose-workbench": { ...T, loop: true },
  "pose-desk": { ...T, loop: true },
  "pose-shelf": { ...T, loop: true },
  "pose-trail": { ...T, loop: true },
  "pose-bench": { ...T, loop: true },
  "pose-door": { ...T, loop: true },
};

export const clipMeta = (clip: string): ClipMeta => CLIPS[clip] ?? DEFAULT_CLIP;
