# hitecprinting-site

Website for HI-TEC Printing Solutions, Vijayawada: https://hitecprinting.in

Static site (HTML, CSS, JavaScript) hosted on GitHub Pages. Pushing to `main` publishes it.

## Files

- `index.html`: homepage
- `gallery.html`: printing samples gallery (photo section is generated, see below)
- `404.html`: page-not-found page
- `css/style.css`: styles shared by all pages
- `js/main.js`: homepage scripts; `js/gallery.js`: gallery page scripts
- `images/services/<service-name>/1.webp, 2.webp, ...`: photos for each service
- `sitemap.xml`: generated, see below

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
the gallery page and sitemap only change when you run the script.
