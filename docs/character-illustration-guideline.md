# Character illustration guideline

How to draw the frames so they drop into the site and just work. This
describes how the engine plays your art **today**, so follow it literally.
Anything marked **(not built yet)** is a plan, not something that works.

Drop frames into `src/assets/character/<clip>/` and he appears. No code
changes. See `src/assets/character/README.md` for the folder basics.

---

## 1. The one idea to hold onto

He stands still on screen. The page slides past him as the visitor scrolls.
So there are two kinds of animation:

- **Gaits (walk, jog, run, sprint).** Which one plays depends on how hard and
  how long the visitor scrolls: a regular scroll is a walk, keep going and he
  builds into a jog, scroll faster and longer and he runs, then sprints. The
  legs cycle at a steady, bounded pace that rises with each gait (section 4).
  These must loop seamlessly.
- **Time-driven (everything else).** Idle, section poses and the one-shot
  routines play on the clock at **6 frames per second**. Short, calm, and
  hand-drawn. Frame count sets the length (section 5).

---

## 2. The canvas (non-negotiable)

| | |
|---|---|
| Size | **720 x 960 px**, every frame of every clip, no exceptions |
| Format | PNG-24 with **transparency** (no background). Upper or lower case `.png` both work |
| Direction | **Facing right only.** The code mirrors him for scrolling up |
| Colour | sRGB, full colour. He is the only coloured thing on the site |

Registration, measured from your idle frames. Keep these the same in every
clip so he never jumps between frames:

- Figure is about **740 px tall** (head top at about **y = 187**). His **soles
  rest on y = 945**, and the soft shadow ends at about y = 947. **y = 945 is the
  baseline**: the site draws its ground line through the soles at that row, so
  a foot that touches down should reach it in every clip. (An earlier version
  of this guideline said 925. That was an eyeball estimate and wrong.) The
  current walk, jog, run and sprint frames reach 948 to 953, a few pixels
  low; it is fine for now, but aim for 945 when you redraw.
- Figure is centred near **x = 360** (canvas centre). Idle art spans
  roughly x 126 to 577 including the shadow.
- Headroom above the head is about 185 px, enough for arms raised overhead.
- **Feet stay on the same baseline in every frame** (except jump or sit
  poses, where the body moves but the ground does not).
- Keep his **overall size identical** across clips. A pose that is 5% bigger
  will visibly pop when it cuts in.

How big he appears: about 30% of the screen height on desktop, so your 740 px
figure is shown at roughly **0.36x**. Fine texture and thin lines get lost.
Bold shapes and clear silhouettes read best.

---

## 3. Mirroring: things that will flip

When the visitor scrolls up, the whole frame is flipped left to right. So:

- Avoid **text, numbers, logos or lettering** on clothes or props.
- One-sided details **swap sides**: a watch on one wrist, a part in the hair,
  a bag on one shoulder. Fine if you do not mind them swapping.
- The **baked shadow** flips too. Keep it centred under him so it still
  looks right.

---

## 4. The gaits: walk, jog, run, sprint (the careful part)

He climbs a ladder as the visitor keeps scrolling. Each rung is its own clip.
He also gets tired of walking: after about **3 seconds of continuous scrolling,
even slow scrolling**, he settles into a jog, and faster scrolling then takes
him up to a run and a sprint. Slowing down brings him back to a jog, not a walk,
for as long as the visitor keeps going.

| Clip | Frames | Plays when | Legs cycle at |
|---|---|---|---|
| `walk/` | 10 | a regular scroll, under about 450 px/s | up to 1.1 cycles/s |
| `jog/` | 12 | steady scrolling that has built up, or about 3 seconds of continuous scrolling even when slow | 0.95 to 1.2 cycles/s |
| `run/` | 12 | fast scrolling that keeps going | 1.2 to 1.5 cycles/s |
| `sprint/` | 12 | very fast scrolling that keeps going | 1.5 to 1.85 cycles/s |

