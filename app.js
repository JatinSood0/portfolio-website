"use strict";

const dialog = document.querySelector("#project-dialog");
const dialogBody = document.querySelector("#dialog-body");
const dialogCategory = document.querySelector("#dialog-category");

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

// Links inside the page glide to their section. Someone arriving at #packages or #book from another page
// lands there at once instead of watching the whole page scroll by.
window.addEventListener("load", () => setTimeout(() => document.documentElement.classList.add("glide"), 100), { once: true });

// Product & demo videos: a native horizontal scroller with dots and arrows.
// Swiping, trackpads and the buttons all move the same scroll position.
const gallery = document.querySelector("#business-gallery");
const businessSlides = gallery ? [...gallery.querySelectorAll("[data-business-slide]")] : [];
if (businessSlides.length > 1) {
  const controls = document.querySelector(".business-controls");
  const status = controls.querySelector("[role='status']");
  const dotGroup = controls.querySelector(".business-dots");
  const titleOf = (slide) => slide.querySelector(".project-name").textContent;
  let activeSlide = -1;
  let scrollFrame = 0;

  const dots = businessSlides.map((slide, index) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "business-dot";
    dot.setAttribute("aria-label", `Show ${titleOf(slide)}`);
    dot.setAttribute("aria-controls", "business-gallery");
    dot.addEventListener("click", () => goTo(index));
    dotGroup.append(dot);
    return dot;
  });

  const offsetOf = (index) => businessSlides[index].offsetLeft - businessSlides[0].offsetLeft;
  const linksIn = (index) => [...businessSlides[index].querySelectorAll("a")];

  function markActive(index, announce) {
    if (index === activeSlide) return;
    activeSlide = index;
    dots.forEach((dot, position) => dot.setAttribute("aria-current", String(position === index)));
    businessSlides.forEach((slide, position) => {
      slide.setAttribute("aria-label", `${position + 1} of ${businessSlides.length}`);
      slide.setAttribute("aria-roledescription", "slide");
    });
    if (announce) status.textContent = `${titleOf(businessSlides[index])}, ${index + 1} of ${businessSlides.length}`;
  }

  function goTo(index, instant) {
    const target = (index + businessSlides.length) % businessSlides.length;
    gallery.scrollTo({ left: offsetOf(target), behavior: instant || reducedMotion.matches ? "auto" : "smooth" });
    markActive(target, true);
  }

  gallery.addEventListener("scroll", () => {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(() => {
      const step = offsetOf(1) || 1;
      const index = Math.min(businessSlides.length - 1, Math.max(0, Math.round(gallery.scrollLeft / step)));
      markActive(index, true);
    });
  }, { passive: true });

  gallery.addEventListener("keydown", (event) => {
    if (event.target.closest("video") || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const position = linksIn(activeSlide).indexOf(event.target);
    goTo(activeSlide + (event.key === "ArrowRight" ? 1 : -1));
    // Focus follows to the same link in the new slide, so it never stays on something off screen.
    linksIn(activeSlide)[position]?.focus({ preventScroll: true });
  });

  // Keyboard focus inside another slide brings that slide fully into view.
  gallery.addEventListener("focusin", (event) => {
    const index = businessSlides.findIndex((slide) => slide.contains(event.target));
    if (index >= 0 && index !== activeSlide) goTo(index);
  });

  new ResizeObserver(() => gallery.scrollTo({ left: offsetOf(Math.max(activeSlide, 0)) })).observe(gallery);
  controls.querySelector("[data-business-prev]").addEventListener("click", () => goTo(activeSlide - 1));
  controls.querySelector("[data-business-next]").addEventListener("click", () => goTo(activeSlide + 1));
  markActive(0, false);
  controls.hidden = false;
  gallery.parentElement.classList.add("has-controls");
}

// FAQ: animate the native accordion. Without JavaScript the name attribute
// still keeps one answer open at a time.
const faqItems = [...document.querySelectorAll(".faq details")];
const faqAnimations = new Map();

