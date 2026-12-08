"""Regenerate the static galleries and watch pages. Run with --url when deploying."""
import argparse
import json
import re
from datetime import date
from html import escape
from pathlib import Path
from urllib.parse import urljoin, urlparse
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parent
PROFILE = "https://www.linkedin.com/in/jatinsood-/"
SECTIONS = {"Videos": "videos", "Shorts": "shorts", "SaaS & business": "business"}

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

def card(project, eager=False):
    slug = project["slug"]
    portrait = project["section"] == "Shorts"
    dimensions = 'width="540" height="960"' if portrait else 'width="960" height="540"'
    return f'''<article class="project-card">
  <a class="project-open" href="watch/{slug}.html" data-film="{slug}" data-description="{esc(project['description'])}" data-drive="https://drive.google.com/file/d/{project['drive_id']}/view" aria-label="Watch {esc(project['title'])}">
    <span class="project-media"><img src="assets/work/{slug}.webp" alt="{esc(project['alt'])}" {dimensions} loading="{'eager' if eager else 'lazy'}" decoding="async"><span class="media-button" aria-hidden="true"><span class="play"></span></span></span>
    <div class="project-meta"><div><h4 class="project-name">{esc(project['title'])}</h4><span class="project-category">{esc(project['category'])}</span></div><span class="duration">{esc(project['duration'])}</span></div>
  </a>
</article>'''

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
  {head}
  {structured(video)}
  <link rel="icon" href="../assets/favicon.png"><link rel="stylesheet" href="../styles.css"></head>
<body class="watch-page"><main class="watch-shell wrap">
  <a class="text-link" href="../index.html#{SECTIONS[p['section']]}">← Back to {esc(p['section'])}</a>
  <p class="eyebrow">{esc(p['category'])}</p><h1>{esc(p['title'])}</h1>
  <video controls playsinline preload="metadata" aria-label="{esc(p['title'])}" poster="../{image}" src="../{clip}"></video>
  <p>{esc(desc)}</p><div class="watch-links"><a class="button button-peach" href="../index.html#contact">Discuss a project</a>
  <a class="text-link" href="https://drive.google.com/file/d/{p['drive_id']}/view">Watch the Drive original ↗</a></div>
</main></body></html>
'''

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
    title = "Jatin Sood | Video Editor for YouTube, Shorts & SaaS"
    desc = "Explore Jatin Sood’s YouTube edits, vertical ads, motion graphics and SaaS launch films. Get in touch about editing for your channel, product or business."
    graph = {"@context": "https://schema.org", "@type":"ProfilePage", "name":title,
             "mainEntity":{"@type":"Person","name":"Jatin Sood","jobTitle":"Video editor and motion graphics designer",
                           "sameAs":[PROFILE],"knowsAbout":["Video editing","Motion graphics","SaaS product demos","YouTube editing"]}}
    html = region(html, "seo", metadata(title,desc,"assets/social-cover.jpg",base,"","Jatin Sood, video editor and graphic designer") + "\n" + structured(graph))
    for group, section in SECTIONS.items():
        group_projects = [p for p in projects if p["section"] == group]
        cards = (card(p, eager=group == "Videos" and index < 2) for index, p in enumerate(group_projects))
        html = region(html, section+"-cards", "\n".join(cards))
    home.write_text(html)
    directory = ROOT/"watch"
    directory.mkdir(exist_ok=True)
    paths = [""]
    for p in projects:
        if not re.fullmatch(r"[a-z0-9-]+", p["slug"]): raise ValueError("Invalid project slug")
        path = f"watch/{p['slug']}.html"
        (ROOT/path).write_text(watch_page(p, base, str(args.published_on) if args.published_on else None))
        paths.append(path)
    if base:
        urls = ElementTree.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
        for path in paths:
            ElementTree.SubElement(ElementTree.SubElement(urls,"url"),"loc").text = urljoin(base,path)
        ElementTree.ElementTree(urls).write(ROOT/"sitemap.xml",encoding="utf-8",xml_declaration=True)
        (ROOT/"robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {base}sitemap.xml\n")

if __name__ == "__main__":
    main()
