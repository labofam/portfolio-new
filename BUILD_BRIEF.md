> **SUPERSEDED — historical only.** `docs/picture-book.md` is the current source of truth for structure, copy and typography. Do not build from this file.

# Build brief — ammar portfolio site

Hand this file to Claude Code at the start of the project. Keep it in the repo root. It is the source of truth for every decision already made. If something here conflicts with a later instruction in chat, the later instruction wins, but say so out loud rather than silently diverging.

---

## 1. What this is

A craft-led personal portfolio site for Ammar, a senior product designer. It is not a case-study site. Case studies happen in interviews. This site exists to make one thought land in the visitor's head within five seconds:

> **"He uses AI like a tool, and you can still see his hand in the work."**

Every decision gets tested against that sentence. The question is always: does this show the hand, or hide it?

**The visitor** is one type with three doorways: hiring managers, freelance leads, and people who follow his work. They share one need, a fast read on whether his taste is real. Do not design three paths.

**The problem being solved** is that every senior designer's portfolio now looks the same. The site must be visibly un-templatable on the first screen.

---

## 2. The mechanic

**Scroll is the controller.** An illustrated character (Ammar himself, side profile, hand-drawn) walks, runs and idles in response to scroll. He passes stations that open real content.

Three beats make the magic moment:

1. **At rest.** Character idles. One line of text. **No scroll cue, no arrow, no "scroll to explore."** The idle creates the itch. An instruction converts discovery into compliance and kills the moment.
2. **First scroll.** He moves. No threshold, no delay, no minimum scroll distance. Ten pixels of scroll produces ten pixels of walk. Latency here is fatal.
3. **Scroll back up.** He walks backwards. This beat proves agency and is what actually lands it.

**Critical implementation note: scroll-linked, not scroll-triggered.** The character's animation frame and world position are a *function of scroll position*, computed every frame. They are not a timeline that fires on intersection. Do not use IntersectionObserver-triggered CSS animations for the character. Use a scroll listener (or `scroll-timeline` where supported) driving a transform.

**Gait from velocity.** Compute scroll velocity. Stopped = idle, slow = walk, fast = run. Debounce the state transitions so it does not flicker between walk and run.

**Camera-follow.** The character holds a fixed horizontal position and the *world* translates past him. Do not translate the character across the viewport. He is at ~33% from the left on desktop, ~25% on mobile. This keeps him always visible, makes station timing predictable, and solves mobile.

---

## 3. Tech stack

- **Astro** — static output, islands only where needed
- **Tailwind** — via `@tailwindcss/vite`, CSS-first config using `@theme` in a global stylesheet. Do not use a `tailwind.config.js` unless something actually requires it. Verify the current Astro + Tailwind integration docs before wiring, as this has changed between versions.
- **Vercel** — deployment target
- **Fonts self-hosted.** Do not load from a CDN. Download Switzer (Fontshare) and Martian Mono, subset to Latin, serve as woff2 with `font-display: swap`.

Keep JavaScript minimal. The character animation is the only substantial client-side script. Everything else should be static HTML.

---

## 4. Design system

This section is the reusable foundation. New pages added later must inherit from it without modification. Define it once as tokens, then build every component from tokens only. **No arbitrary values in markup.** If a value is needed that is not in the system, add it to the system first.

### 4.1 Color

| Token | Value | Use |
|---|---|---|
| `porcelain` | `#F2F0EB` | Page ground |
| `ink` | `#17171A` | Text, line illustration, the ground line |
| `graphite` | `#6E6E73` | Secondary text, mono labels, inactive states |
| `vermilion` | `#D9502F` | The one live element |
| `hairline` | `#DDDAD3` | Rules, card edges, dividers |

These hex values are **provisional**. They were chosen on reasoning, not on screen. Once Switzer is rendering on porcelain, expect to adjust them. Build them as tokens so adjustment is one edit.

