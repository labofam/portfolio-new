/**
 * Spreads: the per-stop picture-book page (docs/picture-book.md §8, §9).
 *
 * Everything here is a pure function of scroll position, written as
 * transform + opacity only (plus a paint-only visibility toggle), inside one
 * rAF-throttled scroll handler, so scrolling back plays it in reverse and no
 * layout property is touched while scrolling. Layout is read only on resize
 * and once fonts are ready, to split the text into its rendered lines.
 *
 * THE FLOW OF TEXT. A stop's text is a long, continuous reading, not a flash.
 * Its window opens LEAD px of scroll before the character reaches the stop's
 * object and closes TAIL px after, and the windows of neighbouring stops meet
 * end to end, so there is never an empty stretch between two stops (and the
 * first stop's window opens as soon as the hero has left):
 *
 *   1. the illustration comes in first, gently, over a long distance
 *   2. then the text, ONE LINE AT A TIME (heading lines, then body lines),
 *      a line every STEP px of scroll
 *   3. then the call to action
 *   4. a hold: everything is on screen and nothing is moving but the scenery
 *   5. then it leaves the way it came, line by line, top to bottom, while
 *      the next stop's illustration is already arriving
 *
 * Each line rises TRAVEL px as it fades in and keeps rising as it leaves.
 * No scale, blur or rotation. Ease-out, and a gentle one.
 *
 * THE FAR LAYER. The world, the ground line and the objects ride at 1x; the
 * character holds his place; the scene illustration drifts at FAR_RATE (0.3x),
 * which is what makes it distant.
 *
 * Markup contract:
 *   [data-spread="<id>"]   a stop's panel (and the bench)
 *   [data-lines]           an element whose lines arrive one by one
 *   [data-a="cta"]         the call to action, which arrives after the lines
 *   [data-drift]           the illustration's wrapper (the far layer)
 *   [data-a="art"]         the illustration itself
 *   [data-hero]            the hero, whose lines leave one by one
 */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - (1 - t) * (1 - t); // gentle: a picture book, not a dashboard

export const FAR_RATE = 0.3;

// ── Timing, all in SCROLL PX ──
const TRAVEL = 8; // px a line rises; within the brief's 6 to 10
const LEAD = 1100; // the window opens this far before the character reaches the object
const TAIL = 800; // and closes this far after
const ART_IN = 360; // the illustration's arrival distance, the longest
const LINES_AT = 100; // the first line starts this far into the window
const STEP = 80; // scroll px between one line starting and the next
const LINE_LEN = 140; // a line's own fade distance
const CTA_LEN = 140;
const EXIT_STEP = 40; // leaving is quicker than arriving
const EXIT_LEN = 110;
const ART_OUT_BEFORE = 200; // the illustration starts leaving this far before the window closes...
const ART_OUT_LEN = 360; // ...and takes this long, so it overlaps the next one's arrival
const ART_TAIL = 200; // the panel stays visible this long past the window for that
// The hero: its lines start leaving a little after the first scroll, in order.
const HERO_OUT_AT = 60;
const HERO_STEP = 50;
const HERO_LEN = 120;
const HERO_GAP = 100; // the first stop's window opens this far after the hero has gone
// The illustration's drift is centred on the middle of its window. On a laptop
// it is nudged right so it never comes back over the text column on its way out.
const DESKTOP_BIAS = 100;
const ANCHOR_CAP = 1200;

type Item = {
  el: HTMLElement;
  inAt: number; // absolute scroll y where it starts arriving
  inLen: number;
  outAt: number; // absolute scroll y where it starts leaving
  outLen: number;
  last: string;
};

type Spread = {
  el: HTMLElement;
  scene: HTMLElement | null;
  drift: HTMLElement | null;
  mid: number; // absolute scroll y where the illustration sits where the layout put it
  start: number;
  end: number; // Infinity: the finish line never leaves
  items: Item[];
  idle: boolean;
};

