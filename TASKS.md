# TASKS

Shared task board for agents and teammates. Claim a task by adding your name or agent id in `(owner)`. Move it to Done when its PR merges. Specs live in `docs/`.

## Launch (scope in [docs/product/overview.md](docs/product/overview.md))
- [ ] Add CI (lint, typecheck, build) and basic tests ()
- [ ] Decide DB (Postgres recommended) and migrate off Mongo-stored images ()
- [ ] Move media to Cloudflare R2 with signed direct uploads ()
- [ ] Auth: Google + email sign-up, phone OTP to verify and sign in, username step ([docs/specs/onboarding-contacts.md](docs/specs/onboarding-contacts.md)) ()
- [ ] Onboarding flow per canvas: username, interests, who sees your plans, phone, code, contacts, friends, push, install ()
- [ ] Unified search: Events / People tabs (the Communities tab is post-launch) ()
- [ ] Outside calendar with per-item visibility, friends, close friends, block ()
- [ ] Friends-only privacy: friend requests, audiences (Only me default), counts for non-friends, existing-account migration ([docs/product/overview.md](docs/product/overview.md#privacy)) ()
- [ ] Discover List / Calendar view toggle (v1 has the month grid in `app/Planner.tsx`; keep it as an option) ([docs/design/flows-and-conventions.md](docs/design/flows-and-conventions.md)) ()
- [ ] Share cards (event, profile) and monthly Wrapped, replacing v1's `/recap` ()
- [ ] Consent banner and consent records; update v1's Terms/Privacy pages (`app/terms`, `app/privacy`) ([docs/design/consent-legal-brand.md](docs/design/consent-legal-brand.md)) ()
- [ ] Rate limiting, Turnstile, upload checks, monitoring ()
- [ ] Push notifications and event reminders; Google Calendar sync (v1 already has an `.ics` feed at `/cal/<token>.ics`) Known bug: v1 Google Calendar sync is broken (reported by Seyi), see issue #3 ()
- [ ] Desktop layout: left sidebar, centred feed, right rail ()

## Post-launch
- [ ] Community pages (curated by Outside; join, alerts), the Communities search tab, and Join in desktop onboarding. Follow already ships in v1.
- [ ] Stories and video (Cloudflare Stream)
- [ ] Search upgrade

## Open decisions (owner decides)
See the table at the end of [docs/architecture/plan.md](docs/architecture/plan.md). Decided so far: hosting on Vercel, object storage on Cloudflare R2, and sign-in methods (Google and email, verified phone too). The auth library is still open.

## Done
- [x] Repo restructured for cross-agent work (AGENTS.md, CLAUDE.md, TASKS.md, docs/)
