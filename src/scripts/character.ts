/**
 * Character renderer (§6.1). Knows how to DRAW the placeholder given a
 * frame-state. It is the only module aware of the SVG limb structure;
 * when real sprite sheets arrive, only this file changes (it would then
 * shift background-position / draw to canvas from `frame` instead of
 * transforming limb groups). The scroll controller that computes the
 * state imports the type below but never this renderer's internals.
 */

export type CharState = "idle" | "walk" | "run" | "pose";
export type Facing = "forward" | "backward";

/** The §6.1 contract, verbatim. */
export interface FrameState {
  state: CharState;
  frame: number; // continuous position within the current cycle (walk/run),
  // or a slow 0..1 phase when idle. Floor it when a sprite sheet lands.
  poseId: string | null; // which station pose, when state is 'pose' (Session 3)
  facing: Facing;
}

const TAU = Math.PI * 2;

// Limb amplitudes (degrees) and body bob (viewBox units). Tuned by feel.
const WALK = { thigh: 20, knee: 24, arm: 15, bob: 2.2, tilt: 0 };
const RUN = { thigh: 32, knee: 34, arm: 26, bob: 4.0, tilt: 8 };

// Station poses (§6.3), keyed by station id. He strikes these when he
// stops at a station — a rest-stop beat on the run. Placeholder limb
// arrangements on the wireframe; the real hand-drawn pose frames swap in
// through the same seam. Angles in degrees, `lift` translates the whole
// figure down (viewBox units) for the seated pose.
type Pose = {
  legF: number;
  legB: number;
  shinF: number;
  shinB: number;
  armF: number;
  armB: number;
  torso: number;
  lift: number;
};
const POSES: Record<string, Pose> = {
  // 01 Workbench — overhead stretch, short break from the run.
  workbench: { legF: -7, legB: 8, shinF: 5, shinB: 5, armF: -165, armB: -150, torso: -6, lift: 0 },
  // 02 Desk — drinks water, front hand to mouth, head tipped back.
  desk: { legF: 5, legB: -5, shinF: 6, shinB: 6, armF: -128, armB: 18, torso: -11, lift: 0 },
  // 03 Shelf — inspired, arm raised toward the drawings, head up.
  shelf: { legF: -6, legB: 10, shinF: 4, shinB: 7, armF: -150, armB: -12, torso: -9, lift: 0 },
  // 04 Trail — relaxed athletic idle, feet apart, arms a touch back.
  trail: { legF: -15, legB: 15, shinF: 6, shinB: 10, armF: 22, armB: 26, torso: 2, lift: 0 },
  // 05 Sign — hidden for now; pose kept for when Letsflow launches.
  sign: { legF: -6, legB: 8, shinF: 5, shinB: 5, armF: 18, armB: -14, torso: 0, lift: 0 },
  // 06 Bench — tired, seated, drinking. Lowered, legs folded forward.
  bench: { legF: 74, legB: 70, shinF: 74, shinB: 78, armF: -118, armB: 66, torso: 10, lift: 34 },
  // 07 Door — CTA: front arm extended to invite the click, head up.
  door: { legF: -8, legB: 11, shinF: 4, shinB: 6, armF: 64, armB: -18, torso: -3, lift: 0 },
};

// Pivots in viewBox units — MUST match Character.astro geometry.
const HIP = { x: 60, y: 108 };
const KNEE = { x: 60, y: 150 };
const SHOULDER = { x: 60, y: 70 };
// Mirror about the figure's centre line (x = 60) for backward facing.
const MIRROR = "translate(120 0) scale(-1 1)";

type G = Element | null;

export function createCharacterRenderer(root: Element) {
  const mode = (root as HTMLElement).dataset.mode === "mvp" ? "mvp" : "svg";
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
  const xf = (el: G, s: string) => el && el.setAttribute("transform", s);

  function neutralLimbs(armSway = 0) {
    rot(legF, 0, HIP.x, HIP.y);
    rot(legB, 0, HIP.x, HIP.y);
    rot(shinF, 4, KNEE.x, KNEE.y);
    rot(shinB, 4, KNEE.x, KNEE.y);
    rot(armF, armSway, SHOULDER.x, SHOULDER.y);
    rot(armB, armSway, SHOULDER.x, SHOULDER.y);
    rot(torso, 0, HIP.x, HIP.y);
  }

  function render(fs: FrameState) {
    xf(facingEl, fs.facing === "backward" ? MIRROR : "");

    // MVP mode (§6.2): bob + lean only, limbs frozen. Same code path.
    if (mode === "mvp") {
      neutralLimbs();
      const a = fs.frame * TAU;
      const bob = Math.abs(Math.sin(a)) * 3;
      const tilt = fs.state === "idle" ? 0 : fs.state === "run" ? 8 : 4;
      xf(inner, `translate(0 ${(-bob).toFixed(2)}) rotate(${tilt} 60 191)`);
      return;
    }

    // Station pose (§6.3): static arrangement + a little breathing so it
    // is not frozen stiff. `frame` carries a slow time phase here.
    if (fs.state === "pose") {
      const p = (fs.poseId && POSES[fs.poseId]) || null;
      if (p) {
        const breath = Math.abs(Math.sin(fs.frame * TAU)) * 0.8;
        rot(legF, p.legF, HIP.x, HIP.y);
        rot(legB, p.legB, HIP.x, HIP.y);
        rot(shinF, p.shinF, KNEE.x, KNEE.y);
        rot(shinB, p.shinB, KNEE.x, KNEE.y);
        rot(armF, p.armF, SHOULDER.x, SHOULDER.y);
        rot(armB, p.armB, SHOULDER.x, SHOULDER.y);
        rot(torso, p.torso, HIP.x, HIP.y);
        xf(inner, `translate(0 ${(p.lift + breath).toFixed(2)})`);
        return;
      }
    }

    if (fs.state === "idle" || fs.state === "pose") {
      // Gentle breathing creates the itch at rest (§2). Time-driven
      // phase comes in via `frame`; reduced-motion never reaches here.
      const a = fs.frame * TAU;
      const sway = Math.sin(a);
      neutralLimbs(sway * 3);
      xf(inner, `translate(0 ${(-Math.abs(sway) * 1.1).toFixed(2)})`);
      return;
    }

    const cfg = fs.state === "run" ? RUN : WALK;
    const cycle = fs.state === "run" ? 6 : 8;
    const a = (fs.frame / cycle) * TAU;
    const s = Math.sin(a);
    const s2 = Math.sin(a + Math.PI);

    rot(legF, cfg.thigh * s, HIP.x, HIP.y);
    rot(legB, cfg.thigh * s2, HIP.x, HIP.y);
    // Knee bends most as its leg swings back (sin < 0).
    rot(shinF, Math.max(0, -s) * cfg.knee + 4, KNEE.x, KNEE.y);
    rot(shinB, Math.max(0, -s2) * cfg.knee + 4, KNEE.x, KNEE.y);
    // Arms swing opposite their same-side leg.
    rot(armF, -cfg.arm * s, SHOULDER.x, SHOULDER.y);
    rot(armB, -cfg.arm * s2, SHOULDER.x, SHOULDER.y);
    rot(torso, cfg.tilt, HIP.x, HIP.y);
    // Two body bobs per stride.
    xf(inner, `translate(0 ${(-Math.abs(s) * cfg.bob).toFixed(2)})`);
  }

  return { render };
}