/** Split an element's text into one block per rendered line. Returns the lines. */
function splitLines(el: HTMLElement): HTMLElement[] {
  if (el.dataset.src === undefined) el.dataset.src = el.innerHTML;
  el.classList.remove("is-split");
  el.innerHTML = el.dataset.src;

  const words: HTMLElement[] = [];
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const part of (child.textContent ?? "").split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            frag.append(" ");
          } else {
            const w = document.createElement("span");
            w.textContent = part;
            words.push(w);
            frag.append(w);
          }
        }
        child.replaceWith(frag);
      } else if (child.nodeType === 1 && (child as Element).tagName !== "BR") {
        walk(child);
      }
    }
  };
  walk(el);

  // A word that sits lower than the one before it starts a new line (a <br>
  // does the same). Measured once, here.
  const groups: string[][] = [];
  let top = NaN;
  for (const w of words) {
    const t = w.offsetTop;
    if (!groups.length || Math.abs(t - top) > 2) {
      groups.push([]);
      top = t;
    }
    groups[groups.length - 1].push(w.textContent ?? "");
  }

  el.textContent = "";
  const lines = groups.map((g) => {
    const ln = document.createElement("span");
    ln.className = "ln";
    ln.textContent = g.join(" ") + " ";
    el.append(ln);
    return ln;
  });
  el.classList.add("is-split");
  return lines;
}

