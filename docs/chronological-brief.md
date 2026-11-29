> **SUPERSEDED — historical only.** `docs/picture-book.md` is the current source of truth for structure, copy and typography. Do not build from this file.

# Chronological restructure — build brief

Written 28 November 2026. Read this alongside `BUILD_BRIEF.md`, which still governs everything not named here. Where the two conflict, this file wins.

---

## 0. What is NOT changing

Do not touch these. They are done and they are right.

- The scroll engine: sticky stage, vertical scroll driving horizontal translation
- The beat system: content plays one beat at a time, fades up, holds, fades out
- The gait ladder and momentum model in `scripts/anim/movement.ts`
- Frame auto-discovery from `src/assets/character/<clip>/`
- **Typography: Switzer and Martian Mono. Two faces. No third face.**
- The colour tokens, the spacing scale, `/styleguide`
- The contact API, the static reduced-motion landing, PhotoSwipe
- The dev guard that warns on overlapping station zones

---

## 1. The change in one line

The six thematic stations become **nine chronological stops**. The site stops being a gallery and becomes a route through a career.

**Why chronological:** Ammar was the first or the only designer on seven of the teams he has joined. That pattern is invisible in a thematic layout and obvious when you see it repeat in order. The chronology is the argument, not a filing system.

**The Trail station is removed.** Running was a topic; it is now the whole mechanic. Its `/about` link moves to the nav.

---

## 2. Station model

Add four fields to the `Station` interface in `src/data/stations.ts`:

```ts
year: string;      // "2016" · "2022 to 2026"
place: string;     // "Offshore, Indonesia" · "Kaunas"
memory?: string;   // asset folder name for the memory illustration
pace: "fast" | "dense";
```

`kind` gains a `"story"` value: a stop with a memory, a year, and one or two lines, but no shot grid.

`object` gains the new scene objects listed below.

---

## 3. The route

| # | id | year | place | object | kind | pace |
|---|---|---|---|---|---|---|
| 01 | `offshore` | 2016 | Offshore, Indonesia | rig | story | fast |
| 02 | `ayamtuang` | 2017 | Yogyakarta | cart | story | fast |
| 03 | `zagreb` | 2018 to 2020 | Zagreb | stage | story | fast |
| 04 | `hostinger` | 2019 to 2022 | Kaunas | desk | shots | dense |
| 05 | `juvare` | 2022 to 2026 | Kaunas | workstation | shots | dense |
| 06 | `cognizant` | 2026 | Vilnius | monitor | story | fast |
| 07 | `sidework` | ongoing | — | shelf | shots | dense |
| 08 | `bench` | — | — | bench | bench | dense |
| 09 | `finish` | — | — | finishline | door | dense |

**Order is fixed. Do not reorder.**

---

## 4. Copy, verbatim

Use these exactly. They replace what is in `stations.ts` today.

### 01 · offshore
```
2016 · OFFSHORE
Only designer. I designed and built an interactive safety course in
Articulate Storyline, so offshore crews could certify from the rig
instead of flying to headquarters.
```

### 02 · ayamtuang
```
2017 · AYAM TUANG
Only designer. I designed the whole service before delivery apps
existed here: ordering through a chat app, kitchen prep, location
handoff, driver dispatch.
```

### 03 · zagreb
```
2018 · INDONESIAN EMBASSY, ZAGREB
Only designer. I directed the visuals for Festival Indonesia: the
stage, the video and the print.
```

### 04 · hostinger
```
2019 to 2022 · HOSTINGER GROUP
Illustrator, then UI designer, then product designer. Both senior
designers left, so the dashboard and the design system were down
to me and one junior.
```

### 05 · juvare
```
2022 to 2026 · JUVARE
First in-house designer. I built their first design system. It still
runs their whole product line ten months after I left.
```

### 06 · cognizant
```
2026 · COGNIZANT
Only designer on a GenAI platform for a global financial institution.
Five AI tools. Most of it is under NDA, so this one is drawn.
```

### 07 · sidework
```
SIDE WORK
What I make when nobody asks.
```

### 08 · bench
```
BENCH
People I have worked with.
```

### 09 · finish
```
FINISH LINE
Open to senior product design roles.
```

---

## 5. Shot lines, corrected

Five lines currently in `stations.ts` use constructions flagged as generated-text patterns. Replace them.

| Shot | Replace with |
|---|---|
| Confirm before acting | `Every action it takes stops for a person first.` |
| A system for seven products | `Seven products shared one library, so the team stopped rebuilding demos from scratch.` |
| One page system | `Six markets needed six languages, so localisation became a field in the system.` |
| Fifty for the blog | `Fifty illustrations in a year taught me what to leave out.` |
| This site | `The code is Claude's. The drawings are mine.` |
| Emergency response, drawn | `Responders look at this screen during the worst week of their year, so the illustrations carry the warmth the data cannot.` |

**Also correct:**

