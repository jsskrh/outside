import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy · Outside",
  description: "What Outside stores, who can see it, and how to delete it.",
};

const UPDATED = "8 December 2026";

export default function PrivacyPage() {
  // Optional: set CONTACT_EMAIL in Vercel to show an address for questions.
  const contact = process.env.CONTACT_EMAIL?.trim();

  return (
    <main className="page prose">
      <Link className="back" href="/discover">
        ← Back to calendar
      </Link>
      <h1>Privacy policy</h1>
      <p className="muted">Last updated {UPDATED}</p>

      <p>
        Outside is a small app for planning which raves, parties and festivals to go to with friends. This page
        explains what it stores about you, who can see it, and how to delete it. &ldquo;We&rdquo; means the person who
        runs this copy of Outside.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <b>From Google, when you sign in:</b> your Google account ID, name, email address and a link to your profile
          photo. We never see your Google password, and Outside can&rsquo;t read anything else in your Google account,
          such as your email, contacts, files or calendar.
        </li>
        <li>
          <b>What you do in Outside:</b> the events you mark as &ldquo;want to go&rdquo; or &ldquo;got ticket&rdquo;
          (and afterwards, whether you went),
          your share link if you make one, who can see your calendar, whose calendars you can see, the communities you
          follow, any events you suggest (with your note), and when you joined and were last active.
        </li>
        <li>
          <b>Technical logs:</b> Vercel, which hosts Outside, handles every request and may keep short-lived logs with
          details such as your IP address and browser type. These are used to run and secure the service.
        </li>
      </ul>
      <p>Outside doesn&rsquo;t use analytics, advertising or tracking tools.</p>

      <h2>Who can see what</h2>
      <ul>
        <li>
          <b>The event list</b> is public. Anyone can see it without signing in.
        </li>
        <li>
          <b>Your picks</b> are visible only to you and to people you&rsquo;ve let see your calendar: people who opened
          your share link and signed in, and people you chose to share back with.
        </li>
        <li>
          <b>Your name and profile photo</b> are shown to people who can see your calendar, to people whose calendars
          you can see, and to anyone who opens your share link, even before they sign in.
        </li>
        <li>
          <b>Your email address</b> is never shown to other people in Outside.
        </li>
        <li>
          <b>Your calendar link</b>, if you turn on calendar sync, lets anyone who has it see the events you&rsquo;ve
          picked, with their times and venues. Your calendar app (for example Apple or Google Calendar) fetches it to
          show them, and keeps a copy under that service&rsquo;s own privacy policy.
        </li>
        <li>
          <b>Your recap</b> (your nights out, communities, artists and the friends you went with) is only shown to you.
          It&rsquo;s only shared if you share its image yourself.
        </li>
        <li>
          <b>Admins</b>, the people who help edit events, see how many people marked each event, not who. They also
          see the events you suggest, with your name. Changes admins make are logged with the admin&rsquo;s name for
          six months, so admins can see who changed what.
        </li>
        <li>
          <b>Owners</b>, the people who run Outside, can see the list of members: names, emails, when each person
          joined and was last active, how many events they&rsquo;ve picked, and whose calendars they can see. This is
          to keep Outside safe, for example to remove a stranger who got hold of someone&rsquo;s share link. Owners can
          remove or block accounts. Because they run the database, they can technically see everything stored in it.
          They don&rsquo;t sell it or pass it on.
        </li>
      </ul>

      <h2 id="cookies">Cookies</h2>
      <p>
        Outside sets one cookie to keep you signed in, for up to 90 days or until you sign out. A few more are used
        briefly during Google sign-in to keep it secure. There are no advertising or analytics cookies.
      </p>

      <h2>Services Outside uses</h2>
      <ul>
        <li>
          <b>Google</b> for signing in. Profile photos are also loaded from Google&rsquo;s servers when they&rsquo;re
          shown.
        </li>
        <li>
          <b>Vercel</b> to host the app.
        </li>
        <li>
          <b>MongoDB</b> for the database that holds your account, picks and sharing.
        </li>
      </ul>
      <p>
        Ticket and Instagram links on events go to other websites, which have their own privacy policies. We don&rsquo;t sell your data, and we don&rsquo;t share it with anyone else unless the law requires
        it.
      </p>

      <h2>How long we keep it</h2>
      <p>
        Your account, picks and sharing stay until you delete your account. Picks for past events stay too, so you can
        look back at where you&rsquo;ve been.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>
          <b>Stop sharing</b> at any time on the <Link href="/friends">Friends</Link> page: remove someone, hide a
          friend&rsquo;s calendar, or reset your link.
        </li>
        <li>
          <b>Delete your account</b> on the <Link href="/friends">Friends</Link> page. This immediately removes your
          account, all your picks, your share link, every sharing connection and your suggestions. It can&rsquo;t be
          undone.
        </li>
        <li>
          <b>Turn off calendar sync</b>, or get a new link, on the <Link href="/friends">Friends</Link> page.
          Calendars using the old link stop updating.
        </li>
        <li>
          <b>Remove Outside&rsquo;s access</b> to your Google account at{" "}
          <a href="https://myaccount.google.com/connections" target="_blank" rel="noopener noreferrer">
            myaccount.google.com/connections
          </a>
          .
        </li>
        <li>
          <b>Questions:</b>{" "}
          {contact ? (
            <>
              email <a href={`mailto:${contact}`}>{contact}</a>.
            </>
          ) : (
            <>ask the person who invited you to Outside.</>
          )}
        </li>
      </ul>

      <h2>Age</h2>
      <p>You need to be 18 or older to use Outside.</p>

      <h2>Changes</h2>
      <p>
        If this policy changes, the date at the top will change too. See also the{" "}
        <Link href="/terms">terms of service</Link>.
      </p>
    </main>
  );
}
