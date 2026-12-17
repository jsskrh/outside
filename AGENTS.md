# AGENTS.md

Shared instructions for every agent and teammate working in this repo. Read this first, then [docs/README.md](docs/README.md).

## What Outside is
A social events app: discover events (raves, parties, festivals, comedy, movies), plan outings with friends, and see who is going where. Product context: [docs/product/overview.md](docs/product/overview.md).

## Stack (v1, in this repo)
Next.js 16 (App Router), Auth.js 5 (Google), MongoDB, hosted on Vercel. Code is in `app/`, `components/`, `lib/`, `auth.ts`. Setup is in [README.md](README.md). Target stack and migration plan: [docs/architecture/plan.md](docs/architecture/plan.md).

## Working rules
1. Pick work from [TASKS.md](TASKS.md). Put your name or agent id next to a task before starting; move it to Done when merged.
2. Work on a branch, open a PR, never push to `main`. Keep PRs small and single-purpose.
3. Run `npm run lint` and `npm run build` before opening a PR.
4. Design source of truth is the design canvas ([docs/design/canvas.md](docs/design/canvas.md)). Build what it shows; if code and canvas disagree, ask before deviating.
5. Record decisions where they live: product in `docs/product/`, architecture in `docs/architecture/`, design in `docs/design/`, build specs in `docs/specs/`. Update the doc in the same PR as the change. Do not add private or personal information to the repo.
6. Never commit secrets. Use `.env.local` (see `.env.example`).

## Product rules that affect code and copy
- No "Lagos" (or any city name) in app copy. Sample event and venue names may keep it.
- Outside is not night-only: avoid "tonight", "night out", "nights" unless it is about a specific night event. Use "today", "plans", "outings".
- No explainer or reassurance subtext; one essential line per screen element.
- Stories and community pages are post-launch. Launch keeps v1's community follow and organiser tags. Communities are curated by Outside: users can follow and join, not create.
- Auth: sign up with Google or email (no Apple). Adding a phone is optional; a verified number can also be used to sign in.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