**The hard rule: one vermilion element per viewport.** Vermilion marks what is live — the active nav item, the station currently reached, the submit button. Never two at once. The moment it appears twice it stops meaning "this is live" and becomes brand paint. If a layout seems to need two, the layout is wrong.

No dark mode for v1. The site is a single designed surface. Add `color-scheme: light` and move on.

### 4.2 Type

Two faces. No third.

- **Switzer** — everything structural. Headlines, body, navigation.
- **Martian Mono** — every label, button, caption, metadata line, and nav item. **Always uppercase, always wide tracking (~0.08em), always 11–12px.** This is the single most identity-carrying rule in the system. There are no mixed-case labels anywhere on the site.

Fluid scale using `clamp()`, so mobile is handled by the scale itself rather than by breakpoint overrides:

| Token | Size | Face | Use |
|---|---|---|---|
| `display` | `clamp(2.5rem, 8vw, 6rem)` | Switzer, 500, tracking -0.03em | Hero line, station titles |
| `h1` | `clamp(2rem, 5vw, 3.5rem)` | Switzer, 500, tracking -0.02em | Page titles |
| `h2` | `clamp(1.5rem, 3vw, 2.25rem)` | Switzer, 500, tracking -0.01em | Section heads |
| `body-lg` | `clamp(1.125rem, 2vw, 1.375rem)` | Switzer, 400 | Lead paragraphs |
| `body` | `1rem` | Switzer, 400, line-height 1.6 | Everything else |
| `label` | `0.6875rem` | Martian Mono, 400, uppercase, tracking 0.08em | All labels |

Measure caps at `65ch` for body text.

### 4.3 Spacing

8px base. Scale: `4, 8, 16, 24, 32, 48, 64, 96, 128, 192`. Nothing outside it.

### 4.4 Grid and layout

- 12 columns desktop, 4 columns mobile
- Max content width `1440px`
- Gutters: `24px` mobile, `48px` desktop
- Generous outer margins. The references all breathe. Resist filling space.

### 4.5 Breakpoints

```
sm   640   large phone
md   768   tablet
lg   1024  small laptop  — character mechanic switches to desktop behaviour here
xl   1280  desktop
```

### 4.6 Illustration rules

**Everything except the character is geometric vector line.** Ink, single stroke weight (1.5px at 1x), no fills, no texture, no wobble. Icons, station objects, UI mockup frames, diagrams, the ground line. All of it drawn as if with a compass and ruler.

**The character is the only hand-drawn object and the only polychrome one.** It keeps its full palette (black cap, grey jacket with red and green panels, orange nose).

This is not a style preference. It is the thesis rendered as art direction: the world is the machine, he is the hand. If station objects are also drawn in crayon, the site becomes a picture book and the contrast disappears.

### 4.7 Banned

- Gradients on chrome (a gradient inside a displayed artwork is fine)
- 3D renders, iridescent blobs, pearlescent anything
- Stock photography
- AI-generated imagery presented as final work
- Drop shadows. Use the hairline token for separation.
- A second accent colour
- Any typeface other than Switzer and Martian Mono
- Scroll-jacking, smooth-scroll libraries that override native scroll, parallax on content

---

## 5. Mobile

Mobile is not a reduction. It is the same experience at a different scale, and it must be built alongside desktop rather than retrofitted.

**Character.** Scales to ~40% of viewport height, holds position at ~25% from the left. The mechanic is identical because scroll is identical. This is the main reason scroll was chosen as the controller over any game-style input.

**Ground line.** Persists. It is the spine on every breakpoint.

**Stations.** Vertical rhythm compresses. Spacing between stations drops roughly 40%.

**Overlays.** Become full-height bottom sheets. They still stop short of the ground line so the character stays visible and idling underneath. Dismiss by swipe-down *and* an explicit close button in the top right — swipe alone is undiscoverable.

