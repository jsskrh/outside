# Consent, legal, trust and safety, brand

All copy is draft pending legal review.

## Consent
- Sign-up: one required, unticked "I agree to the Terms and Privacy Policy" checkbox.
- Onboarding step "Your choices": analytics and marketing, both off by default; Skip keeps both off.
- Guest cookie banner: equal-weight "Reject non-essential" and "Accept all", plus Manage choices; visible without scrolling. Withdraw in Settings > Cookies.
- Essential cookies (session, CSRF, bot check, consent) need no consent. PostHog is opt-in only.

## Boards
GuestCookiePrefs, CookieSettings, Legal (Terms, Privacy), Report and ReportPerson, UploadChecks, AuthChecks (Turnstile states), BrandAssets, InstallPrompt, InstallSteps (iPhone/Android), InstallNudge. Followers/blocking: BlockPerson, BlockedList.

## Brand (proposal, not yet approved)
Mark = lime ring plus a dot outside it. Favicon = lime tile with dark mark. Theme colour `#0c0c10`. v1 already has icons and a manifest (`app/icon.svg`, `app/apple-icon.png`, `public/icon-192.png`, `public/icon-512.png`, `app/manifest.ts`); the new mark replaces those files.

## Install
"Add to Home Screen" is mobile web only: an onboarding step plus an in-site nudge for non-installed mobile users. "Not now" hides it for 30 days (proposal). v1 is already installable through `app/manifest.ts`; the step and the nudge are new.

## Not designable (see architecture plan)
WAF and bot management, rate limiting, password hashing, upload scanning and re-encode, media domain.
