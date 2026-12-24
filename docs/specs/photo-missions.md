# Missions: build notes

Launch feature, for every event type. When you're going to an event, you get your own random set of missions, and your friends get different ones. Some are photos, some are things you do and tick off.

Design: see [canvas](../design/canvas.md), section 2 "Event and social", flows "Missions". Not the packing [checklist](../design/flows-and-conventions.md).

## Rules (working version, open to change)
| Rule | Value |
| --- | --- |
| Set size | 5: 3 easy, 1 social, 1 wild card (the first idea was about 10; 5 keeps it from feeling like homework) |
| Mix | At least 3 photo missions, at most 2 tick missions |
| Ticking | On trust: you tick it yourself inside the window, and can untick until it closes |
| Finished | Any 3 of 5, photo or tick; the rest are bonus |
| Swaps | 1 per event |
| Window | Sets arrive at the start (comedy and movies: 1 hour before) and close 12 hours after the start |
| Who sees photos | The same people who can see you're going (Only me, Close friends or Friends), never more. Friends means both said yes; nothing is public |
| Unlock | If you have missions for that event, post 1 photo to see friends'. A tick does not unlock |

## Event types
Sample missions: 3 easy, then social, then wild. *Italic* ones are ticked; the rest are photos.

| Type | Shoot | Sample set |
| --- | --- | --- |
| Rave | During | The DJ, *dance to three songs*, the floor from the back, your crew mid-dance, *stay for the last song* |
| Party | During | The food table, *dance to three songs*, who's on music, *meet someone new*, the wildest shoes here |
| Festival | During | The main stage, the headline act, *catch an act you don't know*, a stranger's best merch, feet after it all |
| Comedy | Before or after | Your ticket, the poster or the comic after, the room before lights down, *tell your friend your favourite joke*, act out the best joke |
| Movie | Before or after | Your ticket, the poster, your snacks, *give your one-line verdict*, recreate the poster |

Comedy and movies never ask for a photo during the show or film.

## Who gets them
- Anyone marked going ("Got ticket" on the event page) to a listed event. Personal outings have none at launch.
- Marking going after the start still gives a set, until the window closes.

## Assignment
- Each mission has a text, a proof (photo or tick), a tag (easy, social, wild), the event types it fits, a timing (during, or before or after), and an on/off switch.
- On the server, when the window opens (or on a late "going"), pick per person at random from the active missions that fit the event's type, keeping the mix above, then store the set. A reload never re-rolls.
- Skip missions the person got at their last 5 events, unless the pool is too small.
- A swap replaces one unfinished mission with another of the same tag, keeping the mix. The old one does not return for that set.
- Staff write and switch missions (`DtMissionAdmin`); no user-created missions.

## Mission safety
- Missions with other people say "ask first".
- Never anything risky, sexual, humiliating, illegal, or that targets staff at work, children or someone unaware.

## Photos
- In-app camera only, no gallery picks. We trust that the photo matches the mission.
- Tick missions need no camera or upload; a tick made offline syncs later. Friends who can see the set see what was ticked.
- Needs [Cloudflare R2](../architecture/plan.md): signed direct upload, re-encode, strip EXIF (including location).
- Weak signal: keep the photo on the device, upload when back online, offer Retry on failure. A shot taken inside the window counts even if it uploads later.
- Desktop views, reports and deletes; it never captures.

## Delete, remove, report
- Owner can delete their photo at any time.
- Anyone who can see a photo and is in it can tap "I'm in this, remove it". It is hidden at once, pending review.
- Report photo and Block use the existing [trust and safety](../design/consent-legal-brand.md) queue.
- Blocked people never see each other's photos.
- Everything is [private by default](../product/overview.md); the share card is the only way a photo leaves the app, and only the owner's own photo can be on it. The person sharing is responsible for asking anyone shown.

## Event changes
- Cancelled: missions are cancelled.
- Moved: unfinished missions move to the new start. Photos taken and ticks are kept.

## Notifications
Push: missions are live; a friend posted (bundled, at most 1 per event per hour); 1 hour left (only if under 3 done). One "Missions" switch turns all three off. Activity gets matching rows.

## Badges and recap
Badge shape is an instant print; levels follow the [badge system](../design/wrapped-share-cards.md).

| Badge | Counts | Levels |
| --- | --- | --- |
| On It | Sets finished (3 of 5) | 1, 5, 15 |
| Headliner | DJ, comic and headline act shots | 3, 10, 25 |
| Wild One | Wild cards done, photo or tick | 3, 10, 25 |

- Wrapped says "You saw 3 DJs, 2 comics, 1 headline act, 1 film". Each counts events with a shot of that kind, not different performers or films; zero rows are hidden. The card uses only your own performer and poster shots, and adds lines from ticks ("3 new people, danced at 4 events").
- Numbers, square and crew cards count missions done (photos and ticks).
- Deleting your photo does not take a badge back; removal by moderation does.

## Screens
| Moment | Boards |
| --- | --- |
| First use, before | `MissionIntro`, `MissionsSoon`, `MissionsByType`, entry card on `Event` / `DtEvent` |
| During | `Missions`, `MissionCameraAccess`, `MissionCamera`, `MissionUpload`, `DtMissions` |
| After | `MissionDone`, `MissionMissed`, `MissionRecap`, `ProfileMissions` |
| Friends | `MissionFriendsLocked`, `MissionFriends`, `MissionPhoto`, `DtMissionFriends`, `DtMissionPhoto` |
| Alerts | `MissionPush`, `MissionAlerts` |
| Sharing | `ShareMission`, `ShareSheetMission`, `DtShareSheetMission`, `WrappedMissions` |
| States | `MissionEmpty`, `SkMissions`, `MissionCancelled` |
| Staff | `DtMissionAdmin` |

### Changes to existing screens
Desktop (`Dt`) versions change with their phone board.

| Screen | Added |
| --- | --- |
| `Event` | Missions entry card |
| `Main`, `MainCalendar`, `Desktop`, `DtMainCalendar` | "Missions live" banner |
| `Plans` | When missions start |
| `Ended` | "See the shots" |
| `Friends` | Friends posted shots |
| `Profile`, `OtherProfile` | Missions row |
| `Activity`, `PushPreview` | Missions are live |
| `Notifications`, `DtSettings` | Missions switch |
| `Privacy` | Who sees your missions |
| `WrappedCrewShare` (new) | The shared crew card: no friends' names or faces |
| `OnbPush`, `WhatsNew` | Missions line or card |
| `Legal` | Photos of other people |
| `Wrapped*`, `DtWrapped` | New missions card (7 cards), missions on numbers, crew, badges and square cards |
| `Badges`, `BadgeSystem` | Mission badges |

Unchanged on purpose: calendars (`Calendar`, `CalendarMonth`, `FriendCalendar`; schedules only), `Cancelled` (`MissionCancelled` covers it), `Private` (locked), `AddMenu` (missions start from an event), `Report` (`MissionPhoto` has its own), toasts and `UploadChecks` (existing upload states apply), `Search` and guest boards (no missions for guests), Wrapped share sheets (same sheet).

Stories (post-launch) are free-form posts. Missions are prompted, tied to one event and kept, so they don't depend on Stories.

## Still to decide
- The rules in the first table.
- Can friends who aren't going see the photos without posting? Proposed: yes.
- Is there a minimum age, and who reviews reports?
