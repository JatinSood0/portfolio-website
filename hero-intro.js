"use strict";

// The figures count up once, when they are on screen. build.py writes this script right after them, so they
// start from zero before the first paint. Nothing here measures the page: that would force an extra layout.
(() => {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const stats = document.querySelector(".hero-stats");
  if (motion.matches || !stats) return;

  const duration = 1900;
  let start, frame;
  // The real figure stays in the page for screen readers and search engines while its copy counts.
  const counters = [...stats.querySelectorAll("[data-count]")].map(total => {
    const precision = (total.textContent.split(".")[1] || "").length;
    const display = document.createElement("span");
    const digits = document.createTextNode((0).toFixed(precision));
    display.setAttribute("aria-hidden", "true");
    display.append(digits);
    total.classList.add("sr-only");
    total.after(display);
    return {total, display, digits, precision, units: Math.round(Number(total.textContent) * 10 ** precision)};
  });

  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.intersectionRatio >= .35)) return;
    observer.disconnect();
    frame = requestAnimationFrame(tick);
  }, {threshold: [0, .35]});
  observer.observe(stats);
  document.addEventListener("visibilitychange", finishIfLeft);
  window.addEventListener("pagehide", finish);
  motion.addEventListener("change", finish);

  function tick(now) {
    start ??= now;
    const progress = Math.min(1, (now - start) / duration);
    if (progress === 1) return finish();
    // Smoothstep gives the count zero velocity at both ends.
    const eased = progress * progress * (3 - 2 * progress);
    for (const {digits, precision, units} of counters) {
      const text = (Math.floor(units * eased) / 10 ** precision).toFixed(precision);
      if (digits.data !== text) digits.data = text;
    }
    frame = requestAnimationFrame(tick);
  }

  function finishIfLeft() {
    if (document.hidden && frame) finish();
  }

  function finish() {
    cancelAnimationFrame(frame);
    observer.disconnect();
    for (const {total, display} of counters) {
      total.classList.remove("sr-only");
      display.remove();
    }
    document.removeEventListener("visibilitychange", finishIfLeft);
    window.removeEventListener("pagehide", finish);
    motion.removeEventListener("change", finish);
  }
})();
