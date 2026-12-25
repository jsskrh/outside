import Link from "next/link";
import { Glyph } from "@/components/icons";

export type NavPage = "discover" | "friends" | "suggest" | "recap";

const LINKS = [
  { page: "discover", href: "/discover", label: "Discover", icon: "compass" },
  { page: "friends", href: "/friends", label: "Friends", icon: "friends" },
  { page: "suggest", href: "/suggest", label: "Suggest", icon: "plus" },
  { page: "recap", href: "/recap", label: "Recap", icon: "recap" },
] as const;

/** A left sidebar on wide screens, a tab bar at the bottom on phones. */
export function AppNav({ current }: { current?: NavPage }) {
  return (
    <nav className="appnav" aria-label="Main">
      <Link className="brand" href="/discover">
        Outside<em>.</em>
      </Link>
      {LINKS.map((l) => (
        <Link key={l.page} href={l.href} className={`tab tab-${l.page}`} aria-current={current === l.page ? "page" : undefined}>
          <Glyph name={l.icon} size={24} />
          <span>{l.label}</span>
        </Link>
      ))}
    </nav>
  );
}
