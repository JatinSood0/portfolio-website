"use strict";

(() => {
  const key = "jatin-portfolio-theme";
  const root = document.documentElement;
  // Lets CSS show the theme button from the first paint, so the nav never changes size.
  root.classList.add("js");
  // iOS Safari only shows :active press states on pages with a touch listener. This one does nothing else.
  document.addEventListener("touchstart", () => {}, { passive: true });
  const system = matchMedia("(prefers-color-scheme: dark)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const toolbar = document.querySelector('meta[name="theme-color"]');
  let preference, toggle, transition, curtain;

  function loadPreference() {
    try {
      const saved = localStorage.getItem(key);
      preference = saved === "dark" || saved === "light" ? saved : null;
    } catch {
      // A visitor who blocks storage can still change themes during this visit.
    }
  }

  function desiredTheme() {
    return preference || (system.matches ? "dark" : "light");
  }

  function paintTheme() {
    const theme = desiredTheme();
    const dark = theme === "dark";
    root.dataset.theme = theme;
    toolbar.content = dark ? "#16130D" : "#FEFAF1";
    if (toggle) {
      toggle.setAttribute("aria-pressed", String(dark));
      toggle.title = dark ? "Switch to light theme" : "Switch to dark theme";
    }
  }

  function stopFade() {
    transition?.skipTransition();
    transition = undefined;
    if (curtain) {
      curtain.getAnimations().forEach(animation => animation.cancel());
      curtain.remove();
      curtain = undefined;
    }
  }

  // Cover the palette change in browsers without same-document view transitions.
  async function fadeThroughSurface() {
    const layer = document.createElement("div");
    layer.className = "theme-curtain";
    layer.setAttribute("aria-hidden", "true");
    (document.querySelector("dialog[open]") || document.body).append(layer);
    curtain = layer;
    try {
      const timing = { duration: 140, easing: "ease-in-out", fill: "forwards" };
      await layer.animate([{opacity: 0}, {opacity: 1}], timing).finished;
      if (curtain !== layer) return;
      paintTheme();
      await layer.animate([{opacity: 1}, {opacity: 0}], {...timing, duration: 180}).finished;
    } catch {
      // A newer request can interrupt either half of this fade.
      if (curtain === layer) paintTheme();
    } finally {
      layer.remove();
      if (curtain === layer) curtain = undefined;
    }
  }

  function changeTheme() {
    stopFade();
    if (root.dataset.theme === desiredTheme() || document.hidden || reducedMotion.matches || !toggle) {
      paintTheme();
      return;
    }
    if (document.startViewTransition) {
      const fade = document.startViewTransition(paintTheme);
      transition = fade;
      // An interrupted capture rejects ready, but still runs the update callback.
      fade.ready.catch(() => {});
      fade.finished.then(() => {
        if (transition === fade) transition = undefined;
      });
    } else if (Element.prototype.animate) {
      fadeThroughSurface();
    } else {
      paintTheme();
    }
  }

  loadPreference();
  paintTheme();
  system.addEventListener("change", changeTheme);
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) {
      stopFade();
      paintTheme();
    }
  });
  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) {
      loadPreference();
      changeTheme();
    }
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) {
      loadPreference();
      stopFade();
      paintTheme();
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    toggle = document.querySelector(".theme-toggle");
    if (!toggle) return;
    paintTheme();
    toggle.addEventListener("click", () => {
      preference = desiredTheme() === "dark" ? "light" : "dark";
      changeTheme();
      try {
        localStorage.setItem(key, preference);
      } catch {
        // Keep the in-memory preference for this visit.
      }
    });
    toggle.hidden = false;
  });
})();