**Zoom view.** Use native pinch-to-zoom on mobile rather than a custom gesture handler. On desktop, implement 2D pan and zoom (not 3D orbit). Scroll-to-zoom, drag-to-pan, click outside or Escape to close.

**Touch.** No hover states carry meaning. Station reveal happens on arrival, never on hover. Minimum tap target 44×44px.

**Safe areas.** `viewport-fit=cover` plus `env(safe-area-inset-*)` padding on anything fixed to the top or bottom.

**Nav.** The persistent nav collapses to two Martian Mono labels (`WORK`, `CONTACT`) top right. No hamburger — there are not enough destinations to justify one.

---

## 6. The character: placeholder strategy

The real illustration is being drawn separately and is not available yet. **Build the complete mechanic against a placeholder, with the asset swap isolated to one module.**

### 6.1 Abstraction

Create a single `Character` component with this contract, so swapping the placeholder for real frames touches nothing else:

```
state:    'idle' | 'walk' | 'run' | 'pose'
frame:    number        // current frame index within the state
poseId:   string | null // which station pose, when state is 'pose'
facing:   'forward' | 'backward'
```

Everything upstream (scroll listener, velocity calculation, station proximity) computes this state. The component only renders it. The scroll and station logic must not know whether it is drawing an SVG placeholder or a sprite sheet.

### 6.2 Placeholder (build now)

An inline geometric SVG figure in ink line — same construction language as the station objects, correct proportions and height, roughly matching the real character's silhouette. Simple articulated limbs. Animate it by transforming limb groups.

This deliberately looks like a wireframe rather than a bad drawing of a person, which makes it read as an intentional placeholder during development.

Also build the **MVP mode**: a single static image that translates with scroll, bobs on a vertical sine wave, and tilts a few degrees forward at speed, with no limb animation. Ammar has one existing side-profile drawing that can drop straight into this. This mode is how the mechanic gets validated before 45 frames are drawn. Make it a flag, not a separate code path.

### 6.3 Real frames (swap later)

- 12fps, animated on twos
- Frame budget ~45: walk 8, run 6, idle 6, loader draw-in 8, seven station poses with 2-frame transitions
- Drawn at 2x display size, exported as WebP sprite sheets
- Locomotion (walk/run/idle) in one sheet loaded immediately; station poses in a second, lazy-loaded sheet
- Rendered by shifting background-position or drawing to canvas

**Do not use:** GIF (256 colours destroys crayon texture), video, Lottie (vector, wrong for textured raster), or cut-out rigging with transformed limbs (texture tears at joints and reads machine-tweened).

### 6.4 Tuning value

**Frames per pixel of scroll** governs perceived smoothness, not fps. Start at one walk frame per 40px of scroll. Expose it as a named constant at the top of the module. It will be tuned by feel.

---

## 7. Pages

Hybrid routing. The landing carries the experience; each shot station also has a conventional page that lists all its shots.

```
/                 the walk — all stations, first three shots each
/workbench        all Workbench shots (conventional page, no character)
/desk             all Desk shots (conventional page, no character)
/shelf            all Shelf shots (conventional page, no character)
/about            Ammar, the Idea→Define→Design→Build framework, running
```

**Three-thumbnail rule.** On the landing each station shows a maximum of three thumbnails plus a `VIEW ALL · N` button (Martian Mono, not vermilion) that leads to the station page. Thumbnails occupy the right half; the character holds 25–33% from the left at full opacity and nothing stacks over him. Full interaction no longer stays only on the landing: the station pages are built from the same shot data (authored once) and the /styleguide design system, carry no character and no view transitions, and show the mono station label, the Switzer line, a hairline ground line under the header, the full grid, and a Martian Mono back link to `/`.

Contact lives on `/` as a station. No separate contact page.

### 7.1 Landing page structure

A single ink hairline **ground line** runs the full length of the page. The character walks on it. Every station sits on it. It never breaks. This is what makes a vertical scroll read as a horizontal world.

