# Landing page

Canvas boards: `Landing` (phone) and `DtLanding` (desktop), section 10. Code: `app/page.tsx` and `components/landing/`. It is one page that adapts at 700px and 1000px.

## Who sees it
- Signed-out visitors at `/`. The page is static.
- Signed-in people go from `/` to `/discover` (redirects in `next.config.ts`). So do older calendar links, `/?e=<id>` and `/?view=<id>`.
- Event links (`/e/<id>`) and the installed app (`start_url`) skip it.

## Where it leads
- Sign up free, Log in: `/discover?signin=1`, which opens the sign-in sheet.
- Browse events: `/discover`. The five kinds: `/discover?type=<rave|party|fest|comedy|movie>`.

## Before launch
- Missions, choosing who sees a plan, and the monthly recap as shown are not built yet. Launch the page with them, or remove their sections.
- The pictures are placeholders. Never caption them as real events or people.
- Don't add sample events with a name, day or venue: visitors would take them as real.
