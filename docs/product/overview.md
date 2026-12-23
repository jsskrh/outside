# Product overview

**Outside** is a social events app: discover events (raves, parties, festivals, comedy, movies), plan outings with friends, and see who is going where. Dark theme, lime `#c6f432` accent, Syne + Inter.

## Direction
- Social networking: add friends, share plans, see friends' calendars.
- Personal outings: users log non-event plans (for example a lunch date) with visibility Only me (default) / Close friends / Friends. They show on Plans, Profile and your own Discover day, and count in Wrapped.
- Monthly **Wrapped** share cards, event share card, profile share card.
- Activity and notifications live behind the top-right icon on mobile and in the left sidebar on desktop, not in the home scroll.
- **Outside calendar**: a person's events and times, easy for permitted people to see so friends can coordinate. Visibility is per item: Only me / Close friends / Friends. Hidden items are not counted.
- Push notifications as event reminders; Google Calendar sync; "What's new" square slot for announcements.

## Privacy
Friends only: nothing about a person is public, and everything starts at **Only me**.
- Three audiences: **Only me** (default), **Close friends** (people you pick), **Friends**. There is no public option for people.
- Friends means both people said yes. It replaces followers and following. Organisers and communities are still followed.
- The close friends list is private; nobody is told whether they are on it.
- Plans (events you are going to, outings, checklists) start at Only me. The app pre-selects your last choice for the next one.
- Someone who is not your friend sees your name, username, photo and Add friend, nothing else.
- Event pages show a going count; names appear only for friends who share that plan with you. Guests see counts only.
- Mission photos follow the event's audience.
- Share cards are sent only by their owner, with a warning when the event has not happened yet.
- Contact discovery is off until switched on.
- A link never grants access on its own; only friendship does.
- Events submitted to Discover are public once approved (they are listings, not people).

### Moving existing accounts (proposal, not decided)
- Every existing plan and calendar becomes Only me; nothing gets wider automatically.
- People who follow each other become Friends. One-way follows, including those gained from a share link, are dropped.
- Close friends starts empty and contact discovery resets to off.

### Still to decide
- Hide very small going counts (proposed: show no number under 5), since a small count can identify someone.

## Launch plan
- Launch: core discovery, plans, friends, profiles, calendar, search, onboarding, share cards, Wrapped.
- **Post-launch:** Stories and community pages (join, alerts, search tab). Launch keeps v1's community follow and organiser tags. Communities are curated by Outside; users can follow and join but cannot create them.

## Auth and identity
Sign up with Google or email (no Apple). Adding a phone is optional; once verified, the number can also be used to sign in. Contacts are synced once, optionally, and being found by others is opt-in ("Let people find me through contacts", off by default). Phone verification gates contact matching. Username is chosen in onboarding and editable in Edit profile.

## Infra decisions
Hosting on Vercel. Object storage on Cloudflare R2. See [architecture plan](../architecture/plan.md).

## Copy rules
- Never mention "Lagos" (or a city) in app copy: headlines, helper text, onboarding, settings, splash. Sample event and venue names, and the +234 default, may stay.
- Do not frame Outside as night-only. Avoid "tonight", "night out", "nights" unless about a specific night event. Use "today", "plans", "outings". Time-of-day chips (Morning to Late) are fine.
- No explainer or reassurance subtext. One essential line.
- No oversized distracting text, no plain-block alerts; tight one-line copy; carousels where fitting; nest sections into proper pages.
- Event categories use a per-kind icon (keeping the category colour), not a colour dot.
