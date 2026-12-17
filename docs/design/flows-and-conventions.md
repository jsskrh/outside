# Flows and conventions

## Information architecture
- Mobile: Activity is behind the top-right bell. Desktop: Activity is in the left sidebar (with a badge) and opens as a dropdown from there. Friends = people and people to follow (stories are post-launch). Event page tabs: Going / Info (a Stories tab is post-launch). Tab-bar + opens the Add menu.
- Discover: icon-only filters, category chips, square "What's new" button. Category dots are replaced by per-kind icons (colours kept).

## Outings
Personal outings (not listed events): yellow `#ffd84d`; visibility uses the same options as calendar items: Everyone / Followers / Friends (mutual) / Pick friends / Only me (default Friends). Date picker: "Pick a date" chip; bottom sheet on mobile, popover on desktop. Friend picker: searchable multi-select with a summary row. User-submitted events show "In review" (dashed blue pill) on Plans and Profile, and "In review · only you" on Discover.

## Calendar
Calendar, CalendarWho, FriendCalendar (+ Locked), DtCalendar. Google Calendar sync: GCalSync, AddToCalendar. Event page has reminder bell and calendar icons.

## Followers and blocking
Followers, Following, remove follower, block, blocked list (Settings).

## Search
One search for everything: SearchHome, SearchResults (tabs Events / People / Communities; the Communities tab is post-launch), SearchNone. Find people is folded in; a contacts-sync entry remains there.

## Onboarding
Mobile: Welcome > SignUp > OnbUsername > OnbInterests > Phone > Otp > ContactsAsk > OnbFriends / OnbFriendsEmpty > OnbPush > OnbInstall > Home. Desktop: DtWelcome > DtSignUp > DtOnbUsername > DtOnbInterests > DtPhone > DtOtp > DtOnbFriends (explore) > DtOnbPush > Home. Identity first; phone only right before contacts. Every step but Code can be skipped, and Skip moves to the next step, except that skipping Phone also skips Code and contacts (mobile: OnbFriendsEmpty; desktop: DtOnbFriends). Details: [onboarding spec](../specs/onboarding-contacts.md).

## Settings
Account, Privacy and contacts, Notifications (push, email), Blocked accounts, Cookies, Add to home screen, Log out, Delete account (30-day hold, type DELETE). Subtext removed. Username is editable in Edit profile.

## Welcome
Headline "Events, together." (no city, not night-only). Collage of flyers; no "N out tonight" counter.
