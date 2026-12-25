import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms · Outside",
  description: "The rules for using Outside.",
};

const UPDATED = "8 December 2026";

export default function TermsPage() {
  // Optional: set CONTACT_EMAIL in Vercel to show an address for questions.
  const contact = process.env.CONTACT_EMAIL?.trim();

  return (
    <main className="page prose">
      <Link className="back" href="/discover">
        ← Back to calendar
      </Link>
      <h1>Terms of service</h1>
      <p className="muted">Last updated {UPDATED}</p>

      <p>
        Outside is a free app for planning which raves, parties and festivals to go to with friends. By signing in, you
        agree to these terms. &ldquo;We&rdquo; means the person who runs this copy of Outside.
      </p>

      <h2>Who can use Outside</h2>
      <p>You need to be 18 or older to use Outside.</p>

      <h2>Your account</h2>
      <ul>
        <li>You sign in with your Google account, and you&rsquo;re responsible for what happens under it.</li>
        <li>
          You can delete your account at any time on the <Link href="/friends">Friends</Link> page.
        </li>
      </ul>

      <h2>Event information</h2>
      <ul>
        <li>
          The event list is put together by hand and can be incomplete or out of date. Dates, line-ups, venues and
          prices change, so check with the event or ticket seller before you go.
        </li>
        <li>
          Outside doesn&rsquo;t sell tickets and isn&rsquo;t connected to the events or communities listed. Ticket
          and Instagram links go to other websites, which have their own terms, and we&rsquo;re not responsible for
          them.
        </li>
        <li>
          Whether you go to an event, and what happens there, is up to you and the people who run it. Look after
          yourself and each other.
        </li>
      </ul>

      <h2>Sharing your calendar</h2>
      <p>
        Only send your share link to people you want to see your plans. Anyone who opens it and signs in can see your
        picks until you remove them or reset your link on the <Link href="/friends">Friends</Link> page. Anyone with the
        link can see your name and profile photo.
      </p>

      <h2>Using Outside fairly</h2>
      <p>Please don&rsquo;t:</p>
      <ul>
        <li>try to see other people&rsquo;s plans without their link, or get into accounts that aren&rsquo;t yours</li>
        <li>overload the app, or scrape it with bots or scripts</li>
        <li>use it to harass anyone, or pretend to be someone else</li>
      </ul>
      <p>We may remove or block accounts that break these rules.</p>

      <h2>No guarantees</h2>
      <p>
        Outside is provided free, as it is, and we can change, pause or shut it down at any time. We try to keep it
        working and keep your picks safe, but we can&rsquo;t promise it will always be available or error-free. As far
        as the law allows, we aren&rsquo;t responsible for any loss that comes from using Outside or relying on its
        event information, including missed events or tickets.
      </p>

      <h2>Your data</h2>
      <p>
        The <Link href="/privacy">privacy policy</Link> explains what Outside stores, who can see it and how to delete
        it.
      </p>

      <h2>Changes</h2>
      <p>
        We may update these terms. The date at the top will change when we do, and if you keep using Outside after
        that, the new terms apply.
      </p>

      <h2>Questions</h2>
      <p>
        {contact ? (
          <>
            Email <a href={`mailto:${contact}`}>{contact}</a>.
          </>
        ) : (
          <>Ask the person who invited you to Outside.</>
        )}
      </p>
    </main>
  );
}
