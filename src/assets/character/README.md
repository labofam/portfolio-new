# Character artwork — how to swap in your own animation

This folder **is** the swap point. The animation engine (movement, state
machine, timing) never needs to change when the artwork changes — you only
touch files in here and flip one switch.

Right now the site draws a procedural **SVG wireframe** (no files needed).
When you have drawn frames, drop them in here and switch to `sprite`.

## The two steps to swap

1. **Drop your frames into the clip folders below.** One folder per
   animation; one image per frame, in play order.
2. **Flip the switch:** in `src/scripts/anim/config.ts` set
   `CHARACTER_RENDERER = "sprite"`.

That's the whole swap. No other code changes. (If `sprite` is set but a
folder is empty, the engine falls back to the SVG so the character is never
blank — so you can fill the folders gradually.)

## Frame files

- **Format:** `.webp` (preferred), `.png`, `.avif`, or `.gif`.
- **Naming:** zero-padded, in play order — `001.webp`, `002.webp`, … They
  are sorted numerically, so names just need to sort correctly.
- **Consistency:** every frame of every clip should share the same canvas
  size and registration (feet on the same baseline, body on the same centre
  line) so the figure never jumps. See
  `docs/character-illustration-guideline.md`.
- **Facing:** draw **right-facing only**. The engine mirrors horizontally
  for leftward (scroll-up) travel.

## The clips (folder = animation name)

Looping (play forever while in that state):

| Folder | When it plays |
|---|---|
| `idle/` | standing at rest |
| `walk/` | regular scroll |
| `jog/` | steady scrolling that has built up, or ~3 s of continuous scrolling even when slow |
| `run/` | fast scrolling that keeps going |
| `sprint/` | very fast scrolling that keeps going |
| `pose-workbench/` `pose-desk/` `pose-shelf/` `pose-trail/` `pose-bench/` `pose-door/` | held (with a gentle breathing loop) when stopped at that section |

The loading screen (not part of the walk; the engine never plays it):

| Folder | When it plays |
|---|---|
| `loading/` | the title card on first arrival each session: plays at **6 fps** for **2 seconds**, so **12 frames = one full cycle**. Currently a copy of the jog frames; replace them with your own loading animation |

One-shot (play once, then hold the last frame):

| Folder | When it plays |
|---|---|
| `intro/` | hero intro on first visit (ends ready to run) |
| `recovery/` | after scrolling stops (bend, catch breath, stand) |
| `stretch/` | idle secondary action |
| `drink/` | idle secondary action |

## Playback rate & looping

What advances the frames depends on the clip (set per clip in
`src/scripts/anim/manifest.ts`, `CLIPS`):

- **`walk/` `jog/` `run/` `sprint/`** are the gaits. Which one plays follows
  how hard and how long the visitor scrolls, and the legs cycle at a bounded
  cadence set in `src/scripts/anim/movement.ts` (cycles per second), not at a
  frame rate and not at scroll speed. `MAX_GAIT` in `config.ts` caps the top
  gait.
- **Everything else** (`idle`, `pose-*`, `recovery`, `intro`, `stretch`,
  `drink`) plays on the clock at **6 fps**. A one-shot routine lasts exactly
  `frames / 6` seconds, so the number of frames you draw sets its length.

You do **not** list the frame files in the manifest; they are discovered from
these folders automatically (`.png` and `.PNG` both work). Every image in a
folder is played, so delete old frames when you replace a clip.

For how to draw the frames, see `docs/character-illustration-guideline.md`.

## Preview before you commit

Open **`/playground`** to exercise every clip in isolation — simulate
scroll speed, trigger recovery / intro / stretch / drink, and preview each
section pose — so you can tune the frames and the `fps` before wiring it
into the live page.
