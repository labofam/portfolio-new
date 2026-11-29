/**
 * Keyboard run. Right arrow runs the character forward (the way scrolling
 * down does), Left arrow runs him back. Hold the key and he builds up, the
 * same walk, jog, run progression as keeping a scroll going; let go and he
 * eases to a stop.
 *
 * It does this by scrolling the page, so the camera, the sections' beats,
 * the gait and the poses all react exactly as they do to the mouse, the
 * trackpad and touch. Nothing else needs to know a key is involved.
 *
 * Up, Down, Page Up, Page Down, Space and Home/End are left to the browser,
 * so the page stays usable with a keyboard.
 */
const START_SPEED = 300; // px/s the moment a key goes down: a walk
const ACCEL = 300; // px/s gained each second the key stays down
const MAX_SPEED = 1700; // px/s ceiling (a run); a sprint is for a hard scroll
const EASE_OUT = 0.07; // seconds; time constant for easing to a stop after release

/**
 * One step of the key's speed. Held in a direction, speed ramps from a walk
 * toward MAX_SPEED the longer the key stays down; with nothing held it eases
 * to a stop. Pure, so it can be stepped on a fixed clock.
 */
export function stepRunSpeed(
  vel: number,
  held: number,
  dir: number,
  dt: number,
): { vel: number; held: number } {
  if (dir !== 0) {
    const h = held + dt;
    return { vel: dir * Math.min(MAX_SPEED, START_SPEED + ACCEL * h), held: h };
  }
  const v = vel * Math.exp(-dt / EASE_OUT);
  return { vel: Math.abs(v) < 8 ? 0 : v, held: 0 };
}

/** Keys that are about editing or choosing, not about moving through the page. */
const isTyping = (el: EventTarget | null) => {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  return ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
};

export function initKeyboardRun() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const down = new Set<string>();
  let held = 0; // seconds the current direction has been held
  let vel = 0; // px/s, signed
  let pos = 0; // sub-pixel scroll position
  let raf = 0;
  let last = 0;

  // A modal or the gallery owns the arrow keys while it is open.
  const blocked = () => document.body.classList.contains("ov-open");

  const dir = () => (down.has("ArrowRight") ? 1 : 0) - (down.has("ArrowLeft") ? 1 : 0);

  function frame(now: number) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;

    const d = dir();
    ({ vel, held } = stepRunSpeed(vel, held, d !== 0 && !blocked() ? d : 0, dt));

    if (vel !== 0) {
      // Keep the sub-pixel position, but yield to any other scroll input.
      if (Math.abs(window.scrollY - pos) > 2) pos = window.scrollY;
      pos += vel * dt;
      window.scrollTo(0, pos);
      raf = requestAnimationFrame(frame);
    } else if (d !== 0) {
      raf = requestAnimationFrame(frame); // key still down but blocked: keep watching
    } else {
      raf = 0;
    }
  }

  const start = () => {
    if (raf) return;
    pos = window.scrollY;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (isTyping(e.target) || blocked()) return;
    e.preventDefault(); // no horizontal scrolling or caret movement
    if (!down.has(e.key)) down.add(e.key);
    start();
  });

  const release = (e: KeyboardEvent) => down.delete(e.key);
  addEventListener("keyup", release);

  // Never leave a key stuck down when the window loses focus.
  const clear = () => down.clear();
  addEventListener("blur", clear);
  document.addEventListener("visibilitychange", () => document.hidden && clear());
}