For a 12-frame clip that is about 12 to 22 frames per second on screen. The
cadence is **capped on purpose**: tying the legs to raw scroll speed made the
frames strobe, because a fast scroll asks for more frames than the screen can
draw. The page may move faster than the feet, as in a side-scrolling game.

**Because the pace is capped, the difference between jog, run and sprint has
to come from your drawing, not from speed.** Right now `run/` and `sprint/`
hold the same drawing as `jog/`, so they look the same, only quicker. Draw
them so they read as faster at a glance:

- **Jog:** relaxed, small lean, short hang time.
- **Run:** more forward lean, longer strides, knees higher, arms driving.
- **Sprint:** a clear forward lean, long reaching strides, high knees, big
  arm swing, maybe flying hair or clothing.

**One cycle = two steps** (right foot and left foot), and it must loop with
no pop from the last frame back to the first. Frame counts can differ between
clips.

**Line the clips up.** The engine keeps the position inside the stride when
he moves up or down a rung, so the step does not restart. Make every clip
follow the same pattern:

- Frame 1 is the **right foot touching the ground**.
- The **middle** of the cycle is the **left foot touching the ground**.
- The same limb is forward at the same point in the cycle in every clip.

**Feet and ground.** At a regular walk the feet roughly keep up with the
ground. At higher gaits the ground moves faster than the feet can, and that
is fine. Still, draw each foot so it comes down, slides back at an even pace,
then lifts and swings forward, with no stutter or drift.

**Stopping and starting.** If the visitor pauses for **about a second or
less** and carries on, the stride continues from the very next frame (stop on
frame 3, carry on from frame 4). After a **longer stop** he starts a fresh walk
from **frame 1**. That is why frame 1 should be the right foot touching down:
it is the moment he sets off.

**Body.** Hips stay on the centre line. Only the limbs travel. He bobs a little
(up on each step) but the feet touch the same baseline every step. No big
bounce.

**Tuning is mine, not yours.** The cycles per second above are in one table in
`src/scripts/anim/movement.ts`. If a gait feels too busy or too lazy once your
drawings are in, tell me and I will change a number. You do not need to match
a speed in your drawing.

---

## 5. Everything that is not a gait (6 fps)

All of these play on the clock at **6 fps**: length in seconds is frames
divided by 6.

### Idle: `idle/` (loops)

- He is waiting, which should make the visitor want to scroll. A small
  breath, a blink, a tiny weight shift.
- **Length matters:** 6 frames is a **1 second** loop, which is a fast breath.
  A calm breath is about 3 to 4 seconds, so **18 to 24 frames**. Hold some
  frames to taste. If you would rather keep 6 frames, tell me and I will
  slow idle down in the code instead.
- Frame 1 is the standing pose everything else returns to (see cuts, section 6).

### Section poses: `pose-<station>/` (loops)

What he does while stopped at a station. He **holds the pose** and the clip
loops, so draw a **hold with a gentle movement** (3 to 6 frames: breathing,
blink, a finger tap). The pose must read clearly even on frame 1.

He holds it for the **whole section**, not just at the arrival point. Each
section plays its content one piece at a time over about 1,500 px of
scrolling, and he stays in the pose whenever the visitor stops anywhere in
that stretch. So keep the loop calm; the visitor may watch it for a while.

| Folder | Station | What it is about | Ideas (your call) |
|---|---|---|---|
| `pose-workbench/` | Workbench | Work made with AI in the loop | thumbs up, curious look, overhead stretch |
| `pose-desk/` | Desk | Enterprise software, systems not screens | thinking, observing, drink of water |
| `pose-shelf/` | Shelf | Drawing, for its own sake | looking up at drawings, inspired |
| `pose-trail/` | Trail | Where I go to think (running) | relaxed athletic stance |
| `pose-bench/` | Bench | People I have worked with | seated, tired, drinking |
| `pose-door/` | Door | Two ways in (the contact call to action) | open, welcoming gesture |

Notes:

- The station's drawn object sits in the page, not in your frame. It will
  **not line up exactly** with him (he can stop anywhere within a wide
  window), so keep gestures about him, not about touching the object.
