# Wrapped, share cards, badges

- Boards: WrappedCover, Numbers, Top, Missions, Crew, CrewShare, Badges, Persona (360x640 stories; 3x export is 1080x1920), WrappedSquare, ShareEvent, ShareProfile, BadgeSystem, DtWrapped, share sheets (ShareSheet, ShareSheetProfile, ShareSheetWrapped; Dt dialogs 840x560).
- Wrapped counts listed events plus the user's own outings ("Your own", lime). Sample persona: "The Night Owl" (persona names may be night-themed; UI copy rules still apply).
- Entry points: Activity item, Discover banner, Profile Wrapped carousel with past months.
- WrappedTop uses a hero tile plus count chips (no bar charts).
- Story cards loop an 8s cycle with a long hold; in-app progress bars on top are not part of the shared image. Count-up uses `@property --n` + `counter()`.
- A shared Wrapped image never shows a friend's name or face. The crew card shows names in the app only; `WrappedCrewShare` is what is sent.
- Desktop viewer imports the seven cards with `next="none"` (hides tap-to-advance and close).
- **Badges:** shape = kind (ticket stub for out count, hexagon rave, bubble comedy, burst festival, sticker lists, wristband time/place, patch crew, stamp own outings); material = level (I sticker, II enamel silver rim, III gold foil with shine). Out count is a ladder of stubs 5/10/25. Art uses inline SVG `<symbol>` + `<use>`.
- **Mission badges** (instant print shape): On It, Headliner, Wild One. Counts and levels: [photo missions](../specs/photo-missions.md). Mission share card: `ShareMission` (sheet: `ShareSheetMission`); Wrapped card: `WrappedMissions`.
