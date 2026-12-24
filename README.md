# The Andover Hotel: website and staff dashboard (working skeleton)

A runnable prototype of the complete system for The Andover Hotel, Enugu: public website, guest ordering, and a role-based staff dashboard. It is built to be shown, clicked through and funded. No build step, no installs.

## Run it

```bash
python3 -m http.server 8000     # or: npx serve
# open http://localhost:8000
```

Or publish on GitHub Pages: Settings > Pages > Deploy from branch > `main` / root. Every link is relative, so it works from a project sub-path.

## Going live with GitHub and Supabase

The site runs as a demo by default. To publish it and connect the real database, follow **docs/SETUP-GITHUB-SUPABASE.md** (step by step).

- `supabase/migrations/001_schema.sql`: tables, access rules (who can see and change what), live updates.
- `supabase/seed.sql`: starter rooms, menu, packages and spa price list (placeholders).
- `supabase/staff.sql`: how to create the manager and staff accounts.
- `assets/js/cloud-config.js`: the switch (`enabled`) and the two public connection values.
- `assets/js/cloud.js`: keeps the site's data in step with Supabase and handles sign-in.
- `.github/workflows/pages.yml`: publishes the site on every push.

Demo accounts below apply only while `enabled` is `false`. In live mode staff sign in with their email address and password, and the demo accounts stop working.

## Staff dashboard

Open `/admin/index.html` (link in the site footer). Demo accounts:

| Username | Password | Sees |
|---|---|---|
| manager | manager123 | Everything, packages, analytics, settings |
| reception | reception123 | Reservations, gym membership, feedback |
| restaurant | restaurant123 | Orders, menu, table and room codes |
| spa | spa123 | Spa and salon services, prices, page text, WhatsApp number, tap report |

## What works today

- Public pages: Home, Rooms (View details, Reserve this room, Share), Offers, Restaurant, Spa and Salon (WhatsApp only), Gym, Events, Amenities, Contact.
- Reservation request pop-up for rooms, packages and events. No online payment. Package validity and dates are checked.
- Packages (manager only): build from a service catalogue, automatic rack rate, discount by amount, percentage or final price, offer period, draft/live. Guests see the rack rate struck through in red, the package price and the saving.
- Restaurant: one menu for restaurant, pool bar and main bar. QR codes carry the table or room number. Cart, order, live tracking (New, Accepted, Preparing, Ready, Served), order again.
- Dashboard alerts: sound, pop-up, tab-title flash, optional browser notification, reminder when a request is unattended (default 30 min), manager escalation (60 min), 5-minute order reminder.
- Orders board with printable kitchen ticket. Menu editor with sold-out toggle. Printable table and room code sheet.
- Gym: open/closed toggle, automatic full at the limit, member registration with photo, printable membership card with QR, entry check by scanning (logs the visit, shows photo, flags expired), 7-day expiry reminder with message template.
- Light and dark theme (deep green), text size, EN/FR switcher, glass effects, smooth motion.
- Guest accounts (optional): sign up and sign in, a My account page with the guest's requests and orders, forms pre-filled when signed in, and a "registered guest" tag in the dashboard. Guests can still reserve without an account.
- Guest feedback form, activity log, overview analytics.

## What is simulated (and what production needs)

| Prototype | Production |
|---|---|
| Data stored in the browser (`localStorage`) through `assets/js/store.js` | Real database and API. Replace `store.js`; pages keep the same calls |
| Demo staff sign-in with fixed passwords; guest accounts stored in the browser (salted SHA-256) | Server-side authentication (bcrypt/argon2), email verification, password reset, per-staff accounts |
| Alerts only work while the dashboard is open | Service worker, web push to phones, email copy, server-side reminders |
| Guest and staff must share one browser to see each other | Shared server data |
| Sample menu, prices, rooms | Hotel's real content (see `docs/OPEN-ITEMS.md`) |

**Do not enter real guest or member data in this prototype.**

## Structure

