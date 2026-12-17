# Architecture plan

## v1 audit (this repo)
- Next 16.5.1, Auth.js 5 beta (Google, JWT 90 days), MongoDB.
- All pages use `connection()`, so nothing is cached.
- `db()` runs about 19 `createIndex` calls and dozens of one-off seeds on every cold start.
- Images are stored as Binary in Mongo and served by `/img/[id]`.
- No tests, CI, rate limiting, monitoring, or `vercel.json`.
- Already built (see [README.md](../../README.md)): Terms and Privacy pages, monthly and yearly recap with share image (`/recap`), `.ics` calendar feed (`/cal`), event pages with link previews (`/e/[id]`), community follow, search over events, venues and communities, home-screen manifest and icons, self-serve account deletion.

## Target stack
| Concern | Recommendation |
| --- | --- |
| Database | Postgres, migrate early |
| Auth | Better Auth (lean): Google + email sign-up, phone OTP to verify and sign in |
| Media | Cloudflare R2 with direct signed uploads and a custom media domain (decided) |
| Video (post-launch) | Cloudflare Stream |
| Jobs | Vercel Queues/Schedules behind an `enqueue()` wrapper |
| Rate limits, counters | Redis (Upstash, HTTP) |
| Caching | CDN and `use cache` first, not Redis |
| Hosting | Vercel (decided); Pro plan before launch (Hobby cron is once a day and Hobby can be paused over limits) |
| Email | Sender.net for marketing only; separate transactional provider (Resend, Postmark or SES) for OTP, resets, reminders |
| Analytics | PostHog, opt-in only, reverse proxy, identify by internal id, no autocapture |

## Security
Turnstile on auth, Argon2id password hashing, upload quarantine plus re-encode and EXIF strip on a separate media domain, rate limiting, no secrets or stack headers exposed. No Cloudflare proxy in front of the app by default (Vercel advises against).

## Consent
Sign-up has one required, unticked "I agree to the Terms and Privacy Policy" checkbox. Analytics and marketing need a separate unticked opt-in (onboarding step "Your choices"); record consents; banner visible without scrolling; withdraw in Settings. Essential cookies need no consent. Draft copy needs legal review (Nigeria GAID 2025).

## Roadmap
Launch is phases 0 to 4, each with a gate. Phase 5 (post-launch): Stories and video, Communities (pages, join, alerts; follow already ships in v1), search upgrade.

## Open decisions
Database, auth library, domain and Vercel plan, friends model and media privacy, video, moderation, region, age and legal. Only R2 and Vercel are decided. Unknown: Atlas tier and region, current user count.
