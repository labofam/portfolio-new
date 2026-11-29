/**
 * The route: nine stops, in order (docs/picture-book.md §3). Each stop is two
 * layers of text, a short heading (Comic CAT) and a body (Switzer), plus an
 * optional call to action. This module is the single source for every stop
 * and for the work shown in the work modal.
 *
 * Copy is docs/picture-book.md §3 verbatim, with typographic apostrophes.
 * `status` tracks what Ammar still owes: "confirm" lines are drafted but
 * unverified; "hand-needed" lines he must write, and their `hand` is a marker,
 * never placeholder prose. `ratio` is a content field so real images drop in
 * with no code change.
 */

import { testimonials } from "./testimonials";

export type ShotRatio = "square" | "4:3" | "16:9";
export type ShotStatus = "confirm" | "hand-needed";
export type StationKind = "story" | "bench" | "door";

// The scene objects on the ground line (the mid layer). A kind with no
// drawing yet renders nothing.
export type StationObjectKind =
  | "workbench"
  | "desk"
  | "shelf"
  | "trail"
  | "sign"
  | "bench"
  | "door"
  | "rig"
  | "cart"
  | "stage"
  | "workstation"
  | "monitor"
  | "finishline";

export interface Shot {
  title: string;
  context: string; // CLIENT · ROLE · SCALE · YEARS (Martian Mono)
  hand: string; // the line on the decision, or a [HAND NEEDED] marker
  status: ShotStatus;
  ratio: ShotRatio;
}

/**
 * A stop's call to action (docs/picture-book.md §4).
 *   work:    opens the work modal, filtered to a stop's pieces (`filter` is a
 *            station id; `list` names the filter in the modal's header)
 *   contact: opens the contact overlay directly
 *   cv:      downloads the CV
 */
export type StationCta =
  | { label: string; action: "work"; filter: string; list: string }
  | { label: string; action: "contact" }
  | { label: string; action: "cv"; href: string };

export interface Station {
  id: string;
  /** Comic CAT. Exactly as the copy gives it; the face sets it in capitals. */
  heading: string;
  /** Switzer. Empty for the bench, whose body is the testimonials. */
  body: string;
  /** Calls to action, left to right. None for the pure story stops. */
  cta?: StationCta[];
  object: StationObjectKind;
  kind: StationKind;
  /** The stop's work, shown in the work modal. */
  shots?: Shot[];
}

// Per-section spacing, in scroll px. The gaps are long on purpose: the
// character needs room to build from a walk up through jog, run and sprint
// between sections (see the endurance and momentum rules in
// scripts/anim/movement.ts). The Bench -> Door gap is longer still so the
// whole testimonial carousel plays and clears before the Door arrives.
// Station objects fade in/out around their own station (see the scroll
// controller), so the next object never slides into the current content.
export const STATION_START = 2600;
const STATION_GAP = 1900;
const BENCH_DOOR_GAP = 3600; // the gap before the last stop, the finish line
// Scroll left after the Door arrives. The sticky stage fills a screen's worth
// of the page, so the usable scroll past the Door is the tail minus the
// screen height plus the character's offset. The Door's second beat (the
// buttons) needs about 800px of it, even on a tall screen, hence the size.
export const STATION_TAIL = 1700;
const _positions: number[] = [];
const STOPS = 9; // keep in step with `stations` below (checked in dev)
for (let i = 0; i < STOPS; i++) {
  _positions[i] = i === 0 ? STATION_START : _positions[i - 1] + (i === STOPS - 1 ? BENCH_DOOR_GAP : STATION_GAP);
}
export const stationX = (i: number) => _positions[i] ?? STATION_START + i * STATION_GAP;

