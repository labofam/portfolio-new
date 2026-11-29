/**
 * The one switch that chooses the character's artwork.
 *
 *   "svg"    — the built-in procedural wireframe (default, used until real
 *              frames exist).
 *   "sprite" — your drawn frames from src/assets/character/ (see that
 *              folder's README).
 *
 * To swap to your own animation: drop frames into src/assets/character/,
 * then set this to "sprite". Nothing else changes. If "sprite" is set but
 * no frames are found, the engine falls back to "svg" so the site never
 * renders an empty character.
 */
export type RendererKind = "svg" | "sprite";

export const CHARACTER_RENDERER: RendererKind = "sprite";

import type { Gait } from "./skeleton";

/**
 * Highest gait the character ever escalates to. With the bounded cadence
 * ladder (see movement.ts) the full walk, jog, run, sprint progression is
 * back on. Lower this to "jog" or "run" to hold him at a slower gait; the
 * clips and folders for the higher ones simply stay unused.
 */
export const MAX_GAIT: Gait = "sprint";

const GAIT_RANK: Record<Gait, number> = { idle: 0, walk: 1, jog: 2, run: 3, sprint: 4 };

/** Clamp a gait to MAX_GAIT. */
export const capGait = (g: Gait): Gait => (GAIT_RANK[g] > GAIT_RANK[MAX_GAIT] ? MAX_GAIT : g);
