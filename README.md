# Jatin Sood Portfolio

A static video editing and motion graphics portfolio. The homepage, individual project pages, posters, fonts, and compressed MP4s are included in the project.

## Run in VS Code

Extract the ZIP into a folder, open that folder in VS Code, and open `index.html` with Live Server. You can also run `python -m http.server 3000` from the folder and visit `http://localhost:3000`. The shipped pages are ready to use without a build step.

## Change the work

- Edit `projects.json` for project titles, descriptions, categories, durations, image descriptions, and original Drive file IDs. The local poster and video for each project share its slug in `assets/work/`.
- Run `python build.py` after any change to `styles.css` or the scripts, as well as after catalog changes. It stamps each stylesheet and script link with a short version code (`styles.css?v=…`), so visitors’ browsers and the host’s cache load the new files instead of an old copy.
- Run `python build.py` after catalog changes. It refreshes the homepage galleries and individual pages in `watch/`. The marked gallery and SEO regions in `index.html` are generated.
- Projects listed under `Product & demo videos` appear in the homepage slider, one at a time, with dots and Previous/Next arrows. Visitors can also swipe. Add an optional `headline` to give a slide its own heading.
- Growth & Performance (after the work) compares two real videos from the same channel: 199 views, then 74K a month later. The thumbnails are `assets/growth/before.webp` and `after.webp`; the titles and view counts are plain text in `index.html`. Update the counts when you refresh the numbers.
- The hero button, Start a Partnership, sits below the subheading and links to Contact.
- The FAQ answers open and close smoothly via `app.js`. Without JavaScript, the native accordion still works.
- The Shorts section has two open spots. When you add another short to the catalog, remove one `.open-slot` article from the Shorts section in `index.html`.
- Edit `index.html` for the biography, hero figures, contact links, the Growth figures, and four sample FAQs.
- Reviews (after Growth, before About) holds four labeled sample reviews; replace them with real quotes in `index.html`.
- The About section shows `assets/jatin.webp` (4:5 portrait) beside the bio.
- `styles.css` contains the full Hubble palette (each section has its own tinted band, defined as `--band-*` near the end of the file), glass navigation, responsive layouts, and reduced-motion settings. `app.js` enhances the static portfolio links with an inline player and keyboard-accessible dialog.
- `assets/highlights.mp4` is a silent 12-second montage in Explore my work, cut from four of the supplied videos. Each featured film has a link to its Drive original on the watch page.
- All media together is about 47 MB. Compress any new video to H.264 MP4 with fast start before adding it.
- Every bundled video is at most 2 minutes 30 seconds. The Dr. Jon Go and Zach Chng files are opening excerpts. Full-length originals are available through the Drive links.

The sun and moon button in the navigation switches the theme on the homepage and watch pages. The colors in `styles.css` use Aryan’s [Hubble palette](https://almostaphysicist.github.io/excitejs/src/examples/color-palettes/index.html#hubble). Theme changes crossfade over 320 milliseconds. Reduced-motion visitors switch instantly. The visitor’s choice is saved by `theme.js`.

On each homepage load or refresh, the hero comes into focus over 1.1 seconds and counts up over 1.9 seconds when the figures are visible. Edit the numeric spans in `index.html` to change the totals. Visitors who prefer reduced motion see the final figures immediately. The gallery uses compressed WebP posters and starts video playback when the clips enter the viewport. `playback.js` starts visible films muted, pauses them offscreen or behind the larger player, and remembers manual pauses while browsing. With reduced motion enabled, visitors can start videos using the controls.

## Publish with search and sharing metadata

For GitHub Pages, extract the ZIP and commit the extracted files with `index.html` at the root of your publishing folder. If you publish from the `JatinSood0/portfolio-website` repository with GitHub Pages, the public URL will be `https://jatinsood0.github.io/portfolio-website/`.

Upload the static files and media to your host. Once you know the public URL, run the following from the project before uploading the final version. Substitute your actual domain and first publication date.

```sh
python build.py --url https://YOUR-DOMAIN/ --published-on YYYY-MM-DD
```

This writes absolute canonical and social preview URLs, video structured data with the supplied publication date, `sitemap.xml`, and `robots.txt`. Include any hosting subdirectory in the URL. Reuse the same options for production rebuilds. The draft already includes readable project links, descriptions, image alt text, profile and video structured data, and local social sharing artwork.