- Every `N+` becomes a real number. `20+ ILLUSTRATIONS` → `20 ILLUSTRATIONS`. `50+` → `50`. `5+ MOTION PIECES` → `5 MOTION PIECES`.
- `Billing for two million` context line → `HOSTINGER · BILLING · 2 MILLION CUSTOMERS · 2021`
- `A system for seven products` context line → `JUVARE · CO-LED · 7 PRODUCTS, 2 THEMES · 2022 to 2026`
- Shot context format is now `CLIENT · ROLE · SCALE · YEARS`

---

## 6. The memory layer (new)

The one genuinely new element.

**What:** a hand-drawn, full-colour illustration of what Ammar remembers from that place. Not a screenshot, not a diagram. A thought surfacing while running.

**Where:** in the upper area of the stage, above the character, roughly where the current vertical dead space is. It fills the gap flagged in the audit.

**How it behaves:**
- Fades in as its stop arrives, on the first beat, 240ms ease-out, opacity plus a 6px rise
- Holds while the stop is active
- Fades out as the character leaves
- Under `prefers-reduced-motion` it is simply present, no transition

**Assets:** `src/assets/memory/<station-id>.webp`, discovered the same way character clips are. Missing file renders nothing, not a placeholder box.

**Sizing:** maximum 40% of viewport height, 1 per stop. On mobile it sits above the text block, not behind it.

**Rule:** the memory is the only full-colour hand-drawn element besides the character. Everything else stays geometric ink line.

---

## 7. Pacing

The single most important rule in this file.

- **`pace: "fast"`** → 1 beat, station gap reduced to about 1200px
- **`pace: "dense"`** → up to 3 beats, station gap stays at 1900px

Stops 01, 02, 03 and 06 are fast. They establish the pattern. They are runway, not portfolio.

Stops 04, 05, 07, 08, 09 are dense.

**Stop 05 (Juvare) is the longest stop on the page.** It is where the scroll slows down and the evidence lands.

Scroll from the hero to Juvare must stay short. Four fast beats, not four slow ones.

---

## 8. Scene objects

New geometric line drawings, same stroke weight and ink colour as the existing desk, shelf and door. Flat elevation, sitting on the ground line.

| id | object |
|---|---|
| `rig` | An offshore platform silhouette: legs, deck, a derrick |
| `cart` | A street food cart with a canopy |
| `stage` | A stage with a backdrop frame and two lighting stands |
| `desk` | Reuse the existing desk |
| `workstation` | Desk with two monitors |
| `monitor` | A single monitor, nothing readable on screen |
| `shelf` | Reuse the existing shelf |
| `bench` | Reuse the existing bench |
| `finishline` | Two posts with a tape across them |

**The ground line must be continuous across the whole page** and every object and the character must sit on it. This is still unfixed from the audit and it is the highest-value single change.

---

## 9. Still open from the audit

Fix these in the same pass.

1. **Ground line** continuous, everything aligned to it
2. **Close the gap** between the character and each scene object. He should overlap its footprint, not stand metres away
3. **No outline container on thumbnails.** Image sits directly on porcelain, caption in mono beneath it, outside the image
4. **Measure text contrast** against the porcelain ground. Anything under 4.5:1 gets darkened, not lightened
5. **Contact form defaults.** Budget and Timeline start empty and required. They currently default to the lowest bracket, which anchors every enquiry at the bottom
6. **Typographic apostrophe** in "what's" in the hero. It is currently a straight quote
7. **Textarea resize handle** styled or set to `resize: vertical`

---

## 10. Nav and CTAs

**Nav becomes three items:** `CV · ABOUT · CONTACT`

A recruiter's most likely action is downloading the CV. It should not require walking the whole career.

**Finish line carries three actions:**
- **Book a call** — calendar link, primary, vermilion
- **Download CV** — `/ammar-cv.pdf`, outlined
- **Contact** — opens the existing form overlay

One vermilion element per viewport still applies.

---

## 11. Assets Ammar owes

**Memory illustrations, 6 to 7.** One per career stop. This is the new drawing work.

**Pose frames.** Right now every pose folder contains byte-identical copies of the same 7-frame standing hold, and `jog`, `run`, `sprint` and `loading` are one 12-frame sequence copied four times. The clip system is correct; the drawings are not there yet. Rename the pose folders to match the new station ids when the real frames exist.

**`/public/ammar-cv.pdf`.** Web version, email only, no phone number.

**Real testimonials.** The three in `testimonials.ts` are marked PLACEHOLDER and must not ship.

---

## 12. Build order

1. Restructure `stations.ts`: new fields, new route, corrected copy
2. Ground line continuous, objects and character aligned to it, gap closed
3. New scene objects as geometric line
4. Memory layer component, with graceful absence
5. Pacing: fast and dense gaps
6. Nav and finish line
7. The seven audit fixes
8. Mobile pass at every breakpoint

**Stop after step 2 and look at it.** If the ground line and the closed gap do not make the composition read as one scene, nothing later will fix it.
