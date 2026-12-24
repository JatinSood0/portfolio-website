"""Regenerate the static galleries and watch pages. Run with --url when deploying."""
import base64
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
PROFILE = "https://www.linkedin.com/in/jatinsoodstudio/"
# Production defaults, so a plain `python build.py` keeps the absolute social-preview URLs.
SITE_URL = "https://jatinsoodstudio.com/"
SECTIONS = {"Videos": "videos", "Shorts": "shorts", "Product & demo videos": "business"}
# Cloudflare serves watch/<slug>.html at watch/<slug> and index.html at /, and answers the .html
# addresses with a redirect. Deploy builds link to the final addresses, so a click skips that extra
# round trip. --local builds keep the .html links, which work from a plain file server.
CLEAN_URLS = True
# Fetch a project page in the background when a visitor hovers or presses its link (Chrome and Edge;
# other browsers ignore it), so the page opens at once.
PREFETCH = '<script type="speculationrules">{"prefetch": [{"where": {"href_matches": "%s"}, "eagerness": "moderate"}]}</script>'

def esc(value):
    return escape(str(value), quote=True)

def keep_name(title):
    """Keep a doctor's name on one line: "Dr. Erica Liu: ..." only breaks after the name."""
    name, colon, rest = title.partition(":")
    return name.replace(" ", "\u00a0") + colon + rest if colon else title

def metadata(title, description, poster, base, current, image_alt, tab_title=None):
    image = urljoin(base, poster) if base else poster
    entries = {"og:type": "website", "og:site_name": "Jatin Sood", "og:title": title,
               "og:description": description, "og:image": image, "og:image:width": 1200, "og:image:height": 630,
               "og:image:alt": image_alt}
    tags = [f'<title>{esc(tab_title or title)}</title>', f'<meta name="description" content="{esc(description)}">']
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

def page_link(slug):
    return f"watch/{slug}" if CLEAN_URLS else f"watch/{slug}.html"

def home_link(anchor):
    return f"../#{anchor}" if CLEAN_URLS else f"../index.html#{anchor}"

def drive_attr(project):
    # Projects without a Drive original (client shorts) simply leave the attribute out.
    drive = project.get("drive_id")
    return f' data-drive="https://drive.google.com/file/d/{drive}/view"' if drive else ""

def drive_link(project):
    drive = project.get("drive_id")
    if not drive:
        return ""
    return f'\n  <a class="text-link" href="https://drive.google.com/file/d/{drive}/view" target="_blank" rel="noopener">Watch the Drive original <span class="arrow" aria-hidden="true"></span></a>'

def captions(slug, up=""):
    # Written from the audio and checked by hand. The video's own menu turns them on.
    if not (ROOT / f"assets/work/{slug}.vtt").is_file():
        return ""
    return f'<track kind="captions" srclang="en" label="English" src="{up}assets/work/{slug}.vtt">'

def card(project, eager=False):
    # Only the first clips are near the first screen. playback.js brings in the other pictures.
    slug = project["slug"]
    title = esc(keep_name(project["title"]))
    first = "controls poster" if eager else "data-poster"
    return f'''<article class="project-card project-open">
  <div class="project-media">
    <video data-autoplay muted playsinline loop preload="none" {first}="assets/work/{slug}.webp" src="assets/work/{slug}.mp4" aria-label="{title}">{captions(slug)}</video>
  </div>
  <a class="project-meta" href="{page_link(slug)}" data-film="{slug}" data-description="{esc(project['description'])}"{drive_attr(project)}>
    <div><h4 class="project-name">{title}</h4><span class="project-category">{esc(project['category'])}</span></div><span class="duration">{esc(project['duration'])} <span class="arrow" aria-hidden="true"></span></span>
  </a>
</article>'''

def business_slide(project):
    slug = project["slug"]
    headline = esc(project.get("headline", project["title"]))
    description = esc(project["description"])
    return f'''<div class="business-feature" role="group" data-business-slide>
  <div class="business-film">{card(project)}</div>
  <div class="business-copy">
    <h4>{headline}</h4>
    <p>{description}</p>
    <div class="business-actions">
      <a class="btn btn-book" href="#book">Request a quote <span class="arrow arrow-south" aria-hidden="true"></span></a>
      <a class="btn btn-line" href="{page_link(slug)}"><span>View project<span class="sr-only">: {esc(project['title'])}</span></span> <span class="arrow" aria-hidden="true"></span></a>
    </div>
  </div>
</div>'''

