"""
Rebuild the photo gallery and the sitemap.

Run this after adding, removing or renaming photos in images/services/:

    python tools/build-gallery.py

What it does
  1. Reads the service tiles (name, category, emoji) from index.html.
  2. Finds each service's photos: images/services/<service-name>/1.webp, 2.webp ...
  3. Writes them into gallery.html, between the GALLERY:START and GALLERY:END markers,
     as real <img> tags with descriptive alt text, so Google can index them.
  4. Rewrites sitemap.xml with the homepage, the gallery page and every image.

Nothing outside the markers in gallery.html is changed.
"""

import datetime
import html
import os
import re
import sys
from urllib.parse import quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://hitecprinting.in"
SERVICES_DIR = "images/services"

CATEGORIES = [
    ("cards", "Cards"),
    ("print", "Print & Books"),
    ("signage", "Signage & Display"),
    ("stationery", "Stationery & Packaging"),
]

try:
    from PIL import Image  # optional: only used to add width/height to <img> tags
except ImportError:
    Image = None


def path(*parts):
    return os.path.join(ROOT, *parts)


def read(name):
    with open(path(name), encoding="utf-8") as f:
        return f.read()


def write(name, text):
    with open(path(name), "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def slugify(name):
    # Must match slugify() in js/main.js
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def read_services():
    """Service tiles from index.html, in page order: (category, emoji, name, slug)."""
    page = read("index.html")
    tiles = re.findall(r'<div class="svc-item"[^>]*>.*?<div class="svc-name">.*?</div>', page, re.S)
    services = []
    for tile in tiles:
        cat = re.search(r'data-cat="(\w+)"', tile).group(1)
        icon = re.search(r'svc-icon">(.*?)</div>', tile, re.S).group(1).strip()
        name = html.unescape(re.search(r'svc-name">(.*?)</div>', tile, re.S).group(1)).strip()
        services.append((cat, icon, name, slugify(name)))
    return services


def find_photos(slug):
    """Numbered .webp photos for a service, sorted 1, 2, 3 ..."""
    folder = path(SERVICES_DIR, slug)
    if not os.path.isdir(folder):
        return []
    nums = sorted(int(m.group(1)) for f in os.listdir(folder) if (m := re.fullmatch(r"(\d+)\.webp", f)))
    return [f"{SERVICES_DIR}/{slug}/{n}.webp" for n in nums]


def size_attrs(src):
    if Image is None:
        return ""
    with Image.open(path(src)) as im:
        return f' width="{im.width}" height="{im.height}"'


def build_gallery_html(groups):
    out = []
    for cat_id, cat_label, services in groups:
        out.append(f'      <section class="gal-cat" id="{cat_id}" aria-labelledby="{cat_id}-title">')
        out.append(f'        <h2 class="gal-cat-title" id="{cat_id}-title">{html.escape(cat_label)}</h2>')
        for icon, name, slug, photos in services:
            n = len(photos)
            out.append(f'        <div class="gal-svc" id="{slug}">')
            out.append(f'          <h3 class="gal-svc-title"><span aria-hidden="true">{icon}</span> '
                       f'{html.escape(name)} <span class="gal-count">{n} photo{"s" if n != 1 else ""}</span></h3>')
            out.append('          <div class="gal-grid">')
            for i, src in enumerate(photos, 1):
                alt = html.escape(f"{name} printing sample {i} by HI-TEC Printing Solutions, Vijayawada")
                out.append(f'            <a class="gal-item" href="{src}"><img src="{src}" alt="{alt}"'
                           f'{size_attrs(src)} loading="lazy" decoding="async"></a>')
            out.append('          </div>')
            out.append('        </div>')
        out.append('      </section>')
    return "\n".join(out)


def build_sitemap(home_images, gallery_images):
    today = datetime.date.today().isoformat()

    def url(loc, images):
        lines = ["  <url>", f"    <loc>{loc}</loc>", f"    <lastmod>{today}</lastmod>"]
        for src in images:
            lines.append(f"    <image:image><image:loc>{SITE}/{quote(src)}</image:loc></image:image>")
        lines.append("  </url>")
        return "\n".join(lines)

    return "\n".join([
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
        '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
        url(f"{SITE}/", home_images),
        url(f"{SITE}/gallery.html", gallery_images),
        "</urlset>",
        "",
    ])


def main():
    services = read_services()
    groups, gallery_images, skipped = [], [], []
    for cat_id, cat_label in CATEGORIES:
        entries = []
        for cat, icon, name, slug in services:
            if cat != cat_id:
                continue
            photos = find_photos(slug)
            if photos:
                entries.append((icon, name, slug, photos))
                gallery_images += photos
            else:
                skipped.append(name)
        if entries:
            groups.append((cat_id, cat_label, entries))

    page = read("gallery.html")
    start, end = "<!-- GALLERY:START -->", "<!-- GALLERY:END -->"
    if start not in page or end not in page:
        sys.exit("gallery.html is missing the GALLERY:START / GALLERY:END markers")
    before, rest = page.split(start, 1)
    _, after = rest.split(end, 1)
    page = before + start + "\n" + build_gallery_html(groups) + "\n      " + end + after
    total = len(gallery_images)
    page = re.sub(r'<span id="galTotal">\d*</span>', f'<span id="galTotal">{total}</span>', page)
    write("gallery.html", page)

    # Homepage images: the portfolio carousel photos written directly in index.html
    home_images = re.findall(r'<div class="portfolio-card"><img src="([^"]+)"', read("index.html"))
    write("sitemap.xml", build_sitemap(home_images, gallery_images))

    n_services = sum(len(g[2]) for g in groups)
    print(f"Gallery: {total} photos across {n_services} services.")
    if skipped:
        print("No photos yet (not shown in gallery): " + ", ".join(skipped))
    print("Updated gallery.html and sitemap.xml.")


if __name__ == "__main__":
    main()