- **Bench:** if he sits, include a simple seat in the frame, or tell me and I
  will hide the page's bench while he is there. It will not line up otherwise.
- Keep his feet on the baseline, except the bench pose (sitting) where the
  body drops.

### One-shot routines (play once, then continue)

These play once. The routine lasts **exactly as long as the clip**, so draw
as many frames as you want the moment to take. No code change.

| Folder | When | Suggested length | First frame | Last frame |
|---|---|---|---|---|
| `recovery/` | After a long run, once he has stopped | 12 to 18 frames (2 to 3 s): bend forward, hands on knees, catch breath, stand | standing (like idle 1) | standing (like idle 1) |
| `intro/` | Once per browser session, on arrival | 12 to 18 frames: stand, overhead stretch, get ready | standing | **"ready to run"**; he holds this until the first scroll |
| `stretch/` | Idle for a while | 10 to 14 frames | standing | standing |
| `drink/` | Idle for a while | 10 to 14 frames | standing | standing |

`recovery` only plays after sustained jogging (about 2 seconds of it), not
after every stop. `stretch` and `drink` appear after about 6 seconds of idle,
at most once every 11 seconds.

### Loading screen: `loading/` (plays once on arrival)

The title card the visitor sees first, on a plain porcelain background. It
plays at **6 fps for 2 seconds**, then fades, so **12 frames** fill it exactly
(more frames would be cut off, fewer would loop). It is a standalone moment,
so it does not need to match the standing pose: a jog in place, a wave, a
stretch, anything that says hello. It is currently a copy of the jog frames.

---

## 6. Cuts between clips

Right now the engine **cuts directly** between clips. There is no blending.
So wherever one clip hands over to another, the last frame of the first and
the first frame of the next should look **nearly the same**: same size, same
feet position, a similar stance.

- The standing pose (idle frame 1) is home base. Poses, recovery, stretch and
  drink all start and end close to it.
- Switching walk to jog needs the aligned stride from section 4.
- Moving to idle or to a pose from mid-stride will still show a small cut.
  **Optional, later:** a short 3 to 4 frame **stop** clip (jog to standing) and
  **start** clip would hide it. **(not built yet)** Do not draw these until I
  add support. I can also add a short cross-dissolve in code to soften all
  cuts. **(not built yet)**

---

## 7. Delivery and workflow

1. Export each frame as `001.png`, `002.png`, and so on (zero-padded, in
   play order). Any name that sorts correctly works, as long as it is
   consistent inside a folder.
2. Put them in the matching folder. **Delete the old test frames in that
   folder first.** Every image in a folder is played, so leftovers would mix
   in. (Your new idle frames already replaced the old ones, which is why that
   one is clean.)
3. Open `/playground` to test: simulate scroll speed, fire recovery, intro,
   stretch and drink, and preview each station pose. It uses the same code as
   the live page.
4. Order to draw (cheapest to catch mistakes early):
   **jog loop**, then **walk loop**, then run and sprint, then idle, then the
   six poses, then recovery, intro, stretch, drink.

**File size.** Frames are currently about 140 KB each, and the page loads
them all up front. A full set (about 100 frames) is too heavy as it stands.
I will convert to WebP and load the rarely used clips lazily on my side.
**(not built yet)** You only deliver full-quality PNGs, and do not need to
shrink anything yourself.

---

## 8. Checklist

- [ ] 720 x 960, transparent PNG, facing right, every frame
- [ ] Same figure size, centred near x = 360, feet on the same baseline
- [ ] No text or one-sided details you would not want flipped
- [ ] `walk/` `jog/` `run/` `sprint/` loop with no pop, frame 1 = right foot down, middle = left foot down
- [ ] Run and sprint look clearly faster than jog (lean, stride, knees, arms), not just quicker
- [ ] Planted foot slides back at a steady pace (no skating)
- [ ] Poses read clearly and loop calmly (3 to 6 frames)
- [ ] One-shots start and end near the standing pose, intro ends "ready to run"
- [ ] Old test frames deleted from each folder you replaced
