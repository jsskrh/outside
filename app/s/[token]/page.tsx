import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { acceptShare, shareBack, signInWithGoogle } from "@/app/actions";
import { Avatar, firstName } from "@/components/Avatar";
import { SignInNote } from "@/components/SignInNote";
import { toPerson } from "@/lib/data";
import { collections } from "@/lib/mongo";
import { getMe } from "@/lib/session";

export const metadata: Metadata = {
  title: "See where I'm outside",
  description: "A friend shared which raves and parties they're going to.",
  openGraph: {
    title: "See where I'm outside",
    description: "A friend shared which raves and parties they're going to.",
    siteName: "Outside",
    type: "website",
    // Setting openGraph here replaces the site-wide one, so name the image again.
    images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "Outside: see which raves your friends are going to" }],
  },
};

export default function SharePage({ params }: PageProps<"/s/[token]">) {
  return (
    <main className="page center share">
      <Link className="brand" href="/">
        Outside<em>.</em>
      </Link>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Share params={params} />
      </Suspense>
    </main>
  );
}

async function Share({ params }: Pick<PageProps<"/s/[token]">, "params">) {
  await connection();
  const [{ token }, me] = await Promise.all([params, getMe()]);
  const { users, shares } = await collections();
  const ownerDoc = /^[A-Za-z0-9_-]{8,64}$/.test(token) ? await users.findOne({ shareToken: token }) : null;

  if (!ownerDoc) {
    return (
      <>
        <h1>Link expired</h1>
        <p className="muted">This share link doesn&rsquo;t work anymore. Ask your friend to send you a new one.</p>
        <div className="actions">
          <Link className="pill" href="/">
            Go to the calendar
          </Link>
        </div>
      </>
    );
  }

  const owner = toPerson(ownerDoc);
  const first = firstName(owner.name);
  const here = `/s/${token}`;

  if (!me) {
    return (
      <>
        <Avatar person={owner} size="xl" />
        <h1>{first} shared their calendar</h1>
        <p className="muted">
          {owner.name} wants to show you which raves and parties they&rsquo;re going to. Sign in with Google to see it.
        </p>
        <form action={signInWithGoogle} className="actions">
          <input type="hidden" name="redirectTo" value={here} />
          <button className="pill pri big">Sign in with Google</button>
        </form>
        <p className="muted fine">
          <SignInNote />
        </p>
      </>
    );
  }

  if (ownerDoc._id.equals(me._id)) {
    return (
      <>
        <Avatar person={owner} size="xl" />
        <h1>This is your link</h1>
        <p className="muted">Send it to friends so they can see your calendar.</p>
        <div className="actions">
          <Link className="pill pri" href="/friends">
            Manage sharing
          </Link>
          <Link className="pill" href="/">
            Back to calendar
          </Link>
        </div>
      </>
    );
  }

  const [accepted, mine] = await Promise.all([
    shares.findOne({ ownerId: ownerDoc._id, viewerId: me._id }),
    shares.findOne({ ownerId: me._id, viewerId: ownerDoc._id }),
  ]);

  if (!accepted) {
    return (
      <>
        <Avatar person={owner} size="xl" />
        <h1>{first} shared their calendar</h1>
        <p className="muted">
          {owner.name} wants to show you which raves and parties they&rsquo;re going to. They&rsquo;ll show up on your
          calendar.
        </p>
        <form action={acceptShare} className="actions">
          <input type="hidden" name="token" value={token} />
          <button className="pill pri big">See {first}&rsquo;s calendar</button>
        </form>
      </>
    );
  }

  return (
    <>
      <Avatar person={owner} size="xl" />
      <h1>You&rsquo;re in</h1>
      <p className="muted">
        You can now see {first}&rsquo;s picks. They show up on your calendar wherever {first} is going.
      </p>
      <div className="actions">
        <Link className="pill pri big" href={`/?view=${owner.id}`}>
          Open {first}&rsquo;s calendar
        </Link>
      </div>
      {mine ? (
        <p className="ok" style={{ marginTop: 16 }}>
          ✓ {first} can see yours too
        </p>
      ) : (
        <form action={shareBack} className="actions">
          <input type="hidden" name="userId" value={owner.id} />
          <input type="hidden" name="back" value={here} />
          <button className="pill">Let {first} see mine too</button>
        </form>
      )}
    </>
  );
}
