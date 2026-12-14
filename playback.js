"use strict";

(() => {
  const videos = [...document.querySelectorAll("video[data-autoplay]")];
  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  const dialog = document.querySelector("#project-dialog");
  const states = new Map(videos.map(video => [video, {
    visible: false, userPaused: false, pendingPauses: 0,
  }]));

  function suspend(video) {
    if (video.paused) return;
    // A pause event is delivered asynchronously. Keep our pause distinct from the viewer's.
    states.get(video).pendingPauses++;
    video.pause();
  }

  function sync(video) {
    const state = states.get(video);
    if (!state.visible || document.hidden || dialog?.open) {
      suspend(video);
    } else if (!motionPreference.matches && !state.userPaused && video.paused && !video.ended) {
      video.play().catch(() => { /* Native controls allow playback when autoplay is blocked. */ });
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      states.get(entry.target).visible = entry.isIntersecting && entry.intersectionRatio >= .1;
      sync(entry.target);
    }
  }, { threshold: [0, .1] });

  // Start buffering a little before a video scrolls in, so playback (and the play button) responds at once.
  const warmer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.preload = "metadata";
      warmer.unobserve(entry.target);
    }
  }, { rootMargin: "200px 0px" });

  for (const video of videos) {
    const state = states.get(video);
    warmer.observe(video);
    video.addEventListener("pause", () => {
      if (state.pendingPauses) state.pendingPauses--;
      else state.userPaused = true;
    });
    video.addEventListener("play", () => {
      state.userPaused = false;
    });
    video.addEventListener("volumechange", () => {
      if (!video.muted && video.volume > 0) {
        for (const other of videos) if (other !== video) other.muted = true;
      }
    });
    observer.observe(video);
  }

  const syncAll = () => videos.forEach(sync);
  document.addEventListener("visibilitychange", syncAll);
  window.addEventListener("pageshow", syncAll);
  motionPreference.addEventListener("change", () => {
    if (motionPreference.matches) videos.forEach(suspend);
    else syncAll();
  });
  if (dialog) {
    new MutationObserver(syncAll).observe(dialog, { attributes: true, attributeFilter: ["open"] });
  }

  const toggle = document.querySelector(".reel-toggle");
  if (toggle) {
    const reel = document.getElementById(toggle.getAttribute("aria-controls"));
    function updateToggle() {
      toggle.classList.toggle("is-playing", !reel.paused);
      toggle.setAttribute("aria-label", reel.paused ? "Play highlights preview" : "Pause highlights preview");
    }
    toggle.hidden = false;
    toggle.addEventListener("click", () => {
      if (reel.paused) reel.play().catch(updateToggle);
      else reel.pause();
    });
    reel.addEventListener("play", updateToggle);
    reel.addEventListener("pause", updateToggle);
  }
})();
