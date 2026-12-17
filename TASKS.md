# TASKS

Shared task board for agents and teammates. Claim a task by adding your name or agent id in `(owner)`. Move it to Done when its PR merges. Specs live in `docs/`.

## Launch (phases 0-4 in [docs/architecture/plan.md](docs/architecture/plan.md))
- [ ] Add CI (lint, typecheck, build) and basic tests ()
- [ ] Decide DB (Postgres recommended) and migrate off Mongo-stored images ()
- [ ] Move media to Cloudflare R2 with signed direct uploads ()
- [ ] Auth: Google + email, phone OTP, username step ([docs/specs/onboarding-contacts.md](docs/specs/onboarding-contacts.md)) ()
- [ ] Onboarding flow per canvas: username, interests, phone, code, contacts, friends, push, install ()
- [ ] Unified search: Events / People / Communities tabs ()
- [ ] Outside calendar with per-item visibility, followers/following, block ()
- [ ] Share cards (event, profile) and monthly Wrapped ()
- [ ] Consent banner, Terms/Privacy pages, consent records ([docs/design/consent-legal-brand.md](docs/design/consent-legal-brand.md)) ()
- [ ] Rate limiting, Turnstile, upload checks, monitoring ()
- [ ] Push notifications and event reminders; Google Calendar sync ()
- [ ] Desktop layout: left sidebar, centred feed, right rail ()

## Post-launch
- [ ] Communities (curated by Outside; join, follow, alerts)
- [ ] Stories and video (Cloudflare Stream)
- [ ] Search upgrade

## Open decisions (owner decides)
See the table at the end of [docs/architecture/plan.md](docs/architecture/plan.md). Decided so far: hosting on Vercel, object storage on Cloudflare R2, Google + email auth.

## Done
- [x] Repo restructured for cross-agent work (AGENTS.md, CLAUDE.md, TASKS.md, docs/)
