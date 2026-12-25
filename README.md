# Outside

Plan which raves you're going to, and see where your friends are outside.

- Sign in with Google
- Tap an event to go from undecided to want to go to got ticket
- Tap ⓘ on an event for its ticket link, Instagram, and the communities that run it
- Share your calendar with a link. Friends who open it and sign in can see your picks, and their initials show up on the events they're going to.
- Admins add and edit events (and their links) at `/admin`
- Built to run all year: add events for any month, and the calendar moves month by month

Built with Next.js, Auth.js (Google), and MongoDB, and hosted on Vercel's free plan.

---

## One-time setup

You need four things: a MongoDB user, Google sign-in keys, a GitHub repo, and a Vercel project.

### 1. MongoDB (Atlas)

1. **Database Access → Add New Database User.**
   - Username: `outside`. Click **Autogenerate Secure Password** and save the password somewhere.
   - Under **Database User Privileges**, choose **Specific Privileges**, then `readWrite` on database `outside`. This keeps the app away from your other data.
2. **Network Access → Add IP Address → Allow access from anywhere** (`0.0.0.0/0`).
   Vercel's free plan has no fixed IP addresses, so this is required. The strong password is what protects the database.
3. **Clusters → Connect → Drivers**: copy the connection string and put the password in it. That is your `MONGODB_URI`.

You don't need to create anything else. The first time the app runs, it creates the `outside` database and its indexes, and loads the 62 starting events.

### 2. Google sign-in

1. Go to <https://console.cloud.google.com> and create a project, e.g. "Outside".
2. Open **Google Auth Platform**:
   - **Branding**: app name "Outside" and your support email. Under **App domain**, set the home page to `https://outside-eko.vercel.app`, the privacy policy link to `https://outside-eko.vercel.app/privacy`, and the terms of service link to `https://outside-eko.vercel.app/terms`. Under **Authorized domains**, add `outside-eko.vercel.app`.
   - **Audience**: External. Click **Publish app**. While it's in testing mode, only test users you list by hand can sign in. Name, email and photo are basic permissions, so Google doesn't need to review the app.
   - **Clients → Create client → Web application**:
     - Authorized JavaScript origins:
       `http://localhost:3000` and `https://outside-eko.vercel.app`
     - Authorized redirect URIs:
       `http://localhost:3000/api/auth/callback/google` and
       `https://outside-eko.vercel.app/api/auth/callback/google`
3. Copy the **Client ID** (`AUTH_GOOGLE_ID`) and **Client secret** (`AUTH_GOOGLE_SECRET`).

The live address is `outside-eko.vercel.app`. If you ever change it in Vercel, update these Google settings to match.

### 3. Run it on your computer (optional)

```bash
cp .env.example .env.local     # then fill in the values
npm install
npm run dev                    # http://localhost:3000
```

Generate `AUTH_SECRET` with `openssl rand -base64 32`. `CONTACT_EMAIL` is optional: if you set it, the privacy page lists it for questions. Set `ADMIN_EMAILS` to the Google email you'll sign in with, so you get the **Admin** button.

### 4. Deploy to Vercel

1. Push this folder to a new **private** GitHub repo.
2. In <https://vercel.com>, click **Add New → Project** and import the repo.
3. Under **Environment Variables**, add `MONGODB_URI`, `MONGODB_DB`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ADMIN_EMAILS` and, optionally, `CONTACT_EMAIL` (same values as `.env.local`), then click **Deploy**.
4. The live address is `https://outside-eko.vercel.app`. You can change it under **Settings → Domains**.
5. Add that address to the Google client's origins and redirect URIs (step 2).

Every push to the main branch redeploys automatically.

---

## Day to day