export function initSpreads() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const char = document.querySelector<HTMLElement>(".character");
  const panels = Array.from(document.querySelectorAll<HTMLElement>("[data-spread]"));
  const heroEl = document.querySelector<HTMLElement>("[data-hero]");
  if (!char || !panels.length) return;

  let spreads: Spread[] = [];
  let heroItems: Item[] = [];
  let heroEnd = 0;
  let heroIdle = false;

  const build = () => {
    const c = char.getBoundingClientRect();
    const cx = c.left + c.width / 2;
    const bias = window.innerWidth >= 1024 ? DESKTOP_BIAS : 0;

    // The hero: kicker lines, then statement lines, leaving in that order.
    heroItems = [];
    if (heroEl) {
      const lines = Array.from(heroEl.querySelectorAll<HTMLElement>("[data-lines]")).flatMap(splitLines);
      heroItems = lines.map((el, i) => ({
        el,
        inAt: -Infinity,
        inLen: 1,
        outAt: HERO_OUT_AT + i * HERO_STEP,
        outLen: HERO_LEN,
        last: "",
      }));
      heroEnd = heroItems.length ? HERO_OUT_AT + (heroItems.length - 1) * HERO_STEP + HERO_LEN : 0;
      heroIdle = false;
    }

    spreads = panels.map((el, k) => {
      const id = el.dataset.spread ?? "";
      const scene = document.querySelector<HTMLElement>(`[data-world] [data-station="${id}"]`);
      const arrival = scene ? scene.offsetLeft - cx : 0; // scroll y at which he reaches the object
      const zoneAfter = Number(scene?.dataset.zoneAfter ?? 520);
      // The first stop opens as soon as the hero has gone; the rest open LEAD before.
      const start = k === 0 ? heroEnd + HERO_GAP : arrival - LEAD;
      const end = zoneAfter >= 1e8 ? Infinity : arrival + Math.max(TAIL, zoneAfter + 200);

      const lineEls = Array.from(el.querySelectorAll<HTMLElement>("[data-lines]")).flatMap(splitLines);
      const cta = el.querySelector<HTMLElement>('[data-a="cta"]');
      const art = el.querySelector<HTMLElement>('[data-a="art"]');
      const drift = el.querySelector<HTMLElement>("[data-drift]");

      const n = lineEls.length + (cta ? 1 : 0);
      const outBegin = Number.isFinite(end) ? end - (n * EXIT_STEP + EXIT_LEN) : Infinity;
      const items: Item[] = [];
      if (art) {
        items.push({
          el: art,
          inAt: start,
          inLen: ART_IN,
          outAt: Number.isFinite(end) ? end - ART_OUT_BEFORE : Infinity,
          outLen: ART_OUT_LEN,
          last: "",
        });
      }
      lineEls.forEach((ln, i) =>
        items.push({
          el: ln,
          inAt: start + LINES_AT + i * STEP,
          inLen: LINE_LEN,
          outAt: outBegin + i * EXIT_STEP,
          outLen: EXIT_LEN,
          last: "",
        }),
      );
      if (cta) {
        items.push({
          el: cta,
          inAt: start + LINES_AT + lineEls.length * STEP + 40,
          inLen: CTA_LEN,
          outAt: outBegin + lineEls.length * EXIT_STEP,
          outLen: EXIT_LEN,
          last: "",
        });
      }

      const span = Number.isFinite(end) ? end - start : ANCHOR_CAP * 2;
      return {
        el,
        scene,
        drift,
        mid: start + Math.min(span, ANCHOR_CAP * 2) / 2 + bias / FAR_RATE,
        start,
        end,
        items,
        idle: false,
      };
    });
  };

  const apply = (it: Item, y: number, leave: number, arrive: number) => {
    const op = arrive * (1 - leave);
    const ty = TRAVEL * (1 - arrive) - TRAVEL * leave; // rises in, keeps rising out
    const o = op.toFixed(3);
    const t = `translate3d(0,${ty.toFixed(2)}px,0)`;
    const key = `${o}|${t}`;
    if (key === it.last) return;
    it.last = key;
    it.el.style.opacity = o;
    it.el.style.transform = t;
    if (it.el.dataset.a === "cta") {
      it.el.style.pointerEvents = op > 0.5 ? "auto" : "none";
      it.el.style.visibility = op > 0 ? "visible" : "hidden";
    }
  };

  const update = () => {
    const y = window.scrollY;

    // The hero: present at rest, its lines leave in order.
    if (heroItems.length) {
      if (y > heroEnd + 40) {
        if (!heroIdle) {
          for (const it of heroItems) apply(it, y, 1, 1);
          heroIdle = true;
        }
      } else {
        heroIdle = false;
        for (const it of heroItems) apply(it, y, clamp01((y - it.outAt) / it.outLen), 1);
      }
    }

    for (const s of spreads) {
      const open = y >= s.start - 20 && y <= s.end + ART_TAIL;
      s.el.classList.toggle("is-on", open);
      if (!open) {
        // Out of its window: make sure everything is at rest, once.
        if (!s.idle) {
          const gone = y < s.start;
          for (const it of s.items) apply(it, y, gone ? 0 : 1, gone ? 0 : 1);
          s.idle = true;
        }
        continue;
      }
      s.idle = false;

      // Far layer: translate only, at FAR_RATE of the scroll.
      if (s.drift) s.drift.style.transform = `translate3d(${(-FAR_RATE * (y - s.mid)).toFixed(1)}px,0,0)`;

      for (const it of s.items) {
        const arrive = easeOut(clamp01((y - it.inAt) / it.inLen));
        const leave = Number.isFinite(it.outAt) ? clamp01((y - it.outAt) / it.outLen) : 0;
        apply(it, y, leave, arrive);
      }
    }
  };

  let raf = 0;
  const schedule = () => {
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0;
        update();
      });
  };

  const rebuild = () => {
    build();
    update();
  };

  build();
  update();
  addEventListener("scroll", schedule, { passive: true });
  let resizeT = 0;
  addEventListener(
    "resize",
    () => {
      clearTimeout(resizeT);
      resizeT = window.setTimeout(rebuild, 120);
    },
    { passive: true },
  );
  addEventListener("load", rebuild);
  // The lines depend on the typeface: measure again once the faces are in.
  document.fonts?.ready.then(rebuild);
}
