# Picture book pass — build instruction

Rewritten 29 November 2026. This supersedes the earlier version of this file and overrides `docs/chronological-brief.md` and `BUILD_BRIEF.md` wherever they conflict.

---

## 0. Do not touch

- The scroll engine, the sticky stage, the horizontal translation
- The beat system
- The character animation, the gait ladder, the clip manifest
- The colour tokens, the spacing scale, `/styleguide`
- The contact API's delivery logic (rate limit, honeypot, Resend call). Its fields and email format are specified in `docs/contact-form.md`

---

## 1. What changes

Three things.

1. **Every stop becomes two layers of text:** one short heading in Comic CAT, and a short body in Switzer beneath it.
2. **"View all" opens a modal, not a page.** No navigation, no back behaviour, no lost visitors. The per-stop routes in the earlier brief are cancelled.
3. **The scene illustration moves to the background,** on a parallax layer, so the page reads as a place being run through rather than a stack of panels.

---

## 2. Loader and hero

**Loader** — the title page, shown once per session:

> This is Ammar. He designs software, and he draws the pictures that go in it.

**Hero:**

```
AMMAR · SENIOR PRODUCT DESIGNER · DESIGN SYSTEMS · ILLUSTRATION · VILNIUS

He's been designing software for about ten years.
This is roughly how it went.
```

- Kicker in Martian Mono.
- The two lines in Comic CAT, broken exactly as written.
- The old `hero-eyebrow` row is deleted.

---

## 3. The nine stops

Each stop has a `heading` (Comic CAT) and a `body` (Switzer). Add both fields to the `Station` interface and retire `subtitle`.

**Use these verbatim. Do not smooth the uneven lengths — stop 03's heading is two words and stop 04's is six, on purpose.**

| # | id | heading | body |
|---|---|---|---|
| 01 | `offshore` | HIS FIRST JOB WAS ON AN OIL RIG. | They needed training the crews could finish without flying home. He was the only designer, so he built it too. |
| 02 | `ayamtuang` | THEN A FOOD DELIVERY SERVICE. | In Yogyakarta, years before the apps turned up. He worked out the whole thing, chat order to driver at your door. |
| 03 | `zagreb` | THEN CROATIA. | Two years at the Indonesian embassy. Only designer again. He ran the visuals for a culture festival, mostly talking to stage builders rather than designers. |
| 04 | `hostinger` | HOSTINGER HIRED HIM INTO A GAP. | Both senior designers had just left. That left him and one junior on the dashboard and the design system, much closer to engineering than before. |
| 05 | `juvare` | JUVARE HAD NO DESIGN SYSTEM. | He was their first in-house designer, so he built one. It still runs the products, though other people look after it now. |
| 06 | `cognizant` | NOW HE WORKS ON MEDICINE. | Pages patients read about their treatment, seven countries in Asia. Every sentence clears legal and medical review. Before that, AI tools he can't show anyone. |
| 07 | `sidework` | AND THE THINGS NOBODY ASKED FOR. | Letsflow, which he runs with his wife and started with characters he drew. A few small file tools, built because he kept needing them. |
| 08 | `bench` | A FEW PEOPLE HE'S WORKED WITH. | *(the testimonials are the body)* |
| 09 | `finish` | THAT'S THE RUN SO FAR. | If you want the rest, the easiest thing is to talk. |

**No company name at stop 06.** The client is under NDA. "A medicine company", "seven countries", "legal and medical review" carry the scale without it.

---

## 4. Calls to action

| Stop | Action | Opens |
|---|---|---|
| 04 Hostinger | `SEE THE WORK` | the work modal, filtered to Hostinger |
| 05 Juvare | `SEE THE SYSTEM` | the work modal, filtered to Juvare |
| 06 Cognizant | `ASK HIM ABOUT IT` | the contact overlay, directly |
| 07 Side work | `SEE THEM` | the work modal, filtered to side work |
| 01, 02, 03 | none | pure story stops |
| 09 Finish | `BOOK A CALL` · `DOWNLOAD CV` | |

Stop 06 goes to contact, not to work. There is a case study but it cannot be public, so the NDA becomes a reason to get in touch rather than a dead link.

---

## 5. The work modal

**One overlay, two states. The visitor never leaves the page.**

```
View all  →  list of that stop's work
                 ↓ click a piece
             that piece, in full
                 ↑ back arrow, inside the overlay
             the list again
                 ↓ close
             exactly where they were in the story
```

Not stacked modals. One surface that swaps contents, with its own internal back control. Closing returns the visitor to the same scroll position, because nothing ever navigated.

Reuse the existing detail modal for the piece view.

A standalone `/works` page is **not** part of this pass. It comes later and is reached from the nav, never from the story.

---

## 6. Scene illustrations

