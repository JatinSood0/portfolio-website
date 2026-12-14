# Jatin Sood Portfolio

A static video editing and motion graphics portfolio. The homepage, individual project pages, posters, fonts, and compressed MP4s are included in the project.

## Run in VS Code

Extract the ZIP into a folder and run `npx serve` from it, then visit the address it prints. The shipped pages link to project pages without `.html` (`watch/dr-jon-go`), the way Cloudflare serves them, and `serve` understands those links. Live Server and `python -m http.server` do not: to use them, run `python build.py --local` first (it switches the links back to `.html`), and run a plain `python build.py` again before you push.

## Change the work

- Edit `projects.json` for project titles, descriptions, categories, durations, image descriptions, and original Drive file IDs. The local poster and video for each project share its slug in `assets/work/`.
- Run `python build.py` after any change to `styles.css` or the scripts, as well as after catalog changes. It stamps each stylesheet and script link with a short version code (`styles.css?v=…`), so visitors’ browsers and the host’s cache load the new files instead of an old copy.
- Run `python build.py` after catalog changes. It refreshes the homepage galleries and individual pages in `watch/`. The marked gallery and SEO regions in `index.html` are generated.
- Projects listed under `Product & demo videos` appear in the homepage slider, one at a time, with dots and Previous/Next arrows. Visitors can also swipe. Add an optional `headline` to give a slide its own heading.
- Growth & Performance (after the work) compares two real videos from the same channel: 199 views, then 74K a month later. The thumbnails are `assets/growth/before.webp` and `after.webp`, the videos' own YouTube thumbnails (IDs KALdpg_Qn6U and E51M71wMn3A) downloaded at full size and saved at 960x540; the duration badges on them are text in `index.html`; the titles and view counts are plain text in `index.html`. Update the counts when you refresh the numbers.
- The hero button, Start a project, sits below the subheading and links to Contact. Once Contact has a booking link, "Book a call" would be the clearer label.
- The FAQ answers open and close smoothly via `app.js`. Without JavaScript, the native accordion still works.
- The Shorts section has two open spots. When you add another short to the catalog, remove one `.open-slot` article from the Shorts section in `index.html`.
- Edit `index.html` for the biography, hero figures, contact links, the Growth figures, and four sample FAQs.
- Reviews (after Growth, before About) holds four labeled sample reviews; replace them with real quotes in `index.html`.
- The About section shows `assets/jatin.webp` (4:5 portrait) beside the bio.
- Client logos under the channel cards live in `assets/brands/` as one-colour transparent PNGs. CSS shows them on matching linked cards, in one grey tone in both themes. Each card links to the brand's site in a new tab; give a new logo its own `height` rule if it looks too big or small next to the others.
- `styles.css` contains the full Hubble palette (each section has its own tinted band, defined as `--band-*` near the end of the file), glass navigation, responsive layouts, and reduced-motion settings. `app.js` enhances the static portfolio links with an inline player and keyboard-accessible dialog.
- `assets/highlights.mp4` is a silent 12-second montage in Explore my work, cut from four of the supplied videos. Each featured film has a link to its Drive original on the watch page.
- All media together is about 47 MB. Compress any new video to H.264 MP4 with fast start before adding it.
- Every bundled video is at most 2 minutes 30 seconds. The Dr. Jon Go and Zach Chng files are opening excerpts. Full-length originals are available through the Drive links.

The sun and moon button in the navigation switches the theme on the homepage and watch pages. The colors in `styles.css` use Aryan’s [Hubble palette](https://almostaphysicist.github.io/excitejs/src/examples/color-palettes/index.html#hubble). Theme changes crossfade over 320 milliseconds. Reduced-motion visitors switch instantly. The visitor’s choice is saved by `theme.js`.

On each homepage load or refresh, the hero comes into focus over 1.1 seconds and counts up over 1.9 seconds when the figures are visible. Edit the numeric spans in `index.html` to change the totals. Visitors who prefer reduced motion see the final figures immediately. The gallery uses compressed WebP posters and starts video playback when the clips enter the viewport. `playback.js` starts visible films muted once the page has finished loading (so on phones the first video does not slow down the page's own files), pauses them offscreen or behind the larger player, and remembers manual pauses while browsing. A pause the browser makes on its own (switching apps on an iPhone, for example) does not count as a manual pause. Videos load their header half a screen before they scroll in, so playback starts at once; the two product films warm up together. With reduced motion enabled, or with Data Saver or a 2G connection, nothing autoplays or preloads and visitors start videos with the controls; a video someone started this way resumes when it scrolls back in. The larger player (`app.js`) starts with sound because the visitor opened it on purpose, and stops downloading when it closes.

Buttons press in at once and ease back out. Hover looks only apply on devices that can hover, so a tapped button on a phone does not stay highlighted. `theme.js` adds an empty touch listener because iOS Safari only shows press states when one exists. On Chrome and Edge, hovering or pressing a project link fetches that page in the background (the `speculationrules` script in `index.html` and on each project page), so it opens at once.

## Publish with search and sharing metadata

For GitHub Pages, extract the ZIP and commit the extracted files with `index.html` at the root of your publishing folder. If you publish from the `JatinSood0/portfolio-website` repository with GitHub Pages, the public URL will be `https://jatinsood0.github.io/portfolio-website/`.

`build.py` now defaults to the live site, `https://jatinsood.xyz/`, and a first publication date of 2025-10-29 (the repo's first commit; change `FIRST_PUBLISHED` at the top of `build.py` if the site went live later). So a plain `python build.py` writes absolute canonical and social preview URLs, video structured data with that publication date, `sitemap.xml`, and `robots.txt`. Canonical and sitemap URLs for project pages leave out `.html` (`/watch/<slug>`), because Cloudflare serves them there. To build for another address, pass it explicitly:

```sh
python build.py --url https://YOUR-DOMAIN/ --published-on YYYY-MM-DD
```

`python build.py --local` leaves every URL relative and keeps `.html` in the project links, for a local file server (no canonical, sitemap or robots.txt). A plain build links to `watch/<slug>` and `../#section` instead, so visitors skip Cloudflare's redirect from the `.html` address. Include any hosting subdirectory in the URL. Reuse the same options for production rebuilds. The draft already includes readable project links, descriptions, image alt text, profile and video structured data, and local social sharing artwork.
