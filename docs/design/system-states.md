# System states

Boards (mobile and desktop): Splash, skeletons (`Sk*`), Offline, NotFound, Oops, Cancelled, Ended, Private, Session expired, FormErrors, Toasts, Loading, Empty states (Activity, Plans, Friends, Profile), upload states (UpFlyer, UpStory, UpPhoto, DtUploads).

- Palette: error red `#ff6b6b`, warning amber `#ffb020`.
- Pattern: lime-ringed art with an icon in the state colour, eyebrow, Syne title (one short line), grey explainer only if essential, CTAs.
- Shimmer = `.sk`, spinner = `.spin`; both motion-gated. Looping animations use `animation:none` under reduced motion.
- Toasts rise in, hold, swipe out on an 8s loop; failed toasts stay. Alerts use `[role=alert]` drop-in; invalid fields get a red border and shake once.
- Sample event name: "Sunset Block Party". No city names, no night-only wording.
