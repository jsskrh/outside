# Product overview

**Outside** is a social events app: discover events (raves, parties, festivals, comedy, movies), plan outings with friends, and see who is going where. Dark theme, lime `#c6f432` accent, Syne + Inter.

## Direction
- Social networking: follow people, share plans, see friends' calendars.
- Personal outings: users log non-event plans (for example a lunch date) with visibility Everyone / Followers / Friends (mutual) / Pick friends / Only me (default Only me). They show on Plans, Profile, Discover and count in Wrapped.
- Monthly **Wrapped** share cards, event share card, profile share card.
- Activity and notifications live behind the top-right icon on mobile and in the left sidebar on desktop, not in the home scroll.
- **Outside calendar**: a person's events and times, easy for permitted people to see so friends can coordinate. Visibility is per item and per profile: Everyone / Followers / Friends (mutual) / Only me. Hidden items are not counted.
- Push notifications as event reminders; Google Calendar sync; "What's new" square slot for announcements.

## Privacy
Private by default.
- Every account starts private: only followers the person approves see their page and calendar. Following sends a request. It can be turned off in Privacy.
- While an account is private, **Everyone** reaches approved followers only, and it is not offered for the calendar.
- Outings and checklists start as **Only me**; the owner opens each one up.
- Events you are going to start as **Friends** (mutual, approved), so friends can still coordinate.
- Events submitted to Discover are public once approved.

## Launch plan
- Launch: core discovery, plans, friends, profiles, calendar, search, onboarding, share cards, Wrapped.
- **Post-launch:** Stories and community pages (join, alerts, search tab). Launch keeps v1's community follow and organiser tags. Communities are curated by Outside; users can follow and join but cannot create them.

## Auth and identity
Sign up with Google or email (no Apple). Adding a phone is optional; once verified, the number can also be used to sign in. Contacts are synced once, optionally, with an opt-out checkbox ("Let people find me through contacts", on by default). Phone verification gates contact matching. Username is chosen in onboarding and editable in Edit profile.

## Infra decisions
Hosting on Vercel. Object storage on Cloudflare R2. See [architecture plan](../architecture/plan.md).

## Copy rules
- Never mention "Lagos" (or a city) in app copy: headlines, helper text, onboarding, settings, splash. Sample event and venue names, and the +234 default, may stay.
- Do not frame Outside as night-only. Avoid "tonight", "night out", "nights" unless about a specific night event. Use "today", "plans", "outings". Time-of-day chips (Morning to Late) are fine.
- No explainer or reassurance subtext. One essential line.
- No oversized distracting text, no plain-block alerts; tight one-line copy; carousels where fitting; nest sections into proper pages.
- Event categories use a per-kind icon (keeping the category colour), not a colour dot.