Stations in order:

| # | Station | Content | Thumbnail opens |
|---|---|---|---|
| 1 | Workbench | AI work | Content modal (three-line + mockups) |
| 2 | Desk | Enterprise software, systems | Content modal (three-line + mockups) |
| 3 | Shelf | Illustration | PhotoSwipe image/video preview |
| 4 | Trail | Running, who he is, short | Links to `/about` |
| 5 | Bench | Testimonials | Inline, float around the seated character, one at a time on scroll |
| 6 | Door | CV download + contact form | Inline contact panel |

Letsflow is no longer a station; it appears as shots under Workbench and Shelf. **AI work is first deliberately.** It carries the thesis, and the read happens in the first fifteen seconds. Do not reorder.

### 7.2 Station behaviour

On arrival the reached station reveals its head and its first three thumbnails, staggered. Thumbnails sit in the right half, clear of the character; the pose stays at full opacity. Modals (the content modal, the Door contact panel) sit **above** the character on z-index and never dim him — he keeps pointer-events: none so he never blocks them.

### 7.3 Shot grid and detail view

Work is presented as individual shots, not case studies. Each shot gets exactly three lines:

1. **Title** — plain, not clever
2. **Context** — one line, Martian Mono: `JUVARE · EMERGENCY RESPONSE PLATFORM · 2024`
3. **The hand** — one line on the decision only he would have made

That third line is the whole site in miniature. Build the content model so it is required, not optional.

No process sections, no invented metrics, no "The Challenge / The Process / The Outcome."

Clicking a Workbench or Desk thumbnail opens the content modal (three lines + mockup screenshots), the same modal on the landing and the station page. Clicking a Shelf thumbnail opens a PhotoSwipe image/video preview, not the content modal. There is no `/work/[slug]`; the station pages (`/workbench`, `/desk`, `/shelf`) list all shots.

### 7.4 Testimonials

He sits on the bench. Quotes appear one at a time as scroll continues. Name and role in Martian Mono uppercase. No carousel, no star ratings, no logo wall, no avatars unless real photos exist.

### 7.5 Contact form

Six fields, one optional. Do not add more.

| Field | Type |
|---|---|
| Name | text |
| Email | email |
| What are you building? | textarea, open — **not** a project-type dropdown |
| Budget | range selector, 3–4 brackets |
| Timeline | select: now / next quarter / exploring |
| Link | url, optional — "Site or product, if there is one" |

Deliberately excluded: company, role, how did you hear about us, phone, project type. Each is a field better learned in the first reply than lost a lead over.

No visible pricing anywhere on the site.

Two CTAs at the Door station: **CV download** (hiring) and **the form** (clients).

---

## 8. Loader

A title card, not a load mask. Astro is fast; there is no load time to cover. Do not add artificial delay.

- Character draws in stroke by stroke, then lands and the ground line extends outward into the page
- **Time-boxed: ~800ms, hard maximum 1200ms**
- Full version on first arrival in a session only. Store a session flag.
- Internal navigation gets a shortened version — the character steps across rather than redrawing
- Persists across route changes using Astro view transitions, so the character genuinely continues rather than restarting

With the placeholder, the draw-in is an SVG path `stroke-dasharray` animation. This is temporary and gets replaced by the real frame sequence.

---

## 9. Onboarding and states

There is no onboarding. The mechanic needs no teaching. Four states must be handled correctly:

**First arrival.** Full loader. Idle. No cue of any kind.

**Return visit.** Same session: no loader. New session: shortened loader.

**`prefers-reduced-motion`.** Static character, no loader, no scroll-linked movement. Stations become a conventional vertical page. **Design this deliberately — it is a real version of the site, not a degraded fallback.** It should look intentional.

**No JavaScript / slow connection.** All content is real DOM and renders without JS. The character sits still. Stations are markup, not JS-rendered.

