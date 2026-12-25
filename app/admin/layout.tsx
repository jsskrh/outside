import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { countPendingSuggestions } from "@/lib/data";
import { getAdmin, getMe, isAdmin, isOwner } from "@/lib/session";
import { AdminTabs, SignInHere, TabLinks } from "./AdminTabs";
import { adminTabs } from "./tabs";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="admin">
      <header className="abar">
        <div className="abar-top">
          <Link className="abrand" href="/admin">
            Outside<em>.</em> <span>Admin</span>
          </Link>
          <Link className="pill ghost" href="/discover">
            ← Calendar
          </Link>
        </div>
        <Suspense fallback={<TabLinks tabs={adminTabs()} />}>
          <Nav />
        </Suspense>
      </header>
      <main className="page wide">
        <Suspense fallback={<p className="muted">Loading…</p>}>
          <Gate>{children}</Gate>
        </Suspense>
      </main>
    </div>
  );
}

async function Nav() {
  await connection();
  const me = await getAdmin();
  if (!me) return null;
  const waiting = await countPendingSuggestions();
  return <AdminTabs tabs={adminTabs({ waiting, owner: isOwner(me) })} />;
}

/** Sign-in and "admins only" screens. Each page still checks for itself. */
async function Gate({ children }: { children: ReactNode }) {
  await connection();
  const me = await getMe();
  if (!me) return <SignInHere />;
  if (!(await isAdmin(me))) {
    return (
      <div className="agate">
        <h1>Admins only</h1>
        <p className="muted">
          You&rsquo;re signed in as {me.email}, which isn&rsquo;t an admin. <Link href="/discover">Back to the calendar</Link>
        </p>
      </div>
    );
  }
  return children;
}
