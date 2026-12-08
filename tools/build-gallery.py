"""
Rebuild the photo sections of the gallery and service pages, and the sitemap.

Run this after adding, removing or renaming photos in images/services/,
after adding a new service page, or after changing the Google rating below:

    python tools/build-gallery.py

What it does
  1. Reads the service tiles (name, category, emoji) from index.html.
  2. Finds each service's photos: images/services/<service-name>/1.webp, 2.webp ...
  3. Writes them into gallery.html, between the GALLERY:START and GALLERY:END markers,
     as real <img> tags with descriptive alt text, so Google can index them.
     A service that has its own page (e.g. wedding-cards.html) gets a link to it.
  4. Fills the photos on each service page, between markers like
     <!-- PHOTOS:wedding-cards:START --> and <!-- PHOTOS:wedding-cards:END -->.
  5. Rewrites sitemap.xml: the homepage, the gallery, every service page and their images.
  6. Writes the Google rating and review count (GOOGLE_RATING, GOOGLE_REVIEWS below)
     into every page.
  7. Updates the homepage card stack (HERO_CARDS below): makes small copies of each
     service's photos in images/hero/ and lists them on the cards, so each visit shows a
     random photo of each service. Needs Pillow (pip install pillow).

Nothing outside the markers is changed.
"""

import datetime
import glob
import html
import os
import re
import sys
from urllib.parse import quote

# ---------------------------------------------------------------------------
# Google rating shown on the site. Copy these from your Google Business Profile
# every few months, then run this script: every page is updated.
GOOGLE_RATING = "4.7"
GOOGLE_REVIEWS = 111
# ---------------------------------------------------------------------------

# Homepage card stack: each card's link, and the photo folders it picks a random photo from.
HERO_CARDS = [
    ("wedding-cards.html", ["wedding-cards"]),
    ("visiting-cards.html", ["visiting-cards"]),
    ("flex-banners.html", ["banners", "flex-vinyl", "standee", "display-boards"]),
    ("id-cards.html", ["id-cards", "lanyards"]),
    ("stickers-labels.html", ["stickers", "labels"]),
    ("menu-cards.html", ["tent-cards"]),
]
# Photos to keep off the homepage stack, e.g. "visiting-cards/5". Square or landscape
# photos are left out automatically, because they crop badly in a tall card.
HERO_SKIP = set()

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://hitecprinting.in"
SERVICES_DIR = "images/services"

CATEGORIES = [
    ("cards", "Cards"),
    ("print", "Print & Books"),
    ("signage", "Signage & Display"),
    ("stationery", "Stationery & Packaging"),
]

PHOTOS_MARKER = re.compile(r"<!-- PHOTOS:([a-z0-9-]+):START -->.*?<!-- PHOTOS:\1:END -->", re.S)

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


def find_service_pages():
    """Map each service to the page that shows its photos, from the PHOTOS markers.

    A page can cover several services (stickers-labels.html shows both stickers and
    labels). If two pages show the same service, the one named after it wins.
    """
    pages = {}
    for file in sorted(glob.glob(path("*.html"))):
        name = os.path.basename(file)
        for slug in re.findall(r"<!-- PHOTOS:([a-z0-9-]+):START -->", read(name)):
            if slug not in pages or name == f"{slug}.html":
                pages[slug] = name
    return pages


def photo_grid(name, photos, indent):
    pad = " " * indent
    out = [f'{pad}<div class="gal-grid">']
    for i, src in enumerate(photos, 1):
        alt = html.escape(f"{name} printing sample {i} by HI-TEC Printing Solutions, Vijayawada")
        out.append(f'{pad}  <a class="gal-item" href="{src}"><img src="{src}" alt="{alt}"'
                   f'{size_attrs(src)} loading="lazy" decoding="async"></a>')
    out.append(f'{pad}</div>')
    return out