**Skip affordance.** A small persistent nav in Martian Mono, top right, jumping straight to Work or Contact. A hiring manager with eleven tabs open should not have to walk the whole path to find the CV. The walk is an experience for people who want it, not a toll for people who do not.

---

## 10. Performance budget

| Metric | Target |
|---|---|
| LCP | < 1.5s |
| Character sprite sheet (locomotion) | < 300KB |
| Total JS | < 50KB gzipped |
| Fonts | 2 families, Latin subset, woff2 |

Lazy-load everything below the first station. Station pose sheet loads on idle, not on arrival.

Scroll handler must be passive and rAF-throttled. Never write to layout-triggering properties inside the scroll handler — transform and opacity only.

---

## 11. Build order

Each step is testable on its own. Do not skip ahead.

**Session 1 — foundation**
1. Astro project, Tailwind via `@tailwindcss/vite`, Vercel adapter
2. Self-host Switzer and Martian Mono
3. Design tokens in `@theme` — colours, type scale, spacing
4. Base layout, the three routes as empty shells
5. A `/styleguide` route rendering every token and component state. **Build this first and keep it.** It is how the system stays consistent when pages are added later.

**Session 2 — the mechanic**
6. Ground line spanning the page
7. Scroll position and velocity, rAF-throttled
8. `Character` component with the state contract from §6.1
9. SVG placeholder figure, camera-follow translation
10. State machine: idle / walk / run, with debounced transitions
11. Tune frames-per-pixel until it feels right

**Session 3 — stations**
12. Station component, positioned along the ground line
13. Geometric line objects for each of the seven
14. Proximity detection and arrival state
15. Overlay that stops short of the ground line
16. Shot grid and the three-line content model

**Session 4 — content and detail**
17. Content collections for work, shots, testimonials
18. `/work/[slug]` with view transitions
19. `/about` with the framework section
20. Pan-and-zoom detail view
21. Contact form

**Session 5 — states and polish**
22. Loader, session flag, shortened variant
23. `prefers-reduced-motion` version, designed not defaulted
24. Mobile pass across every breakpoint
25. Performance pass against the budget
26. Reconcile the provisional hex values against what is actually on screen

---

## 12. Things not to do

- Do not add a scroll cue, arrow, or "scroll to explore" text
- Do not translate the character across the viewport — move the world
- Do not use IntersectionObserver-triggered animation for the character
- Do not install a smooth-scroll or scroll-jacking library
- Do not add a second accent colour
- Do not use any arbitrary Tailwind value — extend the system instead
- Do not add fields to the contact form
- Do not reorder the stations
- Do not write case-study sections
- Do not generate the character illustration with an image model. It cannot hold consistency across 45 frames, and a generated character would falsify the site's central claim.
- Do not add a third typeface
- Do not cover the character with an overlay

---

## 13. Copy

Real copy lives in `COPY.md` in the repo root. Use it verbatim.

**Do not write copy.** Where a string is missing, insert a visible marker in this exact form:

```
[COPY: hero line]
[COPY: station 03 subtitle]
```

Never lorem ipsum. Never plausible draft prose. Placeholder text that reads like finished copy survives into production because nobody deletes text that already sounds fine.

Voice rules, if a string genuinely must be generated (error states, aria-labels): plain and specific, no em dashes anywhere including microcopy. Banned words: passionate, delightful, seamless, elevate, unlock, leverage, journey, game-changer, dive into, in today's world, whether you're X or Y, delve, pixel-perfect, wizard, crafting experiences.

All labels and buttons are uppercase. There are no mixed-case labels on this site.

---

## 14. Open items

These get resolved by doing, not deciding. Flag them when reached rather than guessing:

- Exact hex values, once Switzer is rendering on porcelain
- Frames per pixel of scroll, once it can be felt
- Whether the Letsflow station opens an overlay or goes outbound
- Whether `/about` needs view transitions or works as a normal navigation
