# Jatin Sood Portfolio

A static video editing and motion graphics portfolio. The homepage, seven watch pages, posters, fonts, and compressed MP4s are included in the project.

## Run in VS Code

Extract the ZIP, open the `jatin-portfolio` folder in VS Code, and open `index.html` with Live Server. You can also run `python -m http.server 3000` from the folder and visit `http://localhost:3000`. The shipped pages are ready to use without a build step.

## Change the work

- Edit `projects.json` for project titles, descriptions, categories, durations, image descriptions, and original Drive file IDs. The local poster and video for each project share its slug in `assets/work/`.
- Run `python build.py` after catalog changes. It refreshes the homepage galleries and individual pages in `watch/`. The marked gallery and SEO regions in `index.html` are generated.
- The Shorts section has two open spots. When you add another short to the catalog, remove one `.open-slot` article from the Shorts section in `index.html`.
- Edit `index.html` for the biography, hero figures, contact links, and review copy. Replace the labeled example quotations and captions when real recommendations are available.
- `styles.css` contains the palette, glass navigation, gradient backgrounds, responsive layouts, and reduced-motion settings. `app.js` enhances the static portfolio links with an inline player and keyboard-accessible dialog.
- `assets/highlights.mp4` is a silent 12-second montage in Selected work cut from four of the supplied videos. Each featured film has a link to its Drive original on the watch page.

The hero contains the name, role, and three figures. Project and review card hover effects are in `motion.js` and respect reduced-motion preferences.

## Publish with search and sharing metadata

Upload the static files and media to your host. Once you know the public URL, run the following from the project before uploading the final version. Substitute your actual domain and first publication date.

```sh
python build.py --url https://YOUR-DOMAIN/ --published-on YYYY-MM-DD
```

This writes absolute canonical and social preview URLs, video structured data with the supplied publication date, `sitemap.xml`, and `robots.txt`. Include any hosting subdirectory in the URL. Reuse the same options for production rebuilds. The draft already includes readable project links, descriptions, image alt text, profile and video structured data, and local social sharing artwork.