```
index.html rooms.html packages.html restaurant.html spa.html gym.html events.html amenities.html contact.html account.html
admin/index.html
assets/css/  styles.css admin.css
assets/js/   auth.js (guest accounts)  config.js (contact details)  store.js (data layer)  seed.js (sample data)
             site.js reservation.js pages.js menu.js admin.js qr.js
docs/        DEMO-SCRIPT.md  ROADMAP.md  OPEN-ITEMS.md
```

`qr.js` bundles an MIT-licensed QR encoder (Kazuhiko Arase). Fonts load from Google Fonts.

## Brand
The supplied logo artwork lives in `assets/brand/` (full logo in white and green, emblem, round badge, favicons, app icons, social image). It is used on every page except Spa & Salon, which keeps the text-only header and footer. Brand colours: deep green `#0E2A19`, light green accent (`#8FE3B0` in dark mode, `#2B7A4F` in light mode, matching the staff dashboard). Replace the `og:image` URL with the full domain once it is known.

## Restaurant dashboard
Staff dashboard > "Menu and restaurant page" (manager and restaurant roles) controls everything guests see on the Restaurant page: items (name, price, description, section, Food/Drinks, availability, preparation time and a photo that can be changed or removed), section names and order, the page heading, text and banner photo, whether item photos show, and a switch to pause ordering. Photos are resized in the browser and kept in demo storage; production stores them on the backend.

## Staff app and guest chat

The staff dashboard (`/admin`) is organised like a mobile app, with four tabs: **Home** (new orders and requests as an activity feed), **Analytics** (performance for today, 7 days and 30 days), **Inbox** (conversations with guests) and **Manage** (menu catalogue, photos and descriptions, sections, page content, ordering, QR codes, gym, packages, reservations, feedback, settings and activity log). On a phone the tabs sit at the bottom; on a desktop they form a left rail.

Guests on the restaurant page have a chat button. Every order opens a conversation tied to that order; status changes (accepted, preparing, ready, served) are posted to the guest automatically, and staff reply from the Inbox. Staff are alerted by sound and pop-up, with the existing reminder and escalation timings.

In this demo the conversations are stored in the browser (localStorage). In production they require the shared back end described above. Use Manage > Account to simulate a guest message.

## Restaurant: availability, welcome and languages

- **Available now.** Each menu item can have serving hours (Manage > Menu catalogue > Edit item > Serving from / until; hours may run past midnight). Outside those hours the guest sees "Back at ..." and cannot order the item. Guests can tick "Show only what is available now". The page re-checks every minute. Sold out always overrides hours. The demo seeds Suya Platter (16:00 to 03:00) and Nkwobi (12:00 to 23:00).
- **Personal welcome.** A signed-in guest sees "Welcome, name" (or "Welcome back" after an order) and up to three favourites with a one-tap add. Visitors who are not signed in see a gentle sign-in prompt.
- **Languages.** English, French, Igbo and Yoruba (selector in the header). Navigation, the whole ordering flow, the order tracker and the chat labels are translated. Dish names and descriptions, and the page text the staff edit, stay as entered. The Igbo and Yoruba wording should be reviewed by a native speaker before launch. All strings are in `assets/js/site.js` (`R` dictionary).

## Home page: nearby places and airports