// ── Scroll-driven content ("beats") ──
// Each section plays its content one beat at a time, like the Bench: a beat
// fades in from below, holds at the centre, then fades out upward as the
// next arrives, all driven by scroll. A section's ZONE is the stretch of
// scroll where its title shows, its beats play and the character holds its
// pose. Zones start a little before arrival and must end before the next
// section's zone begins (checked below).
export const BEAT_SEG = 520; // scroll px per beat
const BENCH_SEG = 640; // the Bench's own pace (matches Bench.astro)

/**
 * How many beats a section plays. A stop is one spread (heading, body, CTA
 * arrive by scroll distance, see scripts/spreads.ts), so it plays one beat;
 * the bench plays one per testimonial.
 */
export function stationBeats(s: Station): number {
  return s.kind === "bench" ? testimonials.length : 1;
}

/** Scroll px per beat for a section. */
export const stationSeg = (s: Station): number => (s.kind === "bench" ? BENCH_SEG : BEAT_SEG);

/**
 * The scroll zone around a section's arrival, in px: `before` it arrives
 * and `after` it. The Door is last, so its zone never ends.
 */
export function stationZone(s: Station): { before: number; after: number } {
  const seg = stationSeg(s);
  return { before: seg * 0.5, after: s.kind === "door" ? 1e9 : seg * stationBeats(s) };
}

const confirm = (title: string, context: string, hand: string, ratio: ShotRatio): Shot => ({
  title,
  context,
  hand,
  status: "confirm",
  ratio,
});
// hand-needed: the line awaits Ammar; render the marker, keep his note nearby.
const hand = (title: string, context: string, ratio: ShotRatio): Shot => ({
  title,
  context,
  hand: "[HAND NEEDED]",
  status: "hand-needed",
  ratio,
});

