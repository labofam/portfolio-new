/**
 * Skeleton renderer (§7D). The ONLY module that touches the SVG. Given a
 * Skeleton it sets limb transforms; given a facing it mirrors. It holds no
 * behaviour, no timing, no state — hand it a pose and it draws it. When
 * real sprite frames arrive this is the one file that changes (draw from a
 * frame index instead of rotating limb groups); the state machine above it
 * is untouched.
 *
 * Targets the same markup as Character.astro.
 */
import type { Skeleton, Facing } from "./skeleton";
import type { AnimOutput } from "./state-machine";

export type { Facing } from "./skeleton";

/**
 * The renderer seam. Every renderer takes the per-frame AnimOutput and
 * draws it however it likes — this SVG one reads `skeleton`+`facing`; the
 * sprite one reads `clip`+`clipTime`+`facing`. Swapping artwork = swapping
 * the object behind this interface, nothing else.
 */
export interface CharacterRenderer {
  apply(out: AnimOutput): void;
  preload?(): Promise<void> | void;
}

// Pivots in viewBox units — MUST match Character.astro.
const HIP = { x: 60, y: 108 };
const KNEE = { x: 60, y: 150 };
const SHOULDER = { x: 60, y: 70 };
const MIRROR = "translate(120 0) scale(-1 1)";

type G = Element | null;

export function createSkeletonRenderer(root: Element): CharacterRenderer {
  const q = (s: string): G => root.querySelector(s);
  const facingEl = q(".ch-facing");
  const inner = q(".ch-inner");
  const torso = q(".ch-torso");
  const legF = q(".ch-leg-front");
  const legB = q(".ch-leg-back");
  const shinF = q(".ch-shin-front");
  const shinB = q(".ch-shin-back");
  const armF = q(".ch-arm-front");
  const armB = q(".ch-arm-back");

  const rot = (el: G, deg: number, cx: number, cy: number) =>
    el && el.setAttribute("transform", `rotate(${deg.toFixed(2)} ${cx} ${cy})`);

  function apply(out: AnimOutput) {
    const s: Skeleton = out.skeleton;
    const facing: Facing = out.facing;
    if (facingEl) facingEl.setAttribute("transform", facing === "backward" ? MIRROR : "");
    rot(legF, s.legF, HIP.x, HIP.y);
    rot(legB, s.legB, HIP.x, HIP.y);
    rot(shinF, s.shinF, KNEE.x, KNEE.y);
    rot(shinB, s.shinB, KNEE.x, KNEE.y);
    rot(armF, s.armF, SHOULDER.x, SHOULDER.y);
    rot(armB, s.armB, SHOULDER.x, SHOULDER.y);
    rot(torso, s.torso, HIP.x, HIP.y);
    if (inner) inner.setAttribute("transform", `translate(0 ${(s.bob + s.lift).toFixed(2)})`);
  }

  return { apply };
}
