"use strict";

(() => {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  let pointerListeners;
  function enablePointerEffects() {
    pointerListeners?.abort();
    if (reducedMotion.matches || !finePointer.matches) return;
    pointerListeners = new AbortController();
    const { signal } = pointerListeners;
    const options = { passive: true, signal };
    const surfaces = document.querySelectorAll(".project-open, .review-card");

    for (const surface of surfaces) {
      let frame = 0;
      let point;
      function reset() {
        cancelAnimationFrame(frame);
        frame = 0;
        surface.classList.remove("pointer-active");
        for (const name of ["--light-x", "--light-y"]) {
          surface.style.removeProperty(name);
        }
      }
      function draw() {
        frame = 0;
        const bounds = surface.getBoundingClientRect();
        const x = point.clientX - bounds.left;
        const y = point.clientY - bounds.top;
        surface.style.setProperty("--light-x", x + "px");
        surface.style.setProperty("--light-y", y + "px");
        surface.classList.add("pointer-active");
      }
      surface.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
        point = event;
        if (!frame) frame = requestAnimationFrame(draw);
      }, options);
      surface.addEventListener("pointerleave", reset, options);
      surface.addEventListener("pointercancel", reset, options);
      signal.addEventListener("abort", reset, { once: true });
    }
  }

  reducedMotion.addEventListener("change", enablePointerEffects);
  finePointer.addEventListener("change", enablePointerEffects);
  enablePointerEffects();
})();
