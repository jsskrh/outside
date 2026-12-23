# Flows and conventions

## Information architecture
- Mobile: Activity is behind the top-right bell. Desktop: Activity is in the left sidebar (with a badge) and opens as a dropdown from there. Friends = your friends and people to add (stories are post-launch). Event page tabs: Going / Info (a Stories tab is post-launch). Tab-bar + opens the Add menu.
- Discover: icon-only filters, category chips, square "What's new" button. Category dots are replaced by per-kind icons (colours kept).

## Outings
Personal outings (not listed events): yellow `#ffd84d`; visibility uses the same options as every plan: Only me (default) / Close friends / Friends. Date picker: "Pick a date" chip; bottom sheet on mobile, popover on desktop. Picking close friends opens a searchable multi-select with a summary row; it edits the one close friends list. User-submitted events show "In review" (dashed blue pill) on Plans and Profile, and "In review · only you" on Discover.

## Calendar
Calendar, CalendarWho, FriendCalendar (+ Locked), DtCalendar. Google Calendar sync: GCalSync, AddToCalendar. Event page has reminder bell and calendar icons.

## Discover calendar view (List / Calendar toggle)
Discover has two views of the same events: **List** (default: a day strip and cards on phone and desktop) and **Calendar** (month grid). It is optional: a two-button toggle (List, Calendar) sits top right on phone (`Main`, `MainCalendar`) and at the right of the month header on desktop (`Desktop`, `DtMainCalendar`), in the same place in both views. Seyi loved the calendar view in the first version of Outside and asked that we keep it as an option, so it stays.
- Phone: month title with prev/next, then the filters and category chips (they apply to the grid), a 7-column Mon to Sun grid, then the selected day's events as the same cards as the list. Each cell shows the day number and up to three category-coloured dots (+ for more); today has a lime outline, the selected day is filled, past days are dimmed, a saved event gives the cell an amber ring. Tapping a day lists it underneath; it opens on today. No horizontal scrolling and no cards inside cells, because cells are about 48 px wide.
- Desktop: both views share one frame so the page does not jump. Left sidebar, then the centred 640 px feed column with tabs on top (All, Friends going, Following), a header row (month and year, prev/next, a Today button when you are away from today, the toggle), the category filters, then the List's week strip or the Calendar's month grid, then the selected day's events as feed rows, and the same right rail as the rest of desktop (search, Wrapped, friends this week, stories). List: the strip shows seven days with weekday, date and category dots; the arrows move a week, Today jumps back, tapping a day lists its events. Calendar: the same 7-column grid and cell states as the phone (dots, today outline, selected fill, dimmed past, amber ring for saved); tapping a day lists it underneath. Tabs and filters apply to both. Guests get the same frame with locked tabs, a count of people going instead of names or avatars, and a Join Outside card in the rail. The old Today, Tomorrow, This weekend tabs are gone: the strip replaces them.
- Filters, "Friends going" and the month stay when you switch views. Months run from last month to the last event. Dots are used in phone cells because icons do not fit at that size; the list below uses the category icons.
- Same toggle elsewhere: Your calendar and a friend's calendar (`Calendar` / `CalendarMonth`, `FriendCalendar` / `FriendCalendarMonth`, and the `Dt` versions) switch between the agenda List and a month grid of only that person's items (visibility pill on yours, "Both going" on a friend's). The locked friend calendar has no toggle. Guests get the same toggle on Discover (`GuestMain`, `GuestMainCalendar`, `DtGuestMain`, `DtGuestMainCalendar`): no saved states, Friends going is locked, stars ask to sign up. Loading skeletons show the toggle slot, and What's new has a Calendar view card.
- Sample data on the boards mirrors the first version's December list. Build reference for the data and cell states: `app/Planner.tsx` (v1 "Calendar" view, `grid`, `.mcal`, `.mday`).

## Friends only
Rules: [product overview](../product/overview.md#privacy).
- Audience control: Only me / Close friends / Friends, Only me selected. On `Event` / `DtEvent` it sits under your plan as "Who sees you're going".
- Privacy (`Privacy`, `DtPrivacy`): who sees your plans, close friends, mission photos, contact discovery (off).
- People buttons read Add friend, then Requested, then Friends. Requests show in Activity with Approve and Decline.
- Non-friends see `Private` / `DtPrivate` and `FriendCalendarLocked`.
- Share sheets warn "This shows where you will be." before an upcoming event is shared. Share cards carry no friends' names or faces.

## Friends and blocking
Friends list with a Close friends tab (`Followers`, `CloseFriends`, `DtFollowers`, `DtCloseFriends`; board names keep the old word), add to close friends, remove friend, block, report, blocked list (Settings).

## Search
One search for everything: SearchHome, SearchResults (tabs Events / People / Communities; the Communities tab is post-launch), SearchNone. Find people is folded in; a contacts-sync entry remains there.

## Onboarding
Mobile: Welcome > SignUp > OnbUsername > OnbInterests > OnbVisibility > Phone > Otp > ContactsAsk > OnbFriends / OnbFriendsEmpty > OnbPush > OnbInstall > Home. Desktop: DtWelcome > DtSignUp > DtOnbUsername > DtOnbInterests > DtOnbVisibility > DtPhone > DtOtp > DtOnbFriends (explore) > DtOnbPush > Home. Identity first; phone only right before contacts. Every step but Code can be skipped, and Skip moves to the next step, except that skipping Phone also skips Code and contacts (mobile: OnbFriendsEmpty; desktop: DtOnbFriends). Details: [onboarding spec](../specs/onboarding-contacts.md).

## Settings
Account, Privacy and contacts, Notifications (push, email), Blocked accounts, Cookies, Add to home screen, Log out, Delete account (30-day hold, type DELETE). Subtext removed. Username is editable in Edit profile.

## Welcome
Headline "Events, together." (no city, not night-only). Collage of flyers; no "N out tonight" counter.
