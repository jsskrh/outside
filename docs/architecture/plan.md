# Architecture plan

## v1 audit (this repo)
- Next 16.5.1, Auth.js 5 beta (Google, JWT 90 days), MongoDB.
- All data pages use `connection()`, so nothing is cached (`/privacy` and `/terms` are static).
- Each cold start, `db()` runs 18 `createIndex` calls and about 58 `runOnce` marker lookups; the seeds themselves run once, guarded by `meta` markers.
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
Launch scope is in the [product overview](../product/overview.md). Post-launch: Stories and video, Communities (pages, join, alerts; follow already ships in v1), search upgrade.

## Open decisions
| Topic | Status |
| --- | --- |
| Hosting | Decided: Vercel |
| Object storage | Decided: Cloudflare R2 |
| Sign-in methods | Decided: Google and email, verified phone can also sign in |
| Database | Open (recommend Postgres) |
| Auth library | Open (recommend Better Auth) |
| Domain and Vercel plan | Open |
| Friends model and media privacy | Open |
| Video | Open (post-launch) |
| Moderation, region, age and legal | Open |

### Questions for Jesse
Related: [PR 5](https://github.com/jsskrh/outside/pull/5) (redesign), [PR 6](https://github.com/jsskrh/outside/pull/6) (friends-only privacy), [PR 7](https://github.com/jsskrh/outside/pull/7) (photo missions).

| Question | Options | Recommendation |
| --- | --- | --- |
| What happens to existing accounts' plans and follows when friends-only privacy ships? | A: all plans become Only me, mutual follows become Friends, one-way follows are dropped. B: plans become Only me, every follow becomes a friend request. C: keep current settings until each person chooses. | A: nothing gets wider without someone choosing it |
| Who can open a shared calendar link in the current app, and when does that change? | A: only people the owner approves, in its own PR now. B: pause link sharing until friends ship. C: no change until friends ship. | A, ahead of the redesign |
| Who reviews reported mission photos? | A: Jesse. B: Afe. C: one as owner, the other as backup. | C: reports never wait on one person |

Unknown: Atlas tier and region, current user count.
