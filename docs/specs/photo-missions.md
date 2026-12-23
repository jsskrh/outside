# Photo missions: build notes

Launch feature. When you're going to an event, you get your own random set of photo missions once it starts, and your friends get different ones.

Design: see [canvas](../design/canvas.md), section 2 "Event and social", flows "Photo missions". Not the packing [checklist](../design/flows-and-conventions.md).

## Rules (working version, open to change)
| Rule | Value |
| --- | --- |
| Set size | 5: 3 easy, 1 social, 1 wild card (the first idea was about 10; 5 keeps it from feeling like homework) |
| Finished | 3 of 5; the rest are bonus |
| Swaps | 1 per event |
| Window | Event start to 12 hours after |
| Who sees photos | Friends (mutual follow) only. You can set a set to Only me |
| Unlock | If you have missions for that event, post 1 to see friends' photos |

## Who gets them
- Anyone marked going ("Got ticket" on the event page) to a listed event. Personal outings have none at launch.
- Marking going after the start still gives a set, until the window closes.

## Assignment
- Each mission has a text, a tag (easy, social, wild), the event kinds it fits, and an on/off switch.
- On the server, at event start (or on a late "going"), pick per person at random from the active missions that fit the event's kind, then store the set. A reload never re-rolls.
- Skip missions the person got at their last 5 events, unless the pool is too small.
- A swap replaces one unshot mission with another of the same tag. The old one does not return for that set.
- Staff write and switch missions (`DtMissionAdmin`); no user-created missions.

## Mission safety
- Missions with other people say "ask first".
- Never anything risky, sexual, humiliating, illegal, or that targets staff at work, children or someone unaware.

## Photos
- In-app camera only, no gallery picks. We trust that the photo matches the mission.
- Needs [Cloudflare R2](../architecture/plan.md): signed direct upload, re-encode, strip EXIF (including location).
- Weak signal: keep the photo on the device, upload when back online, offer Retry on failure. A shot taken inside the window counts even if it uploads later.
- Desktop views, reports and deletes; it never captures.

## Delete, remove, report
- Owner can delete their photo at any time.
- Anyone who can see a photo and is in it can tap "I'm in this, remove it". It is hidden at once, pending review.
- Report photo and Block use the existing [trust and safety](../design/consent-legal-brand.md) queue.
- Blocked people never see each other's photos.
- Accounts and posts are [private by default](../product/overview.md); the share card is the only way a photo leaves the app, and only the owner's own photo can be on it. The person sharing is responsible for asking anyone shown.

## Event changes
- Cancelled: missions are cancelled.
- Moved: unshot missions move to the new start. Photos already taken are kept.

## Notifications
Push: missions are live; a friend posted (bundled, at most 1 per event per hour); 1 hour left (only if under 3 shots). One "Photo missions" switch turns all three off. Activity gets matching rows.

## Badges and recap
Badge shape is an instant print; levels follow the [badge system](../design/wrapped-share-cards.md).

| Badge | Counts | Levels |
| --- | --- | --- |
| On It | Sets finished (3 of 5) | 1, 5, 15 |
| DJ Spotter | DJ missions shot | 3, 10, 25 |
| Wild One | Wild cards shot | 3, 10, 25 |

- "You saw N DJs" in Wrapped counts events with a DJ mission shot, not different DJs.
- Deleting your photo does not take a badge back; removal by moderation does.

## Screens
| Moment | Boards |
| --- | --- |
| First use, before | `MissionIntro`, `MissionsSoon`, entry card on `Event` / `DtEvent` |
| During | `Missions`, `MissionCameraAccess`, `MissionCamera`, `MissionUpload`, `DtMissions` |
| After | `MissionDone`, `MissionMissed`, `MissionRecap`, `ProfileMissions` |
| Friends | `MissionFriendsLocked`, `MissionFriends`, `MissionPhoto`, `DtMissionFriends`, `DtMissionPhoto` |
| Alerts | `MissionPush`, `MissionAlerts` |
| Sharing | `ShareMission`, `WrappedMissions` |
| States | `MissionEmpty`, `SkMissions`, `MissionCancelled` |
| Staff | `DtMissionAdmin` |

Stories (post-launch) are free-form posts. Missions are prompted, tied to one event and kept, so they don't depend on Stories.

## Still to decide
- The rules in the first table.
- Can friends who aren't going see the photos without posting? Proposed: yes.
- Is there a minimum age, and who reviews reports?
- `WrappedMissions` is not yet part of the `DtWrapped` viewer.
