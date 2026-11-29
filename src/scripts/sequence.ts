/**
 * Beat player. A section's content is a list of beats ([data-beat]) that
 * play one at a time as the visitor keeps scrolling: each fades in from
 * below, holds at the centre, then fades out upward as the next arrives.
 * Same motion as the Bench carousel. Everything is a function of scroll
 * position, so scrolling back plays it in reverse.
 *
 * Markup contract, on the section's panel:
 *   data-seq="<station id>"   the station this panel belongs to
 *   data-seg="<px>"           scroll px each beat takes
 *   data-hold="last"          (optional) the last beat stays once reached
 *   [data-beat]               each beat, absolutely centred in its stage
 *
 * Only a beat that is visible enough takes pointer events, so an invisible
 * beat never blocks a click on the one in front.
 */
const TRAVEL = 64; // px a beat rises through as it enters and leaves

export function initSequences() {
  const char = document.querySelector<HTMLElement>(".character");
  const panels = Array.from(document.querySelectorAll<HTMLElement>("[data-seq]"));
  if (!char || !panels.length) return;

  type Seq = { panel: HTMLElement; beats: HTMLElement[]; seg: number; hold: boolean; scene: HTMLElement | null; arrival: number };
  const seqs: Seq[] = panels.map((panel) => ({
    panel,
    beats: Array.from(panel.querySelectorAll<HTMLElement>("[data-beat]")),
    seg: Number(panel.dataset.seg) || 520,
    hold: panel.dataset.hold === "last",
    scene: document.querySelector<HTMLElement>(`[data-world] [data-station="${panel.dataset.seq}"]`),
    arrival: 0,
  }));

  const recompute = () => {
    const c = char.getBoundingClientRect();
    const cx = c.left + c.width / 2;
    for (const s of seqs) s.arrival = s.scene ? s.scene.offsetLeft - cx : 0;
  };

  const update = () => {
    const y = window.scrollY;
    for (const s of seqs) {
      const d = y - s.arrival; // scroll px past this section's arrival
      const last = s.beats.length - 1;
      s.beats.forEach((b, i) => {
        const p = (d - i * s.seg) / s.seg; // this beat's progress, 0 to 1
        let op: number;
        let ty: number;
        if (p <= 0) {
          op = 0;
          ty = TRAVEL;
        } else if (p >= 1 && !(s.hold && i === last)) {
          op = 0;
          ty = -TRAVEL;
        } else if (s.hold && i === last && p >= 0.5) {
          op = 1; // the final beat stays once it has arrived
          ty = 0;
        } else {
          op = Math.cos((p - 0.5) * Math.PI); // 0 at the edges, 1 at the centre
          ty = (0.5 - p) * 2 * TRAVEL;
        }
        b.style.opacity = op.toFixed(3);
        b.style.transform = `translateY(calc(-50% + ${ty.toFixed(1)}px))`;
        b.style.pointerEvents = op > 0.5 ? "auto" : "none";
      });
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

  recompute();
  update();
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", () => {
    recompute();
    update();
  }, { passive: true });
  // Fonts and layout settle after first paint; measure again.
  addEventListener("load", () => {
    recompute();
    update();
  });
}