def watch_page(p, base):
    slug = p["slug"]
    image = f"assets/work/{slug}.webp"
    clip = f"assets/work/{slug}.mp4"
    page = f"watch/{slug}"  # canonical form: the host serves watch/<slug>.html at watch/<slug>
    title = f"{p['title']} | {p['category']} by Jatin Sood"
    desc = p["description"]
    # Link previews (LinkedIn, WhatsApp) want a 1200 by 630 JPG, so each project has one next to its still picture.
    share = f"assets/share/{slug}.jpg"
    head = metadata(title, desc, share if base else "../"+share, base, page, p["alt"])
    video = {"@context": "https://schema.org", "@type": "VideoObject", "name": p["title"],
             "description": desc, "contentUrl": urljoin(base, clip) if base else "../"+clip,
             "thumbnailUrl": urljoin(base, image) if base else "../"+image,
             "duration": f"PT{p['seconds']}S", "creator": {"@type":"Person","name":"Jatin Sood","sameAs":PROFILE}}
    # The day this video first went up on the site (India time). Set "published" for every new project.
    video["uploadDate"] = f"{date.fromisoformat(p['published'])}T00:00:00+05:30"
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#FEFAF1">{boot()}
  {head}
  {structured(video)}
  <link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png"><link rel="icon" type="image/png" sizes="192x192" href="/assets/favicon-j.png"><link rel="apple-touch-icon" href="../assets/apple-touch-icon.png">{styles()}<script defer src="../theme.js"></script><script defer src="../playback.js"></script>
  {PREFETCH % "/"}</head>
<body class="watch-page"><main class="watch-shell wrap">
  <nav class="watch-nav nav-dock" aria-label="Project navigation">
    <a class="text-link" href="{home_link(SECTIONS[p['section']])}"><span class="arrow arrow-west" aria-hidden="true"></span> Back to {esc(p['section'])}</a>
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
  <p class="eyebrow">{esc(p['category'])}</p><h1>{esc(keep_name(p['title']))}</h1>
  <div class="film"><video{' class="is-wide"' if p["section"] != "Shorts" else ""} data-autoplay controls muted playsinline preload="none" aria-label="{esc(p['title'])}" poster="../{image}" src="../{clip}">{captions(slug, "../")}</video></div>
  <p>{esc(desc)}</p><div class="watch-links"><a class="btn btn-book" href="{home_link('book')}">Book a call for a similar video</a>{drive_link(p)}</div>
</main></body></html>
'''

def missing_page():
    """404.html: Cloudflare answers any unknown address with it. Without it, every wrong address
    showed the home page as if it existed. Root-relative links, because it is served at any depth."""
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#FEFAF1">{boot()}
  <title>Page not found | Jatin Sood</title><meta name="robots" content="noindex">
  <link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png">{styles()}<script defer src="/theme.js"></script></head>
<body class="watch-page"><main class="watch-shell wrap">
  <nav class="watch-nav nav-dock" aria-label="Site navigation"><a class="text-link" href="/"><span class="arrow arrow-west" aria-hidden="true"></span> Back to home</a></nav>
  <p class="eyebrow">Error 404</p><h1>This page isn’t here<span class="stop">.</span></h1>
  <p>The link may be old or mistyped.</p>
  <div class="watch-links"><a class="btn btn-line" href="/#work">See my work</a></div>
</main></body></html>
'''

# styles.css and boot.js are written into the pages, so the first paint waits for one file only.
ASSETS = ("theme.js", "playback.js", "app.js")

def minify_css(css):
    """Drop comments and spare whitespace. Quoted strings (font and icon data) pass through untouched."""
    out = []
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    for index, part in enumerate(re.split(r'("[^"]*")', css)):
        if index % 2 == 0:
            part = re.sub(r"\s+", " ", part)
            part = re.sub(r"\s*([{};,])\s*", r"\1", part)
            part = re.sub(r":\s+", ":", part).replace(";}", "}")
        out.append(part)
    return "".join(out).strip()

