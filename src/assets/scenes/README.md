# Background scenery: how to swap in your own artwork

Each stop has a scene object standing on the ground line (the rig, the cart,
the stage and so on). They are drawn in code today as geometric line art.
To replace one with your own picture, **drop a file here named after it**.
No code change. Remove the file and the line drawing comes back.

## File names

One file per object. The extension can be `.svg`, `.png`, `.webp` or `.avif`.

| File | Stop | Currently |
|---|---|---|
| `rig` | 01 Offshore | offshore platform |
| `cart` | 02 Ayam Tuang | street food cart |
| `stage` | 03 Zagreb | stage with backdrop and lights |
| `desk` | 04 Hostinger | desk and monitor |
| `workstation` | 05 Juvare | desk with two monitors |
| `monitor` | 06 Cognizant | single monitor |
| `shelf` | 07 Side work | shelving |
| `bench` | 08 Bench | bench |
| `finishline` | 09 Finish line | two posts and a tape |

For example `src/assets/scenes/rig.svg` or `rig.png`. Upper or lower case
extensions both work.

## How to draw it

- **The bottom edge of the file is the ground.** The picture's base sits on the
  ground line, so crop the file tight at the bottom. Any empty margin below
  the object will lift it off the line.
- **Any proportions.** The picture is scaled to a set height and its width
  follows. Draw it at whatever aspect you like.
- **Transparent background** (SVG, or PNG/WebP/AVIF with alpha), so it sits on
  the porcelain page.
- **No colour is applied.** What you draw is what shows: ink line, colour,
  anything. (The brief keeps the world as ink line and the character as the
  only hand-drawn colour, so decide that on purpose.)
- **Size it generously.** Raster files should be about 2x the size they show
  at (an object is roughly 200 to 500 px wide on screen).

## How it behaves

These are distant scenery. They do not travel with the character: they drift
past at about a third of the page's speed, fade in as they come into the left
half of the screen and out as they leave, and pass behind him while the stop's
words play. You do not need to do anything for this; just avoid putting
important detail at the very edges of the picture.

## Changing how big one is

Each object has a height, as a percentage of the screen height, in the `H`
table at the top of `src/components/Station.astro` (rig 36, cart 22, and so
on). Change the number for an object to make yours bigger or smaller.
