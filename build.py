"""Regenerate the static galleries and watch pages. Run with --url when deploying."""
import argparse
import hashlib
import json
import re
from datetime import date
from html import escape
from pathlib import Path
from urllib.parse import urljoin, urlparse
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parent
PROFILE = "https://www.linkedin.com/in/jatinsood-/"
SECTIONS = {"Videos": "videos", "Shorts": "shorts", "Product & demo videos": "business"}

def esc(value):
    return escape(str(value), quote=True)

def metadata(title, description, poster, base, current, image_alt):
    image = urljoin(base, poster) if base else poster
    entries = {"og:type": "website", "og:site_name": "Jatin Sood", "og:title": title,
               "og:description": description, "og:image": image, "og:image:alt": image_alt}
    tags = [f'<title>{esc(title)}</title>', f'<meta name="description" content="{esc(description)}">']
    if base:
        entries["og:url"] = urljoin(base, current)
        tags.append(f'<link rel="canonical" href="{esc(entries["og:url"])}">')
    tags.extend(f'<meta property="{key}" content="{esc(value)}">' for key, value in entries.items())
    tags.extend([f'<meta name="twitter:card" content="summary_large_image">',
                 f'<meta name="twitter:title" content="{esc(title)}">',
                 f'<meta name="twitter:description" content="{esc(description)}">',
                 f'<meta name="twitter:image" content="{esc(image)}">'])
    return "\n  ".join(tags)

def structured(data):
    payload = json.dumps(data, ensure_ascii=False).replace("<", "\\u003c")
    return f'<script type="application/ld+json">{payload}</script>'

def region(html, name, markup):
    start, end = f"<!-- {name} -->", f"<!-- /{name} -->"
    before, rest = html.split(start, 1)
    _, after = rest.split(end, 1)
    return f"{before}{start}\n{markup}\n{end}{after}"

def card(project):
    slug = project["slug"]
    title = esc(project["title"])
    return f'''<article class="project-card project-open">
  <div class="project-media">
    <video data-autoplay muted playsinline loop controls preload="none" poster="assets/work/{slug}.webp" src="assets/work/{slug}.mp4" aria-label="{title}"></video>
  </div>
  <a class="project-meta" href="watch/{slug}.html" data-film="{slug}" data-description="{esc(project['description'])}" data-drive="https://drive.google.com/file/d/{project['drive_id']}/view" aria-label="Open {title} in a larger player">
    <div><h4 class="project-name">{title}</h4><span class="project-category">{esc(project['category'])}</span></div><span class="duration">{esc(project['duration'])} <span class="arrow" aria-hidden="true"></span></span>
  </a>
</article>'''

def business_slide(project):
    slug = project["slug"]
    headline = esc(project.get("headline", project["title"]))
    description = esc(project["description"])
    return f'''<div class="business-feature" data-business-slide>
  <div class="business-film">{card(project)}</div>
  <div class="business-copy">
    <h4>{headline}</h4>
    <p>{description}</p>
    <a class="button button-accent" href="watch/{slug}.html">View project <span class="arrow" aria-hidden="true"></span></a>
  </div>
</div>'''

def watch_page(p, base, published):
    slug = p["slug"]
    image = f"assets/work/{slug}.webp"
    clip = f"assets/work/{slug}.mp4"
    page = f"watch/{slug}.html"
    title = f"{p['title']} | {p['category']} by Jatin Sood"
    desc = p["description"]
    head = metadata(title, desc, image if base else "../"+image, base, page, p["alt"])
    video = {"@context": "https://schema.org", "@type": "VideoObject", "name": p["title"],
             "description": desc, "contentUrl": urljoin(base, clip) if base else "../"+clip,
             "thumbnailUrl": urljoin(base, image) if base else "../"+image,
             "duration": f"PT{p['seconds']}S", "creator": {"@type":"Person","name":"Jatin Sood","sameAs":PROFILE}}
    if published:
        video["uploadDate"] = published
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#FEFAF1"><script src="../theme.js"></script>
  {head}
  {structured(video)}
  <link rel="icon" href="../assets/favicon.png"><link rel="stylesheet" href="../styles.css"><script defer src="../playback.js"></script></head>
