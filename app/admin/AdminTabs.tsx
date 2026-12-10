"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signInWithGoogle } from "@/app/actions";
import type { Tab } from "./tabs";

const isActive = (href: string, path: string) =>
  href === "/admin" ? path === "/admin" || path.startsWith("/admin/events") : path.startsWith(href);

/** The tab row. With no `path` (while the page is still loading), no tab is
 *  marked current. */
export function TabLinks({ tabs, path }: { tabs: Tab[]; path?: string }) {
  return (
    <nav className="atabs" aria-label="Admin sections">
      {tabs.map((t) => {
        const on = path !== undefined && isActive(t.href, path);
        return (
          <Link key={t.href} href={t.href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
            {t.label}
            {!!t.badge && (
              <i className="badge" aria-label={`${t.badge} waiting`}>
                {t.badge}
              </i>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminTabs({ tabs }: { tabs: Tab[] }) {
  return <TabLinks tabs={tabs} path={usePathname()} />;
}

/** Signs in and comes back to the admin page you were on. */
export function SignInHere() {
  const path = usePathname();
  return (
    <div className="agate">
      <h1>Admin</h1>
      <p className="muted">Sign in with the Google account an owner added as an admin.</p>
      <form action={signInWithGoogle} className="actions">
        <input type="hidden" name="redirectTo" value={path} />
        <button className="pill pri big">Sign in with Google</button>
      </form>
    </div>
  );
}
