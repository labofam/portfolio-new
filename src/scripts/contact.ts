/**
 * The contact-form modal (the Door panel). Shared so every "Contact"
 * button opens the same component with the same interaction — the Door
 * on the landing and the button on /about. Any page that renders the
 * ContactOverlay and a [data-open="door"] button calls initContact().
 */
export function initContact() {
  const overlay = document.querySelector<HTMLElement>('[data-overlay="door"]');
  if (!overlay) return;
  const html = document.documentElement;
  let opener: HTMLElement | null = null;
  // Pending "hide after the close animation" timer. Reopening cancels it,
  // so a quick close -> open never hides the sheet mid-rise.
  let hideTimer: number | undefined;

  const focusables = (root: HTMLElement) =>
    Array.from(
      root.querySelectorAll<HTMLElement>('button, a[href], input, textarea, select, [tabindex]:not([tabindex="-1"])'),
    ).filter((el) => el.offsetParent !== null);

  function open() {
    // is-open is the single source of truth for "open/opening"; the hidden
    // attribute lingers through the close animation, so key off the class.
    if (overlay!.classList.contains("is-open")) return;
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = undefined;
    }
    opener = document.activeElement as HTMLElement;
    overlay!.hidden = false;
    // Force a reflow so the closed transform is registered, then flip to
    // open in the same tick — the rise still animates, and it does not
    // depend on rAF firing (which a backgrounded tab can throttle).
    void overlay!.offsetHeight;
    overlay!.classList.add("is-open");
    html.style.overflow = "hidden";
    document.body.classList.add("ov-open");
    overlay!.querySelector<HTMLElement>(".ov-close")?.focus();
  }
  function close() {
    overlay!.classList.remove("is-open");
    html.style.overflow = "";
    document.body.classList.remove("ov-open");
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = window.setTimeout(() => {
      // Only truly hide if we are still closed (not reopened meanwhile).
      if (!overlay!.classList.contains("is-open")) overlay!.hidden = true;
      hideTimer = undefined;
    }, 450);
    opener?.focus?.();
  }

  // Triggers may be <a href="/#contact"> (a no-JS fallback to the landing
  // anchor); with JS present we intercept and open the modal in place.
  document
    .querySelectorAll<HTMLElement>('[data-open="door"]')
    .forEach((b) =>
      b.addEventListener("click", (e) => {
        e.preventDefault();
        open();
      }),
    );
  overlay.querySelectorAll<HTMLElement>("[data-close]").forEach((el) => el.addEventListener("click", close));

  document.addEventListener("keydown", (e) => {
    if (overlay.hidden) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (e.key === "Tab") {
      const items = focusables(overlay);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // Swipe-down to dismiss on mobile.
  const sheet = overlay.querySelector<HTMLElement>(".ov-sheet");
  const body = overlay.querySelector<HTMLElement>(".ov-body");
  if (sheet) {
    let startY = 0;
    let dragging = false;
    sheet.addEventListener(
      "touchstart",
      (e) => {
        dragging = !body || body.scrollTop <= 0;
        startY = e.touches[0].clientY;
      },
      { passive: true },
    );
    sheet.addEventListener(
      "touchmove",
      (e) => {
        if (!dragging) return;
        const dy = e.touches[0].clientY - startY;
        if (dy > 0) sheet.style.transform = `translateY(${Math.min(dy, 400)}px)`;
      },
      { passive: true },
    );
    sheet.addEventListener("touchend", (e) => {
      if (!dragging) return;
      const dy = (e.changedTouches[0]?.clientY ?? startY) - startY;
      sheet.style.transform = "";
      dragging = false;
      if (dy > 120) close();
    });
  }
}