<body class="watch-page"><main class="watch-shell wrap">
  <nav class="watch-nav glass nav-glass" aria-label="Project navigation">
    <a class="text-link" href="../index.html#{SECTIONS[p['section']]}"><span class="arrow arrow-west" aria-hidden="true"></span> Back to {esc(p['section'])}</a>
    <button class="theme-toggle" type="button" aria-label="Dark theme" aria-pressed="false">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path class="moon" d="M20.4 14.6A8.6 8.6 0 0 1 9.4 3.6a8.6 8.6 0 1 0 11 11Z"/>
        <g class="sun">
          <circle cx="12" cy="12" r="3.8"/>
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>
        </g>
      </svg>
    </button>
  </nav>
  <p class="eyebrow">{esc(p['category'])}</p><h1>{esc(p['title'])}</h1>
  <video data-autoplay controls muted playsinline preload="none" aria-label="{esc(p['title'])}" poster="../{image}" src="../{clip}"></video>
  <p>{esc(desc)}</p><div class="watch-links"><a class="button button-accent" href="../index.html#contact">Discuss a project</a>
  <a class="text-link" href="https://drive.google.com/file/d/{p['drive_id']}/view">Watch the Drive original <span class="arrow" aria-hidden="true"></span></a></div>
</main></body></html>
'''

ASSETS = ("styles.css", "theme.js", "hero-intro.js", "playback.js", "app.js")

def version_assets(html):
    """Add a content hash to each stylesheet and script link, so browsers and CDNs
    fetch the new file after every change instead of serving an old cached copy."""
    for name in ASSETS:
        digest = hashlib.sha256((ROOT/name).read_bytes()).hexdigest()[:10]
        html = re.sub(rf'((?:src|href)="(?:\.\./)?{re.escape(name)})(?:\?v=[0-9a-f]+)?"', rf'\1?v={digest}"', html)
    return html

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", help="Production URL including any hosting subdirectory")
    parser.add_argument("--published-on", type=date.fromisoformat, help="Actual first publication date, YYYY-MM-DD")
    args = parser.parse_args()
    base = args.url.rstrip("/") + "/" if args.url else ""
    if base and (urlparse(base).scheme != "https" or not urlparse(base).netloc):
        parser.error("--url must be an absolute HTTPS URL")
    projects = json.loads((ROOT/"projects.json").read_text())
    home = ROOT/"index.html"
    html = home.read_text()
    title = "Jatin Sood | Video Editor & Motion Designer"
    desc = "Explore Jatin Sood’s YouTube edits, Shorts, motion graphics, and product and demo videos. Get in touch about editing for your channel, product or business."
    graph = {"@context": "https://schema.org", "@type":"ProfilePage", "name":title,
             "mainEntity":{"@type":"Person","name":"Jatin Sood","jobTitle":"Video editor and motion graphics designer",
                           "sameAs":[PROFILE],"knowsAbout":["Video editing","Motion graphics","Product demo videos","YouTube editing"]}}
    html = region(html, "seo", metadata(title,desc,"assets/social-cover.jpg",base,"","Jatin Sood, video editor and motion designer") + "\n" + structured(graph))
    for group, section in SECTIONS.items():
        group_projects = [p for p in projects if p["section"] == group]
        render = business_slide if section == "business" else card
        cards = (render(p) for p in group_projects)
        html = region(html, section+"-cards", "\n".join(cards))
    home.write_text(version_assets(html))
    directory = ROOT/"watch"
    directory.mkdir(exist_ok=True)
    paths = [""]
    for p in projects:
        if not re.fullmatch(r"[a-z0-9-]+", p["slug"]): raise ValueError("Invalid project slug")
        path = f"watch/{p['slug']}.html"
        (ROOT/path).write_text(version_assets(watch_page(p, base, str(args.published_on) if args.published_on else None)))
        paths.append(path)
    if base:
        urls = ElementTree.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
        for path in paths:
            ElementTree.SubElement(ElementTree.SubElement(urls,"url"),"loc").text = urljoin(base,path)
        ElementTree.ElementTree(urls).write(ROOT/"sitemap.xml",encoding="utf-8",xml_declaration=True)
        (ROOT/"robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {base}sitemap.xml\n")

if __name__ == "__main__":
    main()