- **Adding events and links:** sign in with an `ADMIN_EMAILS` account, then tap **Admin**. Admin has its own tabs: Events, Artists, Communities, Suggestions, People (owners only) and Activity. **Events** lists everything coming up (or past), with search and a **Missing info** filter for events without a flyer, ticket link, lineup and so on. Tap **New event** to add one, for any date, months ahead if you like, or tap an event to edit it on its own page: ticket and Instagram links, the communities that run it (search to add them), lineup and flyer. Click **Save changes** and the ⓘ button shows them for everyone straight away. If a link has no `https://`, the app adds it, and tracking bits like `utm_…` and `fbclid` are removed.
- **Times and venues:** each event can have a start time, end time and venue. They show in the ⓘ details (the venue opens in Google Maps), and events on the same day are listed by start time, with after-midnight sets last.
- **Repeating events:** when adding an event, pick "Repeats every week" or "every 2 weeks" and a last date. Each repeat is a normal event you can edit on its own. "Delete this and later repeats" removes a repeat and every one after it.
- **Owners and admins:** owners are the emails in `ADMIN_EMAILS` and can do everything. On **Admin → People**, an owner can add admins by email (they can be added before they first sign in). Admins can edit events and communities and handle suggestions, but can't manage people.
- **Suggestions:** any signed-in member can send an event from **Suggest an event** (linked at the bottom of the calendar). Admins see them on **Admin → Suggestions**, can fix the details, and add them in one click or dismiss them. The Admin button shows a dot when some are waiting. Members see what happened to theirs on the Suggest page.
- **Members:** **People** lists everyone who has signed in, with when they joined, when they were last active, and whose calendars they can see. **Remove** deletes an account and its sharing; **Remove and block** also stops that Google account from signing in again, until it's unblocked.
- **Tagging events from a community:** on **Communities**, tap **Pick events** on a community to tick every event it runs in one list, then save.
- **Communities:** the crews, brands and collectives behind events. Manage them under **Admin → Communities**, where each one opens its own page to edit it and pick its events. Each has a name and an Instagram link, and can be part of one bigger community, like a crew under the collective that runs it. An event can be run by several communities. Deleting a community keeps its events.
- **Flyers:** every event's admin page has **Add flyer**. The image is shrunk to phone size in the browser (max 1080×1600, under 1 MB), stored in MongoDB's `images` collection, and served from `/img/<id>.jpg` with year-long caching. It shows at the top of the ⓘ details, on the event's page, and as the link preview.
- **Artists and lineups:** each event's admin page has a **Lineup** box: paste artist names separated by commas or new lines, in running order. Write back-to-back sets as **A b2b B** (or **A b3b B b3b C**): each one is a set of those artists, so they each get credit in counts, recaps and their own pages, and the same people in any order are the same set. A preview under the box shows who each name matched and which artists or sets are new. New names are added as artists automatically: as comedians on comedy shows, as DJs everywhere else. Every artist is a **DJ**, **Live act** (singers, rappers, bands), **Comedian** or **Host / MC**. **Admin → Artists** shows them as a grid of photos, with filters for each kind, for b2b and b3b sets, and for missing photos or Instagram links, and you can change what someone does right on their card. Tap an artist to fix their name, add their Instagram or a photo (cropped square in the browser and stored like flyers), see their lineups, or delete them. A set is named after who's in it until you give it a nickname on its page; lineups then show the nickname with who's in it, like **Party Protocol (Proton b2b Partyboy)**. A set without a photo shows its members' photos side by side. Lineups show in the ⓘ details and on event pages, split under a heading per kind when they mix (DJs and live acts at a festival, say), and search finds artists.
- **Did you go?:** after an event someone picked, a prompt above the calendar (for two weeks) and the ⓘ details ask whether they went. Ticketed events count as went unless they say otherwise.
- **Recap:** `/recap` (footer link, plus a banner early each month) shows a month or a whole year: nights out, first night out, top communities, most-seen artist and sets caught, busiest week or month, and the friends you went with most. **Share as image** makes a story-sized picture. Recaps are private.
- **Activity:** **Admin → Activity** lists every admin change with who made it, kept for six months. Changes to people (admins, members, blocks) are only shown to owners.
- **Following communities:** anyone signed in can **Follow** a community from an event's ⓘ. The community menu then has **Following**, and upcoming events those communities add afterwards get a **New** label for two weeks (with a note above the calendar). Followed communities are listed, with Unfollow, on the Friends page.
- **This weekend and search:** the filter bar has a 🔍 button that searches event names, venues and communities (accents ignored, so "eko" finds "Èkó"), and a **This weekend** chip (the coming Friday to Sunday, or the current one at the weekend).
- **Sharing one event:** the ⓘ details have **Share** (the phone's share sheet, or copy the link). Each event has its own page at `/e/<id>` with a WhatsApp/iMessage preview (flyer, name, date, time, venue, who runs it), who of your friends is going, and **Open in my calendar**, which opens the calendar on that event.
- **Cancelled or postponed:** set an event's **Status** on its admin page instead of deleting it, so everyone's picks stay. It shows struck through or labelled on the calendar, with a note in the ⓘ details, and stops counting in the stats. When a postponed event gets a new date, change the date and set it back to **On**.
- **Deleting an event** also removes everyone's picks for it.
- **Past events:** the edit page shows upcoming events. Tap **Show past events too** to fix an old one.
- **How far back the calendar goes:** from the 1st of last month onward. Older events and picks stay in the database, but the page doesn't load them, so it stays fast as the years go by. Change `PAST_MONTHS` in `lib/dates.ts` to show more.
- **Stats** (want to go, tickets, still to buy, days out) only count events from today on.
- **Calendar sync:** on **Friends → Add to your calendar**, anyone can turn on a private feed of their picks and add it to Apple or Google Calendar (or any app that takes an `.ics` link). Times are Lagos time; events with no time show as all-day. Got-a-ticket events show as busy, want-to-go ones as free. Cancelled and postponed events say so. The feed is at `/cal/<secret>.ics`, and the link can be reset or turned off.
- **Sharing:** **Friends → Create my share link**, then copy it or send it on WhatsApp.
  - **Reset link** stops the old link working for anyone who hasn't opened it yet.
  - **Remove** stops one person from seeing your calendar.
- **Signing out** is at the bottom of the calendar and on the **Friends** page.
- **Privacy and terms:** at `/privacy` and `/terms`, linked from the bottom of the calendar and under every sign-in button. If you change what the app stores or how it works, update `app/privacy/page.tsx` or `app/terms/page.tsx` and the date at the top.
- **Deleting an account:** anyone can do it themselves under **Friends → Delete my account**. It removes their account, picks, share link and all sharing.
- **Signing in is optional for browsing:** anyone can see the calendar. The app asks people to sign in when they tap an event to save it, or tap **Share**.
- **On a phone**, use the browser's **Add to Home Screen** to get an Outside icon that opens like an app.
- **Link previews:** shared links show `app/opengraph-image.jpg` in WhatsApp and other chats. Replace that file (1200×630) to change it.

## How it fits together

| Path | What it is |
|---|---|
| `app/page.tsx`, `components/landing/` | The landing page signed-out visitors see |
| `app/discover/`, `app/Planner.tsx` | Discover: the calendar and list views |
| `app/friends/` | Share link, who can see you, whose calendars you can see |
| `app/s/[token]/` | The page a share link opens |
| `app/privacy/`, `app/terms/` | Privacy policy and terms of service |
| `app/admin/` | Add and edit events, communities, suggestions and people |
| `app/suggest/` | Where members suggest events |
| `app/e/[id]/` | A single event's shareable page |
| `app/img/[id]/`, `app/cal/[token]/` | Flyer images and calendar feeds |
| `app/actions.ts` | Every write (picks, sharing, events). Each one checks who is signed in. |
| `auth.ts` | Google sign-in (Auth.js) |
| `lib/mongo.ts` | Database connection, indexes and the first-run event load |
| `lib/seed-events.ts` | The starting event list |
| `lib/seed-communities.ts` | The starting communities and the events they run, loaded once |
| `app/admin/communities/` | Add and edit communities |
| `app/opengraph-image.jpg`, `app/apple-icon.png`, `app/manifest.ts`, `public/icon-*.png` | Link preview image, home-screen icons and app manifest |

MongoDB collections in `outside`:

| Collection | What it holds |
|---|---|
| `users` | Google ID, name, photo, share-link code |
| `events` | Date, name, type, ticket link, Instagram link, communities |
| `communities` | Name, Instagram link, parent community |
| `admins` | Emails of admins added in the app (owners come from `ADMIN_EMAILS`) |
| `suggestions` | Events members suggested, and what happened to them |
| `blocks` | Google accounts that can't sign in |
| `images` | Event flyers |
| `djs` | Artists (name, Instagram) used in event lineups |
| `activity` | Admin change log, deleted after six months |
| `picks` | Who picked which event, and whether it's "want" or "ticket" |
| `shares` | Who can see whose calendar: `ownerId` lets `viewerId` see it |
| `meta` | Markers that stop the starting data being loaded twice |

You can only load your own picks plus the picks of people whose share link you've accepted. The server checks this on every request.