function setFaq(item, open) {
  const answer = item.querySelector(".faq-answer");
  // Measure before cancelling, so a click mid-animation reverses from what is on screen instead of jumping.
  const from = item.open ? answer.getBoundingClientRect().height : 0;
  const fade = item.open ? Number(getComputedStyle(answer).opacity) : 0;
  faqAnimations.get(item)?.cancel();
  if (reducedMotion.matches || !answer.animate) {
    item.open = open;
    return;
  }
  item.open = true;
  const to = open ? answer.scrollHeight : 0;
  const animation = answer.animate(
    [{ height: `${from}px`, opacity: fade }, { height: `${to}px`, opacity: open ? 1 : 0 }],
    { duration: open ? 380 : 300, easing: "cubic-bezier(.3, 0, .2, 1)" });
  item.classList.toggle("is-closing", !open);
  faqAnimations.set(item, animation);
  animation.onfinish = () => {
    faqAnimations.delete(item);
    item.classList.remove("is-closing");
    item.open = open;
  };
}

for (const item of faqItems) {
  item.removeAttribute("name");
  item.querySelector("summary").addEventListener("click", (event) => {
    event.preventDefault();
    const opening = !item.open || item.classList.contains("is-closing");
    if (opening) faqItems.forEach((other) => { if (other !== item && other.open && !other.classList.contains("is-closing")) setFaq(other, false); });
    setFaq(item, opening);
  });
}

let closeTimer = 0;

function openFilm(link) {
  const title = document.createElement("h2");
  title.className = "dialog-title";
  title.id = "dialog-title";
  title.textContent = link.querySelector(".project-name").textContent;

  const video = document.createElement("video");
  video.className = link.closest(".short-grid") ? "dialog-media" : "dialog-media is-wide";
  video.controls = true;
  video.playsInline = true;
  video.preload = "metadata";
  const inlineVideo = link.closest(".project-card").querySelector("video");
  // Every video starts silent. Sound only comes on when the visitor turns it on.
  video.defaultMuted = true;
  video.muted = true;
  video.poster = inlineVideo.poster || inlineVideo.dataset.poster;
  video.src = `assets/work/${link.dataset.film}.mp4`;
  if (inlineVideo.currentTime > 0) video.currentTime = inlineVideo.currentTime;
  video.setAttribute("aria-label", title.textContent);
  dialogCategory.textContent = link.querySelector(".project-category").textContent;
  const track = document.createElement("track");
  track.kind = "captions";
  track.srclang = "en";
  track.label = "English";
  track.src = `assets/work/${link.dataset.film}.vtt`;
  video.append(track);
  const film = document.createElement("div");
  film.className = "film";
  film.append(video);
  dialogBody.replaceChildren(title, film);
  window.addCaptions?.(video);

  const description = document.createElement("p");
  description.className = "dialog-description";
  description.textContent = link.dataset.description;
  dialogBody.append(description);
  const page = document.createElement("a");
  page.className = "text-link";
  page.textContent = "Open project page";
  page.href = link.href;
  const links = document.createElement("div");
  links.className = "watch-links";
  const book = document.createElement("a");
  book.className = "btn btn-book";
  book.href = "#book";
  book.textContent = "Book a call for a similar video";
  book.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // The page behind can only scroll once the pop-up has closed.
    dialog.addEventListener("close", () => {
      history.pushState(null, "", "#book");
      document.querySelector("#book").scrollIntoView();
      scheduleNavigationUpdate();
    }, { once: true });
    closeFilm();
  });
  links.append(book, page);
  dialogBody.append(links);

  video.addEventListener("error", () => {
    const fallback = document.createElement("a");
    fallback.className = "text-link";
    fallback.textContent = link.dataset.drive ? "Watch the original on Google Drive" : "Open the video file";
    fallback.href = link.dataset.drive || `assets/work/${link.dataset.film}.mp4`;
    video.replaceWith(fallback);
  }, { once: true });

  clearTimeout(closeTimer);
  dialog.showModal();
  // Let the browser draw the hidden state once, so the blur has something to ease from.
  requestAnimationFrame(() => requestAnimationFrame(() => dialog.classList.toggle("is-shown", dialog.open)));
  document.body.classList.toggle("is-locked", true);
  dialog.scrollTop = 0;
  video.play().catch(() => { /* Playback is also available through the native controls. */ });
}

