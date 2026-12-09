"use strict";

const dialog = document.querySelector("#project-dialog");
const dialogBody = document.querySelector("#dialog-body");
const dialogCategory = document.querySelector("#dialog-category");

const businessSlides = [...document.querySelectorAll("[data-business-slide]")];
if (businessSlides.length > 1) {
  const controls = document.querySelector(".business-controls");
  const status = controls.querySelector("[role='status']");
  let activeSlide = 0;

  function showBusinessSlide(index) {
    activeSlide = (index + businessSlides.length) % businessSlides.length;
    businessSlides.forEach((slide, position) => { slide.hidden = position !== activeSlide; });
    const title = businessSlides[activeSlide].querySelector(".project-name").textContent;
    status.textContent = `${title}, project ${activeSlide + 1} of ${businessSlides.length}`;
  }

  controls.querySelector("[data-business-prev]").addEventListener("click", () => showBusinessSlide(activeSlide - 1));
  controls.querySelector("[data-business-next]").addEventListener("click", () => showBusinessSlide(activeSlide + 1));
  showBusinessSlide(0);
  controls.hidden = false;
}

function openFilm(link) {
  const title = document.createElement("h2");
  title.className = "dialog-title";
  title.id = "dialog-title";
  title.textContent = link.querySelector(".project-name")?.textContent ?? "Portfolio highlights";

  const video = document.createElement("video");
  video.className = "dialog-media";
  video.controls = true;
  video.playsInline = true;
  video.preload = "metadata";
  const inlineVideo = link.closest(".project-card, .highlights-preview").querySelector("video");
  video.muted = inlineVideo.muted;
  video.poster = inlineVideo.poster;
  video.src = link.dataset.film ? `assets/work/${link.dataset.film}.mp4` : link.href;
  if (inlineVideo.currentTime > 0) video.currentTime = inlineVideo.currentTime;
  video.setAttribute("aria-label", title.textContent);
  dialogCategory.textContent = link.querySelector(".project-category")?.textContent ?? "Showreel";
  dialogBody.replaceChildren(title, video);

  const description = document.createElement("p");
  description.className = "dialog-description";
  description.textContent = link.dataset.description ?? "A silent 12-second cut of selected portfolio footage.";
  dialogBody.append(description);
  if (link.dataset.film) {
    const page = document.createElement("a");
    page.className = "text-link";
    page.textContent = "Open project page";
    page.href = link.href;
    const links = document.createElement("div");
    links.className = "watch-links";
    links.append(page);
    dialogBody.append(links);
  }

  video.addEventListener("error", () => {
    const fallback = document.createElement("a");
    fallback.className = "text-link";
    fallback.textContent = link.dataset.drive ? "Watch the original on Google Drive" : "Open the highlights file";
    fallback.href = link.dataset.drive || link.href;
    video.replaceWith(fallback);
  }, { once: true });

  dialog.showModal();
  dialog.scrollTop = 0;
  video.play().catch(() => { /* Playback is also available through the native controls. */ });
}

if (typeof dialog.showModal === "function") {
  document.querySelectorAll("[data-film], [data-reel]").forEach((link) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      openFilm(link);
    });
  });
}
document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  dialogBody.querySelector("video")?.pause();
  dialogBody.replaceChildren();
});
dialog.addEventListener("click", (event) => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});

const navLinks = [...document.querySelectorAll(".nav-dock a")];
const sections = navLinks.map((link) => document.querySelector(link.hash));
let scheduled = false;

function updateNavigation() {
  scheduled = false;
  const atEnd = Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 1;
  let section = sections.findLast((item) => item.getBoundingClientRect().top <= 124);
  if (atEnd) {
    // Short final sections can share the same scroll position after an anchor click.
    const target = sections.find((item) => "#" + item.id === location.hash);
    const aligned = target && target.getBoundingClientRect().top >= parseFloat(getComputedStyle(target).scrollMarginTop) - 2;
    section = aligned ? target : sections.at(-1);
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
new ResizeObserver(scheduleNavigationUpdate).observe(document.body);
updateNavigation();
document.querySelector("#year").textContent = new Date().getFullYear();
