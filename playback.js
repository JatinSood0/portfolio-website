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
    visible: false, ratio: 0, near: video.controls, userPaused: false, userPlayed: false, pendingPauses: 0, starting: false,
  }]));
  // Only one preview plays at a time. These remember which one, and what the visitor pointed at or started.
  let active, hovered, started, resting, pointing = 0;

  // Captions sit in each video's own menu. Turning them on or off covers every video and is remembered on
  // this device. A captions file only downloads once captions are on.
  const captioned = new Set();
  let captionsOn = false;
  try { captionsOn = localStorage.getItem("captions") === "on"; } catch { /* Private windows may block storage. */ }

  function showCaptions(video) {
    const mode = captionsOn ? "showing" : "disabled";
    for (const track of video.textTracks) if (track.mode !== mode) track.mode = mode;
  }

  window.addCaptions = video => {
    if (!video.textTracks || !video.querySelector("track")) return;
    // Videos opened in a pop-up are thrown away afterwards.
    for (const old of captioned) if (!old.isConnected) captioned.delete(old);
    captioned.add(video);
    showCaptions(video);
    video.textTracks.addEventListener("change", () => {
      const on = [...video.textTracks].some(track => track.mode === "showing");
      if (!video.isConnected || on === captionsOn) return;
      captionsOn = on;
      try { localStorage.setItem("captions", on ? "on" : "off"); } catch { /* It still works for this visit. */ }
      captioned.forEach(showCaptions);
    });
  };
  videos.forEach(window.addCaptions);

  // Data Saver or a 2G connection: no autoplay or preloading. Posters and the play buttons still work.
  const saveData = () => Boolean(connection && (connection.saveData || /2g/.test(connection.effectiveType || "")));

  function suspend(video) {
    // A video that loses its turn goes silent again, so it never comes back with sound by itself.
    // Switching browser tabs is different: there the visitor returns to what they were hearing.
    if (!document.hidden && !video.muted) video.muted = true;
    if (video.paused) return;
    // A pause event is delivered asynchronously. Keep our pause distinct from the viewer's.
    states.get(video).pendingPauses++;
    video.pause();
  }

  const autoplays = () => !motionPreference.matches && !saveData();

  // The visitor's choice wins, then the one already playing, then the clearest one on screen.
  function choose() {
    const seen = video => video && states.get(video).visible;
    if (seen(started) && !started.muted && !started.paused) return started;
    if (seen(hovered)) return hovered;
    if (seen(started)) return started;
    if (seen(active) && states.get(active).ratio >= .6) return active;
    let best;
    for (const video of videos) {
      if (seen(video) && (!best || states.get(video).ratio > states.get(best).ratio + .05)) best = video;
    }
    return best;
  }

  function sync(video) {
    const state = states.get(video);
    // A waiting preview shows a clean picture. Its control bar comes with its turn, or once the visitor has used it.
    if (videos.length > 1) {
      const bar = state.near && (video === active || state.userPaused || state.userPlayed || !autoplays());
      if (video.controls !== bar) video.controls = bar;
    }
    if (video !== active || !state.visible || document.hidden || dialog?.open) {
      suspend(video);
    } else if (video.paused && !video.ended && !state.userPaused &&
               (state.userPlayed || (loaded && autoplays()))) {
      // A video the visitor started also resumes when it scrolls back in, even without autoplay.
      state.starting = true;
      video.play()
        .catch(() => { /* Native controls allow playback when autoplay is blocked. */ })
        .finally(() => { state.starting = false; });
    }
  }

  function syncAll() {
    active = choose();
    videos.forEach(sync);
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const state = states.get(entry.target);
      state.ratio = entry.intersectionRatio;
      state.visible = entry.isIntersecting && entry.intersectionRatio >= .1;
    }
    syncAll();
  }, { threshold: [0, .1, .3, .5, .6, .8, 1] });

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

  // Clips below the first two wait for two things, so they never slow down the first screen: the picture
  // comes once the page is ready, and the control bar once the clip is within half a screen.
  function showPoster(video) {
    if (video.dataset.poster) video.poster = video.dataset.poster;
    video.removeAttribute("data-poster");
  }
  const nearby = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      showPoster(entry.target);
      states.get(entry.target).near = true;
      sync(entry.target);
      nearby.unobserve(entry.target);
    }
  }, { rootMargin: "50% 0px" });
  videos.forEach(video => { if (!video.controls) nearby.observe(video); });

  for (const video of videos) {
    const state = states.get(video);
    video.addEventListener("pause", () => {
      if (state.pendingPauses) state.pendingPauses--;
      // A pause while the page is hidden or the video is off screen came from the browser (an app switch
      // on iOS, for example), not the visitor, so autoplay still resumes when they come back.
      else if (!document.hidden && state.visible && !dialog?.open) state.userPaused = true;
    });
    video.addEventListener("play", () => {
      state.userPaused = false;
      if (state.starting) return;
      state.userPlayed = true;
      started = video;
      syncAll();
    });
    // Pointing at a preview gives it the turn. It keeps it afterwards, so nothing jumps back.
    // Scrolling a preview under a resting mouse does not count, and neither does brushing past one.
    video.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse" || hovered === video || pointing) return;
      const at = [event.screenX, event.screenY];
      if (!resting) { resting = at; return; }
      if (Math.hypot(at[0] - resting[0], at[1] - resting[1]) < 4) return;
      pointing = setTimeout(() => {
        pointing = 0;
        hovered = video;
        syncAll();
      }, 150);
    });
    video.addEventListener("pointerleave", () => {
      clearTimeout(pointing);
      pointing = 0;
      resting = undefined;
      if (hovered === video) hovered = undefined;
    });
    // A waiting preview has no control bar yet, so a tap on the picture starts it.
    video.addEventListener("click", () => {
      if (video.controls) return;
      state.userPlayed = true;
      started = video;
      syncAll();
    });
    video.addEventListener("volumechange", () => {
      if (!video.muted && video.volume > 0) {
        for (const other of videos) if (other !== video) other.muted = true;
      }
    });
    observer.observe(video);
  }

  function start() {
    loaded = true;
    videos.forEach(video => warmer.observe(video));
    if (!saveData()) (window.requestIdleCallback || (run => setTimeout(run, 600)))(() => videos.forEach(showPoster));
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
})();
