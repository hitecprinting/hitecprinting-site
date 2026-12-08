# Reminders

Things to do later for the website and Google Business Profile.

## Google Business Profile
- [ ] Add the 6 products that link to the service pages
      (steps and text in [gbp-services.md](gbp-services.md), Part 2; photos in `_notes/gbp-photos/`)
- [ ] Upload a clear storefront photo with the signboard readable
- [ ] Keep posting real photos of finished jobs
- [ ] Ask happy customers to mention what they printed in their review ("wedding cards", "ID cards for our school")

## Website
- [ ] After pushing, request indexing in Search Console for the 4 new pages: calendars-diaries.html,
      bill-books-letterheads.html, pamphlets-brochures.html, invitation-cards.html
- [ ] Test the WhatsApp preview: send https://hitecprinting.in to yourself on WhatsApp (old chats may
      still show the old preview for a while)
- [ ] Add real calendar, diary, bill book and invitation card photos from actual jobs
- [ ] Add real menu card photos: create `images/services/menu-cards/` and add 1.webp, 2.webp, ...
- [ ] Add more real ID card and lanyard photos (`images/services/id-cards/`, `images/services/lanyards/`)
- [ ] Add photos for the services that have none yet: Button Badges, Greeting Cards, Event Wristbands,
      Welcome Boards, Event Backdrops, Wall Branding, Big Cheques & Photo Props, Gift Boxes, Tags, Key Card Holders
- [ ] After adding photos, run `python tools/build-gallery.py`, then commit and push
- [ ] Every few months, update the Google rating and review count on the site (currently 4.7 from 111 reviews):
      change `GOOGLE_RATING` and `GOOGLE_REVIEWS` at the top of `tools/build-gallery.py`, then run the script
