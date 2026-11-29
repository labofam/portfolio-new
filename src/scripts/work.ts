/**
 * The work modal (docs/picture-book.md §5). One overlay, two states: the
 * list of a stop's work, and one piece in full. The same surface swaps its
 * contents; the back control is inside it. Nothing ever navigates, so closing
 * returns the visitor to the exact scroll position they left.
 *
 * Openers are any [data-work-open="<station id>|all"]: the stop CTAs and the
 * nav's Work. Escape and a click on the backdrop close from either state.
 */
import { stations, type Shot, type Station } from "../data/stations";

const RATIO: Record<Shot["ratio"], string> = { square: "1 / 1", "4:3": "4 / 3", "16:9": "16 / 9" };

/** The stops whose CTA opens work, with the name the modal gives their list. */
const workStops = stations.flatMap((s) => {
  const cta = s.cta?.find((c) => c.action === "work");
  return cta && cta.action === "work" && s.shots?.length ? [{ station: s, list: cta.list }] : [];
});

export function initWork() {
  const modal = document.querySelector<HTMLElement>("[data-work-modal]");
  if (!modal) return;
  const html = document.documentElement;
  const ctx = modal.querySelector<HTMLElement>("[data-modal-context]")!;
  const listView = modal.querySelector<HTMLElement>('[data-view="list"]')!;
  const pieceView = modal.querySelector<HTMLElement>('[data-view="piece"]')!;
  const back = modal.querySelector<HTMLButtonElement>("[data-work-back]")!;
  const title = modal.querySelector<HTMLElement>("[data-modal-title]")!;
  const hand = modal.querySelector<HTMLElement>("[data-modal-hand]")!;
  const mockups = modal.querySelector<HTMLElement>("[data-modal-mockups]")!;

  let opener: HTMLElement | null = null;
  let openedAt = 0; // the scroll position when it opened
  let listLabel = "Work";
  let listScroll = 0;
  let lastPiece: HTMLElement | null = null; // the list row the open piece came from

  const isOpen = () => !modal.hidden;

  function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function renderList(filter: string) {
    const groups = filter === "all" ? workStops : workStops.filter((w) => w.station.id === filter);
    listLabel = filter === "all" || groups.length !== 1 ? "Work" : groups[0].list;
    listView.replaceChildren(
      ...groups.map(({ station, list }) => {
        const group = el("section", "work-group");
        if (groups.length > 1) group.append(el("h3", "label work-group-name", list));
        const grid = el("ul", "work-grid");
        (station.shots ?? []).forEach((shot, i) => {
          const li = el("li");
          const btn = el("button", "work-piece") as HTMLButtonElement;
          btn.type = "button";
          const block = el("span", "work-block");
          block.style.aspectRatio = RATIO[shot.ratio];
          btn.append(block, el("span", "work-title", shot.title), el("span", "label work-context", shot.context));
          btn.addEventListener("click", () => {
            lastPiece = btn;
            showPiece(station, i);
          });
          li.append(btn);
          grid.append(li);
        });
        group.append(grid);
        return group;
      }),
    );
  }

  function showList(refocus = false) {
    pieceView.hidden = true;
    listView.hidden = false;
    back.hidden = true;
    ctx.textContent = listLabel;
    listView.scrollTop = listScroll;
    if (refocus) lastPiece?.focus({ preventScroll: true });
  }

  function showPiece(station: Station, i: number) {
    const shot = station.shots![i];
    listScroll = listView.scrollTop;
    ctx.textContent = shot.context;
    title.textContent = shot.title;
    hand.textContent = shot.hand;
    mockups.replaceChildren(
      ...[1, 2, 3].map(() => {
        const m = el("div", "mock");
        m.style.aspectRatio = RATIO[shot.ratio];
        return m;
      }),
    );
    listView.hidden = true;
    pieceView.hidden = false;
    pieceView.scrollTop = 0;
    back.hidden = false;
    title.focus();
  }

  function open(filter: string) {
    opener = document.activeElement as HTMLElement;
    openedAt = window.scrollY;
    listScroll = 0;
    renderList(filter);
    modal!.hidden = false;
    html.style.overflow = "hidden";
    document.body.classList.add("ov-open");
    showList();
    modal!.querySelector<HTMLElement>(".modal-close")?.focus();
  }

  function close() {
    if (!isOpen()) return;
    modal!.hidden = true;
    html.style.overflow = "";
    document.body.classList.remove("ov-open");
    // Nothing navigated; this is a guard so the story is exactly where it was.
    if (Math.abs(window.scrollY - openedAt) > 0.5) window.scrollTo(0, openedAt);
    opener?.focus?.({ preventScroll: true });
  }

  back.addEventListener("click", () => showList(true));

  modal.querySelectorAll<HTMLElement>("[data-modal-close]").forEach((e) => e.addEventListener("click", close));

  document.addEventListener("keydown", (e) => {
    if (!isOpen()) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") {
      // Keep focus on the one surface.
      const f = Array.from(
        modal.querySelectorAll<HTMLElement>('button, [href], [tabindex]:not([tabindex="-1"])'),
      ).filter((n) => n.offsetParent !== null);
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  document.addEventListener("click", (e) => {
    const t = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-work-open]");
    if (!t) return;
    e.preventDefault();
    open(t.dataset.workOpen || "all");
  });
}
