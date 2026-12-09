"use strict";

(() => {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  const stats = document.querySelector(".hero-stats");
  if (motion.matches || !stats) return;

  // A refresh can restore the visitor's scroll position below the hero.
  // In that case, play the entrance when the figures come back into view.
  const observer = new IntersectionObserver(startIfVisible, {threshold: [0, 0.35]});
  observer.observe(stats);
  document.addEventListener("visibilitychange", startIfVisible);
  if (!location.hash || location.hash === "#top") startIfVisible();

  function startIfVisible() {
    if (document.hidden) return;
    const rect = stats.getBoundingClientRect();
    const visibleHeight = Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0);
    if (visibleHeight < rect.height * 0.35) return;
    observer.disconnect();
    document.removeEventListener("visibilitychange", startIfVisible);
    if (motion.matches) return;

    root.classList.add("hero-entering");
    const counters = [...stats.querySelectorAll("[data-count]")].map(total => {
      const text = total.textContent;
      const precision = (text.split(".")[1] || "").length;
      const display = document.createElement("span");
      display.setAttribute("aria-hidden", "true");
      display.textContent = (0).toFixed(precision);
      total.classList.add("sr-only");
      total.after(display);
      return {total, display, precision, units: Math.round(Number(text) * 10 ** precision)};
    });

    const duration = 1900;
    let start;
    let frame;

    function finish() {
      cancelAnimationFrame(frame);
      root.classList.remove("hero-entering");
      for (const {total, display} of counters) {
        total.classList.remove("sr-only");
        display.remove();
      }
      document.removeEventListener("visibilitychange", finish);
      window.removeEventListener("pagehide", finish);
      motion.removeEventListener("change", finish);
    }

    function tick(now) {
      start ??= now;
      const progress = Math.min(1, (now - start) / duration);
      if (progress === 1) return finish();
      // Smoothstep gives the count zero velocity at both ends.
      const eased = progress * progress * (3 - 2 * progress);
      for (const {display, precision, units} of counters) {
        const value = Math.floor(units * eased) / 10 ** precision;
        const text = value.toFixed(precision);
        if (display.textContent !== text) display.textContent = text;
      }
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", finish);
    window.addEventListener("pagehide", finish);
    motion.addEventListener("change", finish);
  }
})();