**Folder:** `src/assets/scene/`, one file per stop, named by station id.

```
src/assets/scene/offshore.svg
src/assets/scene/ayamtuang.svg
src/assets/scene/zagreb.svg
src/assets/scene/hostinger.svg
src/assets/scene/juvare.svg
src/assets/scene/cognizant.svg
src/assets/scene/sidework.svg
src/assets/scene/bench.svg
src/assets/scene/finish.svg
```

**Discovery works like the character clips.** Use a glob import keyed by station id and extension-agnostic, so dropping in `offshore.webp` later replaces `offshore.svg` with no code change. A missing file renders nothing — never a placeholder box or an outline.

**For now, generate SVG placeholders** in the existing geometric line style: a rig, a cart, a festival stage, a desk, a workstation, a monitor, a shelf, a bench, a finish line. Ammar replaces them with his own drawings.

**Contrast is Ammar's problem, not the build's.** Do not apply opacity, filters or overlays to make text readable over the illustration. He controls that in the artwork.

---

## 7. Layout

### Desktop

Text on one side, illustration on the other. **They must not overlap.** The composition keeps the text legible, not an opacity reduction.

```
┌──────────────────────────────────────────────┐
│                                              │
│   HEADING                    [ illustration ]│
│   body text                   far layer      │
│   SEE THE WORK                               │
│                                              │
│                      [character]             │
│  ──────────────────────────────────────────  │
└──────────────────────────────────────────────┘
```

Text block occupies the left half. Illustration occupies the right. Character holds position at roughly a third from the left, on the ground line.

### Mobile

Vertical stack, in this order. This is the picture-book spread on a phone.

```
HEADING
[ illustration ]
body text
SEE THE WORK
[ character on the ground line ]
```

The illustration sits **between** the heading and the body. That interruption is deliberate and it is what makes it read as a book page rather than a card.

### Both

- Generous outer margins, wider than the current grid
- Character at roughly 45 to 55% of viewport height
- Manual line breaks in the hero; bodies may wrap naturally

---

## 8. Parallax

Three layers, moving at different rates against scroll.

| Layer | Contents | Rate |
|---|---|---|
| Far | scene illustration | 0.3× |
| Mid | ground line, scene objects | 1.0× — the world |
| Near | the character | holds position |

The world already moves at 1×. The far layer moving slower is what creates distance, and it is the cheapest thing on this list that makes the page feel like somewhere rather than something.

Transform only. No layout properties inside the scroll handler.

Under `prefers-reduced-motion` the far layer is present and static.

---

## 9. Animation

Elements arrive in sequence, not together. The stagger is what makes it feel composed.

**Order of arrival, measured in scroll distance, not time:**

1. **Illustration** begins first and fades in over the longest distance. It is scenery, so it should arrive gently, as though coming into view.
2. **Heading** second, over a shorter distance. Confident, quick.
3. **Body** third, starting once the heading is near full opacity.
4. **CTA** last.

**Motion:** opacity plus a small upward translate, 6 to 10px. No scale, no blur, no rotation.

**Easing:** ease-out, unhurried. This is a picture book, not a dashboard. Err slower than a UI default.

**Exit:** the reverse, or all together — whichever reads calmer when tuned.

Under `prefers-reduced-motion` everything is simply present, with no transition at all.

---

## 10. Typography

| Role | Face |
|---|---|
| Hero statement, stop headings | **Comic CAT** |
| Hero kicker, labels, CTAs, buttons, metadata | Martian Mono |
| Stop bodies, testimonials, modal content, everything else | Switzer |

Comic CAT is **unicase** — everything in it renders as capitals. That is why the headings are short.

**Comic CAT is for titles** (changed 29 November, at Ammar's request): the hero statement, the stop headings, and every title and heading after them: the work modal's titles, the contact title and form heading, the 404 and about page titles. Use the `title` utility. Never the body, labels, the nav, the CTAs, form fields or the styleguide. If a new element needs a typeface that is not a title, it gets Switzer or Martian Mono.

Heading size: `clamp(1.5rem, 3.5vw, 2.75rem)`, line-height 1.15, tracking slightly open.
Body size: `clamp(1rem, 1.6vw, 1.25rem)`, line-height 1.6, measure capped at 52ch.

---

## 11. Build order

1. `Station` interface: add `heading`, `body`, `cta`; retire `subtitle` and the per-stop `route`
2. Replace all nine stops with §3, the hero and loader with §2
3. Typography per §10
4. `src/assets/scene/` with SVG placeholders and glob discovery per §6
5. Layout per §7, desktop and mobile
6. Parallax per §8
7. Animation per §9
8. The work modal per §5

**Stop after step 5 and look at it on both a phone and a laptop.** Parallax and animation are polish on a composition that either works or does not. If the still frame is wrong, motion will not rescue it.
