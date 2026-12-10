export type Tab = { href: string; label: string; badge?: number };

/** The admin sections. People is for owners only. */
export function adminTabs({ waiting = 0, owner = false }: { waiting?: number; owner?: boolean } = {}): Tab[] {
  return [
    { href: "/admin", label: "Events" },
    { href: "/admin/artists", label: "Artists" },
    { href: "/admin/communities", label: "Communities" },
    { href: "/admin/suggestions", label: "Suggestions", badge: waiting },
    ...(owner ? [{ href: "/admin/people", label: "People" }] : []),
    { href: "/admin/activity", label: "Activity" },
  ];
}
