> **Superseded.** This was the first draft, written for an external
> illustrator and for the earlier wireframe character. The current spec is
> [character-illustration-guideline.md](character-illustration-guideline.md),
> which matches how the engine really plays the art. Kept for history only.

# Character animation — illustrator brief

For the hand-drawn character on Ammar's portfolio. The site is already
built and running against a wireframe placeholder; this brief is the spec
for the **real frames** that will replace it. The swap is isolated to one
module, so if the frames meet this spec they drop in with no other change.

Read section 1 first — the constraints in sections 3–5 only make sense
once you know how the character is driven.

---

## 1. How the character is used (why the rules matter)

- The character is **scroll-controlled**. He holds a fixed spot on screen;
  as the visitor scrolls, the *world* (ground line, stations) slides past
  him. He appears to run along a ground line, stopping at stations.
- His animation is **a function of scroll position, not a timeline.** When
  the visitor scrolls 10 px, the run advances a fixed amount; when they
  stop, he stops; when they scroll **up**, he runs **backward** (we mirror
  the art horizontally for that — you only draw one direction).
- So the run must **loop seamlessly in both directions** and the planted
  foot must look **locked to the ground** (no sliding), because the ground
  really is moving under him at a set rate. This is the single most
  important thing to get right.
- He is the **only hand-drawn, only full-colour** thing on the site.
  Everything around him is flat geometric ink line on a warm off-white
  (porcelain, `#F2F0EB`). He should read as "the hand" against "the
  machine." Keep his texture/wobble; it is the point.

---

## 2. The character

- **Side profile, facing right** (the direction of travel). Draw only the
  right-facing version — the code flips him for scroll-up.
- Keep the established design and **palette consistent across every
  frame**: black cap, grey jacket with a **red** and a **green** panel,
  **orange nose**, side profile.
- Match the **proportions, height and silhouette** of the current
  placeholder (see it live, and §8). Same footprint = clean drop-in.
- Line weight, colour and proportion must be **identical frame to frame** —
  any drift reads as flicker when the frames cycle.

---

## 3. Canvas & registration (critical for seamless motion)

Every frame is drawn on an **identical canvas** with the character in a
**fixed registration**, so he never jumps or drifts between frames.

- **Canvas size:** `720 × 960 px` (portrait), transparent. Exact pixels
  are flexible, but it must be the same for *every* frame and leave room
  for arms/legs at full extension. (This is the 2× display size — see §6.)
- **Ground baseline:** a horizontal line at **y = 900** (60 px from the
  bottom). The character's feet contact this line in every standing/running
  frame. He must never float above it or sink below it.
- **Horizontal registration:** the body's vertical centre (hip/torso axis)
  sits at **x = 360** (canvas centre) in the idle and at the mid-point of
  the run cycle. **The body does not travel across the canvas** — in the
  run, the hips stay centred and the *legs* cycle; the planted foot slides
  back under him. Think "running in place."
- Deliver a **guide layer** (or just confirm you worked to these marks):
  ground baseline + centre axis + a ~60 px safe margin on all sides.

---

## 4. Frame sets

Frame counts are recommendations for smoothness; give what reads best and
we'll set the code to match. Target **12 fps, animated on twos.**

| Set | Frames | Loop? | What it is |
|---|---|---|---|
| **Idle** | 6 | seamless loop | At rest. A small, quiet breathing cycle — he is *waiting*, which should create a little itch to scroll. Minimal motion. |
| **Run** (the jog) | 8 | seamless loop | The locomotion. One full stride cycle. **Foot-lock is essential** (see §5). Frame 8 must flow into frame 1 with no pop. One gait only — no separate walk. |
| **Station poses** | 6 poses × ~3 | each a small seamless loop | What he does when he stops at a station (§4.1). Each is a held pose with a subtle living motion (a breath, a sip). |
| **Loader draw-in** | 8 | one-shot (no loop) | He draws himself in, stroke by stroke, then settles onto idle frame 1. Plays once on first visit, ~0.8 s. |

### 4.1 Station poses (one each)

