"use strict";

(() => {
  const videos = [...document.querySelectorAll("video[data-autoplay]")];
  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  const dialog = document.querySelector("#project-dialog");
  const connection = navigator.connection;
  // Autoplay and preloading wait for the page's own files, so on a phone the first video does not
  // compete with the fonts, styles and pictures during the first load. A visitor's play button never waits.
  let loaded = document.readyState === "complete";
  const states = new Map(videos.map(video => [video, {
    visible: false, userPaused: false, userPlayed: false, pendingPauses: 0, starting: false,
  }]));

  // Data Saver or a 2G connection: no autoplay or preloading. Posters and the play buttons still work.
  const saveData = () => Boolean(connection && (connection.saveData || /2g/.test(connection.effectiveType || "")));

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
    } else if (video.paused && !video.ended && !state.userPaused &&
               (state.userPlayed || (loaded && !motionPreference.matches && !saveData()))) {
      // A video the visitor started also resumes when it scrolls back in, even without autoplay.
      state.starting = true;
      video.play()
        .catch(() => { /* Native controls allow playback when autoplay is blocked. */ })
        .finally(() => { state.starting = false; });
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      states.get(entry.target).visible = entry.isIntersecting && entry.intersectionRatio >= .1;
      sync(entry.target);
    }
  }, { threshold: [0, .1] });

  // Load each video's header half a screen before it scrolls in, so autoplay and the play button start at once.
  const warmer = new IntersectionObserver(entries => {
    if (saveData()) return;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      // The product slider's other slide is clipped by its scroller, so it warms up with the visible one.
      const group = entry.target.closest(".business-gallery");
      for (const video of group ? group.querySelectorAll("video[data-autoplay]") : [entry.target]) {
        if (video.preload === "none") video.preload = "metadata";
        warmer.unobserve(video);
      }
    }
  }, { rootMargin: "50% 0px" });

  for (const video of videos) {
    const state = states.get(video);
    video.addEventListener("pause", () => {
      if (state.pendingPauses) state.pendingPauses--;
      // A pause while the page is hidden or the video is off screen came from the browser (an app switch
      // on iOS, for example), not the visitor, so autoplay still resumes when they come back.
      else if (!document.hidden && state.visible && !dialog?.open) state.userPaused = true;
    });
    video.addEventListener("play", () => {
      if (!state.starting) state.userPlayed = true;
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
  function start() {
    loaded = true;
    videos.forEach(video => warmer.observe(video));
    syncAll();
  }
  if (loaded) start();
  else window.addEventListener("load", start, { once: true });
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
    function updateToggle(playing = !reel.paused) {
      toggle.classList.toggle("is-playing", playing);
      toggle.setAttribute("aria-label", playing ? "Pause highlights preview" : "Play highlights preview");
    }
    toggle.hidden = false;
    toggle.addEventListener("click", () => {
      // Flip the icon on the click itself; the play and pause events then confirm it.
      if (reel.paused) {
        updateToggle(true);
        reel.play().catch(() => updateToggle());
      } else {
        reel.pause();
        updateToggle(false);
      }
    });
    reel.addEventListener("play", () => updateToggle());
    reel.addEventListener("pause", () => updateToggle());
    updateToggle();
  }
})();
