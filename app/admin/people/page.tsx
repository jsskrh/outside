import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { removeAdmin, removeMember, signInWithGoogle, unblock } from "@/app/actions";
import { Avatar } from "@/components/Avatar";
import { ConfirmButton } from "@/components/ConfirmButton";
import { getAdmins, getBlocks, getMembers } from "@/lib/data";
import { formatAgo } from "@/lib/dates";
import { getMe, isOwner, isOwnerEmail } from "@/lib/session";
import { AddAdminForm } from "../AddAdminForm";

export const metadata: Metadata = { title: "People · Outside" };

export default function PeoplePage() {
  return (
    <main className="page wide">
      <Link className="back" href="/admin">
        ← Back to events
      </Link>
      <h1>People</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <People />
      </Suspense>
    </main>
  );
}

async function People() {
  await connection();
  const me = await getMe();
  if (!me) {
    return (
      <form action={signInWithGoogle} className="actions">
        <input type="hidden" name="redirectTo" value="/admin/people" />
        <button className="pill pri big">Sign in with Google</button>
      </form>
    );
  }
  if (!isOwner(me)) return <p className="muted">Only owners can manage people.</p>;

  const [admins, members, blocks] = await Promise.all([getAdmins(), getMembers(), getBlocks()]);
  const owners = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const adminEmails = new Set(admins.map((a) => a.email));
  const meId = me._id.toHexString();

  return (
    <>
      <section className="card">
        <h2>Admins</h2>
        <p className="muted">
          Admins can add and edit events and communities, and handle suggestions. Only owners can manage people.
        </p>
        <ul className="people">
          {owners.map((email) => (
            <li key={email}>
              <span className="nm">
                {email}
                <small>Owner, set in Vercel (ADMIN_EMAILS)</small>
              </span>
            </li>
          ))}
          {admins.map((a) => (
            <li key={a.email}>
              <span className="nm">
                {a.name ?? a.email}
                <small>
                  {a.name ? `${a.email} · ` : "Hasn't signed in yet · "}added {formatAgo(a.added)}
                </small>
              </span>
              <form action={removeAdmin}>
                <input type="hidden" name="email" value={a.email} />
                <ConfirmButton className="pill ghost bad" message={`Remove ${a.email} as an admin?`}>
                  Remove
                </ConfirmButton>
              </form>
            </li>
          ))}
        </ul>
        <AddAdminForm />
      </section>

      <section className="card">
        <h2>Members ({members.length})</h2>
        <p className="muted">
          Everyone who has signed in. If a stranger got hold of someone&rsquo;s share link, remove them here, and ask
          that person to reset their link on the Friends page.
        </p>
        <ul className="people members">
          {members.map((m) => {
            const owner = isOwnerEmail(m.email);
            const role = owner ? "Owner" : adminEmails.has(m.email.toLowerCase()) ? "Admin" : null;
            return (
              <li key={m.id}>
                <Avatar person={m} size="lg" />
                <span className="nm">
                  {m.name}
                  {role && <em className="role">{role}</em>}
                  <small>{m.email}</small>
                  <small>
                    Joined {formatAgo(m.joined)} · active {formatAgo(m.lastActive)} · {m.picks}{" "}
                    {m.picks === 1 ? "pick" : "picks"}
                  </small>
                  {(m.sees.length > 0 || m.seenBy.length > 0) && (
                    <small>
                      {m.sees.length > 0 && <>Sees {m.sees.join(", ")}</>}
                      {m.sees.length > 0 && m.seenBy.length > 0 && " · "}
                      {m.seenBy.length > 0 && <>Seen by {m.seenBy.join(", ")}</>}
                    </small>
                  )}
                </span>
                {!owner && m.id !== meId && (
                  <span className="acts">
                    <form action={removeMember}>
                      <input type="hidden" name="userId" value={m.id} />
                      <ConfirmButton
                        className="pill ghost bad"
                        message={`Remove ${m.name}? Their account, picks and sharing are deleted. They could sign in again with a share link.`}
                      >
                        Remove
                      </ConfirmButton>
                    </form>
                    <form action={removeMember}>
                      <input type="hidden" name="userId" value={m.id} />
                      <input type="hidden" name="block" value="1" />
                      <ConfirmButton
                        className="pill ghost bad"
                        message={`Remove and block ${m.name}? Their account, picks and sharing are deleted, and they can't sign in again unless you unblock them.`}
                      >
                        Remove and block
                      </ConfirmButton>
                    </form>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card">
        <h2>Blocked</h2>
        {blocks.length ? (
          <ul className="people">
            {blocks.map((b) => (
              <li key={b.id}>
                <span className="nm">
                  {b.name}
                  <small>
                    {b.email} · blocked {formatAgo(b.blocked)}
                  </small>
                </span>
                <form action={unblock}>
                  <input type="hidden" name="id" value={b.id} />
                  <ConfirmButton className="pill ghost" message={`Unblock ${b.name}? They'll be able to sign in again.`}>
                    Unblock
                  </ConfirmButton>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No one.</p>
        )}
      </section>
    </>
  );
}
