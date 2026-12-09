# Jatin Sood Portfolio

A static video editing and motion graphics portfolio. The homepage, individual project pages, posters, fonts, and compressed MP4s are included in the project.

## Run in VS Code

Extract the ZIP into a folder, open that folder in VS Code, and open `index.html` with Live Server. You can also run `python -m http.server 3000` from the folder and visit `http://localhost:3000`. The shipped pages are ready to use without a build step.

## Change the work

- Edit `projects.json` for project titles, descriptions, categories, durations, image descriptions, and original Drive file IDs. The local poster and video for each project share its slug in `assets/work/`.
- Run `python build.py` after catalog changes. It refreshes the homepage galleries and individual pages in `watch/`. The marked gallery and SEO regions in `index.html` are generated.
- Projects listed under `SaaS & business` appear in the homepage gallery. Add an optional `headline` to give a slide its own heading.
- The Shorts section has two open spots. When you add another short to the catalog, remove one `.open-slot` article from the Shorts section in `index.html`.
- Edit `index.html` for the biography, hero figures, contact links, review copy, and four sample FAQs. Replace the labeled example quotations and captions when real recommendations are available.
- `styles.css` contains the palette, glass navigation, gradient backgrounds, responsive layouts, and reduced-motion settings. `app.js` enhances the static portfolio links with an inline player and keyboard-accessible dialog.
- `assets/highlights.mp4` is a silent 12-second montage in Selected work cut from four of the supplied videos. Each featured film has a link to its Drive original on the watch page.
- Every bundled video is at most 2 minutes 30 seconds. The Dr. Jon Go and Zach Chng files are opening excerpts. Full-length originals are available through the Drive links.

The sun and moon button in the navigation switches the theme on the homepage and watch pages. The colors in `styles.css` use Aryan’s [Hubble palette](https://almostaphysicist.github.io/excitejs/src/examples/color-palettes/index.html#hubble). Theme changes crossfade over 320 milliseconds. Reduced-motion visitors switch instantly. The visitor’s choice is saved by `theme.js`.

On each homepage load or refresh, the hero comes into focus over 1.1 seconds and counts up over 1.9 seconds when the figures are visible. Edit the numeric spans in `index.html` to change the totals. Visitors who prefer reduced motion see the final figures immediately. The gallery uses compressed WebP posters and starts video playback when the clips enter the viewport. `playback.js` starts visible films muted, pauses them offscreen or behind the larger player, and remembers manual pauses while browsing. With reduced motion enabled, visitors can start videos using the controls.

## Publish with search and sharing metadata

For GitHub Pages, extract the ZIP and commit the extracted files with `index.html` at the root of your publishing folder.

Upload the static files and media to your host. Once you know the public URL, run the following from the project before uploading the final version. Substitute your actual domain and first publication date.

```sh
python build.py --url https://YOUR-DOMAIN/ --published-on YYYY-MM-DD
```

This writes absolute canonical and social preview URLs, video structured data with the supplied publication date, `sitemap.xml`, and `robots.txt`. Include any hosting subdirectory in the URL. Reuse the same options for production rebuilds. The draft already includes readable project links, descriptions, image alt text, profile and video structured data, and local social sharing artwork.