The "Explore Enugu" section (What's nearby and Airports tabs) reads from `assets/js/config.js`: `nearby`, `airports` and `airportKm`. The distances are provisional road estimates. To change one, edit its `km` value; the home page, the airport figure in the hero, the stats strip and the shuttle text follow `airportKm` (the hero and shuttle sentences are generated text, so update "Ten kilometres" in the generator if the figure changes). The hotel's map pin in `config.js` (`geo`) now uses the exact point from the hotel's Google Maps listing.

## Spa and salon

`spa.html` lists the full price list in categories (massage, pedicure and manicure, facials, waxing, teeth whitening, lashes, microblading, hair, nails and packages), with sticky category chips and a "Book" link beside every service that opens WhatsApp with that service pre-filled (+234 816 262 5360). There is no booking form and no online payment. The logo is not shown on this page.

The first time the site loads, the price list in `assets/js/spa-data.js` is copied into the data store; from then on the staff edit it in the dashboard (Manage > Spa and salon) and `spa-data.js` is only the starting list.

### Spa and salon dashboard
Signed in as `spa` (or as the manager), Manage > Spa and salon has four tabs:
- **Services and prices:** add, rename, reorder, hide or delete categories; add, edit, reorder, hide or delete services; each service can have several price options (for example Couple, Kings, Queens) and an optional sub-heading.
- **Page and contact:** page title and introduction, a temporary notice shown as a banner (for example, closed on Sunday), the WhatsApp number every Book button uses, and the Instagram name.
- **Photos:** upload up to 12 photos for the collage at the top of the Spa and salon page. They show as squares of different sizes (the first photo is the largest) and can be reordered or removed. With no photos yet, the page shows empty placeholder tiles.
- **WhatsApp taps:** every tap on a Book button is counted, so the team can see the most requested services and categories for today, 7 days or 30 days. A tap means a guest opened WhatsApp; it is not a confirmed appointment.

The spa role sees only Home, Analytics and Manage (no orders, requests, gym or inbox).

## Mobile menu

On small screens the header shows the brand on the left and a hamburger button on the far right. The three lines turn into a cross when the menu is open; it closes with the cross, the Escape key or by choosing a page. The language, text-size and theme buttons stay in the header bar in the website code; in the design boards the dark mode button moves into the open menu on phones.

## Guest reviews

The home page has a "Guest reviews" carousel (swipe, arrows, dots, auto-advance, filter by All / Google / Tripadvisor). Every review carries a source label with the Google or Tripadvisor mark, a star rating, the guest name, the month, and an optional "Read on Google" link. The heading shows the average rating. The section hides itself when there are no visible reviews.

Managers add, edit, hide, reorder and delete reviews in the dashboard under Manage, Guest reviews. The three starter entries are placeholders marked "sample": replace them with real guest reviews. Reviews are entered by hand for now; in production they can be pulled from the Google Business Profile and Tripadvisor APIs. Data lives in the `reviews` collection (`Store.reviews()`).

## Gym, Events, Amenities and Contact pages

- **Gym**: live availability status, who it is for (guests, members, always open), a four-step membership guide (enquire, confirm, photo QR card, scan and train), photo placeholders, and a FAQ. Enquiries go to reception on WhatsApp. The membership price is not shown.
- **Events**: the occasions hosted, the event hall and meeting rooms (capacity to be confirmed), catering and stay options, a four-step planning guide, and enquiry buttons (the reservation form with type "event", and WhatsApp).
- **Amenities**: filterable cards (Dining, Wellness, Getting around, Events and business, Comfort and safety) with a status tag on each. Wi-Fi, parking and security are tagged "To be confirmed" until the hotel supplies details.
- **Contact**: address, phones, email, Instagram, getting here (airport and nearby places), map with an "Open in Google Maps" button, directions from the guest's location, and the feedback form.

The design canvas has a matching board for each (Gym, Events, Amenities, Contact), and the navigation on every board now links to them.

## Mobile menu, header search, Gym and Events dashboards

- On phones the language, text size and theme controls move into the open menu; the header keeps a search icon.
- Header menu search: finds menu items and opens `restaurant.html?q=<item>` with the search prefilled.
- The Menu design board now has the language selector, "available now" tags and welcome-back greeting.
- Unaccepted orders already trigger a reminder after `reminderMinutes` (default 5) and a manager escalation later.
- New staff roles (demo): `gym / gym123` (membership, entry check, Gym page text) and `events / events123` (enquiries, Events page text). Both also see their own analytics.
- Design boards AdminGym and AdminEvents mirror these dashboards with sample data.

## Top information bar and current-page indicator

- A slim bar above the header shows the address, reservation phone and email on every public page (phone only on small screens).
- The menu includes Home, and the current page is marked with a green underline (a green bar at the left of the entry in the mobile menu).

## Dish photos on the menu

- Every menu item shows a photo tile. Items without a photo show a neutral "Photo" placeholder, and tapping a real photo opens it larger.
- Photos are uploaded per item in the staff dashboard (Menu and restaurant page, Items and photos): click "Add photo" or "Change photo" directly under each item thumbnail, or use Edit. The "Show item photos on the menu" switch controls the tiles (on by default).

## Chat with us and back to top

- Every public page has a "Chat with us" button (bottom left) and a back-to-top button (bottom right, appears after scrolling). The chat opens as a centred glass window over a blurred page: the guest taps a topic tile (question, room or stay, food and drinks, spa and gym, events, complaint), adds a name and room number or phone, and writes the message. Call and WhatsApp shortcuts sit at the top. The restaurant page keeps its order-aware chat.
- Messages arrive in the staff Inbox. The manager sees every conversation, reception sees everything except restaurant chats, and the restaurant team sees restaurant chats. Complaints are marked with a red pill. Reception now has the Inbox tab.
- Demo only: chat is stored in the browser, so a guest and staff must use the same browser. A real server (planned) removes this limit.

## Editable website content (staff dashboard)

Everything that was a placeholder can now be changed by staff, with no code edits:

- **Rooms and rates** (manager, reception): categories, room counts, rates, beds, descriptions, features and photos. The Rooms page and the reservation form update straight away.
- **Amenities** (manager, reception): name, category, tag, description and optional page link, with reordering.
- **Hotel information** (manager, reception): check-in and check-out, Wi-Fi, parking, security, cancellation and other lines on the Contact page, plus the nearby places and airports on the home page.
- **Event halls** (Events dashboard): names, capacity, equipment, description and photos.
- **Gym equipment** (Gym dashboard): the equipment list on the Gym page.
- Existing editors are unchanged: menu, photos and tables (restaurant), price list (spa), packages and reviews (manager).

Content is stored in the browser for this demo (`Store.content` / `Store.saveContent`); defaults live in `assets/js/config.js`. Complaints in the chat inbox are visible to the manager only.

## Sign in and create account
Guest sign in and sign up use a glass card over a dusk scene (account page and pop-up share it): password eye toggle, confirm password on sign up, optional account.

The staff sign in (admin/index.html) uses the same glass card, with a show-password eye and a link back to the website.

## Loading screen
The emblem with a turning ring shows on page changes and first load (assets/js/site.js, styles at the end of styles.css). For slow actions call Loader.show() and Loader.hide(). It respects reduced motion and hides itself after 10 seconds at most.

## Online payment
Room reservations (deposit or full) and gym membership can be paid online through a demo gateway (assets/js/pay.js). Manager settings are under Manage, Payments. The restaurant is pay at the table or at the door. Room rates must be filled in (Website content, Rooms and rates) before the payment choices appear. Read SECURITY.md before connecting a real gateway.

## Launch readiness notes

- **404 page:** `404.html` (hand-written, not generated). It assumes the site is served from the domain root.
- **Search and sharing:** every page has a description, canonical link, Open Graph and Twitter tags; the home page has Hotel structured data. `sitemap.xml` and `robots.txt` are included. The domain `https://www.andoverhotel-ng.com` is a placeholder: change `SITE` in the page generator and the same address in `sitemap.xml`, `robots.txt` and `404.html` once the real domain is confirmed.
- **Accessibility:** skip link, landmarks, heading order, form labels, focus outlines, contrast and reduced-motion support were audited on all pages in light and dark mode.
- **Images:** the brand badge was reduced (157 KB to 58 KB); images load lazily and decode asynchronously.
- **Translations:** `docs/TRANSLATION-REVIEW.md` lists every Igbo and Yoruba string for review by a native speaker.

## Motion and interaction

- **Scroll animation:** `assets/js/site.js` tags page blocks automatically and each enters in its own way (rise, slide from left or right, zoom, blur, tilt, heading wipe), staggered inside grids. Content drawn by scripts animates too. A thin glowing progress line shows the scroll position. All of it switches off for visitors who prefer reduced motion.
- **Menu line:** one line for hover and the current page, with a glow (green in light mode, white in dark mode).
- **Cursor glow:** buttons glow under the pointer and follow it (`--mx`, `--my` set in `site.js`).
- **Theme button:** a single round icon button (moon in light mode, sun in dark mode).
- **Home: "More ways to enjoy your stay":** tabbed feature card (Restaurant and Bar, Spa and Salon, Gym, Swimming pool) with photo, text, a button and a "Learn more" link. Photos are placeholders; WhatsApp numbers follow the dashboard settings.
- **Phone header (640 px and below):** profile button on the left, logo in the middle, menu button on the right. Search, language, text size, theme and Reserve live inside the menu panel. Desktop is unchanged.
- **Member notice (phones):** a floating bubble under the profile button says "Become a member in just one click." It shows once per visit to signed-out visitors, opens the sign-up pop-up when tapped and can be dismissed.
- **Profile button (phones):** opens the sign in and sign up card right on the page (pop-up) for signed-out visitors; signed-in guests go to their account page.

## Guest profile
After sign-in the header profile button shows the guest's initials and opens `account.html`, now a full guest profile: header card, summary tiles, and tabs for Overview, Reservations, Orders, Payments (with receipts) and Settings (details, stay preferences, password change, sign out, delete account). Demo data is stored per browser; real accounts need the back end.

### Guest profile: livelier version
Time-of-day greeting with animated banner, counting statistics, icon quick-action tiles, and an "Andover milestones" row (Joined, First request, First order, First payment, Fitness fan, Personal touch) with a progress bar. Milestones are informational badges only; they carry no rewards or discounts. Motion respects reduced-motion settings.

## Glass redesign
A "liquid glass" layer at the end of `assets/css/styles.css` (header, cards, buttons, inputs, pop-ups, footer, icon buttons) with glossy logo emblems (`assets/brand/emblem-glossy.png`) floating behind the page (`body::before/::after`). Edit the `--g-*` variables at the top of that block to tune transparency, edge light and blur for light and dark modes. Reduced-motion settings stop the floating spheres.

## Seasonal logo
`assets/js/season.js` swaps the header logo icon for a seasonal design (`assets/brand/season/`): Christmas (1-26 Dec), New Year (27 Dec-3 Jan), Valentine's Day (7-15 Feb), Easter (Good Friday to Easter Monday, calculated), Eid (from the Islamic calendar, so the browser date may differ by a day from the local moon sighting), Democracy Day (10-13 Jun) and Independence Day (28 Sep-3 Oct). The manager can set Automatic, one fixed design, or Off in Dashboard > Settings. Preview any design with `?season=easter` on a page URL. Add a new season by adding a PNG and one entry in `season.js`.

## Blurred backdrop
`html::before` draws strongly blurred colour glows behind the page and the floating logo shapes are blurred for depth (see the `filter:blur()` values at the end of `styles.css`). Movement stops under reduced-motion settings.
- Home hero now uses the hotel exterior photograph (assets/img/hotel-exterior.jpg).
- Restaurant page and home canvas panel show a five-photo collage (assets/img/dine-*.jpg).
- Restaurant photos now cross-fade as a carousel (CSS only, respects reduced motion).
- Spa page shows the treatment room photograph above the collage.
- Gym page shows the gym floor photograph.
- Events page shows the multi-purpose hall photograph.
- Hall photos now cross-fade as a four-image carousel (Events page and home).
- Spa photos cross-fade as a two-image carousel (treatment room, teeth whitening).
- 'More ways to enjoy your stay' tabs now show photos (restaurant lounge, spa room, gym, pool bar).
- 'More ways to enjoy your stay' cards show the photo full-size with the text over it.
- Phone: the light/dark button is hidden on the page and fades in beside the menu button while the menu is open.
- All pop-ups (sign in, reservation, payment, gym join, search, admin dialogs) fade in and out.
- New Gallery page (gallery.html, assets/js/gallery.js): category filter, photo viewer with fade, added to the menu, footer and sitemap.
