# Onboarding and contacts: build notes

Design: see [canvas](../design/canvas.md), section 4 "Accounts and onboarding", flow "Onboarding".

## Steps
Mobile: Welcome > SignUp > OnbUsername > OnbInterests > OnbVisibility > Phone > Otp > ContactsAsk > OnbFriends (or OnbFriendsEmpty when no contact is on Outside) > OnbPush > OnbInstall > Home.
Desktop: DtWelcome > DtSignUp > DtOnbUsername > DtOnbInterests > DtOnbVisibility > DtPhone > DtOtp > DtOnbFriends (explore) > DtOnbPush > Home.

- Every step except Code (Otp, DtOtp) is skippable (top right Skip and the bottom link). Skip moves to the next step, never to Home; the one exception is skipping Phone, below.
- Phone and code are optional, but verification and contact matching go together: you can only find people by phone, and be found, if your number is verified.
  - Skipping phone (Skip on the Phone step only; the Code step has no Skip, since they already entered a number) also skips the contacts step: go straight to OnbFriendsEmpty (suggested picks). On desktop, skipping DtPhone goes straight to DtOnbFriends (explore).
  - Verified number: Code > ContactsAsk > OnbFriends or OnbFriendsEmpty.
  - The number is used to match contacts and to sign in (a verified number is a sign-in method alongside Google and email). It is not shown on the profile.
- Checkbox "Let people find me through contacts" is off by default and lives on Phone (and in Privacy). It controls whether people who have your number saved can find you.
- Interests: pick any of 6 kinds (rave, party, festival, comedy, movie, outing). Stored as a list on the user; used to order Discover and suggestions. Default none.
- Who sees your plans (OnbVisibility, DtOnbVisibility): Only me (preselected) / Close friends / Friends. Skip keeps Only me.
- OnbFriends sends friend requests (Add, Add all) and keeps Invite on top; OnbFriendsEmpty leads with Invite.
- Install step and "Add to Home Screen" are mobile web only. Never show on desktop.

## Code step (Otp, DtOtp)
- 6 digits, one-time-code autofill. Verify enables at 6 digits. No Skip. Back and "Wrong number?" return to Phone.
- Resend code: disabled with "Resend code in 0:30" counting down from 30s; enabled as "Resend code" at 0. Tapping it sends a new code, invalidates the old one and restarts the 30s countdown.
- Backend: limit resends (for example 5 per hour per number and per device); after the limit show an error toast and lock for 15 minutes. Codes expire after 10 minutes.

## Contacts
- Browsers cannot read contacts, so desktop has no contacts step. Desktop shows an explore step instead: suggested people to add and communities to follow (by interests). Join comes after launch.
- Mobile reads contacts ONCE, only to match phone numbers. Numbers of people not on Outside are deleted after matching. No background sync.
- If the account was created on desktop (no contacts synced yet) and the person opens Outside on mobile, show the "Find more friends" sheet (ContactsSyncPrompt) once on first open after sign in: If the number is not verified, the button reads "Verify and sync": Phone > Code > ContactsAsk > sync. If it is already verified, it reads "Sync contacts" and goes straight to the contacts permission. "Not now" dismisses.
  - Any later "Find friends from contacts" entry (Search, Privacy) follows the same rule: verify first when there is no verified number, then sync.
  - Show again only after 7 days and at most 2 more times; never if they have synced or turned it off.
  - Entry points that remain: Find people in Search, Privacy (Sync contacts / Delete synced contacts).
- Delete synced contacts removes the matched data and resets the "synced" flag, so the sheet may show again per the rule above.

## Not built here
Push permission step on desktop is the browser notification prompt (DtOnbPush). Reminders use the same preferences as mobile.
