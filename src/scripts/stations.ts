/**
 * Station panels: reveal the reached station (§7.2). `setActive(id)` is
 * driven by the scroll controller's proximity output. The contact modal
 * and the shot modal live in their own modules (contact.ts, shots.ts).
 */
export function initStations() {
  const panels = Array.from(document.querySelectorAll<HTMLElement>("[data-panel]"));

  function setActive(id: string | null) {
    for (const p of panels) p.classList.toggle("is-active", p.dataset.panel === id);
  }

  return { setActive };
}
