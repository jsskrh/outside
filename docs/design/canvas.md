# Design canvas

Source of truth for UI: **Outside: front page redesign** (artifact id `7080f55e-ed36-48b6-a20b-f0f847928ecb`): <https://claude.ai/artifact/EtmB8iF6QnZwE3G6jNyD5c>. It is shared with named people, not public (the repo owner has been invited); ask the design owner for access. The canvas is not copied into this repo: until you have access, rely on `docs/design/` and `docs/specs/`, and ask before deviating from them. ~205 boards, mobile (360-390 wide) and desktop (1440, `Dt*` prefix).

## Organization rule
The canvas must always be organized. Every board belongs to a labeled section, in a consistent grid with even spacing; mobile and desktop versions of one flow are grouped and aligned; no stray or overlapping boards; notes sit with their section. Whoever adds a board places it in its section and keeps the layout tidy in the same publish.

## Sections
1. Discover and core app
2. Event and social (calendar, followers and blocking, reminders, other people and outings)
3. Add flows (pickers)
4. Accounts and onboarding
5. Settings and privacy
6. Wrapped, share cards, badges
7. System states
8. Post-launch (Communities, Stories)
9. Consent, legal and brand
10. Landing page
11. Unsorted (empty is the goal)

## Layout grid
Flow = phone boards in a row on top (80 gap), desktop boards in a row directly below (120 row gap, 1440 wide, max 4 across), the flow's notes to the right of the phones. Section label needs 120 px clear above; flows sit 160 below the previous flow. To add a board: put it in its flow, keep the grid, grow the flow and section rects, shift what is below. Mobile-only boards go in the phone row only. Re-read the live canvas before publishing; others edit it.

## Shared files and conventions
- `art.css` (flyer and collage art), `motion.css` (page-enter, tabs, sheets, scroll-driven carousel fades, thin scrollbars), `states.css` (error and empty motion). Link `motion.css` on any board with a scroller or carousel (`class="sc"`).
- Carousel fades follow scroll position via CSS mask; never add manual gradient overlays.
- Mobile boards share one polish CSS block: lime focus ring, 0.96 press scale, reduced-motion gate, `text-wrap: balance`, 12px tab labels. Root padding is 20px.
- Frame height must be at least content height. Animated boards need the interactive flag.
- Syne 800 is very wide (about 1em per character); keep 8-letter headlines near 34px in a 304px column. Use Inter 800 for small SVG text.
- Guest boards (GuestMain, GuestEvent, DtGuest*) derive from Main/Event: re-derive when those change.
- Alignment: header rows with a right label need `flex:none; white-space:nowrap` on the right item. Avatar stacks: 28-32px circles, -4 to -6px overlap, 8-9px Syne initials.

See also [flows and conventions](flows-and-conventions.md).