Keep each readable at a glance in side profile. A 2–3 frame subtle loop is
plenty (e.g. the breathing rise/fall, the sip).

1. **Workbench — stretch.** A short break from the run: overhead/arms-up
   stretch, a small back arch. (He makes work *with AI in the loop*.)
2. **Desk — drink + breath.** Hand lifts a bottle to his mouth, head tips
   slightly back, a breath (*tarik nafas*). Settles.
3. **Shelf — inspired.** Head up, gazing at a wall of drawings; a hand
   maybe raised toward them. Admiring, caught by something.
4. **Trail — athletic idle.** A relaxed, confident runner's stance — hands
   near the hips, chest open. This is the one beat about *him*.
5. **Bench — tired, seated, drinking.** He sits on the bench, a little
   slumped, taking a drink. Lower centre of gravity; feet forward.
6. **Door — call to action.** An inviting, open gesture — an arm extended
   toward the viewer, a welcoming expression. He is asking you to click.

If it's easy, add a **2-frame transition** from the run into each pose
(and back); otherwise we cross-fade in code.

---

## 5. Seamless-movement requirements

1. **Loop continuity.** Idle, Run and each pose loop must be clean cycles:
   the last frame leads into the first with no jump in position, line or
   colour.
2. **Foot-lock (no slip).** During a foot's **stance** (contact) phase it
   must appear **planted** — i.e. it slides straight backward across the
   body at a *constant* rate, then lifts and swings forward. The world
   scrolls at a fixed rate under him, so a foot that drifts or stutters
   reads immediately as skating. Keep the backward slide perfectly even.
3. **Constant baseline.** Feet meet `y = 900` every stance frame; no
   vertical bob of the whole body beyond a believable run bounce (and the
   bounce must return exactly each cycle).
4. **No horizontal drift.** Hips stay on the centre axis across the run;
   only limbs travel.
5. **Consistency.** Same cap, jacket panels, nose, line weight and scale in
   every frame, every set.

---

## 6. Technical delivery

- **Resolution:** draw at **2× display size** (hence the 720 × 960 canvas).
  He renders on screen at roughly half that.
- **Format:** **transparent WebP** for final frames (PNG masters are fine
  for review). Transparent background — he sits directly on the page.
- **Delivery:** **individual frames**, one file per frame, on the identical
  canvas, named `set-nn.webp`, e.g. `run-01.webp … run-08.webp`,
  `idle-01…06`, `pose-workbench-01…`, `loader-01…08`. I pack them into the
  two sprite sheets the site loads (one for idle+run loaded up front, one
  for poses loaded lazily). You do **not** need to pack sheets.
- **Frame order** matters — number them in play order.
- **Do not** deliver GIF, video, Lottie, or rigged/tweened exports. The
  textured raster look is the whole idea, and those formats either kill the
  colour, add weight, or tween the joints (which tears the texture).
- **Weight budget:** the idle+run sheet should come in **under ~300 KB**
  compressed, so keep the canvas no larger than needed and lean on WebP.

---

## 7. Delivery checklist

- [ ] Right-facing side profile only.
- [ ] Identical canvas (720 × 960) and registration (baseline y = 900,
      centre x = 360) on every frame.
- [ ] Idle (6), Run (8), 6 poses (~3 each), Loader draw-in (8).
- [ ] Run loops seamlessly with a **locked, non-slipping** stance foot.
- [ ] Palette/line/scale identical across all frames.
- [ ] Transparent WebP, 2×, named in play order.

---

## 8. Reference

- The **live placeholder** is the proportion/silhouette reference (same
  construction: cap, jacket, side profile, orange nose; feet on a ground
  line). Your art replaces it one-for-one — same height, same baseline,
  same footprint, just the real hand-drawn full-colour character.
- Palette tokens: porcelain `#F2F0EB` (the page he sits on, for context),
  ink `#17171A` (the world's line), and his own full palette (cap black,
  jacket grey + red/green panels, nose orange).
- Questions on timing, stride length or exact frame counts: send a rough
  test of the **run loop** first and we'll confirm the foot-lock feel
  before you draw the rest.
