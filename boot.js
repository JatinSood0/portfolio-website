"use strict";

// Runs from inside the page before the first paint, so the theme never flashes. theme.js does the rest.
(() => {
  const root = document.documentElement;
  let saved;
  try { saved = localStorage.getItem("jatin-portfolio-theme"); } catch {}
  root.classList.add("js");
  root.dataset.theme = saved === "dark" || saved === "light" ? saved : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
})();