export const stations: Station[] = [
  // ── 01 ──────────────────────────────────────────────────────────────
  {
    id: "offshore",
    heading: "HIS FIRST JOB WAS ON AN OIL RIG.",
    body: "They needed training the crews could finish without flying home. He was the only designer, so he built it too.",
    object: "rig",
    kind: "story",
  },
  // ── 02 ──────────────────────────────────────────────────────────────
  {
    id: "ayamtuang",
    heading: "THEN A FOOD DELIVERY SERVICE.",
    body: "In Yogyakarta, years before the apps turned up. He worked out the whole thing, chat order to driver at your door.",
    object: "cart",
    kind: "story",
  },
  // ── 03 ──────────────────────────────────────────────────────────────
  {
    id: "zagreb",
    heading: "THEN CROATIA.",
    body: "Two years at the Indonesian embassy. Only designer again. He ran the visuals for a culture festival, mostly talking to stage builders rather than designers.",
    object: "stage",
    kind: "story",
  },
  // ── 04 ──────────────────────────────────────────────────────────────
  {
    id: "hostinger",
    heading: "HOSTINGER HIRED HIM INTO A GAP.",
    body: "Both senior designers had just left. That left him and one junior on the dashboard and the design system, much closer to engineering than before.",
    cta: [{ label: "See the work", action: "work", filter: "hostinger", list: "Hostinger" }],
    object: "desk",
    kind: "story",
    shots: [
      confirm(
        "Fifty for the blog",
        "HOSTINGER · 50 ILLUSTRATIONS · 2019 to 2020",
        "Fifty illustrations in a year taught me what to leave out.",
        "square",
      ),
      confirm(
        "Billing for two million",
        "HOSTINGER · BILLING · 2 MILLION CUSTOMERS · 2021",
        "Most people renew hosting they barely remember buying, so the flow explains itself at every step.",
        "16:9",
      ),
      hand("Launch motion", "HOSTINGER · 5 MOTION PIECES · 2021 to 2022", "16:9"),
    ],
  },
  // ── 05 ──────────────────────────────────────────────────────────────
  {
    id: "juvare",
    heading: "JUVARE HAD NO DESIGN SYSTEM.",
    body: "He was their first in-house designer, so he built one. It still runs the products, though other people look after it now.",
    cta: [{ label: "See the system", action: "work", filter: "juvare", list: "Juvare" }],
    object: "workstation",
    kind: "story",
    shots: [
      confirm(
        "A system for seven products",
        "JUVARE · CO-LED · 7 PRODUCTS, 2 THEMES · 2022 to 2026",
        "Seven products shared one library, so the team stopped rebuilding demos from scratch.",
        "16:9",
      ),
      confirm(
        "Design Studio and App Builder",
        "JUVARE · WORKFLOW TOOLS · 2024",
        "Responders build their own workflows, so the builder had to work for someone who is not a designer.",
        "4:3",
      ),
      hand("RMS and Health Alert Network", "JUVARE · PUBLIC HEALTH · 2023", "4:3"),
      hand("Juvare AI", "JUVARE · EMERGENCY RESPONSE · 2025", "4:3"),
      confirm(
        "Emergency response, drawn",
        "JUVARE · 20 ILLUSTRATIONS · 2022 to 2026",
        "Responders look at this screen during the worst week of their year, so the illustrations carry the warmth the data cannot.",
        "square",
      ),
    ],
  },
  // ── 06 ──────────────────────────────────────────────────────────────
  {
    id: "cognizant",
    heading: "NOW HE WORKS ON MEDICINE.",
    body: "Pages patients read about their treatment, seven countries in Asia. Every sentence clears legal and medical review. Before that, AI tools he can’t show anyone.",
    cta: [{ label: "Ask him about it", action: "contact" }],
    object: "monitor",
    kind: "story",
  },
  // ── 07 ──────────────────────────────────────────────────────────────
  {
    id: "sidework",
    heading: "AND THE THINGS NOBODY ASKED FOR.",
    body: "Letsflow, which he runs with his wife and started with characters he drew. A few small file tools, built because he kept needing them.",
    cta: [{ label: "See them", action: "work", filter: "sidework", list: "Side work" }],
    object: "shelf",
    kind: "story",
    shots: [
      confirm(
        "Letsflow",
        "LEARNING PRODUCT FOR CHILDREN · 2026",
        "Two people built all of it, so every idea had to be one we could draw and ship ourselves.",
        "square",
      ),
      confirm("This site", "PERSONAL · 2026", "The code is Claude’s. The drawings are mine.", "square"),
      confirm(
        "Letsflow characters",
        "ORIGINAL CHARACTERS · 2026",
        "Drawn for children, which means every expression has to read at a glance.",
        "square",
      ),
      confirm(
        "Perantau Media",
        "PODCAST · BRAND AND IDENTITY · 2023",
        "A podcast for Indonesians working abroad. I hosted it and drew the brand.",
        "4:3",
      ),
    ],
  },
  // ── 08 ──────────────────────────────────────────────────────────────
  {
    id: "bench",
    heading: "A FEW PEOPLE HE’S WORKED WITH.",
    body: "",
    object: "bench",
    kind: "bench",
  },
  // ── 09 ──────────────────────────────────────────────────────────────
  {
    id: "finish",
    heading: "THAT’S THE RUN SO FAR.",
    body: "If you want the rest, the easiest thing is to talk.",
    cta: [
      { label: "Book a call", action: "contact" },
      { label: "Download CV", action: "cv", href: "/ammar-cv.pdf" },
    ],
    object: "finishline",
    kind: "door",
  },
];

if (stations.length !== STOPS) {
  throw new Error(`stations.ts: STOPS is ${STOPS} but there are ${stations.length} stations`);
}

// Dev guard: a section's zone must end before the next one begins.
if (import.meta.env?.DEV) {
  for (let i = 0; i < stations.length - 1; i++) {
    const end = stationX(i) + stationZone(stations[i]).after;
    const next = stationX(i + 1) - stationZone(stations[i + 1]).before;
    if (end > next) console.warn(`[stations] zone of "${stations[i].id}" overlaps "${stations[i + 1].id}" by ${end - next}px`);
  }
}
