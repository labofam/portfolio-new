/**
 * Sprite renderer — plays DRAWN frames instead of the procedural SVG.
 *
 * It auto-discovers every frame under src/assets/character/<clip>/*, so to
 * replace the artwork you only ever touch that folder: drop your exported
 * frames into the matching clip folder, keep them in play order (any
 * zero-padded names sort correctly: 001.webp, 002.webp, …), and that is
 * it. No edits here, in the state machine, or in the engine. See
 * src/assets/character/README.md for the full swap steps.
 *
 * It reads `clip` + `clipTime` + `facing` from the frame and shows the
 * right image; it ignores the skeleton entirely. This is the ONLY other
 * file (besides the SVG renderer) that knows what the character looks like.
 */
import type { AnimOutput } from "./state-machine";
import type { CharacterRenderer } from "./renderer";
import { clipMeta } from "./manifest";

// Build-time discovery of all frame files, grouped by clip folder. The glob
// is case-sensitive, and exporters/macOS often write ".PNG", so both cases
// are listed explicitly (otherwise those frames are silently ignored).
const files = import.meta.glob<string>("/src/assets/character/**/*.{webp,WEBP,png,PNG,avif,AVIF,gif,GIF}", {
  eager: true,
  query: "?url",
  import: "default",
});

function groupByClip(): Record<string, string[]> {
  const byClip: Record<string, { name: string; url: string }[]> = {};
  for (const [path, url] of Object.entries(files)) {
    const m = path.match(/\/character\/([^/]+)\/([^/]+)$/);
    if (!m) continue;
    const [, clip, name] = m;
    if (clip === "loading") continue; // the loader's own clip; never played or preloaded by the engine
    (byClip[clip] ??= []).push({ name, url });
  }
  const out: Record<string, string[]> = {};
  for (const [clip, arr] of Object.entries(byClip)) {
    arr.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    out[clip] = arr.map((f) => f.url);
  }
  return out;
}

const CLIP_FRAMES = groupByClip();

/** True once the artist has dropped in at least one frame. */
export const hasSpriteAssets = Object.keys(CLIP_FRAMES).length > 0;

/**
 * How long a drawn ONE-SHOT clip plays (frames / fps), so the state machine
 * can size its routine to the art. Undefined for loops, scroll-driven clips,
 * or clips with no frames yet (the routine keeps its built-in timing).
 */
export function spriteClipSeconds(clip: string): number | undefined {
  const meta = clipMeta(clip);
  const n = CLIP_FRAMES[clip]?.length ?? 0;
  if (meta.drive !== "time" || meta.loop || n === 0) return undefined;
  return n / meta.fps;
}

/** Pure frame picker — exported so it can be unit-tested. */
export function spriteFrameIndex(clipTime: number, count: number, loop: boolean): number {
  if (count <= 0) return 0;
  const t = Math.max(0, clipTime);
  if (loop) return Math.floor(t * count) % count;
  return Math.min(count - 1, Math.floor(t * count));
}

export function createSpriteRenderer(root: Element): CharacterRenderer {
  const facingEl = root.querySelector<HTMLElement>(".ch-facing") ?? (root as HTMLElement);
  const img = root.querySelector<HTMLImageElement>(".ch-sprite");
  let lastUrl = "";
  let lastFacing = "";

  function preload() {
    for (const urls of Object.values(CLIP_FRAMES)) {
      for (const u of urls) {
        const im = new Image();
        im.src = u;
      }
    }
  }

  function apply(out: AnimOutput) {
    if (!img) return;
    const frames = CLIP_FRAMES[out.clip] ?? CLIP_FRAMES.idle ?? [];
    if (frames.length) {
      const meta = clipMeta(out.clip);
      // Time-driven clips step at a fixed fps from when the clip began
      // (loops wrap, one-shots hold their last frame); the rest follow the
      // engine's clipTime (scroll distance for the gaits).
      const step = Math.floor(out.clipElapsed * meta.fps);
      const idx =
        meta.drive === "time"
          ? meta.loop
            ? step % frames.length
            : Math.min(frames.length - 1, step)
          : spriteFrameIndex(out.clipTime, frames.length, meta.loop);
      const url = frames[idx];
      if (url !== lastUrl) {
        img.src = url; // preloaded → instant swap
        lastUrl = url;
      }
    }
    const f = out.facing === "backward" ? "scaleX(-1)" : "scaleX(1)";
    if (f !== lastFacing) {
      facingEl.style.transform = f;
      lastFacing = f;
    }
  }

  return { apply, preload };
}
