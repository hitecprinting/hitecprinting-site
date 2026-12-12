# hitecprinting-site

Website for HI-TEC Printing Solutions, Vijayawada: https://hitecprinting.in

Static site (HTML, CSS, JavaScript) hosted on GitHub Pages. Pushing to `main` publishes it.

## Files

- `index.html`: homepage
- `gallery.html`: printing samples gallery (photo section is generated, see below)
- `wedding-cards.html`, `visiting-cards.html`, `stickers-labels.html`, `flex-banners.html`,
  `menu-cards.html`, `id-cards.html`, `calendars-diaries.html`, `bill-books-letterheads.html`,
  `pamphlets-brochures.html`, `invitation-cards.html`: service pages
  (photo sections are generated; one page can show several services' photos)
- `404.html`: page-not-found page
- `css/style.css`: styles shared by all pages
- `js/main.js`: homepage scripts; `js/site.js`: gallery and service page scripts
- `images/services/<service-name>/1.webp, 2.webp, ...`: photos for each service
- `images/share/`: link preview pictures shown when a page is shared on WhatsApp or Facebook (generated)
- `images/hero/`: small copies of service photos for the homepage card stack (generated, see below)
- `images/portfolio/`: small copies for the homepage "Our Work" slider (generated, see below)
- `sitemap.xml`: generated, see below
- `_notes/`: guides and notes about the site and Google Business Profile. Folders starting
  with `_` are not published on the website.

## Adding service photos

1. Put the photo in the service's folder with the next number, e.g.
   `images/services/visiting-cards/8.webp`. The folder name is the service name
   in lowercase with dashes ("Flex / Vinyl" becomes `flex-vinyl`).
2. Rebuild the gallery page and sitemap:

   ```
   python tools/build-gallery.py
   ```

3. Preview with VS Code Live Server, then commit and push.

The homepage pop-up galleries pick up new photos automatically (up to 10 per service);
the gallery page, service pages, homepage card stack and sitemap only change when you run the script.

The homepage card stack shows a random photo of each service on every visit. The script makes
a small copy of each photo in `images/hero/`. Which folders each card uses is set in `HERO_CARDS`
at the top of `tools/build-gallery.py`; to keep a photo off the homepage, add it to `HERO_SKIP`
(e.g. `"visiting-cards/5"`). Square and landscape photos are left out automatically.
The script needs Pillow: `pip install pillow`.

The homepage "Our Work" slider shows one photo each from 12 other services (never ones the
card stack uses), with a link to that service's page or its gallery section. Which services,
in which order, is set in `PORTFOLIO_PICKS` at the top of `tools/build-gallery.py`; the script
uses the first photo of each and makes a small copy in `images/portfolio/`.

## Updating the Google rating

The rating and review count (e.g. "4.7 from 111 Google reviews") appear on every page.
To update them, change `GOOGLE_RATING` and `GOOGLE_REVIEWS` at the top of
`tools/build-gallery.py`, then run `python tools/build-gallery.py`.

## Adding a service page

Name the page after the service's photo folder (e.g. `stickers.html` for
`images/services/stickers/`), copying `visiting-cards.html` as a starting point.
Put `<!-- PHOTOS:stickers:START -->` and `<!-- PHOTOS:stickers:END -->` where the photos go,
then run the script: it fills the photos, links the gallery to the page and adds it to the sitemap.