def build_gallery_html(groups, page_for):
    out = []
    for cat_id, cat_label, services in groups:
        out.append(f'      <section class="gal-cat" id="{cat_id}" aria-labelledby="{cat_id}-title">')
        out.append(f'        <h2 class="gal-cat-title" id="{cat_id}-title">{html.escape(cat_label)}</h2>')
        for icon, name, slug, photos in services:
            n = len(photos)
            page = page_for.get(slug)
            more = (f' <a class="gal-more" href="{page}">Options &amp; ordering'
                    f'<i class="fas fa-arrow-right" aria-hidden="true"></i></a>') if page else ""
            out.append(f'        <div class="gal-svc" id="{slug}">')
            out.append(f'          <h3 class="gal-svc-title"><span aria-hidden="true">{icon}</span> '
                       f'{html.escape(name)} <span class="gal-count">{n} photo{"s" if n != 1 else ""}</span>'
                       f'{more}</h3>')
            out += photo_grid(name, photos, 10)
            out.append('        </div>')
        out.append('      </section>')
    return "\n".join(out)


def fill_service_pages(names_by_slug):
    """Fill the PHOTOS markers on every page. Returns [(page, canonical_url, images)]."""
    pages = []
    for file in sorted(glob.glob(path("*.html"))):
        name = os.path.basename(file)
        text = read(name)
        if "<!-- PHOTOS:" not in text:
            continue
        images = []

        def fill(m):
            slug = m.group(1)
            photos = find_photos(slug)
            images.extend(photos)
            if not photos:  # no photos yet: leave the markers empty
                return f"<!-- PHOTOS:{slug}:START -->\n      <!-- PHOTOS:{slug}:END -->"
            label = names_by_slug.get(slug, slug.replace("-", " ").title())
            body = "\n".join(photo_grid(label, photos, 6))
            return f"<!-- PHOTOS:{slug}:START -->\n{body}\n      <!-- PHOTOS:{slug}:END -->"

        text = PHOTOS_MARKER.sub(fill, text)
        write(name, text)
        canonical = re.search(r'<link rel="canonical" href="([^"]+)"', text)
        pages.append((name, canonical.group(1) if canonical else f"{SITE}/{name}", images))
    return pages


# Where the rating and review count appear in the pages: (pattern, replacement).
RATING_PATTERNS = [
    (r'("ratingValue": ")[\d.]+(")', rf"\g<1>{GOOGLE_RATING}\g<2>"),
    (r'("reviewCount": ")\d+(")', rf"\g<1>{GOOGLE_REVIEWS}\g<2>"),
    (r"(<strong>)[\d.]+( ★</strong> from )\d+( Google reviews)",
     rf"\g<1>{GOOGLE_RATING}\g<2>{GOOGLE_REVIEWS}\g<3>"),
    (r"[\d.]+( on Google \()\d+( reviews\))", rf"{GOOGLE_RATING}\g<1>{GOOGLE_REVIEWS}\g<2>"),
    (r"(Read all )\d+(\s+reviews)", rf"\g<1>{GOOGLE_REVIEWS}\g<2>"),
]


def update_google_rating():
    """Write GOOGLE_RATING and GOOGLE_REVIEWS into every page. Returns the pages changed."""
    changed = []
    for file in sorted(glob.glob(path("*.html"))):
        name = os.path.basename(file)
        text = new = read(name)
        for pattern, repl in RATING_PATTERNS:
            new = re.sub(pattern, repl, new)
        if new != text:
            write(name, new)
            changed.append(name)
    return changed


HERO_DIR = "images/hero"
HERO_WIDTH, HERO_MAX_HEIGHT = 600, 800