if (typeof dialog.showModal === "function") {
  document.querySelectorAll("[data-film]").forEach((link) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      openFilm(link);
    });
  });
}
// Eases the pop-up and the blur out first, then closes for real.
function closeFilm() {
  if (!dialog.open) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { dialog.close(); return; }
  dialogBody.querySelector("video")?.pause();
  dialog.classList.toggle("is-shown", false);
  clearTimeout(closeTimer);
  closeTimer = setTimeout(() => dialog.close(), 460);
}
document.querySelector("#close-dialog").addEventListener("click", closeFilm);
dialog.addEventListener("cancel", (event) => {
  if (event.target !== dialog || !event.cancelable) return;
  event.preventDefault();
  closeFilm();
});
dialog.addEventListener("close", () => {
  clearTimeout(closeTimer);
  dialog.classList.toggle("is-shown", false);
  document.body.classList.toggle("is-locked", false);
  const video = dialogBody.querySelector("video");
  if (video) {
    video.pause();
    // Also stop the download: a removed video can keep buffering until it is garbage collected.
    video.removeAttribute("src");
    video.load();
  }
  dialogBody.replaceChildren();
});
dialog.addEventListener("click", (event) => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) closeFilm();
});

// Book a call counts as the contact section, so Packages lets go once the calendar comes up.
const navLinks = [...document.querySelectorAll(".nav-dock a")];
const sections = navLinks.map((link) => link.matches(".nav-contact") ? document.querySelector("#contact") : document.querySelector(link.hash));
let scheduled = false;

function updateNavigation() {
  scheduled = false;
  const atEnd = Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 1;
  // Plain loops instead of findLast() and at(), which throw on iOS before 15.4.
  let section;
  // Nav order need not match page order, so pick the reached section that sits lowest on the page.
  let best = -Infinity;
  for (const item of sections) {
    const top = item.getBoundingClientRect().top;
    // The calendar is on screen well before Contact reaches the menu, so it takes over half a screen early.
    const line = item.id === "contact" ? window.innerHeight / 2 : 124;
    if (top <= line && top > best) { best = top; section = item; }
  }
  if (atEnd) {
    // Short final sections can share the same scroll position after an anchor click.
    const target = sections.find((item) => "#" + item.id === location.hash);
    const aligned = target && target.getBoundingClientRect().top >= parseFloat(getComputedStyle(target).scrollMarginTop) - 2;
    section = aligned ? target : sections[sections.length - 1];
  }
  navLinks.forEach((link, index) => {
    if (sections[index] === section) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

function scheduleNavigationUpdate() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(updateNavigation);
}

window.addEventListener("scroll", scheduleNavigationUpdate, { passive: true });
window.addEventListener("resize", scheduleNavigationUpdate);
window.addEventListener("hashchange", scheduleNavigationUpdate);
// The first update waits for the next frame, so it reads a layout the browser needs anyway.
new ResizeObserver(scheduleNavigationUpdate).observe(document.body);
scheduleNavigationUpdate();
document.querySelector("#year").textContent = new Date().getFullYear();

// Calendly: start loading well before the contact card is reached, then fade it in over a placeholder.
(() => {
  const frame = document.querySelector(".booking-frame");
  const iframe = frame?.querySelector("iframe[data-src]");
  if (!iframe) return;
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    // Calendly draws its calendar seconds after the frame loads and then says so (below). This is only the
    // safety net, so the placeholder never gives way to an empty white box while the calendar is on its way.
    iframe.addEventListener("load", () => setTimeout(() => frame.classList.remove("is-loading"), 12000), { once: true });
    iframe.src = iframe.dataset.src;
  };
  // Calendly posts "calendly.event_type_viewed" once the calendar has actually drawn.
  window.addEventListener("message", (event) => {
    if (event.origin === "https://calendly.com" && event.data?.event === "calendly.event_type_viewed") frame.classList.remove("is-loading");
  });
  // Load it quietly once the page itself has finished, so it is ready before anyone scrolls down.
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
  window.addEventListener("load", () => idle(start, { timeout: 3000 }), { once: true });
  if (document.readyState === "complete") idle(start, { timeout: 3000 });
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { observer.disconnect(); start(); }
    }, { rootMargin: "2000px 0px" });
    observer.observe(frame);
  } else start();
  document.querySelectorAll('a[href="#contact"], a[href="#book"]').forEach((link) => link.addEventListener("pointerdown", start, { once: true }));
})();