def inline_js(name):
    lines = (line.strip() for line in (ROOT/name).read_text(encoding="utf-8").splitlines())
    return "<script>" + "\n".join(line for line in lines if line and not line.startswith("//")) + "</script>"

def styles():
    # The font is 15 KB, so it travels inside the page too: text is drawn once, in the right font.
    css = minify_css((ROOT/"styles.css").read_text(encoding="utf-8"))
    font = "assets/fonts/inter.woff2"
    return "<style>" + css.replace(font, "data:font/woff2;base64," + base64.b64encode((ROOT/font).read_bytes()).decode()) + "</style>"

def boot():
    return inline_js("boot.js")

def version_assets(html):
    """Add a content hash to each stylesheet and script link, so browsers and CDNs
    fetch the new file after every change instead of serving an old cached copy."""
    for name in ASSETS:
        digest = hashlib.sha256((ROOT/name).read_bytes()).hexdigest()[:10]
        html = re.sub(rf'((?:src|href)="(?:\.\./|/)?{re.escape(name)})(?:\?v=[0-9a-f]+)?"', rf'\1?v={digest}"', html)
    return html

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default=SITE_URL, help="Production URL including any hosting subdirectory (default: %(default)s)")
    parser.add_argument("--local", action="store_true", help="Local preview: relative URLs and .html links, no canonical, sitemap or robots.txt")
    args = parser.parse_args()
    global CLEAN_URLS
    base = "" if args.local or not args.url else args.url.rstrip("/") + "/"
    CLEAN_URLS = bool(base)
    if base and (urlparse(base).scheme != "https" or not urlparse(base).netloc):
        parser.error("--url must be an absolute HTTPS URL")
    projects = json.loads((ROOT/"projects.json").read_text(encoding="utf-8"))
    home = ROOT/"index.html"
    html = home.read_text(encoding="utf-8")
    title = "Jatin Sood | Video editor for advisors, doctors, founders and creators"
    desc = "Explore Jatin Sood’s YouTube edits, Shorts, motion graphics, and product and demo videos. Get in touch about editing for your channel, product or business."
    graph = {"@context": "https://schema.org", "@type":"ProfilePage", "name":title,
             "mainEntity":{"@type":"Person","name":"Jatin Sood","jobTitle":"Video editor and motion designer",
                           "url":base or "./","image":urljoin(base,"assets/jatin-portrait-1260.webp"),
                           "sameAs":[PROFILE,"https://www.instagram.com/jatinsoodstudio/","https://x.com/jatinsoodstudio"],"knowsAbout":["Video editing","Motion graphics","Product demo videos","YouTube editing"]}}
    html = region(html, "seo", metadata(title,desc,"assets/social-cover.jpg",base,"","Jatin Sood, video editor and motion designer") + "\n" + structured(graph))
    for group, section in SECTIONS.items():
        group_projects = [p for p in projects if p["section"] == group]
        if section == "business":
            cards = (business_slide(p) for p in group_projects)
        else:
            cards = (card(p, eager=section == "videos" and place < 2) for place, p in enumerate(group_projects))
        html = region(html, section+"-cards", "\n".join(cards))
    for name, markup in (("boot", boot()), ("css", styles())):
        html = region(html, name, markup)
    home.write_text(version_assets(html), encoding="utf-8", newline="\n")
    directory = ROOT/"watch"
    directory.mkdir(exist_ok=True)
    paths = [""]
    for p in projects:
        if not re.fullmatch(r"[a-z0-9-]+", p["slug"]): raise ValueError("Invalid project slug")
        path = f"watch/{p['slug']}.html"
        (ROOT/path).write_text(version_assets(watch_page(p, base)),
                               encoding="utf-8", newline="\n")
        paths.append(f"watch/{p['slug']}")  # sitemap lists the served (extensionless) URL
    (ROOT/"404.html").write_text(version_assets(missing_page()), encoding="utf-8", newline="\n")
    if base:
        urls = ElementTree.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
        for path in paths:
            ElementTree.SubElement(ElementTree.SubElement(urls,"url"),"loc").text = urljoin(base,path)
        ElementTree.ElementTree(urls).write(ROOT/"sitemap.xml",encoding="utf-8",xml_declaration=True)
        (ROOT/"robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {base}sitemap.xml\n", encoding="utf-8", newline="\n")

if __name__ == "__main__":
    main()