def update_hero_stack():
    """Make small copies of the stack photos and list them on the homepage cards.

    Returns (number of photos per card, copies made, copies removed).
    """
    if Image is None:
        print("Homepage card stack not updated: install Pillow first (pip install pillow).")
        return None
    os.makedirs(path(HERO_DIR), exist_ok=True)
    page = read("index.html")
    wanted, made, counts = set(), 0, []
    for href, folders in HERO_CARDS:
        entries = []
        for folder in folders:
            for src in find_photos(folder):
                n = os.path.basename(src)[:-5]
                if f"{folder}/{n}" in HERO_SKIP:
                    continue
                name = f"{folder}-{n}.webp"
                out = path(HERO_DIR, name)
                if not os.path.exists(out) or os.path.getmtime(out) < os.path.getmtime(path(src)):
                    with Image.open(path(src)) as im:
                        if im.height < im.width * 1.2:  # square or landscape
                            continue
                        h = round(im.height * HERO_WIDTH / im.width)
                        small = im.convert("RGB").resize((HERO_WIDTH, h), Image.LANCZOS)
                    if h > HERO_MAX_HEIGHT:  # trim very tall photos to 3:4, keeping the middle
                        top = (h - HERO_MAX_HEIGHT) // 2
                        small = small.crop((0, top, HERO_WIDTH, top + HERO_MAX_HEIGHT))
                    small.save(out, quality=78, method=6)
                    made += 1
                with Image.open(out) as im:
                    entries.append(f"{name}:{im.height}")
                wanted.add(name)
        card = re.compile(r'(<a class="hs-card" href="' + re.escape(href) + r'" data-photos=")[^"]*(")')
        if not card.search(page):
            print(f"Homepage card stack: no card links to {href}, skipped.")
            continue
        page = card.sub(lambda m: m.group(1) + " ".join(entries) + m.group(2), page)
        counts.append((href, len(entries)))
    write("index.html", page)
    removed = 0
    for file in glob.glob(path(HERO_DIR, "*.webp")):
        if os.path.basename(file) not in wanted:
            os.remove(file)
            removed += 1
    return counts, made, removed


def build_sitemap(entries):
    today = datetime.date.today().isoformat()
    out = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
        '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ]
    for loc, images in entries:
        out += ["  <url>", f"    <loc>{loc}</loc>", f"    <lastmod>{today}</lastmod>"]
        for src in images:
            out.append(f"    <image:image><image:loc>{SITE}/{quote(src)}</image:loc></image:image>")
        out.append("  </url>")
    out += ["</urlset>", ""]
    return "\n".join(out)


def main():
    services = read_services()
    names_by_slug = {slug: name for _, _, name, slug in services}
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
    page = before + start + "\n" + build_gallery_html(groups, find_service_pages()) + "\n      " + end + after
    total = len(gallery_images)
    page = re.sub(r'<span id="galTotal">\d*</span>', f'<span id="galTotal">{total}</span>', page)
    write("gallery.html", page)

    service_pages = fill_service_pages(names_by_slug)

    # Homepage images: the portfolio carousel photos written directly in index.html
    home_images = re.findall(r'<div class="portfolio-card"><img src="([^"]+)"', read("index.html"))
    entries = [(f"{SITE}/", home_images), (f"{SITE}/gallery.html", gallery_images)]
    entries += [(loc, images) for _, loc, images in service_pages]
    write("sitemap.xml", build_sitemap(entries))

    n_services = sum(len(g[2]) for g in groups)
    print(f"Gallery: {total} photos across {n_services} services.")
    for name, _, images in service_pages:
        print(f"Service page {name}: {len(images)} photos.")
    if skipped:
        print("No photos yet (not shown in gallery): " + ", ".join(skipped))
    hero = update_hero_stack()
    if hero:
        counts, made, removed = hero
        print("Homepage card stack: " + ", ".join(f"{h[:-5]} {n}" for h, n in counts)
              + f" photos ({made} new, {removed} removed).")
    rated = update_google_rating()
    print(f"Google rating {GOOGLE_RATING} from {GOOGLE_REVIEWS} reviews: "
          + (f"updated {', '.join(rated)}." if rated else "already up to date on every page."))
    print("Updated gallery.html, service pages and sitemap.xml.")


if __name__ == "__main__":
    main()
